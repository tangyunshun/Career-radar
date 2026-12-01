import contentChannels from '../config/content-channels.json' with {type:'json'};
import { EventEmitter } from 'node:events';
import { mkdtempSync, readFileSync, rmSync, rmdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { setTimeout as delay } from 'node:timers/promises';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextSchedule, openStore } from '../lib/store.mjs';
import { startScheduler } from '../lib/scheduler.mjs';
import { validateAdapter, watchPageJson } from '../lib/adapter.mjs';
import { createSessions } from '../desktop/sessions.mjs';
import { workbenchService } from '../desktop/workbench.mjs';
import { parseArticle } from '../lib/article.mjs';
import { modelService } from '../lib/model-service.mjs';
import { modelConnection } from '../lib/model-config.mjs';
import { createRanking } from '../lib/ranking.mjs';

const url = 'https://jobs.example.org';
const rule = validateAdapter({ id: 'example', name: '授权招聘来源', mode: 'authorized',
  url, domains: ['jobs.example.org'], startUrl: url + '/find', permissionUrl: url + '/terms',
  maxPages: 2, loginCookie: 'signed_in' });
const role = { title: '解决方案经理', company: '示例公司', location: '西安', url: url + '/jobs/1' };

test('智能接入按网址生成授权规则',async t=>{
  const service=workbenchService({path:':memory:',defaultRules:[rule],sessions:{},notify(){}});
  t.after(()=>service.close());
  const generated=await service.request('adapter/smart',{url:'https://jobs.example.org/',name:'示例招聘'});
  assert.equal(generated.mode,'authorized');
  assert.deepEqual(generated.domains,['jobs.example.org']);
  assert.equal(generated.url,'https://jobs.example.org/');
  assert.equal(generated.startUrl,'https://jobs.example.org/');
  assert.equal(generated.permissionUrl,'https://jobs.example.org/');
  assert.ok(generated.dom.card);
});

test('来源行按当前求职方向生成筛选后的智能接入规则',async t=>{
  const site={...rule,name:'示例招聘',mode:'browse',search:{title:'keyword',city:'cityCode'}};
  const service=workbenchService({path:':memory:',defaultRules:[site],sessions:{status:async()=>''},dialog:{showMessageBox:async()=>{throw new Error('不应弹出系统确认框');}},notify(){}});
  t.after(()=>service.close());
  const {accounts}=await service.request('accounts');
  const account=accounts.find(item=>item.id===site.id);
  assert.equal(account.startUrl,site.startUrl);
  assert.deepEqual(account.search,site.search);
  assert.equal(account.canSmartConnect,true);
  const generated=await service.request('adapter/smart',{id:site.id,title:'产品经理',city:'西安'});
  assert.equal(generated.id,'smart-'+site.id);
  assert.equal(generated.baseId,site.id);
  assert.equal(generated.mode,'authorized');
  assert.deepEqual(generated.search,site.search);
  assert.equal(generated.startUrl,'https://jobs.example.org/find?keyword=%E4%BA%A7%E5%93%81%E7%BB%8F%E7%90%86&cityCode=%E8%A5%BF%E5%AE%89');
  assert.equal(generated.permissionUrl,site.permissionUrl);
  await service.request('adapter/install',{...generated,confirmed:true});
  const merged=await service.request('accounts');
  const base=merged.accounts.find(item=>item.id===site.id);
  assert.equal(base.authorized,true);
  assert.equal(base.authorizationId,generated.id);
  assert.equal(base.revokeId,generated.id);
  assert.equal(merged.accounts.find(item=>item.id===generated.id)?.baseId,site.id);
  assert.deepEqual(merged.accounts.find(item=>item.id===generated.id)?.search,site.search);
});

test('网站搜索入口按当前求职意向生成搜索链接',async t=>{
  const site={...rule,id:'example',name:'示例招聘',mode:'browse'};
  const service=workbenchService({path:':memory:',defaultRules:[site],sessions:{},notify(){}});
  t.after(()=>service.close());
  const {profile}=await service.request('state');
  await service.request('profile',{id:profile.id,titles:['产品经理'],cities:['西安'],matchBasis:'manual'});
  assert.deepEqual((await service.request('state')).websiteSearch.queries,[],'系统无任何简历时不得返回求职意向检索线索');
  await service.request('resume/save',{id:'manual-search',name:'在线简历',source:'manual',status:'complete',parsed:{titles:['产品经理'],cities:['西安'],matchBasis:'manual'}});
  const {websiteSearch}=await service.request('state');
  assert.equal(websiteSearch.configured,false);
  assert.equal(websiteSearch.queries.length,1);
  assert.match(websiteSearch.queries[0].query,/site:jobs\.example\.org/);
  assert.match(websiteSearch.queries[0].searchUrl,/site%3Ajobs\.example\.org/);
  await assert.rejects(service.request('portal-search',{}),/在线搜索密钥/);
});

test('配置在线搜索密钥后可在工作台查询岗位线索',async t=>{
  const site={...rule,id:'example',name:'示例招聘',mode:'browse',detailPattern:'^/xian/\\d+\\.html$'};
  const previous=process.env.CAREER_RADAR_BRAVE_SEARCH_KEY;
  process.env.CAREER_RADAR_BRAVE_SEARCH_KEY='test-key';
  t.mock.method(globalThis,'fetch',async url=>{
    assert.match(String(url),/api\.search\.brave\.com/);
    return Response.json({web:{results:[{url:'https://jobs.example.org/xian/1.html',
      title:'产品经理招聘_示例公司招聘',description:'西安 12K'}]}});
  });
  t.after(()=>{
    if(previous===undefined) delete process.env.CAREER_RADAR_BRAVE_SEARCH_KEY;
    else process.env.CAREER_RADAR_BRAVE_SEARCH_KEY=previous;
  });
  const service=workbenchService({path:':memory:',defaultRules:[site],sessions:{},notify(){}});
  t.after(()=>service.close());
  const {profile}=await service.request('state');
  await service.request('resume/save',{id:'manual-portal',name:'在线简历',source:'manual',status:'complete',parsed:{titles:['产品经理'],cities:['西安'],matchBasis:'manual'}});
  await service.request('profile',{id:profile.id,titles:['产品经理'],cities:['西安'],matchBasis:'manual',resumeIds:['manual-portal']});
  assert.equal((await service.request('state')).websiteSearch.configured,true);
  const results=await service.request('portal-search',{});
  assert.equal(results.length,1);
  assert.equal(results[0].links.length,1);
  assert.equal(results[0].links[0].title,'产品经理');
});

test('当天已自动触发的计划改动后仍安排到次日，北京时间按分钟判断', ()=>{
  const now=new Date('2026-11-27T02:08:20Z');
  const fixed={mode:'fixed',start:'10:30',end:'11:00'};
  assert.equal(nextSchedule(fixed,now).nextAt,'2026-11-27T02:30:00.000Z');
  assert.equal(nextSchedule({...fixed,lastAutomaticAt:'2026-11-27T01:00:00Z'},now).nextAt,'2026-11-28T02:30:00.000Z');
  const window={mode:'window',start:'10:00',end:'10:09'};
  assert.equal(nextSchedule(window,now).nextAt,'2026-11-27T02:09:00.000Z');
  assert.equal(nextSchedule({...fixed,mode:'off'},now).nextAt,null);
});

test('计划记录与批量排队同时回滚，重试只加入所选来源一次', async t=>{
  const store=openStore(':memory:');
  const other={...rule,id:'other',name:'另一授权来源'};
  const scheduler=startScheduler({store,rules:()=>[rule,other],sessions:{},notify(){}});
  t.after(async()=>{await scheduler.close();store.close();});
  const profile=store.activeProfile();
  assert.throws(()=>scheduler.enqueueBatch([rule.id],profile,{record(){
    store.putSetting('schedule',{mode:'fixed'});
    throw new Error('模拟计划写入失败');
  }}),/模拟计划写入失败/);
  assert.deepEqual(scheduler.list(),[]);
  assert.deepEqual(store.getSetting('tasks'),[]);
  assert.equal(store.getSchedule().mode,'off');
  const first=scheduler.enqueueBatch([rule.id],profile,{record:()=>store.putSetting('schedule',{mode:'fixed'})});
  assert.deepEqual(first,{started:[rule.name],skipped:[]});
  const again=scheduler.enqueueBatch([rule.id],profile,{skipUnavailable:true});
  assert.deepEqual(again,{started:[],skipped:[rule.name]});
  assert.deepEqual(store.getSetting('tasks').map(task=>task.platformId),[rule.id]);
  assert.equal(store.getSchedule().mode,'fixed');
});
test('岗位工作台偏好可保存并在下次启动沿用，非法值回落原值', async t=>{
  const service=workbenchService({path:':memory:',defaultRules:[],sessions:{},notify(){}});
  t.after(()=>service.close());
  assert.deepEqual(await service.request('preferences:get'),{view:'auto',sort:'auto',density:'comfortable',
    aiExpanded:false,setupDismissed:false,filtersOpen:false});
  const saved=await service.request('preferences:save',{view:'collected',sort:'recent',density:'compact',
    aiExpanded:true,setupDismissed:true,filtersOpen:true,unknown:1});
  assert.equal(saved.view,'collected');
  assert.equal(saved.density,'compact');
  assert.deepEqual(await service.request('preferences/get'),saved);
  assert.equal((await service.request('state')).boardPreferences.aiExpanded,true);
  const invalid=await service.request('preferences:save',{view:'unknown-view',sort:'unknown-sort',density:'unknown'});
  assert.equal(invalid.view,'collected');
  assert.equal(invalid.sort,'recent');
  assert.equal(invalid.density,'compact');
  assert.equal((await service.request('preferences/save',{view:'fresh'})).view,'fresh');
});

test('简历资料库最多 5 份，移除后自动解除方案引用', async t=>{
  const service=workbenchService({path:':memory:',defaultRules:[],sessions:{},notify(){}});
  t.after(()=>service.close());
  for(let index=1;index<=5;index++){
    await service.request('resume/save',{id:'resume-'+index,name:'简历'+index,size:index,parsed:{titles:['岗位'+index]}});
  }
  await assert.rejects(service.request('resume/save',{id:'resume-6',name:'简历6',parsed:{}}),/最多保存 5 份简历/);
  const current=(await service.request('state')).profile;
  const saved=await service.request('profile',{...current,resumeIds:['resume-1','resume-2']});
  assert.deepEqual(saved.profile.resumeIds,['resume-1','resume-2']);
  const remaining=await service.request('resume/remove',{id:'resume-1'});
  assert.equal(remaining.length,4);
  assert.deepEqual((await service.request('state')).profile.resumeIds,['resume-2']);
  const manual=await service.request('resume/save',{id:'manual-1',name:'在线简历',source:'manual',status:'draft',parsed:{titles:['在线填写岗位']}});
  const record=manual.find(item=>item.id==='manual-1');
  assert.equal(record.source,'manual');
  assert.equal(record.status,'draft');
  assert.deepEqual(record.parsed.titles,['在线填写岗位']);
  const pinned=await service.request('resume/pin',{id:'resume-2'});
  assert.equal(pinned.filter(item=>item.pinned).length,1);
  assert.equal(pinned.find(item=>item.id==='resume-2').pinned,true);
  assert.equal(pinned[0].id,'resume-2');
});

test('重复简历只保留最近一份并修正求职意向引用', async t=>{
  const service=workbenchService({path:':memory:',defaultRules:[],sessions:{},notify(){}});
  t.after(()=>service.close());
  await service.request('resume/save',{id:'old',name:'简历.txt',size:10,sourceText:'相同内容',fingerprint:'same'});
  await service.request('resume/save',{id:'new',name:'简历.txt',size:10,sourceText:'相同内容',fingerprint:'same'});
  await service.request('resume/save',{id:'other',name:'其他.txt',size:11,sourceText:'其他内容',fingerprint:'other'});
  const current=(await service.request('state')).profile;
  await service.request('profile',{...current,resumeIds:['old','other']});
  const result=await service.request('resume/dedupe',{});
  assert.deepEqual(result.removedIds,['old']);
  assert.deepEqual(result.resumes.map(item=>item.id),['new','other']);
  assert.deepEqual((await service.request('state')).profile.resumeIds,['new','other']);
});

test('手工草稿简历不限数量，正式简历仍最多 5 份', async t=>{
  const service=workbenchService({path:':memory:',defaultRules:[],sessions:{},notify(){}});
  t.after(()=>service.close());
  for(let index=1;index<=12;index++){
    await service.request('resume/save',{id:'draft-'+index,name:'草稿'+index,source:'manual',status:'draft',parsed:{titles:['在线岗位'+index]}});
  }
  assert.equal((await service.request('resumes')).length,12);
  const saved=await service.request('resume/save',{id:'draft-1',name:'草稿1',source:'manual',status:'complete',parsed:{titles:['在线岗位1']}});
  assert.equal(saved.find(item=>item.id==='draft-1').status,'complete');
  for(let index=1;index<=4;index++)await service.request('resume/save',{id:'formal-'+index,name:'简历'+index});
  await assert.rejects(service.request('resume/save',{id:'formal-5',name:'简历5'}),/最多保存 5 份简历/);
});

test('清空简历资料库时同步清除解析文本、完成度依据与方案关联', async t=>{
  const service=workbenchService({path:':memory:',defaultRules:[],sessions:{},notify(){}});
  t.after(()=>service.close());
  await service.request('resume/save',{id:'r1',name:'简历1',size:1,parsed:{titles:['产品经理','解决方案产品经理'],cities:['西安']}});
  await service.request('profile',{...(await service.request('state')).profile,titles:['产品经理','解决方案产品经理'],cities:['西安'],resumeIds:['r1'],resumeSource:'简历原文',workHistory:[{company:'保留公司',title:'分析师',duties:['报表']}]});
  assert.equal((await service.request('state')).profile.resumeSource,'简历原文');
  assert.equal((await service.request('tasks')).directions.filter(item=>item.eligible).length,1);
  assert.deepEqual(await service.request('resume/remove',{id:'r1'}),[]);
  const afterRemove=(await service.request('state')).profile;
  assert.deepEqual(afterRemove.resumeIds,[]);
  assert.equal(afterRemove.resumeSource,'');
  assert.deepEqual(afterRemove.titles,[]);
  assert.deepEqual(afterRemove.cities,[]);
  assert.deepEqual(afterRemove.workHistory,[]);
  assert.deepEqual((await service.request('tasks')).directions,[]);
  assert.deepEqual((await service.request('jobs?view=collected')).coverage.titles,[]);
  await service.request('resume/save',{id:'r2',name:'简历2',size:2,parsed:{titles:['岗位2'],cities:['上海']}});
  await service.request('profile',{...(await service.request('state')).profile,titles:['岗位2'],cities:['上海'],resumeIds:['r2'],resumeSource:'另一份原文'});
  assert.deepEqual(await service.request('resume/clear',{}),[]);
  const afterClear=(await service.request('state')).profile;
  assert.deepEqual(afterClear.resumeIds,[]);
  assert.equal(afterClear.resumeSource,'');
  assert.deepEqual(afterClear.titles,[]);
  assert.deepEqual(afterClear.cities,[]);
  assert.deepEqual(afterClear.workHistory,[]);
  assert.deepEqual(afterClear.skills,[]);
  assert.equal(afterClear.personName,'');
  assert.deepEqual((await service.request('tasks')).directions,[]);
  assert.deepEqual((await service.request('jobs?view=collected')).coverage.titles,[]);
  assert.deepEqual((await service.request('state')).resumes,[]);
  assert.deepEqual(await service.request('resume/clear',{}),[]);
  assert.equal((await service.request('state')).profile.resumeSource,'');
});

const waitUntil = async (predicate, attempts = 300) => {
  for (let attempt = 0; attempt < attempts; attempt++) {
    if (predicate()) return;
    await delay(5);
  }
  assert.fail('等待状态变化超时');
};

class Window extends EventEmitter {
  constructor(options) {
    super();
    this.visible = Boolean(options?.show);
    this.destroyed = false;
    this.webContents = new EventEmitter();
    this.webContents.getURL = () => this.url;
    this.webContents.setWindowOpenHandler = () => {};
  }
  async loadURL(href) { this.url = href; }
  isDestroyed() { return this.destroyed; }
  show() { this.visible = true; }
  focus() {}
  hide() { this.visible = false; }
  setAlwaysOnTop(value) { this.onTop = value; }
  destroy() { this.destroyed = true; this.emit('closed'); }
}

test('粘贴链接可在来源窗口提取，第二份核对稿不会使第一份失效', async t=>{
  const source={...rule,mode:'browse',detailPattern:'^/jobs/\\d+$'};
  const opened=[];
  const service=workbenchService({path:':memory:',defaultRules:[source],notify(){},sessions:{
    async open(_source,href){
      const win=new Window({show:true});
      win.webContents.executeJavaScriptInIsolatedWorld=async()=>({rows:[role]});
      opened.push(href);
      await win.loadURL(href);
      return win;
    },
  }});
  t.after(()=>service.close());
  const first=await service.request('clip/link',{id:rule.id,url:role.url,capture:true});
  assert.equal(first.rows[0].title,role.title);
  assert.deepEqual(opened,[role.url]);
  const second=await service.request('clip/link',{id:rule.id,url:url+'/jobs/2'});
  assert.equal(service.saveClip({id:first.id,rows:[{...first.rows[0],index:0}]}).added,1);
  assert.throws(()=>service.saveClip({id:first.id,rows:[{...first.rows[0],index:0}]}),/重新提取/);
  assert.equal(service.saveClip({id:second.id,rows:[{...role,url:second.rows[0].url,index:0}]}).added,1);
  await assert.rejects(service.request('clip/link',{id:rule.id,url:'https://unrelated.example.net/jobs/8',capture:true}),/详情/);
  assert.deepEqual(opened,[role.url]);
});

test('验证接管超时销毁窗口，断点跨重启恢复，完成后再次销毁窗口', async t => {
  const directory = mkdtempSync(join(tmpdir(), 'career-scheduler-'));
  let scheduler;
  t.after(async () => {
    await scheduler?.close();
    rmSync(directory, { recursive: true, force: true });
  });
  const path = join(directory, 'store.json');
  let db = openStore(path), sessionWindows = [], loadCalls = [], verifying = true;
  const schedulerFor = () => startScheduler({ store: db, rules: () => [{ ...rule, scroll:false }], notify() {},
    detect: async win => win.url.endsWith('/page2') && verifying,
    handoverMs: 40, interval: 0,
    sessions: { create(_rule, show) {
      const win = new Window({ show });
      win.loadURL = async href => { win.url = href; loadCalls.push(href); };
      sessionWindows.push(win);
      return win;
    }},
    read: async win => win.url.endsWith('/find') ? { rows: [role], next: '/page2' } :
      verifying ? { verification: true } : { rows: [{ ...role, title: '售前工程师', url: url + '/jobs/2' }] },
    ingest: (source, kind, rows) => db.ingest(source, kind, rows),
  });
  const first = scheduler = schedulerFor();
  first.enqueue(rule.id, db.activeProfile());
  await waitUntil(() => first.list()[0].status === 'waiting');
  assert.equal(sessionWindows[0].visible, true);
  assert.equal(sessionWindows[0].onTop, true);
  assert.equal(first.diagnostics().handoverTimer,true);
  await waitUntil(() => first.list()[0].status === 'suspended' && sessionWindows[0].destroyed);
  assert.equal(first.list()[0].pages, 1);
  assert.deepEqual(first.diagnostics(),{ taskRunning:false,windowOpen:false,handoverTimer:false });
  await first.close();
  db = openStore(path);
  const second = scheduler = schedulerFor();
  const task = second.list()[0];
  second.resume(task.id);
  await waitUntil(() => second.list()[0].status === 'waiting');
  verifying = false;
  second.resume(task.id);
  await waitUntil(() => second.list()[0].status === 'done' && sessionWindows[1].destroyed);
  assert.deepEqual(loadCalls, [url + '/find', url + '/page2', url + '/page2']);
  assert.equal(db.list({ view: 'collected-all' }).count, 2);
});

test('不同来源的任务并行执行，结果按任务与来源区分', async t => {
  const db = openStore(':memory:');
  const ruleA = validateAdapter({ ...rule, id: 'par-a', name: '并行来源A', scroll: false });
  const ruleB = validateAdapter({ ...rule, id: 'par-b', name: '并行来源B', scroll: false });
  let active = 0, peak = 0;
  const scheduler = startScheduler({ store: db, rules: () => [ruleA, ruleB], interval: 0, ingest: db.ingest, notify() {},
    detect: async () => false,
    sessions: { create() { const win = new Window({ show: false }); win.loadURL = async href => { win.url = href; };
      win.webContents.executeJavaScriptInIsolatedWorld = async () => ({});
      return win; } },
    read: async (win, rule) => {
      active += 1; peak = Math.max(peak, active);
      try { await delay(120); } finally { active -= 1; }
      return rule.id === 'par-a' ? { rows: [{ ...role, url: url + '/jobs/a1' }] } : { rows: [{ ...role, title: '交付顾问', url: url + '/jobs/b1' }] };
    } });
  t.after(async () => { await scheduler.close(); db.close(); });
  const profile = db.activeProfile();
  scheduler.enqueue(ruleA.id, profile);
  scheduler.enqueue(ruleB.id, profile);
  await waitUntil(() => scheduler.list().every(task => task.status === 'done'), 1000);
  assert.ok(peak >= 2, '两个不同来源的任务应并行执行，实测峰值 ' + peak);
  const tasks = scheduler.list();
  assert.deepEqual(tasks.map(task => task.platformId).sort(), ['par-a', 'par-b']);
  for (const task of tasks) assert.equal(task.added, 1, task.platformId + ' 应各自入库 1 条');
  const jobs = db.list({ view: 'collected-all' }).items;
  assert.equal(jobs.length, 2);
  const sources = jobs.map(job => job.sourceId).sort();
  assert.deepEqual(sources, ['par-a', 'par-b'], '结果应按任务对应的来源区分');
});

test('不同来源会话使用独立持久分区，按原站域名约束窗口导航', async () => {
  const partitions = new Map();
  const session = { fromPartition(name) {
    if (!partitions.has(name)) {
      const jar = new Set();
      const cookies = Object.assign(new EventEmitter(), { get: async ({ name }) => jar.has(name) ? [{ value: 'present' }] : [],
        flushStore: async () => {} });
      partitions.set(name, { jar, cookies, setPermissionRequestHandler() {}, setPermissionCheckHandler() {} });
    }
    return partitions.get(name);
  }};
  const other = { ...rule, id: 'other' };
  const sessions = createSessions({ session, BrowserWindow: Window, notify() {} });
  const win = await sessions.open(rule, rule.url);
  assert.equal(sessions.get(rule), sessions.get(rule));
  partitions.get('persist:example').jar.add(rule.loginCookie);
  assert.match(await sessions.status(rule), /^已检测/);
  assert.match(await sessions.status(other), /^未检测/);
  let blocked = false;
  win.webContents.emit('will-redirect', { url: 'https://unrelated.example.net/', preventDefault: () => { blocked = true; } });
  assert.equal(blocked, true);
  await sessions.close();
  assert.equal(win.destroyed, true);
  assert.deepEqual([...partitions.keys()], ['persist:example', 'persist:other']);
  const next = createSessions({ session, BrowserWindow: Window, notify() {} });
  assert.match(await next.status(rule), /^已检测/);
  await next.close();
});

test('登录窗口能继续提取岗位，保存后按来源查看并在授权后收到 AI 评分', async t => {
  const dir=mkdtempSync(join(tmpdir(),'career-login-workflow-'));
  const path=join(dir,'store.json');
  const source={ ...rule,mode:'browse',loginCookie:'',loginUrl:url+'/sign-in',detailPattern:'^/jobs/[^/]+$' };
  const another={...source,id:'other'};
  const partitioned=new Map(), passed=[], menu=new Map(), notices=[], requests=[];
  const session={fromPartition(id){
    if(!partitioned.has(id)) partitioned.set(id,{cookies:Object.assign(new EventEmitter(),{
      flushStore:async()=>{passed.push(id);},get:async()=>[],}),setPermissionCheckHandler(){},setPermissionRequestHandler(){}});
    return partitioned.get(id);
  }};
  class SourceWindow extends Window {
    constructor(options) {
      super(options);
      this.partition=options.webPreferences.session;
      this.webContents.executeJavaScriptInIsolatedWorld=async()=>({rows:this.rows||[]});
    }
  }
  let sessionManager,service;
  const boot=()=>{
    sessionManager=createSessions({session,BrowserWindow:SourceWindow,notify:data=>notices.push({event:'account-updated',data})});
    service=workbenchService({path,sessions:sessionManager,defaultRules:[source,another],
      notify:(event,data)=>notices.push({event,data}),onBrowse:(win,actions)=>menu.set(win,actions),
      vault:{isAsyncEncryptionAvailable:async()=>true,encryptStringAsync:async()=>Buffer.from('fixture'),decryptStringAsync:async()=>({result:'fixture-key'})},
      modelRequest:async(endpoint,options)=>{
        requests.push({endpoint,input:JSON.parse(JSON.parse(options.body).input)});
        const text=JSON.stringify({score:86,highlights:['岗位方向一致'],risks:['确认薪资']});
        return Response.json({output:[{content:[{type:'output_text',text}]}]});
      }});
  };
  t.after(async()=>{await service.close();await sessionManager.close();rmSync(path,{force:true});rmdirSync(dir);});
  boot();
  await assert.rejects(service.request('login/confirm',{id:source.id}),/先在工作台打开/);
  await service.request('login',{id:source.id});
  const [win]=menu.keys();
  assert.equal(win.url,source.loginUrl);
  assert.equal(win.partition,sessionManager.get(source));
  assert.equal((await service.request('accounts')).accounts[0].windowOpen,true);
  await menu.get(win).confirmLogin();
  assert.deepEqual(passed,['persist:example']);
  let snapshot=await service.request('accounts');
  assert.equal(snapshot.accounts[0].state,'登录已手动确认');
  assert.equal(snapshot.accounts[1].authenticated,false);
  assert.ok(notices.some(({data})=>data?.confirmed && data.id===source.id));

  await win.loadURL(role.url);
  win.rows=[role];
  await service.request('browse',{id:source.id});
  assert.equal(menu.size,1);
  assert.equal(win.url,role.url);
  await menu.get(win).capture();
  const review=notices.find(({event})=>event==='career:clip').data;
  assert.equal(review.sourceId,source.id);
  assert.equal(service.saveClip({id:review.id,rows:[{...review.rows[0],index:0}]}).added,1);
  snapshot=await service.request('accounts');
  assert.equal(snapshot.accounts[0].jobCount,1);
  assert.equal(snapshot.acquired,1);
  assert.equal((await service.request('jobs?view=collected-all&source='+another.id)).count,0);

  const config=await service.request('model/save',{provider:'deepseek',model:'deepseek-flash',key:'fixture-key'});
  await assert.rejects(service.request('ranking/start',{modelTarget:config.funnel.target}),/确认/);
  await service.request('ranking/consent',{allowed:true,modelTarget:config.funnel.target});
  await service.request('ranking/start',{modelTarget:config.funnel.target});
  await waitUntil(()=>notices.some(({event,data})=>event==='ai-score-updated' && data?.item?.score===86));
  assert.equal(requests.length,1);
  assert.equal(requests[0].endpoint,'https://api.deepseek.com/responses');
  assert.equal(requests[0].input.job.title,role.title);
  const [job]=(await service.request('jobs?view=collected-all&source='+source.id)).items;
  assert.equal((await service.request('detail?id='+job.id)).canApplyInApp,true);

  win.rows=[];
  assert.match((await service.request('clip/source',{id:source.id})).warning,/已带入原站链接/);
  await assert.rejects(service.request('clip/link',{id:source.id,url:'https://other.example.org/jobs/1'}),/具体岗位/);
  const pasted=await service.request('clip/link',{id:source.id,url:url+'/jobs/2'});
  const queued=service.saveClip({id:pasted.id,rows:[{...role,url:pasted.rows[0].url,title:'另一岗位',index:0}]});
  assert.equal(queued.added,1);
  await service.close();
  await sessionManager.close();
  boot();
  await service.initializeModel();
  snapshot=await service.request('accounts');
  assert.equal(snapshot.accounts[0].jobCount,2);
  assert.equal(snapshot.accounts[0].state,'登录已手动确认');
  assert.equal(snapshot.accounts[0].windowOpen,false);
  assert.equal(snapshot.accounts[1].authenticated,false);
});

test('CDP 仅映射已配置接口，忽略其他响应并释放监听器', async () => {
  const win = new Window({ show: false });
  const commands = [];
  const debuggerClient = new EventEmitter();
  let attached = false;
  Object.assign(debuggerClient, { isAttached: () => attached, attach: () => { attached = true; },
    detach: () => { attached = false; },
    async sendCommand(method, args) {
      commands.push([method, args?.requestId]);
      return { body: JSON.stringify({ rows: [role] }) };
    },
  });
  win.webContents.debugger = debuggerClient;
  const watcher = await watchPageJson(win, { url: url + '/api/list', items: 'rows',
    fields: { title: 'title', company: 'company', location: 'location', url: 'url' } });
  for (const [requestId, path] of [['ignored', '/api/profile'], ['jobs', '/api/list?q=1']]) {
    debuggerClient.emit('message', {}, 'Network.responseReceived',
      { requestId, type:'XHR', response: { url: url + path, status: 200, mimeType: 'application/json' } });
    debuggerClient.emit('message', {}, 'Network.loadingFinished', { requestId, encodedDataLength: 50 });
  }
  assert.deepEqual((await watcher.read()).rows, [role]);
  assert.deepEqual(commands, [['Network.enable', undefined], ['Network.getResponseBody', 'jobs']]);
  watcher.close();
  assert.equal(attached, false);
  assert.equal(debuggerClient.listenerCount('message'), 0);
});

test('同一篇招聘文章保留多个岗位，重导去重，跨来源保留原始入口', async () => {
  const db = openStore(':memory:');
  const article = { id: 'article', name: '招聘文章' };
  const second = { ...role, title: '售前工程师' };
  const third = { ...role, location: '成都' };
  const original = 'https://articles.example.org/openings';
  const model = { ask: async () => ({ jobs: [role, second, third] }) };
  await assert.rejects(parseArticle({ text: '岗位正文', url: original }, model), /确认/);
  const extracted = await parseArticle({ text: '岗位正文', url: original, allowed: true }, model);
  assert.deepEqual(db.ingest(article, 'article', extracted), { added: 3, updated: 0, rejected: 0 });
  assert.deepEqual(db.ingest(article, 'article', extracted), { added: 0, updated: 3, rejected: 0 });
  const item = db.list({ view: 'collected-all' }).items.find(job => job.location === '西安' && job.title === role.title);
  assert.equal(item.applyUrl, '');
  db.changeTracking(item.id, { status: 'saved', note: '已核对' });
  assert.equal(db.ingest(rule, 'web', [role]).updated, 1);
  assert.equal(db.detail(item.id).track.status, 'saved');
  assert.equal(db.detail(item.id).applyUrl, role.url);
  assert.deepEqual(db.detail(item.id).references.map(ref => ref.url), [original, role.url]);
  const result = db.list({ view: 'collected-all', offset: '1' }, db.activeProfile(), 1);
  assert.equal(result.count, 3);
  assert.equal(result.offset, 1);
  assert.equal(result.items.length, 1);
});

test('国内岗位薪资保留单位，经验学历年龄按原文显示，缺失金额保持空白',()=>{
  const db=openStore(':memory:');
  const source={...rule,id:'boss'};
  const profile=db.updateProfile({id:db.activeProfile().id,titles:['产品经理'],years:4,education:'bachelor',birthDate:'1994-09-01',minSalary:11000});
  db.ingest(source,'web',[
    {...role,title:'产品经理-K',salary:'11K–15K·13薪',experience:'3-5年',education:'本科',description:'年龄25-45。负责需求分析。'},
    {...role,title:'初级产品经理 - K',url:url+'/jobs/2',salary:'-K'},
  ]);
  const {items}=db.list({view:'collected-all'},profile);
  const item=items.find(job=>job.url===role.url), missing=items.find(job=>job.url.endsWith('/2'));
  assert.equal(item.title,'产品经理');
  assert.equal(item.match.salary,'11,000–15,000 元/月 · 13薪');
  assert.equal(item.match.requirements.degree,'bachelor');
  assert.equal(item.match.requirements.years,3);
  assert.equal(item.match.requirements.ageText,'年龄25-45');
  assert.match(item.match.requirements.ageHint,/符合/);
  assert.equal(missing.title,'初级产品经理');
  assert.equal(missing.match.salary,'');
  assert.equal(missing.match.requirements.ageText,'');
  const candidate=db.rankingCandidates(profile,10,true).find(job=>job.id===item.id);
  assert.equal(candidate.experience,'3-5年');
  assert.equal(candidate.education,'本科');
  assert.ok(!Object.hasOwn(candidate,'ageHint'));
});

test('永久删除与可恢复隐藏独立，岗位、跟进、历史和评分同步清理',async t=>{
  let response=0;
  const service=workbenchService({path:':memory:',defaultRules:[rule],sessions:{},notify(){},
    dialog:{showMessageBox:async()=>({response})}});
  t.after(()=>service.close());
  const {id}=await service.request('manual',{...role});
  await service.request('jobs/hidden',{id,hidden:true});
  assert.equal((await service.request('jobs?view=hidden')).count,1);
  assert.equal(await service.request('jobs/delete',{id}),false);
  assert.equal((await service.request('detail?id='+id)).track.hidden,true);
  response=1;
  assert.equal(await service.request('jobs/delete',{id}),true);
  assert.equal((await service.request('jobs?view=hidden')).count,0);
  await assert.rejects(service.request('detail?id='+id),/找不到/);
  const db=openStore(':memory:');
  db.ingest(rule,'web',[role]);
  const [job]=db.list({view:'all'}).items;
  db.changeTracking(job.id,{status:'saved',note:'记录'});
  db.putSetting('ranking:test',{items:{[job.id]:{score:90},other:{score:80}}});
  db.deleteJob(job.id);
  assert.equal(db.trackingRows().rows.length,1);
  assert.equal(db.trackingRows().events.length,1);
  assert.deepEqual(db.getSetting('ranking:test').items,{other:{score:80}});
});

test('上传简历到条件保存、网页导入、模型精排及 Excel 跟进导出',async t=>{
  const folder=mkdtempSync(join(tmpdir(),'career-resume-flow-'));
  const exportPath=join(folder,'tracking.xlsx');
  const source={...rule,detailPattern:'^/jobs/[^/]+$'};
  const results=[];
  const service=workbenchService({path:':memory:',defaultRules:[source],sessions:{},notify(event,data){
    if(event==='ai-score-updated' && data.item?.status==='done')results.push(data.item);
  },dialog:{showSaveDialog:async()=>({filePath:exportPath})},
  vault:{isAsyncEncryptionAvailable:async()=>true,encryptStringAsync:async()=>Buffer.from('fixture'),decryptStringAsync:async()=>({result:'fixture-key'})},
  modelRequest:async(_endpoint,options)=>{
    const payload=JSON.parse(JSON.parse(options.body).input);
    assert.deepEqual(payload.profile.titles,['产品经理']);
    assert.equal(payload.job.experience,'3-5年');
    assert.doesNotMatch(JSON.stringify(payload),/求职者甲|1995-04-08|private@example.org/);
    const text=JSON.stringify({score:89,highlights:['经验符合'],risks:['核对职责']});
    return Response.json({output:[{content:[{type:'output_text',text}]}]});
  }});
  t.after(async()=>{await service.close();rmSync(exportPath,{force:true});rmdirSync(folder);});
  const resume=new TextEncoder().encode('姓名：求职者甲\n出生日期：1995-04-08\n求职意向：产品经理\n期望城市：西安\n工作经验：5年\n技能：需求分析\nEmail：private@example.org');
  const parsed=await service.request('resume?filename=resume.txt',resume.buffer);
  assert.equal(parsed.personName,'求职者甲');
  const current=(await service.request('state')).profile;
  await service.request('resume/save',{id:'r-flow',name:'resume.txt',size:resume.byteLength,sourceText:parsed.text,parsed:{...parsed,titles:['产品经理'],cities:['西安'],years:5,matchBasis:'resume'}});
  await service.request('profile',{...current,...parsed,resumeSource:parsed.text,resumeIds:['r-flow'],titles:['产品经理'],cities:['西安'],years:5,matchBasis:'resume'});
  const clip=await service.request('clip/link',{id:source.id,url:role.url});
  service.saveClip({id:clip.id,rows:[{...role,index:0,title:'产品经理',salary:'11K–15K',experience:'3-5年',description:'负责需求分析。'}]});
  const config=await service.request('model/save',{provider:'deepseek',model:'deepseek-flash',key:'fixture-key'});
  const modelTarget=config.funnel.target;
  await service.request('ranking/consent',{allowed:true,modelTarget});
  await service.request('ranking/start',{modelTarget});
  await waitUntil(()=>results.length===1);
  assert.equal(results[0].score,89);
  const [job]=(await service.request('jobs?view=collected-all')).items;
  await service.request('tracking',{id:job.id,status:'applied',note:'已在原站投递'});
  assert.equal(await service.request('export',{}),true);
  assert.equal(readFileSync(exportPath).subarray(0,2).toString(),'PK');
});

test('服务商额度不足时发布条件匹配降级状态', async () => {
  const db = openStore(':memory:');
  const profile = db.updateProfile({ id: db.activeProfile().id, titles: [role.title], cities: ['西安'] });
  db.ingest(rule, 'web', [role]);
  db.putSetting('rankingConsent', true);
  const model = modelService(db, { key: 'unit-test', model: 'unit-test', connection:modelConnection({provider:'openai'}),
    request: async () => Response.json({ error: { code: 'insufficient_quota', message: 'no credit' } }, { status: 402 }) });
  const ranking = createRanking(db, model.evaluate, 'unit-test', { collectedOnly: true });
  const events = [];
  ranking.subscribe((run, id) => { if (id) events.push(run.items[id].status); });
  ranking.start(profile);
  await waitUntil(() => ranking.get(profile)?.status === 'completed');
  assert.deepEqual(events, ['local']);
  assert.equal(model.usage(), 0);
});

test('精排失败保留真实错误原因', async () => {
  const db = openStore(':memory:');
  const profile = db.updateProfile({ id: db.activeProfile().id, titles: [role.title], cities: ['西安'] });
  db.ingest(rule, 'web', [role]);
  db.putSetting('rankingConsent', true);
  const ranking = createRanking(db, async () => {
    throw Object.assign(new Error('模型 ID 不存在'), { retryable: false });
  }, 'unit-test', { collectedOnly: true });
  ranking.start(profile);
  await waitUntil(() => ranking.get(profile)?.status === 'completed');
  const item = Object.values(ranking.get(profile).items)[0];
  assert.equal(item.status, 'failed');
  assert.match(item.error, /模型 ID 不存在/);
  assert.equal(item.code, 'config');
});

test('旧版无具体原因的失败记录按待重试处理', async () => {
  const db = openStore(':memory:');
  const profile = db.updateProfile({ id: db.activeProfile().id, titles: [role.title], cities: ['西安'] });
  db.ingest(rule, 'web', [role]);
  db.putSetting('rankingConsent', true);
  const ranking = createRanking(db, async () => {
    throw Object.assign(new Error('模型 ID 不存在'), { retryable: false });
  }, 'unit-test', { collectedOnly: true });
  ranking.start(profile);
  await waitUntil(() => ranking.get(profile)?.status === 'completed');
  const id = Object.keys(ranking.get(profile).items)[0];
  const run = db.getSetting('ranking:' + profile.id);
  run.items[id] = { fingerprint: run.items[id].fingerprint, status: 'failed', error: '评估服务暂不可用' };
  db.putSetting('ranking:' + profile.id, run);
  assert.equal(ranking.get(profile).items[id].status, 'pending');
  await ranking.stop();
});


test('小程序分享链接经桌面服务核对入库，原站与系统浏览器使用核对后的投递地址', async t => {
  const route = { ...rule, mode: 'browse', parameters: { title: 'title', company: 'company', location: 'location', applyUrl: 'apply' } };
  const opened = [], external = [], events = [];
  const service = workbenchService({
    path: ':memory:', defaultRules: [route], dialog: {}, notify: event => events.push(event),
    onBrowse() {},
    sessions: { status: async () => '待原站确认', open: async (_rule, href) => {
      opened.push(href);
      const win = new Window({ show: true });
      await win.loadURL(href);
      return win;
    }},
    openExternal: async href => { external.push(href); },
  });
  t.after(() => service.close());
  const accounts = await service.request('accounts');
  assert.equal(accounts.accounts[0].mini, true);
  const href = url + '/sharing?' + new URLSearchParams({ title: role.title, company: role.company,
    location: role.location, apply: role.url });
  const draft = await service.request('mini', { id: route.id, url: href });
  const preview = await service.request('jobs?view=collected-all&offset=0');
  assert.equal(preview.count, 0);
  assert.throws(() => service.saveClip({ id: draft.id, rows: [{ index: 0, url: 'https://unrelated.example.net/' }] }));
  service.saveClip({ id: draft.id, rows: [{ ...draft.rows[0], index: 0, applyUrl: 'https://unrelated.example.net/' }] });
  const item = (await service.request('jobs?view=collected-all&offset=0')).items[0];
  await service.request('open', { id: item.id, action: 'apply' });
  await service.request('open', { id: item.id, action: 'apply', external: true });
  assert.deepEqual(opened, [role.url]);
  assert.deepEqual(external, [role.url]);
  assert.ok(events.includes('jobs-updated'));
  assert.equal((await service.request('detail?id=' + item.id)).track.status, 'opened');
});


test('网络 JSON 有效时跳过 DOM；下一页无响应时使用 DOM，关闭后无隐藏窗口和接管定时器', async t => {
  const db = openStore(':memory:');
  const configured = validateAdapter({ ...rule, network:{ url:url + '/api/openings',
    fields:{ title:'title', company:'company', url:'url' } } });
  const events = [];
  let firstReadEnded = 0, secondLoad = 0;
  const scheduler = startScheduler({ store:db, rules:() => [configured], ingest:db.ingest, interval:50,
    sessions:{ create(_source, show) {
      const win = new Window({ show });
      win.loadURL = async href => { win.url = href; if (href.endsWith('/page2')) secondLoad = Date.now(); };
      win.on('closed', () => events.push('closed'));
      return win;
    } },
    notify() {}, detect:async () => false, scroll:async () => { events.push('scroll'); },
    watch:async win => ({ read:async () => {
      if (!win.url.endsWith('/find')) return null;
      firstReadEnded = Date.now();
      return { rows:[{...role,salary:'20-25K',description:'网络返回的岗位职责',url:'/jobs/1'}], next:'/page2' };
    },
      close:() => { events.push('detach'); } }),
    read:async win => { events.push('dom'); assert.equal(win.url,url + '/page2');
      return { rows:[{ ...role,title:'实施顾问',url:'/jobs/2' }] }; },
  });
  t.after(() => scheduler.close());
  scheduler.enqueue(rule.id, db.activeProfile());
  await waitUntil(() => scheduler.list()[0].status === 'done' && events.at(-1) === 'closed');
  assert.deepEqual(events, ['scroll','detach','scroll','dom','detach','closed']);
  assert.ok(secondLoad - firstReadEnded >= 45);
  assert.deepEqual(scheduler.diagnostics(),{ taskRunning:false,windowOpen:false,handoverTimer:false });
  const result = db.list({view:'collected-all'}).items;
  assert.deepEqual(result.map(item=>item.url).sort(), [url + '/jobs/1',url + '/jobs/2']);
});

test('手动提取优先使用授权 JSON，同链接的页面字段补齐，残缺岗位可保存和编辑', async t=>{
  const source={...rule,detailPattern:'^/jobs/[^/]+$',detailPathIdentity:true,network:{url:url+'/api/openings',items:'jobs',
    fields:{url:'url',title:'title',salary:'salary',externalId:'id'}}};
  const win=new Window({show:true});
  const debuggerClient=Object.assign(new EventEmitter(),{
    isAttached:()=>Boolean(debuggerClient.attached),attach:()=>{debuggerClient.attached=true;},detach:()=>{debuggerClient.attached=false;},
    async sendCommand(name){
      if(name==='Network.getResponseBody') return {base64Encoded:true,body:Buffer.from('\uFEFF'+JSON.stringify({jobs:[
        {url:'/jobs/1?network=1',title:'原站结构化岗位',salary:'２０–３５Ｋ',id:55},
        {url:'/jobs/2',title:'\uE001\uFFFD',salary:'□□K'},
      ]})).toString('base64')};
      return {};
    },
  });
  win.webContents.debugger=debuggerClient;
  win.webContents.executeJavaScriptInIsolatedWorld=async()=>({rows:[
    {url:role.url+'?page=1',title:'页面岗位',company:'示例公司',location:'西安·雁塔区',salary:'\uE123-\uE124K',description:'负责售前方案\u0000。'},
    {url:url+'/jobs/2'},
  ]});
  const service=workbenchService({path:':memory:',defaultRules:[source],notify(){},sessions:{
    async open(_source,href,beforeLoad){
      await beforeLoad(win); await win.loadURL(href);
      debuggerClient.emit('message',{},'Network.responseReceived',{type:'XHR',requestId:'job',response:{url:source.network.url,status:200,mimeType:'application/json'}});
      debuggerClient.emit('message',{},'Network.loadingFinished',{requestId:'job',encodedDataLength:100});
      return win;
    },
  }});
  t.after(async()=>{if(!win.isDestroyed())win.destroy();await service.close();});
  await service.request('browse',{id:source.id});
  const clip=await service.request('clip/source',{id:source.id});
  assert.equal(clip.kind,'web');
  assert.equal(clip.rows.length,2);
  assert.deepEqual([clip.rows[0].title,clip.rows[0].company,clip.rows[0].location,clip.rows[0].salary,clip.rows[0].description],
    ['原站结构化岗位','示例公司','西安·雁塔区','20–35K','负责售前方案。']);
  assert.equal(clip.rows[1].salary,undefined);
  const save=review=>service.saveClip({id:review.id,rows:review.rows.map((row,index)=>({...row,index}))});
  assert.equal(save(clip).added,2);
  const before=await service.request('jobs?view=collected-all');
  assert.equal(before.count,2);
  const partial=before.items.find(row=>row.url.endsWith('/jobs/2'));
  assert.equal(partial.title,'');
  await service.request('tracking',{id:partial.id,status:'saved'});
  const changed=await service.request('jobs/details',{id:partial.id,title:'顾问\u0000',company:'核对后补录',location:'成都',salary:'□□K',description:'职位说明'});
  assert.equal(changed.title,'顾问');
  assert.equal(changed.salary.label,'');
  assert.equal(changed.track.status,'saved');
  assert.equal(save(await service.request('clip/source',{id:source.id})).duplicates,2);
  assert.equal((await service.request('detail?id='+partial.id)).company,'核对后补录');
  assert.equal((await service.request('jobs?view=collected-all')).count,2);
  win.destroy();
  assert.equal(debuggerClient.listenerCount('message'),0);
});

test('岗位写入和页断点同时提交，写入异常后同页可安全重试', async t => {
  const db = openStore(':memory:');
  let shouldFail = true;
  const scheduler = startScheduler({ store:db, rules:() => [{...rule,scroll:false}], interval:0,
    sessions:{ create(_source,show) { return new Window({ show }); } }, notify() {}, detect:async () => false,
    read:async () => ({rows:[role]}), ingest(source,kind,rows) {
      const result = db.ingest(source,kind,rows);
      if (shouldFail) throw new Error('写入失败测试');
      return result;
    },
  });
  t.after(() => scheduler.close());
  scheduler.enqueue(rule.id,db.activeProfile());
  await waitUntil(() => scheduler.list()[0].status === 'suspended');
  assert.equal(db.list({view:'all'}).count,0);
  assert.equal(db.getSetting('tasks')[0].pages,0);
  shouldFail = false;
  scheduler.resume(scheduler.list()[0].id);
  await waitUntil(() => scheduler.list()[0].status === 'done');
  assert.equal(db.getSetting('tasks')[0].added,1);
  assert.equal(db.list({view:'all'}).count,1);
});

test('招聘文章中明示的投递入口可写入对应岗位，不采纳正文未给出的地址', async () => {
  const original = 'https://articles.example.org/openings';
  const applyUrl = url + '/apply/77';
  const parsed = await parseArticle({ url:original, text:'投递入口 ' + applyUrl, allowed:true }, {
    ask:async (_name, _instructions, _input, schema) => {
      assert.ok(schema.properties.jobs.items.required.includes('applyUrl'));
      return { jobs:[{ ...role,applyUrl,contactUrl:url + '/unlisted' }] };
    },
  });
  assert.equal(parsed[0].url,original);
  assert.equal(parsed[0].applyUrl,applyUrl);
  assert.equal(parsed[0].contactUrl,'');
  const db = openStore(':memory:');
  db.ingest({ id:'article',name:'招聘文章' },'article',parsed);
  const job = db.list({view:'collected-all'}).items[0];
  assert.equal(job.applyUrl,applyUrl);
  assert.equal(job.references[0].applyUrl,applyUrl);
});

test('文章与岗位精排等模型请求共用三个并发名额', async () => {
  const db = openStore(':memory:');
  let active = 0, high = 0;
  const model = modelService(db,{ key:'fixture',model:'fixture',connection:modelConnection({provider:'openai'}),request:async (_url,options) => {
    active++; high = Math.max(high,active);
    assert.equal(JSON.parse(options.body).text.format.strict,true);
    await delay(15);
    active--;
    return Response.json({usage:{total_tokens:4},output:[{content:[{type:'output_text',text:'{}'}]}]});
  }});
  const calls = Array.from({length:8},(_,index)=>model.ask('request_'+index,'指令','测试用例',{},60));
  await Promise.all(calls);
  model.close();
  assert.equal(high,3);
  assert.equal(model.usage(),32);
});


test('授权来源从任务入库到流式精排、两种投递入口及跨重启保留结果', async t => {
  const directory = mkdtempSync(join(tmpdir(), 'career-integration-'));
  const path = join(directory,'workbench.json');
  const env = new Map(['CAREER_RADAR_AI_KEY','CAREER_RADAR_AI_MODEL','CAREER_RADAR_AI_PROVIDER'].map(key=>[key,process.env[key]]));
  Object.assign(process.env,{CAREER_RADAR_AI_KEY:'fixture',CAREER_RADAR_AI_MODEL:'fixture',CAREER_RADAR_AI_PROVIDER:'openai'});
  const opened = [], external = [], events = [];
  const service = workbenchService({ path,defaultRules:[],notify:(event,data)=>events.push({event,data}),
    dialog:{ showMessageBox:async () => ({response:1}) }, onBrowse() {},
    sessions:{
      status:async () => '待原站确认',
      get:() => ({ fetch:async () => Response.json([role]) }),
      open:async (source,href) => { opened.push({id:source.id,href}); return new Window({show:true}); },
    },
    openExternal:async href => { external.push(href); },
    modelRequest:async (_endpoint,options) => {
      const request = JSON.parse(options.body);
      assert.deepEqual(request.text.format.schema.required,['score','highlights','risks']);
      return Response.json({usage:{total_tokens:10},output:[{content:[{type:'output_text',
        text:JSON.stringify({score:82,highlights:['符合目标岗位'],risks:['核对薪资']})}]}]});
    },
  });
  let closed = false;
  t.after(async () => {
    if (!closed) await service.close();
    for (const [key,value] of env) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    rmSync(path,{force:true}); rmdirSync(directory);
  });
  const {profile} = await service.request('state');
  await service.request('resume/save',{id:'r-integration',name:'简历.txt',parsed:{titles:[role.title],cities:[role.location]}});
  await service.request('profile',{id:profile.id,titles:[role.title],cities:[role.location],resumeIds:['r-integration']});
  await service.request('adapter/install',{...rule,feed:{url:url + '/api/jobs',
    fields:{title:'title',company:'company',location:'location',url:'url'}}});
  await service.request('ranking/consent',{allowed:true});
  await service.request('task/start',{ id:rule.id });
  await waitUntil(() => events.some(item => item.event==='ai-score-updated' && item.data?.item?.score===82));
  const [job] = (await service.request('jobs?view=collected&offset=0')).items;
  const event = events.find(item => item.event==='ai-score-updated' && item.data?.id===job.id);
  assert.deepEqual(event.data.item.highlights,['符合目标岗位']);
  assert.deepEqual(event.data.item.risks,['核对薪资']);
  await service.request('open',{id:job.id,action:'apply'});
  await service.request('open',{id:job.id,action:'apply',external:true});
  await service.request('tracking',{id:job.id,status:'applied'});
  assert.deepEqual(opened,[{id:rule.id,href:role.url}]);
  assert.deepEqual(external,[role.url]);
  await service.close();
  closed = true;
  const reopened = openStore(path);
  assert.equal(reopened.detail(job.id).track.status,'applied');
  assert.equal(reopened.getSetting('ranking:' + profile.id).items[job.id].score,82);
});

test('大量岗位的看板查询只返回可见窗口所需的记录', () => {
  const db = openStore(':memory:');
  for (let page = 0; page < 4; page++) {
    const rows = Array.from({length:500},(_,index)=> {
      const id = page * 500 + index; return { ...role,title:'岗位 ' + id,url:url + '/jobs/' + id };
    });
    db.ingest(rule,'web',rows);
  }
  const first = db.list({view:'collected-all',offset:0},db.activeProfile(),24);
  const last = db.list({view:'collected-all',offset:3000},db.activeProfile(),24);
  assert.equal(first.count,2000);
  assert.equal(last.offset,1976);
  assert.equal(first.items.length,24);
  assert.equal(last.items.length,24);
  assert.ok(last.items.every(item => !first.items.some(previous => previous.id === item.id)));
});



test('取回分页数据后批量复核岗位状态，重试复核时无需再次读取职位列表', async t => {
  const db = openStore(':memory:');
  const config = validateAdapter({...rule,search:{ title:'tag' },feed:{url:url+'/api/jobs?count=2',
    minInterval:3600000,items:'jobs',nextField:'nextCursor',cursorParam:'cursor',workMode:'remote',
    fields:{externalId:'id',title:'title',company:'company',location:'location',url:'url',postedAt:'published'},
    status:{url:url+'/api/status',idsParam:'ids',items:'jobs',idField:'id',stateField:'status'} }});
  const source2 = {id:'second-source',name:'第二来源'};
  db.ingest(source2,'web',[{...role,url:'https://other.example.net/jobs/1'}]);
  db.ingest(config,'web',[{ ...role,title:'岗位二',url:url+'/jobs/2',externalId:'2' }]);
  const calls = [];
  let statusReady = false;
  const scheduler = startScheduler({store:db,rules:()=>[config],ingest:db.ingest,notify(){},interval:0,
    sessions:{get:()=>({fetch:async (href,options)=>{
      calls.push(href);
      assert.equal(options.credentials,'omit');
      const request = new URL(href);
      if (request.pathname==='/api/status') {
        assert.equal(request.searchParams.get('ids'),'1,2,3');
        const jobs = [{id:1,status:'closed'}];
        if (statusReady) jobs.push({id:2,status:'closed'},{id:3,status:'unknown'});
        return Response.json({jobs});
      }
      assert.equal(request.searchParams.get('tag'),role.title);
      if (request.searchParams.has('cursor')) {
        assert.equal(request.searchParams.get('cursor'),'page+2=/');
        return Response.json({jobs:[{...role,id:3,title:'岗位三',url:url+'/jobs/3'}],nextCursor:null});
      }
      return Response.json({jobs:[
        {...role,id:1,published:'2026-11-26T00:00:00Z'},
        {...role,id:2,title:'岗位二',url:url+'/jobs/2'},
      ],nextCursor:'page+2=/'});
    }})}});
  t.after(()=>scheduler.close());
  const profile = db.updateProfile({id:db.activeProfile().id,titles:[role.title]});
  scheduler.enqueue(config.id,profile);
  await waitUntil(()=>scheduler.list()[0]?.status==='suspended' && !scheduler.diagnostics().taskRunning);
  const pending=scheduler.list()[0];
  assert.equal(pending.phase,'availability');
  assert.equal(pending.pages,2);
  assert.equal(db.list({view:'all'}).count,2);
  assert.deepEqual(new Set(db.sourceOpenIds(config.id)),new Set(['1','2','3']));
  const job2=db.list({view:'all'}).items.find(item=>item.title==='岗位二');
  db.changeTracking(job2.id,{status:'saved',note:'保留记录'});
  statusReady=true;
  scheduler.resume(pending.id);
  await waitUntil(()=>scheduler.list()[0]?.status==='done');
  const live=db.list({view:'all'}).items;
  assert.equal(live.length,1);
  assert.equal(live[0].url,'https://other.example.net/jobs/1');
  assert.equal(db.detail(job2.id).track.note,'保留记录');
  assert.ok(db.detail(job2.id).closedAt);
  assert.ok(db.sourceOpenIds(config.id).includes('3'));
  assert.ok(!db.sourceOpenIds(config.id).includes('2'));
  assert.equal(calls.filter(href=>href.includes('/api/jobs')).length,2);
  assert.equal(calls.filter(href=>href.includes('/api/status')).length,2);
  assert.equal(scheduler.available(config),false);
  assert.throws(()=>scheduler.enqueue(config.id,profile),/等待/);
});


test('公开 JSON 的原始薪资范围、币种和周期参与硬条件过滤', () => {
  const db = openStore(':memory:');
  const profile = db.updateProfile({id:db.activeProfile().id,matchBasis:'manual',titles:[role.title],minSalary:100000,currency:'USD',period:'year'});
  db.ingest(rule,'web',[{...role,salaryMin:65000,salaryMax:90000,salaryCurrency:'USD',salaryPeriod:'yearly'}]);
  const job = db.list({view:'collected-all'}).items[0];
  assert.deepEqual(job.salary,{currency:'USD',period:'year',min:65000,max:90000,label:'USD 65000–90000 / 年'});
  assert.equal(db.rankingCandidates(profile,5,true).length,0);
});

test('来源预设必须明确确认；模型配置只落盘系统密文，重新启动可还原并实走探针协议',async t=>{
  const temporary=mkdtempSync(join(tmpdir(),'career-local-model-'));
  const path=join(temporary,'store.json');
  const secret='fixture-private-key';
  let approve=false, probes=0;
  const vault={
    async isAsyncEncryptionAvailable(){return true;},
    async encryptStringAsync(value){assert.equal(value,secret);return Buffer.from('encrypted-fixture');},
    async decryptStringAsync(value){assert.equal(value.toString(),'encrypted-fixture');return {result:secret};},
  };
  const settings={path,vault,defaultRules:[],presetRules:[rule],sessions:{status:async()=>''},
    dialog:{showMessageBox:async()=>({response:approve?1:0})},notify(){},
    modelRequest:async (_url,options)=>{
      probes++;
      assert.equal(options.headers.Authorization,'Bearer '+secret);
      const payload=JSON.parse(options.body);
      assert.equal(payload.model,'fixture-model');
      assert.equal(payload.text.format.strict,true);
      assert.equal(payload.input,'连接测试');
      assert.equal(payload.max_output_tokens,120);
      return Response.json({usage:{total_tokens:11},output:[{content:[{type:'output_text',
        text:JSON.stringify({score:80,highlights:['符合'],risks:[]})}]}]});
    }};
  let service=workbenchService(settings);
  t.after(async()=>{await service.close();rmSync(path,{force:true});rmdirSync(temporary);});
  assert.equal((await service.request('state')).sourcePresets.length,1);
  await assert.rejects(service.request('adapter/preset',{id:rule.id}),/取消/);
  assert.equal((await service.request('accounts')).accounts.length,0);
  approve=true;
  await service.request('adapter/preset',{id:rule.id});
  assert.equal((await service.request('state')).sourcePresets.length,0);
  assert.equal((await service.request('accounts')).accounts[0].mode,'authorized');

  const saved=await service.request('model/save',{provider:'openai',key:secret,model:'fixture-model'});
  assert.equal(saved.funnel.configured,true);
  assert.ok(!JSON.stringify(saved).includes(secret));
  assert.ok(!readFileSync(path,'utf8').includes(secret));
  assert.equal(openStore(path).getSetting('modelCredentials').sealed,Buffer.from('encrypted-fixture').toString('base64'));
  assert.equal((await service.request('model/test',{})).ok,true);
  assert.equal(probes,1);
  const lastProbe=(await service.request('model/config')).lastProbe;
  assert.equal(lastProbe.model,'fixture-model');
  assert.ok(lastProbe.checkedAt);
  await service.close();
  service=workbenchService(settings);
  await service.initializeModel();
  const loaded=await service.request('model/config');
  assert.deepEqual([loaded.name,loaded.source,loaded.provider,loaded.configured,loaded.canSave,loaded.lastProbe],
    ['fixture-model','local','OpenAI',true,true,lastProbe]);
  await service.request('model/clear',{});
  assert.equal(openStore(path).getSetting('modelCredentials'),null);
});

test('内置多渠道入口在首次运行即可核对、保存真实格式的文章与分享链接', async t=>{
  const service=workbenchService({path:':memory:',defaultRules:contentChannels,notify(){},
    sessions:{status:async()=> '待原站确认'},
    vault:{isAsyncEncryptionAvailable:async()=>true,encryptStringAsync:async()=>Buffer.from('sealed'),
      decryptStringAsync:async()=>({result:'fixture-key'})},
    modelRequest:async (_url,options)=>{
      assert.equal(JSON.parse(options.body).text.format.name,'article_jobs');
      return Response.json({output:[{content:[{type:'output_text',text:JSON.stringify({jobs:[
        {title:'技术支持',company:'测试企业',location:'西安',salary:'',description:'',externalId:'1',applyUrl:'https://jobs.example.org/apply/1',contactUrl:''},
        {title:'交付顾问',company:'测试企业',location:'西安',salary:'',description:'',externalId:'2',applyUrl:'',contactUrl:''},
      ]})}]}]});
    }});
  t.after(()=>service.close());
  await service.request('model/save',{provider:'openai',key:'fixture-key',model:'fixture-model'});
  const {accounts}=await service.request('accounts');
  const source=accounts.find(item=>item.article && item.importOnly);
  const share=accounts.find(item=>item.mini && item.importOnly);
  const href=new URL('/s/sample',source.url).href;
  await assert.rejects(service.request('article',{id:source.id,url:href,text:'岗位'}),/确认/);
  const article=await service.request('article',{id:source.id,url:href,text:'投递 https://jobs.example.org/apply/1',allowed:true});
  assert.equal(article.rows.length,2);
  assert.equal(article.rows[0].applyUrl,'https://jobs.example.org/apply/1');
  assert.equal(service.saveClip({id:article.id,rows:article.rows.map((row,index)=>({...row,index}))}).added,2);
  const shareUrl=new URL('/ticket',share.url);
  shareUrl.searchParams.set('title','运营专员');
  shareUrl.searchParams.set('company','测试企业');
  const linked=await service.request('mini',{id:share.id,url:shareUrl.href});
  assert.equal(linked.rows[0].title,'运营专员');
  assert.equal(linked.rows[0].url,shareUrl.href);
  assert.equal(service.saveClip({id:linked.id,rows:[{...linked.rows[0],index:0}]}).added,1);
  assert.equal((await service.request('jobs?view=collected-all')).count,3);
});

test('智能接入支持无协议搜索网址反向识别参数与仅浏览模式，规则导入支持网址转换、AI 代码块与导出移除闭环', async t=>{
  const exportDir = mkdtempSync(join(tmpdir(), 'career-adapter-export-'));
  const exportedFile = join(exportDir, 'exported-rule.json');
  const service = workbenchService({
    path: ':memory:',
    defaultRules: [rule],
    sessions: { status: async () => '' },
    dialog: { showSaveDialog: async () => ({ canceled: false, filePath: exportedFile }) },
    notify() {},
  });
  t.after(async () => {
    await service.close();
    rmSync(exportDir, { recursive: true, force: true });
  });

  const smartSearch = await service.request('adapter/smart', {
    url: 'careers.company-demo.cn/jobs/search?keyword=前端&city=上海',
    name: '示例企业社招',
  });
  assert.equal(smartSearch.mode, 'authorized');
  assert.equal(smartSearch.url, 'https://careers.company-demo.cn/jobs/search?keyword=%E5%89%8D%E7%AB%AF&city=%E4%B8%8A%E6%B5%B7');
  assert.deepEqual(smartSearch.search, { url: 'https://careers.company-demo.cn/jobs/search', title: 'keyword', city: 'city' });
  assert.doesNotMatch(smartSearch.dom.card, /data-opening/);

  const browseOnly = await service.request('adapter/smart', {
    url: 'talent.industry-demo.cn/positions',
    mode: 'browse',
  });
  assert.equal(browseOnly.mode, 'browse');
  assert.equal(browseOnly.permissionUrl, undefined);

  const urlPreview = await service.request('adapter/preview', { text: 'careers.company-demo.cn/openings' });
  assert.equal(urlPreview.autoGeneratedFromUrl, true);
  assert.equal(urlPreview.items[0].valid, true);

  const templateBlocked = await service.request('adapter/preview', {
    text: JSON.stringify({ name: '模板测试', url: 'https://jobs.example.org/', domains: ['jobs.example.org'] }),
  });
  assert.equal(templateBlocked.items[0].valid, false);
  assert.match(templateBlocked.items[0].error, /example\.org/);

  const aiWrapped = '以下是为您生成的规则：\n```json\n{"名称":"西北装备人才网","模式":"authorized","网址":"https://hr.nw-equip.cn/jobs"}\n```';
  const aiPreview = await service.request('adapter/preview', { text: aiWrapped });
  assert.equal(aiPreview.items.length, 1);
  assert.equal(aiPreview.items[0].valid, true);
  assert.equal(aiPreview.items[0].rule.name, '西北装备人才网');

  await service.request('adapter/install', { ...aiPreview.items[0].rule, confirmed: true });
  const customList = await service.request('adapter/custom-list', {});
  assert.equal(customList.length, 1);
  assert.equal(customList[0].id, aiPreview.items[0].rule.id);

  assert.equal(await service.request('adapter/export', { id: customList[0].id }), true);
  const savedJson = JSON.parse(readFileSync(exportedFile, 'utf8'));
  assert.equal(savedJson.name, '西北装备人才网');

  await assert.rejects(service.request('adapter/remove', { id: rule.id }), /内置来源不支持移除/);
  assert.equal(await service.request('adapter/remove', { id: customList[0].id }), true);
  assert.equal((await service.request('adapter/custom-list', {})).length, 0);
});
