import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { app, BrowserWindow, session } from 'electron';
import { createSessions } from '../desktop/sessions.mjs';
import { extractPage, jobDetailUrl, normalizedPageRows, validateAdapter, watchPageJson } from '../lib/adapter.mjs';
import { startScheduler } from '../lib/scheduler.mjs';
import { openStore } from '../lib/store.mjs';
import { prepareSqlite } from '../lib/sqlite-data.mjs';
import domesticSources from '../config/platforms.json' with {type:'json'};

const directory = process.env.CAREER_DESKTOP_QA_PATH;
const phase = process.argv.includes('--verify-workbench') ? 'workbench' : process.argv.includes('--verify-domestic-sites') ? 'domestic-sites' :
  process.argv.includes('--verify-restart') ? 'restart' : 'browser';
if (!directory) throw new Error('此入口由桌面自测启动器在隔离目录中运行。');
app.setPath('userData',join(directory,'electron'));
// The harness has no workbench window between individual checks.
app.on('window-all-closed',()=>{});
const report = join(directory,phase + '.json');
const publicSamples = {
  lagou:'https://xiaoyuan.lagou.com/',
  '51job':'https://xingzheng.51job.com/shaanxisheng/',
  zhaopin:'https://www.zhaopin.com/jobdetail/CC548968620J40918084708.htm',
};

const origin = 'https://jobs.example.org';
const url = part => origin + part;
const rule = validateAdapter({ id:'native-qa-a',name:'桌面自测来源',mode:'authorized',url:origin,
  domains:['jobs.example.org'],permissionUrl:url('/permission'),startUrl:url('/openings'),
  loginCookie:'qa_session',maxPages:2,
  network:{url:url('/api/positions'),items:'jobs',nextField:'next',
    fields:{ title:'title',company:'company',location:'location',url:'url' }},
  dom:{card:'article, a.fixture-card',link:'a',title:'h1',company:'h2',location:'p',next:'a[rel=next]'} });
const other = {...rule,id:'native-qa-b'};
const metrics = () => app.getAppMetrics().map(({type,memory}) => ({type,workingSetSize:memory?.workingSetSize}));
const flat = xml => new Response(xml,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store'}});
const observations = { endpointRequests:0,observerReady:0,jsonPages:0,events:[] };
const jobCard = (title,id) => '<main><article><h1>' + title + '</h1><h2>测试企业</h2><p>西安</p><a href="/jobs/' + id + '">职位详情</a></article></main>';
async function watchFixture(win, mapping, signal) {
  const client = win.webContents.debugger;
  const trace = (_event,method,data) => {
    const path = URL.parse(data?.response?.url || data?.request?.url)?.pathname;
    if (path === '/api/positions' && observations.events.length<24) observations.events.push({method,type:data.type,mime:data.response?.mimeType});
  };
  client.on('message',trace);
  const watcher = await watchPageJson(win,mapping,signal);
  if (!watcher) {client.removeListener('message',trace);return null;}
  observations.observerReady++;
  return {
    ...watcher,
    async read(waitMs) {
      const snapshot = await watcher.read(waitMs);
      if (snapshot?.rows.length) observations.jsonPages++;
      return snapshot;
    },
    close() {client.removeListener('message',trace);watcher.close();},
  };
}

async function until(predicate,label,timeout=12000) {
  const limit = Date.now() + timeout;
  while (!predicate()) {
    if (Date.now() >= limit) throw new Error('等待超时 · ' + label);
    await delay(30);
  }
}

async function inspectPublicPage(win,source,href) {
  const timeout=new AbortController();
  try {
    const loaded=await Promise.race([win.loadURL(href).then(()=>true),delay(8500,false,{signal:timeout.signal})]);
    if(!loaded)return {status:'访问超时',rows:[]};
    await delay(800);
    const result=await extractPage(win,source);
    if(result.verification)return {status:'原站验证',rows:[]};
    const rows=normalizedPageRows(source,win.webContents.getURL(),result.rows);
    return {status:rows.length?'已提取公开岗位':'页面可打开，未检出岗位',rows};
  } catch(error){return {status:'访问或提取失败',error:error.code||error.message,rows:[]};}
  finally{timeout.abort();}
}

async function run() {
  const sessions = createSessions({session,BrowserWindow,notify(){}});
  const openDatabase=await prepareSqlite();
  const store = openStore(join(directory,'career-store.sqlite'),openDatabase);
  const availability = target => sessions.get(target).cookies.get({url:origin,name:'qa_session'});
  let scheduler;
  try {
    if (phase === 'domestic-sites') {
      const sites=[];
      for(let start=0;start<domesticSources.length;start+=2) {
        sites.push(...await Promise.all(domesticSources.slice(start,start+2).map(async raw=>{
          const source=validateAdapter(raw), win=sessions.create(source,false);
          try {
            let entry=source.url;
            let result=await inspectPublicPage(win,source,entry);
            if(result.status==='页面可打开，未检出岗位' && publicSamples[source.id]) {
              entry=publicSamples[source.id];
              result=await inspectPublicPage(win,source,entry);
            }
            const {status,rows,error}=result;
            const link=rows.map(row=>jobDetailUrl(source,row.url)).find(Boolean);
            const entryType=jobDetailUrl(source,entry)?'detail':'list';
            const detail=entryType==='detail'?result:link ? await inspectPublicPage(win,source,link) : null;
            const fixture=openStore(':memory:');
            fixture.ingest(source,'web',[...(detail?.rows||[]),...rows].slice(0,500).map(row=>({...row,allowIncomplete:true})));
            const saved=fixture.list({view:'collected-all'}).count;
            fixture.close();
            const fields=Object.fromEntries(['title','company','location','salary','experience','education','description']
              .map(field=>[field,rows.filter(row=>row[field]).length]));
            return {name:source.name,entry,entryType,status,error,rows:rows.length,fields,saved,detail:detail?.status||'无可验证详情',
              detailDescription:Boolean(detail?.rows.some(row=>jobDetailUrl(source,row.url)===link && row.description))};
          } catch(error){return {name:source.name,status:'访问或提取失败',error:error.code||error.message};}
          finally{if(!win.isDestroyed())win.destroy();}
        })));
      }
      return {phase,sites,ok:sites.every(site=>site.saved>0&&site.detailDescription),message:'公开入口逐站结果详见 sites，登录态职位需使用本人会话验证。'};
    }
    if (phase === 'restart') {
      assert.equal((await availability(rule))[0]?.value,'fixture-a');
      assert.equal((await availability(other))[0]?.value,'fixture-b');
      assert.equal(store.list({view:'all'}).count,2);
      return {phase,isolatedCookies:true,jobCount:2};
    }
    await sessions.get(rule).cookies.set({url:origin,name:'qa_session',value:'fixture-a',expirationDate:Date.now()/1000+3600});
    assert.equal((await availability(other)).length,0);
    await sessions.get(other).cookies.set({url:origin,name:'qa_session',value:'fixture-b',expirationDate:Date.now()/1000+3600});
    assert.equal((await availability(rule))[0]?.value,'fixture-a');

    let needsReview = true;
    const partition = sessions.get(rule);
    partition.protocol.handle('https', request => {
      const route = new URL(request.url);
      if (route.origin !== origin) return new Response(null,{status:404});
      if (route.pathname === '/api/positions') {
        observations.endpointRequests++;
        return Response.json({jobs:[{title:'结构化岗位',company:'测试企业',location:'西安',url:url('/jobs/1')}],next:url('/openings-2')},
          {headers:{'cache-control':'no-store'}});
      }
      if (route.pathname === '/openings') return flat('<!doctype html><meta charset="utf-8"><title>岗位列表</title>' +
        jobCard('第一页网页岗位',1) + '<a rel="next" href="/openings-2">下一页</a>' +
        '<script>const q=new XMLHttpRequest();q.open("GET","/api/positions");q.onload=()=>{JSON.parse(q.responseText)};q.send()</script>');
      if (route.pathname === '/openings-2' && needsReview) return flat('<title>请完成验证</title>');
      if (route.pathname === '/openings-2') {
        return flat('<title>岗位列表</title><a class="fixture-card" href="/jobs/2"><h1>页面岗位</h1><h2>测试企业</h2><p>西安</p></a>');
      }
      return new Response(null,{status:404});
    });

    const handovers = [];
    const windowsBefore = BrowserWindow.getAllWindows().length;
    const baseline = metrics();
    scheduler = startScheduler({store,sessions,rules:()=>[rule],ingest:store.ingest,notify(){},interval:0,watch:watchFixture,
      handoverMs:160,onHandover(_task,win){handovers.push(win.isAlwaysOnTop() && win.isVisible());} });
    scheduler.enqueue(rule.id,store.activeProfile());
    await until(()=>['suspended','done'].includes(scheduler.list()[0]?.status) && !scheduler.diagnostics().taskRunning,'验证超时和窗口销毁');
    const suspended = scheduler.list()[0];
    assert.equal(suspended.status,'suspended',suspended.message || '未进入人工验证页');
    assert.deepEqual(handovers,[true],suspended.message);
    assert.equal(suspended.pages,1);
    assert.equal(sessions.openWindowCount(),0);
    assert.equal(scheduler.diagnostics().handoverTimer,false);
    needsReview = false;
    scheduler.resume(suspended.id);
    await until(()=>scheduler.list()[0]?.status==='done' && !scheduler.diagnostics().taskRunning,'恢复第二页');

    for (let iteration = 0; iteration < 3; iteration++) {
      scheduler.enqueue(rule.id,store.activeProfile());
      await until(()=>!scheduler.list().some(item=>item.status!=='done') && !scheduler.diagnostics().taskRunning,'重复同步第 '+(iteration+1)+' 轮');
      assert.equal(BrowserWindow.getAllWindows().length,windowsBefore);
      assert.equal(sessions.openWindowCount(),0);
    }
    const titles = store.list({view:'all'}).items.map(item=>item.title).sort();
    assert.equal(titles.length,2);
    assert.ok(titles.includes('页面岗位'));
    const jsonAndDom=titles.includes('结构化岗位') && observations.jsonPages>0;
    await delay(500);
    return {phase,ok:jsonAndDom,lifecycle:true,isolatedCookies:true,jsonAndDom,observations,
      message:jsonAndDom?'':'窗口恢复和 DOM 已通过，CDP 未捕获到隔离测试接口的 JSON。',
      handovers:handovers.length,repeatedRuns:3,jobCount:titles.length,
      windowsBefore,windowsAfter:BrowserWindow.getAllWindows().length,baseline,after:metrics(),...scheduler.diagnostics()};
  } finally {
    await scheduler?.close();
    await sessions.close();
    store.close();
  }
}
if (phase==='workbench') await import('./workbench.mjs');
else void app.whenReady().then(run).then(result=>{
  writeFileSync(report,JSON.stringify({ok:true,...result}));
  app.quit();
}).catch(error=>{
  writeFileSync(report,JSON.stringify({ok:false,phase,message:error.message,observations}));
  console.error(error.message);
  app.exit(1);
});

