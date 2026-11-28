import { app, BrowserWindow, Menu, dialog, ipcMain, net, protocol, safeStorage, session, shell } from 'electron';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { existsSync, mkdirSync, copyFileSync, readFileSync, writeFileSync, constants } from 'node:fs';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import defaults from '../config/platforms.json' with {type:'json'};
import contentChannels from '../config/content-channels.json' with {type:'json'};
import { createSessions } from './sessions.mjs';
import { workbenchService } from './workbench.mjs';
import { applyPendingReset, chooseDataDirectory, dataDirectoryId, removeMigratedLegacy } from './local-data.mjs';
import { importJsonStore, prepareSqlite } from '../lib/sqlite-data.mjs';
import { openMysql } from '../lib/mysql-data.mjs';
import { mysqlDatabase } from '../lib/mysql-schema.mjs';
import { readMysqlConfig } from './mysql-config.mjs';
import { resumeFiles } from './resume-files.mjs';
import { webUrl } from '../lib/text.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const origin='career://workbench/public/index.html';
protocol.registerSchemesAsPrivileged([{scheme:'career',privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true}}]);
app.setName('职途职达');
const override=process.env.CAREER_RADAR_USER_DATA;
const legacy=join(app.getPath('appData'),'Career-radar');
const marker=join(root,'data','reset-requested');
const resetTarget=existsSync(marker)?readFileSync(marker,'utf8').trim():'';
const pendingLegacyReset=!override && existsSync(join(legacy,'career-store.json')) && resetTarget===dataDirectoryId(legacy);
const directory=pendingLegacyReset?legacy:chooseDataDirectory(root,legacy,{override,packaged:app.isPackaged});
const browserDirectory=directory===legacy?directory:join(directory,'browser');
mkdirSync(browserDirectory,{recursive:true});
app.setPath('userData',directory);
app.setPath('sessionData',browserDirectory);
let workbench,service,accounts,closing=false,stopped=false;
function notify(event,data) {
  if(!workbench || workbench.isDestroyed() || workbench.webContents.isDestroyed())return;
  if(event==='career:clip' || event==='account-updated' && data?.confirmed){ workbench.show(); workbench.focus(); }
  workbench.webContents.send(event,data);
}
function handle(name,fn) {
  ipcMain.handle(name,async (event,...args)=>{
    if(!workbench || event.sender!==workbench.webContents || event.senderFrame!==event.sender.mainFrame ||
       event.senderFrame.url.split('#')[0]!==origin) throw new Error('此操作仅允许从本机工作台发起。');
    return fn(...args);
  });
}
async function external(url) {
  if(!webUrl(url) && !/^mailto:[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(url)) throw new Error('目标链接无效。');
  await shell.openExternal(url);
}
if(!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance',()=>{if(workbench?.isMinimized())workbench.restore();workbench?.show();workbench?.focus();});
  app.on('before-quit',event=>{
    if(stopped || !service)return;
    event.preventDefault();
    if(closing)return;
    if(workbench && !workbench.isDestroyed()) {
      workbench.close();
      return;
    }
    closing=true;
    void service.close().catch(error=>console.error(error.message)).then(()=>accounts.close())
      .catch(error=>console.error(error.message)).finally(()=>{stopped=true;app.quit();});
  });
  // The ESM entry point must finish loading before Electron can emit ready.
  void app.whenReady().then(startWorkbench).catch(error=>{
    console.error('工作台启动失败',error);
    dialog.showErrorBox('工作台启动失败',error.message);
    app.exit(1);
  });
}

async function startWorkbench() {
    let path=join(directory,'career-store.sqlite'), openDatabase;
    const mysql=await readMysqlConfig(join(directory,'mysql.json'));
    if(mysql) {
      const database=await openMysql(mysql);
      openDatabase=()=>database;
      path=`MySQL · ${mysql.host}:${mysql.port}/${mysqlDatabase}`;
      console.log('已连接 '+path);
    } else {
      openDatabase=await prepareSqlite();
      const reset=await applyPendingReset(directory,marker,session,{browserDirectory,databasePath:path,openDatabase});
      if(reset)console.log('本机业务数据和站点会话已清空。');
      const transfer=join(tmpdir(),'career-radar-transfer-'+createHash('sha256').update(root.toLowerCase()).digest('hex').slice(0,24)+'.json');
      if (!reset && !existsSync(path)) {
        const previous=!override && directory!==legacy && join(legacy,'career-store.sqlite');
        if (previous && existsSync(previous)) copyFileSync(previous,path,constants.COPYFILE_EXCL);
        else {
          const seed=[join(directory,'career-store.json'),...(!override?[join(legacy,'career-store.json'),join(root,'data','career-store-import.json'),transfer]:[])]
            .find(candidate=>existsSync(candidate));
          if(importJsonStore(openDatabase,path,seed)) console.log('已将本机数据迁入 '+path);
        }
      }
    }
    protocol.handle('career',async request=>{
      const url=new URL(request.url);
      const asset=url.pathname;
      if(url.hostname!=='workbench' || request.method!=='GET' ||
         !/^\/(?:public\/[\w.-]+\.(?:html|js|css)|vendor\/pdfjs\/(?:build\/pdf(?:\.worker)?\.min\.mjs|(?:cmaps|standard_fonts)\/[\w.-]+\.(?:bcmap|pfb|ttf)))$/.test(asset)) {
        return new Response(null,{status:404});
      }
      const file=await net.fetch(pathToFileURL(resolve(root,'.'+asset)).href);
      return new Response(file.body,{status:file.status,headers:{'content-type':file.headers.get('content-type')||'application/octet-stream','cache-control':'no-cache'}});
    });
    accounts=createSessions({session,BrowserWindow,notify:data=>notify('account-updated',data)});
    service=workbenchService({path,openDatabase,sessions:accounts,defaultRules:[...defaults,...contentChannels],vault:safeStorage,
      dialog,notify,openExternal:external,onHandover(win,resume){
      win.setMenu(Menu.buildFromTemplate([{label:'已完成验证，继续任务',click:resume}]));
      win.setMenuBarVisibility(true);
    },onBrowse(win,{capture,confirmLogin}){
      const run=action=>()=>void action().catch(e=>{
        if(!win.isDestroyed())void dialog.showMessageBox(win,{type:'info',message:e.message});
      });
      win.setMenu(Menu.buildFromTemplate([
        ...(confirmLogin?[{label:'登录完成',click:run(confirmLogin)}]:[]),
        {label:'提取当前页岗位',click:run(capture)},
        {label:'后退',click:()=>win.webContents.navigationHistory.goBack()},{label:'刷新',click:()=>win.webContents.reload()},
        {label:'返回工作台',click:()=>{if(workbench){workbench.show();workbench.focus();}}}]));
      win.setAutoHideMenuBar(false);
      win.setMenuBarVisibility(true);
    }});
    await service.initializeModel();
    if(!override)await removeMigratedLegacy(directory,legacy,join(root,'data','remove-migrated-legacy.json'))
      .then(removed=>{if(removed)console.log('旧版数据目录已清理。');})
      .catch(error=>console.warn('旧版数据目录清理待重试。'+(error.code||error.name)));
    handle('career:request',async(name,body)=>{
      const result=await service.request(name,body);
      if(name==='clip/link' && body?.capture===true && workbench && !workbench.isDestroyed()) {
        workbench.show();
        workbench.focus();
      }
      return result;
    });
    handle('career:capture',()=>service.capture());
    handle('career:save-clip',payload=>service.saveClip(payload));
    const originals = resumeFiles(directory, file => shell.openPath(file));
    handle('career:open-resume', originals.openUpload);
    handle('career:open-resume-link', originals.openLinked);
    handle('career:resume-link-info', originals.info);
    handle('career:read-resume-link', originals.read);
    handle('career:save-resume-link', originals.remember);
    app.once('will-quit', () => originals.close());
    handle('career:diagnostics',()=>({
      ...service.diagnostics(),sourceWindows:accounts.openWindowCount(),
      processes:app.getAppMetrics().map(({pid,type,memory})=>({pid,type,memory})),
    }));
    handle('career:open-url',async url=>{
      const rules=(await service.request('accounts')).accounts;
      const match=rules.find(rule=>!rule.importOnly && rule.domains.some(domain=>{
        const host=URL.parse(url)?.hostname;
        return host===domain || host?.endsWith('.'+domain);
      }));
      if(match)return service.browse(match.id,url);
      return external(url);
    });
    workbench=new BrowserWindow({width:1400,height:920,minWidth:720,minHeight:500,autoHideMenuBar:true,
      webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,preload:resolve(root,'desktop/preload.cjs')}});
    workbench.webContents.on('will-navigate',(event,url)=>{if((event.url??url).split('#')[0]!==origin)event.preventDefault();});
    workbench.webContents.on('will-prevent-unload', event => {
      const choice = dialog.showMessageBoxSync(workbench, {
        type: 'warning', title: '求职资料尚未保存', message: '求职资料尚未保存。',
        detail: '返回工作台保存，或放弃本次修改后关闭。',
        buttons: ['返回保存', '放弃修改并关闭'], defaultId: 0, cancelId: 0, noLink: true,
      });
      if (choice === 1) event.preventDefault();
    });
    workbench.webContents.setWindowOpenHandler(({url})=>{if(webUrl(url))void external(url).catch(()=>{});return {action:'deny'};});
    workbench.on('closed',()=>{workbench=null;app.quit();});
    await workbench.loadURL(origin);
    if(process.env.CAREER_RADAR_READY_FILE)writeFileSync(process.env.CAREER_RADAR_READY_FILE,'ready',{flag:'wx'});
}
