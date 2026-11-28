import { extname } from 'node:path';
import { writeFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { createHash, randomUUID } from 'node:crypto';
import { openStore, zone } from '../lib/store.mjs';
import { portals } from '../lib/sources.mjs';
import { extractResume, requireResume } from '../lib/resume.mjs';
import { extractImageResume, resumeImageExtension } from '../lib/resume-ocr.mjs';
import { createRanking } from '../lib/ranking.mjs';
import { matchingTitles } from '../lib/match.mjs';
import { summarizeProfile } from '../lib/profile-summary.mjs';
import { modelService, probeModel } from '../lib/model-service.mjs';
import { legacyModelProvider, modelConnection, modelPresets, modelProtocols } from '../lib/model-config.mjs';
import { listModels } from '../lib/model-catalog.mjs';
import { createModelSettings, maskedModelKey, modelLookupKey, sameModelDestination } from './model-settings.mjs';
import { parseArticle } from '../lib/article.mjs';
import { startScheduler } from '../lib/scheduler.mjs';
import { createSchedules } from '../lib/schedules.mjs';
import { validateAdapter, completePageRows, detectVerification, extractPage, jobDetailUrl, mergePageRows, miniature, normalizedPageRows, pageJobKey, permitted, watchPageJson } from '../lib/adapter.mjs';
import { xlsx } from '../lib/xlsx.mjs';
import { webUrl } from '../lib/text.mjs';
import adapterTemplate from '../config/adapter.template.json' with {type:'json'};

export function workbenchService({ path, openDatabase, sessions, dialog, notify, openExternal, defaultRules, presetRules = [], onBrowse, onHandover, modelRequest, vault }) {
  const store=openStore(path,openDatabase);
  const custom=()=>store.getSetting('adapters',[]).filter(rule=>rule.id!=='apac-remote-feed');
  const reload=()=>portals.splice(0,portals.length,...[...defaultRules,...custom()].map(validateAdapter));
  reload();
  const ruleFor=id=>{ const rule=portals.find(r=>r.id===id); if(!rule) throw new Error('请选择来源。'); return rule; };
  const modelSettings=createModelSettings(store,vault);
  let ai,ranking,rankOff,modelConfig,modelChange;
  let rankingRevision=0;
  const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
  const consentKey=()=>modelConfig.consentKey;
  function configureModel({key,model,source,connection,issue}) {
    const destination=connection?.id==='custom'?`custom:${hash(connection.endpoint)}`:connection?.id;
    const target=connection?hash([destination,model,connection.api,connection.outputFormat,connection.tokenLimit]):'';
    const provider=connection?.name||'';
    const recipient=connection?.id==='custom' && provider!==new URL(connection.endpoint).host
      ? `${provider}（${new URL(connection.endpoint).host}）` : provider;
    modelConfig={name:model||'',source,provider,recipient,connection,target,hasSavedKey:source==='local'&&Boolean(key),keyHint:source==='local'?maskedModelKey(key):'',issue,
      consentKey:`rankingConsent:experience:${destination||'none'}`};
    ai=modelService(store,{key,model,connection:source==='unavailable'?null:connection,
      cap:Number(process.env.CAREER_RADAR_DAILY_TOKENS ?? 60000),request:modelRequest});
    const rankingModel=connection?.api==='responses' && destination===legacyModelProvider(model)?model:target;
    ranking=createRanking(store,ai.evaluate,rankingModel,{collectedOnly:true,consentKey:consentKey()});
    rankOff=ranking.subscribe((run,id)=>{
      if(run.profileId!==store.activeProfile().id) return;
      const revision=++rankingRevision;
      notify('ai-score-updated',id?{id,profileId:run.profileId,item:run.items[id],revision}:{run,revision});
    });
  }
  configureModel(modelSettings.defaults);
  function assertModelTarget(target) {
    if (modelChange || target!==undefined && target!==modelConfig.target) throw new Error('模型配置已变更，请重新打开此操作并确认。');
  }
  function changeModel(write) {
    if(modelChange)throw new Error('正在更新模型配置，请稍候。');
    modelChange=(async()=>{
      await write();
      const config=await modelSettings.load();
      rankOff();ai.close();await ranking.stop();
      configureModel(config);
      notify('ai-score-updated',{run:ranking.get(store.activeProfile()),revision:++rankingRevision});
      return state();
    })().finally(()=>{modelChange=null;});
    return modelChange;
  }
  const scheduleRanking=profile=>{if(!modelChange)ranking.schedule(profile);};
  const onIngest=(result,task)=>{
    if(result.added || result.updated){scheduleRanking((task?.profileId && store.getProfile(task.profileId)) || store.activeProfile());notify('jobs-updated');}
  };
  const ingest=(rule,kind,rows)=>{
    const result=store.ingest(rule,kind,rows);
    onIngest(result);
    return result;
  };
  let schedules;
  const taskChanged=()=>{
    try { if (schedules) schedules.progress(scheduler.list()); }
    catch(error) { notify('career:notice','暂时无法更新运行记录。'+error.message); }
    notify('tasks-updated');
  };
  const scheduler=startScheduler({store,sessions,rules:()=>portals,ingest:store.ingest,onIngest,notify:taskChanged,
    onHandover(task,win) {
      notify('task-attention',task);
      onHandover?.(win,() => scheduler.resume(task.id));
    },
  });
  const openedSources=new Map(), openingSources=new Map();
  const loginKey=id=>'sourceLogin:'+id;
  const supportsLogin=rule=>!rule.importOnly && (!rule.feed || Boolean(rule.loginUrl || rule.loginCookie || rule.loginSuccessPath));
  const accounts=async counts=>Promise.all(portals.map(async rule=>{
    const {id,name,url,domains,mode}=rule;
    const canLogin=supportsLogin(rule);
    const raw=canLogin?await sessions.status(rule).catch(()=> '暂时无法读取登录状态'):'';
    const confirmedAt=store.getSetting(loginKey(id))?.at;
    const automatic=raw==='已检测到登录凭据' || raw==='本次登录已确认';
    const state=automatic?raw:confirmedAt && !rule.loginCookie?'登录已手动确认':raw;
    return {id,name,url,domains,mode,state,confirmedAt:confirmedAt||null,canLogin,authenticated:automatic || Boolean(confirmedAt && !rule.loginCookie),
      windowOpen:openedSources.has(id),loginPending:openedSources.get(id)?.loginPending===true,
      canPasteLink:!rule.importOnly&&Boolean(rule.detailPattern),jobCount:counts[id]||0,
      article:rule.article===true,mini:Boolean(rule.parameters),importOnly:rule.importOnly===true,custom:!defaultRules.some(item=>item.id===id),
      permissionUrl:mode==='authorized'?rule.permissionUrl:''};
  }));
  const syncSources=()=>portals.filter(rule=>rule.mode==='authorized').map(({id,name})=>({id,name,ready:true}));
  const collection=()=>{
    const tasks=scheduler.list();
    const finished=tasks.filter(t=>t.status==='done'&&t.finishedAt).sort((a,b)=>b.finishedAt.localeCompare(a.finishedAt))[0];
    return {sources:syncSources(),
      active:tasks.some(t=>['queued','running'].includes(t.status)),last:finished || null};
  };
  schedules=createSchedules({store,scheduler,sources:syncSources,notify:()=>notify('tasks-updated')});
  schedules.progress(scheduler.list());
  const state=()=>({workflowVersion:3,profiles:store.getProfiles(),profile:store.activeProfile(),zone,sources:store.getSources(),
    lastSync:null,syncHistory:[],refreshing:false,lastBrowse:store.getSetting('browse:last',''),
    portals:portals.filter(rule=>!rule.importOnly).map(({id,name,url})=>({id,name,url})),
    sourceNames:Object.fromEntries(portals.map(({id,name})=>[id,name])),
    recommended:[],employers:store.getSetting('targetEmployers',[]),syncProgress:null,browserCapture:false,
    jobImport:{titles:matchingTitles(store.activeProfile())},funnel:{configured:ranking.configured,provider:modelConfig.provider,
      model:modelConfig.name,recipient:modelConfig.recipient,target:modelConfig.target,consent:ranking.configured&&store.getSetting(consentKey(),false),
      usage:ai.usage(),cap:ai.limit},
    sourcePresets:presetRules.filter(preset=>!portals.some(rule=>rule.id===preset.id && rule.mode==='authorized'))
      .map(({id,name})=>({id,name})),collection:collection(),websiteSearch:{domestic:true,configured:false,queries:[]}});
  let current;
  const drafts=new Map();
  async function confirmLogin(id) {
    const rule=ruleFor(id);
    const entry=openedSources.get(id);
    if(!supportsLogin(rule)||!entry || entry.win.isDestroyed() || !permitted(rule,entry.win.webContents.getURL())) {
      throw new Error('请先在工作台打开该来源，并在原站确认登录后再继续。');
    }
    if(rule.loginCookie && await sessions.status(rule)!=='已检测到登录凭据') throw new Error('原站登录凭据尚未生效。请先在原站完成登录。');
    await sessions.flush(rule);
    const at=new Date().toISOString();
    store.putSetting(loginKey(id),{at});
    entry.loginPending=false;
    notify('account-updated',{id,confirmed:true});
    return {id,at};
  }
  async function browse(id,url,{login=false}={}) {
    const rule=ruleFor(id);
    const initial=login?(rule.loginUrl||rule.url):(url||rule.url);
    if(rule.importOnly || login&&!supportsLogin(rule) || !permitted(rule,initial)) throw new Error('该来源没有可打开的原站窗口。');
    let entry=openedSources.get(id);
    let justOpened;
    if(!entry) {
      if(!openingSources.has(id)) {
        openingSources.set(id,(async()=>{
          let watcher;
          const track=(window)=>{ if(!watcher)return;
            window.webContents.on('did-start-navigation',(event,_url,inPlace,mainFrame)=>{
              if((event.isMainFrame??mainFrame)!==false && !(event.isSameDocument??inPlace)) watcher.reset();
            });
            window.once('closed',()=>watcher.close());
          };
          const win=await sessions.open(rule,initial, rule.network && rule.mode==='authorized' ? async window=>{
            watcher=await watchPageJson(window,rule.network); track(window);
          } : rule.mode==='browse' ? async window=>{
            watcher=await watchPageJson(window,null); track(window);
          } : undefined);
          const opened={rule,win,watcher,initial,loginPending:login};
          openedSources.set(id,opened);
          win.on('focus',()=>{current=opened;});
          win.once('closed',()=>{
            if(openedSources.get(id)===opened)openedSources.delete(id);
            if(current===opened)current=[...openedSources.values()].at(-1);
            notify('account-updated',{id});
          });
          onBrowse?.(win,{capture:async()=>notify('career:clip',await capture(id)),
            confirmLogin:supportsLogin(rule)?()=>confirmLogin(id):null});
          notify('account-updated',{id});
          return opened;
        })().finally(()=>openingSources.delete(id)));
      }
      entry=await openingSources.get(id);
      justOpened=entry.initial;
    }
    if(justOpened!==initial && (url || login && rule.loginUrl)) {
      if(entry.win.webContents.getURL()!==initial) await entry.win.loadURL(initial);
    }
    if(login && !entry.loginPending) {
      entry.loginPending=true;
      notify('account-updated',{id});
    }
    current=entry;
    store.putSetting('browse:last', id);
    if(entry.win.isMinimized?.())entry.win.restore();
    entry.win.show();entry.win.focus();
  }
  function review(rule,kind,rows,warning='') {
    const accepted=rows.filter(r=>permitted(rule,r.url)).slice(0,50).map(row=>({
      ...row,applyUrl:kind==='article'?webUrl(row.applyUrl):permitted(rule,row.applyUrl),
      contactUrl:kind==='article'?webUrl(row.contactUrl):permitted(rule,row.contactUrl),
    }));
    if(!accepted.length) throw new Error('请在原站打开一条具体职位再提取。也可回到「来源与账号」粘贴职位详情链接。');
    const now=Date.now();
    for (const [id,entry] of drafts) if (entry.expires<=now) drafts.delete(id);
    if (drafts.size>=20) drafts.delete(drafts.keys().next().value);
    const draft={id:randomUUID(),source:rule.name,rule,kind,rows:accepted,expires:now+1800000};
    drafts.set(draft.id,draft);
    return {id:draft.id,source:rule.name,sourceId:rule.id,kind,rows:accepted,warning};
  }
  function detailLink(rule,value) {
    const href=jobDetailUrl(rule,value);
    if(!href || rule.importOnly)throw new Error('请粘贴该来源的具体岗位详情 HTTPS 链接。');
    return href;
  }
  function reviewLink(rule,value,{opened=false}={}) {
    const href=detailLink(rule,value);
    return review(rule,'web',[{url:href,pendingVerification:!opened}],'已带入原站链接，请按原页填写岗位名称、公司及地点。');
  }
  async function capture(id) {
    const entry=id?openedSources.get(id):current;
    if(!entry || entry.win.isDestroyed()) throw new Error('请先在来源卡片打开原站，进入岗位页面后再提取。');
    const {rule,win,watcher}=entry;
    const href=win.webContents.getURL();
    if(!permitted(rule,href)) throw new Error('请打开来源范围内的岗位页面。');
    const detail=jobDetailUrl(rule,href);
    const sameDetail=row=>!detail || pageJobKey(rule,row.url)===pageJobKey(rule,detail);
    const json=await watcher?.read(400);
    const network=normalizedPageRows(rule,href,json?.pageUrl && json.pageUrl!==href?[]:json?.rows).filter(sameDetail);
    let snapshot=completePageRows(network)?{verification:await detectVerification(win,rule),rows:[]}:await extractPage(win,rule);
    // 客户端渲染的站点在 load 事件后内容可能尚未挂载：空结果时等待重试，对任何慢渲染站点通用。
    for (let attempt=0; !network.length && !snapshot.rows?.length && attempt<2 && !win.isDestroyed() && win.webContents.getURL()===href; attempt++) {
      await delay(1500, undefined, { signal: AbortSignal.timeout(4000) });
      snapshot=await extractPage(win,rule);
      }
    if(snapshot.verification) {
      watcher?.reset();
      throw new Error('请先在原站窗口完成验证。');
    }
    if(win.isDestroyed() || win.webContents.getURL()!==href) throw new Error('页面已切换，请重新提取。');
    const visible=normalizedPageRows(rule,href,snapshot.rows).filter(sameDetail);
    const rows=mergePageRows(rule,network,visible);
    if(!rows.length && detail) return reviewLink(rule,href,{opened:true});
    const incomplete=rows.some(row=>!row.company || !row.location || !row.description || !row.salary);
    return review(rule,'web',rows,incomplete?'原站当前页未提供部分字段，或字段无法辨认。可先保存，再打开详情补充。':'');
  }
  function saveClip({id,rows}) {
    const draft=drafts.get(id);
    if(!draft || Date.now()>=draft.expires || !Array.isArray(rows) || !rows.length || rows.length>50) throw new Error('请重新提取并核对。');
    const indexes=new Set();
    const safe=rows.map(row=>{
      const original=draft.rows[row.index];
      if(!Number.isInteger(row.index) || indexes.has(row.index) || !original || original.url!==row.url) throw new Error('请重新核对本次提取的岗位。');
      indexes.add(row.index);
      const sameSalary=row.salary===original.salary;
      return {url:original.url,title:row.title,company:row.company,location:row.location,salary:row.salary,description:row.description,
        experience:row.experience??original.experience,education:row.education??original.education,benefits:row.benefits??original.benefits,
        ...(sameSalary && {salaryMin:original.salaryMin,salaryMax:original.salaryMax,salaryCurrency:original.salaryCurrency,salaryPeriod:original.salaryPeriod}),
        workMode:original.workMode,postedAt:original.postedAt,applyUrl:original.applyUrl,contactUrl:original.contactUrl,externalId:original.externalId,
        pendingVerification:original.pendingVerification===true,allowIncomplete:draft.kind!=='mini'};
    });
    const {rule,kind}=draft;
    const result=ingest(rule,kind,safe);
    drafts.delete(id); return {...result,sourceId:rule.id,duplicates:result.updated,rows:[]};
  }
  function collectAll(profile,sourceIds,record) {
    const ids = portals.filter(rule=>rule.mode==='authorized' && (!sourceIds || sourceIds.includes(rule.id))).map(rule=>rule.id);
    return scheduler.enqueueBatch(ids,profile,{skipUnavailable:true,record});
  }
  function sessionRule(job,href) {
    const ref=job.references?.find(r=>r.url===href || r.applyUrl===href || r.contactUrl===href);
    return portals.find(r=>!r.importOnly && r.id===(ref?.sourceId||job.sourceId) && permitted(r,href)) ||
      portals.find(r=>!r.importOnly && permitted(r,href));
  }
  const tick=()=>{
    try { schedules.tick(); }
    catch(error) { notify('career:notice','定时任务暂时无法启动。'+error.message); }
  };
  const clock=setInterval(tick,10000); clock.unref();
  queueMicrotask(tick);
  async function request(endpoint,body) {
    const [name,qs]=endpoint.split('?'); const q=Object.fromEntries(new URLSearchParams(qs));
    const profile=store.activeProfile();
    switch(name) {
      case 'state':return state();
      case 'tasks':{
        const tasks=scheduler.list();
        schedules.progress(tasks);
        return {...schedules.snapshot(),tasks,syncSources:syncSources(),parallel:scheduler.parallelInfo()};
      }
      case 'jobs':return store.list(q,profile,q.offset===undefined?20:24,ranking.get(profile)?.items);
      case 'detail':{
        const job=store.detail(q.id);
        return {...job,canApplyInApp:Boolean(job.applyUrl && sessionRule(job,job.applyUrl))};
      }
      case 'ranking/snapshot':return {run:ranking.get(profile),revision:rankingRevision};
      case 'accounts':{
        const {totals:{sourceCounts,acquired,eligible}}=store.list({view:'collected'},profile,1);
        return {accounts:await accounts(sourceCounts),tasks:scheduler.list(),usage:ai.usage(),cap:ai.limit,storagePath:path,acquired,eligible};
      }
      case 'collection':if(body)collectAll(profile); return collection();
      case 'adapter/template':{
        const result=await dialog.showSaveDialog({defaultPath:'招聘来源规则模板.json',filters:[{name:'JSON',extensions:['json']}]});
        if(result.canceled)return false;
        await writeFile(result.filePath,JSON.stringify(adapterTemplate,null,2)+'\n','utf8');
        return true;
      }
      case 'adapter/preset':
      case 'adapter/install':{
        const rule=validateAdapter(name==='adapter/preset'?presetRules.find(preset=>preset.id===body?.id):body);
        if(defaultRules.some(r=>r.id===rule.id) || portals.some(r=>r.id===rule.id && r.domains.join()!==rule.domains.join()))throw new Error('请为新来源使用独立标识。');
        if(scheduler.list().some(t=>t.platformId===rule.id && !['done','cancelled'].includes(t.status)))throw new Error('请先完成或取消这个来源的现有任务。');
        if(rule.mode==='authorized' && !(await dialog.showMessageBox({type:'question',message:'确认此来源许可自动读取岗位？',detail:rule.permissionUrl,buttons:['取消','确认接入'],defaultId:0,cancelId:0})).response)throw new Error('已取消。');
        store.putSetting('adapters',[...custom().filter(r=>r.id!==rule.id),rule]);reload();return true;
      }
      case 'adapter/revoke':{
        const rule=custom().find(r=>r.id===body.id && r.mode==='authorized');
        if(!rule)throw new Error('此来源没有可撤销的同步授权。');
        const {feed, network, permissionUrl, ...browseRule}=rule;
        for(const task of scheduler.list().filter(t=>t.platformId===rule.id && t.status!=='done'))scheduler.cancel(task.id);
        store.putSetting('adapters',custom().map(r=>r.id===rule.id?{...browseRule,mode:'browse'}:r));
        reload();
        notify('tasks-updated');
        return true;
      }
      case 'login':await browse(body.id,undefined,{login:true});return true;
      case 'login/confirm':return confirmLogin(body.id);
      case 'browse':await browse(body.id,body.url);return true;
      case 'clip/source':return capture(body.id);
      case 'clip/link':{
            const rule=ruleFor(body.id);
        if(body.capture!==true)return reviewLink(rule,body.url);
        const href=detailLink(rule,body.url);
        await browse(rule.id,href);
        const loaded=openedSources.get(rule.id)?.win.webContents.getURL();
        if(!jobDetailUrl(rule,loaded) || pageJobKey(rule,loaded)!==pageJobKey(rule,href)) {
          throw new Error('原站跳转到了其他页面。请在原站完成登录或验证，再提取当前页，也可手动核对链接。');
        }
        return capture(rule.id);
      }
      case 'task/start':scheduler.enqueue(body.id,profile);return true;
      case 'task/resume':scheduler.resume(body.id);return true;
      case 'task/pause':scheduler.pause(body.id);return true;
      case 'task/cancel':scheduler.cancel(body.id);return true;
      case 'article':case 'mini':{
        const rule=ruleFor(body.id);
        if(!permitted(rule,body.url))throw new Error('原文地址与来源域名不符。');
        if(name==='article' && rule.article!==true)throw new Error('此来源未开启招聘文章导入。');
        if(name==='article')assertModelTarget(body.modelTarget);
        const rows=name==='article'?await parseArticle(body,ai):[miniature(rule,body.url)];
        return review(rule,name,rows);
      }
      case 'resume':{
        if(!(body instanceof ArrayBuffer) || body.byteLength>8*1024*1024)throw new Error('简历最大 8 MB。');
        const bytes=Buffer.from(body),ext=extname(q.filename||'resume.txt').toLowerCase();
        const result = ext === '.pdf' ? await (await import('../lib/resume-pdf.mjs')).extractPdfResume(bytes) :
          resumeImageExtension.test(ext) ? await extractImageResume(bytes) : extractResume(bytes,ext);
        return requireResume(result);
      }
      case 'profile/summary':{
        if(!body.allowed)throw new Error('请先确认模型授权。');
        assertModelTarget(body.modelTarget);
        return summarizeProfile(body.profile,ai);
      }
      case 'profile/search':case 'profile':{
        const saved=store.updateProfile(body);
        if(name==='profile/search'){collectAll(saved);scheduleRanking(saved);}return {profile:saved};
      }
      case 'profile/select':store.selectProfile(body.id);return state();
      case 'ranking/consent':
        assertModelTarget(body.modelTarget);
        if(body.allowed && !ranking.configured)throw new Error('请先配置模型服务。');
        store.putSetting(consentKey(),body.allowed===true);if(!body.allowed)await ranking.stop();return {};
      case 'ranking/start':
        assertModelTarget(body?.modelTarget);
        return ranking.start(profile,body?.id);
      case 'ranking/pause':return ranking.pause(profile.id);
      case 'model/config':{
        const {consentKey:_,...config}=modelConfig;
        const savedProbe=store.getSetting('modelProbe');
        const lastProbe=ranking.configured && savedProbe?.model===config.name &&
          (savedProbe.target?savedProbe.target===config.target:legacyModelProvider(config.name)===config.connection.id)?savedProbe:null;
        return {...config,configured:ranking.configured,canSave:await modelSettings.available(),presets:modelPresets,protocols:modelProtocols,lastProbe,usage:ai.usage(),cap:ai.limit};
      }
      case 'model/list':{
        const connection=modelConnection(body);
        const current=await modelSettings.load();
        const key=modelLookupKey(body?.key)||(sameModelDestination(current.connection,connection)?current.key:'');
        if(!key&&!connection.optionalKey)throw new Error('请先输入当前服务商的 API 密钥。');
        return {models:await listModels(connection,key,modelRequest)};
      }
      case 'model/save':return changeModel(()=>modelSettings.save(body));
      case 'model/clear':return changeModel(()=>modelSettings.clear());
      case 'model/profiles':return {profiles:modelSettings.profileSummaries(),activeProfileId:modelSettings.activeProfileId()};
      case 'model/profile-detail':return modelSettings.profileDetail(body.id);
      case 'model/profile-save':{
        let saved;
        await changeModel(async()=>{saved=await modelSettings.saveProfile(body,body.profileId||'');});
        return {id:saved.id,name:saved.name,activated:saved.activated};
      }
      case 'model/profile-activate':
        await changeModel(()=>modelSettings.activateProfile(body.id));
        return {ok:true,profiles:modelSettings.profileSummaries(),activeProfileId:modelSettings.activeProfileId()};
      case 'model/profile-disable':{
        let result;
        await changeModel(()=>{result=modelSettings.setProfileEnabled(body.id,body.enabled===true);});
        return {ok:true,deactivated:body.enabled!==true&&result.deactivated,profiles:modelSettings.profileSummaries(),activeProfileId:modelSettings.activeProfileId()};
      }
      case 'model/profile-remove':{
        let removed;
        await changeModel(()=>{removed=modelSettings.removeProfile(body.id);});
        return {ok:true,deactivated:removed.deactivated,profiles:modelSettings.profileSummaries(),activeProfileId:modelSettings.activeProfileId()};
      }
      case 'model/profile-save-current':return changeModel(()=>modelSettings.saveCurrentProfile());
      case 'model/profile-test':{
        const detail=modelSettings.profileDetail(body.id);
        const key=await modelSettings.profileKey(body.id);
        const service=modelService(store,{key,model:detail.model,connection:detail.connection,cap:ai.limit,request:modelRequest});
        const checkedAt=new Date().toISOString();
        await probeModel(service).catch(error=>{store.putSetting('modelProbe',{checkedAt,model:detail.model,provider:detail.connection?.name||'',ok:false});throw error;});
        store.putSetting('modelProbe',{checkedAt,model:detail.model,provider:detail.connection?.name||'',ok:true});
        return {ok:true,provider:detail.connection?.name||'',model:detail.model,checkedAt};
      }
      case 'model/test':{
        assertModelTarget(body?.modelTarget);
        const service=ai;
        const {name:model,provider,target}=modelConfig;
        const record=ok=>{
          if(service!==ai || modelChange || !service.evaluate)return null;
          const checkedAt=new Date().toISOString();
          store.putSetting('modelProbe',{checkedAt,model,provider,target,ok});
          return {ok,provider,model,checkedAt};
        };
        await probeModel(service).catch(error=>{record(false);throw error;});
        const result=record(true);
        if(!result)throw new Error('模型配置已变更，请重新测试。');
        return result;
      }
      case 'jobs/import':return store.importJobBatch(body.text,{preview:body.preview===true});
      case 'manual':return store.manualJob(body);
      case 'jobs/details':{
        const updated=store.updateJobDetails(body.id,body);
        onIngest({added:0,updated:1});
        return updated;
      }
      case 'jobs/hidden':store.setJobHidden(body.id,body.hidden===true);return {};
      case 'jobs/delete':{
        const job=store.detail(body.id);
        const {response}=await dialog.showMessageBox({type:'warning',message:'永久删除这条本机岗位？',
          detail:(job.title||'岗位名称待补充')+'。同时删除这条记录的评分、跟进和备注。',buttons:['取消','永久删除'],defaultId:0,cancelId:0});
        if(response!==1)return false;
        await ranking.stop();
        store.deleteJob(job.id);
        notify('ai-score-updated',{run:ranking.get(store.activeProfile()),revision:++rankingRevision});
        notify('jobs-updated');
        return true;
      }
      case 'tracking':return store.changeTracking(body.id,body);
      case 'tracking/event':return store.addTrackingEvent(body.id,body);
      case 'open':{
        const job=store.detail(body.id);
        const chosen=body.action==='view' && job.references?.find(item=>item.url===body.url);
        const href=({view:chosen?.url || job.url,apply:job.applyUrl,contact:job.contactUrl})[body.action];
        if(!href || body.action!=='view'&&!job.active) throw new Error('该投递入口不可用。');
        const rule=sessionRule(job,href);
        if(body.external || !rule) await openExternal(href);else await browse(rule.id,href);
        store.recordOpen(job.id,body.action);return {};
      }
      case 'employers':return store.saveEmployer(body);
      case 'schedule':{
        const saved=schedules.save(body);
        const pending=await Promise.all((saved.sourceIds||[]).filter(id=>portals.some(r=>r.id===id&&r.loginCookie))
          .map(async id=>{const rule=portals.find(r=>r.id===id);return {id,name:rule.name,state:await sessions.status(rule)};}));
        const waiting=pending.filter(item=>item.state&&!item.state.includes('已检测到登录凭据')&&!item.state.includes('已确认'));
        return {...saved,loginHint:waiting.length?'待登录来源：'+waiting.map(item=>item.name).join('、')+'。运行时会打开原站窗口供你完成登录，请留意接管提示。':''};
      }
      case 'schedule/run':return schedules.run(body.id);
      case 'schedule/pause':return schedules.setPaused(body.id,body.paused===true);
      case 'schedule/remove':return schedules.remove(body.id);
      case 'export':{
        const result=await dialog.showSaveDialog({defaultPath:'职途职达投递记录.xlsx',filters:[{name:'Excel 工作簿',extensions:['xlsx']}]});
        if(result.canceled)return false;
        const {rows,events}=store.trackingRows();
        await writeFile(result.filePath,xlsx([{name:'投递跟进',rows,widths:[28,22,20,26,16,16,16,40,48,24]},{name:'跟进明细',rows:events,widths:[28,22,24,20,22,55,48]}]));return true;
      }
      default:throw new Error('未知的工作台操作。');
    }
  }
  return {request,capture,saveClip,browse,storagePath:path,diagnostics:()=>scheduler.diagnostics(),
    initializeModel:()=>changeModel(async()=>{ try { modelSettings.ensureActiveProfile(); } catch (error) { console.error('纳入已有模型配置失败：', error.message); } }),async close(){
    clearInterval(clock);
    await modelChange?.catch(()=>{});
    rankOff();ai.close();
    try {await Promise.all([scheduler.close(),ranking.stop()]);} finally {await store.close();}
  }};
}
