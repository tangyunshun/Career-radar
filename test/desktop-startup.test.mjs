import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, rmdirSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { applyPendingReset, chooseDataDirectory, dataDirectoryId, removeMigratedLegacy } from '../desktop/local-data.mjs';
import { openData } from '../lib/json-data.mjs';
import { importJsonStore, prepareSqlite } from '../lib/sqlite-data.mjs';

test('桌面主模块先完成加载，Electron 就绪后才创建工作台窗口', { timeout: 20000 }, async t => {
  const directory = mkdtempSync(join(tmpdir(), 'career-start-order-'));
  const readyFile = join(directory, 'ready');
  const uploaded=join(directory,'sample.docx');
  writeFileSync(uploaded,'fixture');
  const handlers=new Map(), opened=[];
  const ready = Promise.withResolvers();
  const windowLoaded = Promise.withResolvers();
  const key = Symbol.for('career-test-electron');
  const app = Object.assign(new EventEmitter(), {
    setName() {}, setPath() {}, getPath() { return directory; },
    requestSingleInstanceLock: () => true,
    whenReady: () => ready.promise,
    quit() {},
    exit(code) { windowLoaded.reject(new Error('Electron exit ' + code)); },
  });
  let windowCount = 0, workbench;
  class BrowserWindow extends EventEmitter {
    constructor() {
      super();
      windowCount++;
      workbench=this;
      this.webContents = Object.assign(new EventEmitter(), { setWindowOpenHandler() {} });
    }
    async loadURL(url) { windowLoaded.resolve(url); }
  }
  const mocked = {
    app, BrowserWindow,
    Menu: {}, dialog: { showErrorBox() {} },
    ipcMain: { handle:(channel,callback)=>handlers.set(channel,callback) }, net: {}, session: {}, shell: {openPath:async file=>{opened.push(file);return '';}},
    protocol: { registerSchemesAsPrivileged() {}, handle() {} },
  };
  globalThis[key] = mocked;
  const stub = 'data:text/javascript,' + encodeURIComponent(
    "export const { app, BrowserWindow, Menu, dialog, ipcMain, net, protocol, safeStorage, session, shell } = globalThis[Symbol.for('career-test-electron')];"
  );
  const hook = registerHooks({
    resolve(specifier, context, next) {
      return specifier === 'electron' ? { url: stub, shortCircuit: true } : next(specifier, context);
    },
  });
  const previousData = process.env.CAREER_RADAR_USER_DATA;
  const previousReady = process.env.CAREER_RADAR_READY_FILE;
  process.env.CAREER_RADAR_USER_DATA = directory;
  process.env.CAREER_RADAR_READY_FILE = readyFile;
  t.after(() => {
    hook.deregister();
    delete globalThis[key];
    if (previousData === undefined) delete process.env.CAREER_RADAR_USER_DATA;
    else process.env.CAREER_RADAR_USER_DATA = previousData;
    if (previousReady === undefined) delete process.env.CAREER_RADAR_READY_FILE;
    else process.env.CAREER_RADAR_READY_FILE = previousReady;
    rmSync(readyFile, { force: true });
    rmSync(uploaded,{force:true});
    rmSync(join(directory, 'career-store.sqlite'), { force: true });
    rmdirSync(join(directory,'browser'));
    rmdirSync(directory);
  });
  await import('../desktop/main.mjs');
  assert.equal(windowCount, 0);
  assert.equal(existsSync(readyFile), false);

  ready.resolve();
  assert.equal(await windowLoaded.promise, 'career://workbench/public/index.html');
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(windowCount, 1);
  assert.equal(existsSync(readyFile), true);
  assert.equal(readFileSync(join(directory,'career-store.sqlite')).subarray(0,15).toString(),'SQLite format 3');
  const sender=workbench.webContents;
  sender.mainFrame={url:'career://workbench/public/index.html#jobs'};
  const event={sender,senderFrame:sender.mainFrame};
  const openResume=handlers.get('career:open-resume');
  const uploadedBytes=Uint8Array.from(readFileSync(uploaded)).buffer;
  assert.equal(await openResume(event,{name:'sample.docx',bytes:uploadedBytes}),true);
  await assert.rejects(openResume(event,{name:'untrusted.exe',bytes:uploadedBytes}),/无法读取简历文件/);
  assert.equal(opened.length,1);
  assert.match(opened[0],/sample\.docx$/);
});

test('已迁移目录仅在库存在、无旧版锁且旧文件与核对时一致时清理',async t=>{
  const root=mkdtempSync(join(tmpdir(),'career-prune-'));
  const legacy=join(root,'Career-radar'),directory=join(root,'workspace');
  const database=join(directory,'career-store.sqlite'),old=join(legacy,'career-store.json'),lock=join(legacy,'lockfile'),marker=join(root,'request.json');
  mkdirSync(legacy);mkdirSync(directory);
  t.after(()=>{
    for(const path of [database,old,lock,marker])rmSync(path,{force:true});
    if(existsSync(legacy))rmdirSync(legacy);
    rmdirSync(directory);rmdirSync(root);
  });
  const source='legacy';
  const request={directory:dataDirectoryId(directory),legacy:dataDirectoryId(legacy),oldHash:createHash('sha256').update(source).digest('hex')};
  writeFileSync(marker,JSON.stringify(request));
  writeFileSync(old,source);
  assert.equal(await removeMigratedLegacy(directory,legacy,marker),false);
  writeFileSync(database,'target');writeFileSync(lock,'old instance');
  assert.equal(await removeMigratedLegacy(directory,legacy,marker),false);
  rmSync(lock);
  writeFileSync(old,'changed');
  assert.equal(await removeMigratedLegacy(directory,legacy,marker),false);
  writeFileSync(old,source);
  assert.equal(await removeMigratedLegacy(directory,legacy,marker),true);
  assert.equal(existsSync(legacy),false);
  assert.equal(readFileSync(database,'utf8'),'target');
  assert.equal(existsSync(marker),false);
});

test('项目目录下的 SQLite 一次性迁移 JSON，提交后重启可读且异常事务回滚', async t=>{
  const root=mkdtempSync(join(tmpdir(),'career-sqlite-'));
  const legacy=join(root,'legacy.json');
  const directory=chooseDataDirectory(root,join(root,'fallback'));
  const path=join(directory,'career-store.sqlite');
  t.after(()=>{rmSync(path,{force:true});rmSync(legacy,{force:true});rmdirSync(directory);rmdirSync(join(root,'data'));rmdirSync(root);});
  assert.equal(directory,join(root,'data','workbench'));
  assert.equal(chooseDataDirectory(root,join(root,'fallback'),{packaged:true}),join(root,'fallback'));
  const json=openData(legacy);
  json.set('jobs','old',{title:'产品经理'});
  json.set('settings','modelCredentials',{sealed:'fixture'});
  const factory=await prepareSqlite();
  assert.equal(importJsonStore(factory,path,legacy),true);
  const db=factory(path);
  assert.equal(db.get('jobs','old').title,'产品经理');
  assert.deepEqual(db.get('settings','modelCredentials'),{sealed:'fixture'});
  assert.throws(()=>db.transaction(()=>{db.remove('jobs','old');throw Error('expected');}),/expected/);
  db.set('tracking','old',{status:'applied'});
  db.close();
  json.set('jobs','later',{title:'后来写入旧文件'});
  assert.equal(importJsonStore(factory,path,legacy),false);
  const restart=factory(path);
  assert.equal(restart.get('jobs','old').title,'产品经理');
  assert.equal(restart.get('jobs','later'),undefined);
  assert.deepEqual(restart.get('tracking','old'),{status:'applied'});
  restart.close();
});

test('一键清空仅作用于确认的用户目录，删除业务数据与持久会话并消费一次性指令', async t=>{
  const directory=mkdtempSync(join(tmpdir(),'career-reset-'));
  const dataPath=join(directory,'career-store.json'), marker=join(directory,'reset-requested');
  const partitions=join(directory,'Partitions'), partition=join(partitions,'example');
  mkdirSync(partition,{recursive:true});
  t.after(()=>{
    rmSync(dataPath,{force:true});rmSync(marker,{force:true});rmdirSync(partition);rmdirSync(partitions);rmdirSync(directory);
  });
  const data=openData(dataPath);
  data.set('profiles','sample',{name:'旧画像'});
  data.set('jobs','sample',{title:'旧岗位'});
  data.set('settings','modelCredentials',{sealed:'fixture'});
  const cleared=[];
  const fake=id=>({clearStorageData:async()=>{cleared.push(id);},clearCache:async()=>{},clearAuthCache:async()=>{},cookies:{flushStore:async()=>{}}});
  const session={defaultSession:fake('default'),fromPartition:fake};
  writeFileSync(marker,'other-target');
  assert.equal(await applyPendingReset(directory,marker,session),false);
  assert.equal(openData(dataPath).values('jobs').length,1);
  writeFileSync(marker,dataDirectoryId(directory));
  assert.equal(await applyPendingReset(directory,marker,session),true);
  assert.deepEqual(cleared,['default','persist:example']);
  assert.deepEqual(JSON.parse(readFileSync(dataPath,'utf8')),{version:1,settings:{},profiles:{},jobs:{},sources:{},tracking:{},history:{}});
  assert.equal(existsSync(marker),false);
  assert.equal(await applyPendingReset(directory,marker,session),false);
});

