import { extname } from 'node:path';
import { writeFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { createHash, randomUUID } from 'node:crypto';
import { openStore, zone } from '../lib/store.mjs';
import { portals } from '../lib/sources.mjs';
import { extractResume, extractSheetRows, requireResume } from '../lib/resume.mjs';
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
import { buildDirectSearchUrl, portalQueries, searchPortals } from '../lib/portal-search.mjs';
import { validateAdapter, completePageRows, detectVerification, extractPage, jobDetailUrl, mergePageRows, miniature, normalizedPageRows, pageJobKey, permitted, watchPageJson } from '../lib/adapter.mjs';
import { xlsx } from '../lib/xlsx.mjs';
import { webUrl } from '../lib/text.mjs';
import adapterTemplate from '../config/adapter.template.json' with {type:'json'};

const smartDefaultDetailPattern = '(?:job|position|recruit|career|opening|post|zw|gw)[\\w/-]*|/(?:jobs?|positions?|openings?|detail)/[^/?#]+';
const smartDefaultDom = {
  card: 'article, [role="listitem"], [class*="job-card"], [class*="job-item"], [class*="position-item"], [class*="post-item"], .joblist-item',
  link: 'a[href]',
  title: 'h1, h2, h3, [class*="job-title"], [class*="job-name"], [class*="position-name"], [class*="post-name"], [itemprop="title"]',
  company: '[class*="company"], [class*="employer"], [itemprop="hiringOrganization"]',
  location: '[class*="location"], [class*="city"], [class*="area"], [class*="workplace"], [itemprop="jobLocation"]',
  salary: '[class*="salary"], [class*="pay"], [class*="wage"], [itemprop="baseSalary"]',
  description: '[class*="job-desc"], [class*="description"], [class*="detail"], [class*="duty"], [itemprop="description"]',
  next: 'a[rel="next"], [class*="pagination"] [class*="next"]:not([disabled]), button[aria-label*="下一页"]:not([disabled])',
};

function normalizeWebInput(value) {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  const direct = webUrl(raw);
  if (direct) return direct;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(raw) && /^(?:[a-z0-9-]+\.)+[a-z]{2,}(?:[/?#:]|$)/i.test(raw)) {
    return webUrl('https://' + raw);
  }
  return '';
}

function inferSearchFromUrl(parsed) {
  if (!parsed?.search) return null;
  const titleCandidates = ['keyword', 'kw', 'q', 'query', 'key', 'positionName', 'title', 'search', 'wd', 'job', 'postName'];
  const cityCandidates = ['city', 'location', 'area', 'cityName', 'workPlace', 'place', 'region'];
  const params = [...parsed.searchParams.keys()];
  const titleKey = titleCandidates.find((candidate) => params.some((param) => param.toLowerCase() === candidate.toLowerCase()));
  const cityKey = cityCandidates.find((candidate) => params.some((param) => param.toLowerCase() === candidate.toLowerCase()));
  if (!titleKey && !cityKey) return null;
  const actualTitle = titleKey ? params.find((param) => param.toLowerCase() === titleKey.toLowerCase()) : undefined;
  const actualCity = cityKey ? params.find((param) => param.toLowerCase() === cityKey.toLowerCase()) : undefined;
  return {
    url: parsed.origin + parsed.pathname,
    ...(actualTitle ? { title: actualTitle } : {}),
    ...(actualCity ? { city: actualCity } : {}),
  };
}

const clearedProfileFields = {
  personName: '', birthDate: '', residence: '', gender: '', personalAge: '', phone: '', email: '',
  socialAccounts: [], currentRole: '', educationDetails: '', education: '', skills: [], skillLines: [],
  capabilities: [], resumeAchievements: [], resumeIntent: [], resumeSections: [], workHistory: [],
  careerSummary: '', projectExperience: '', years: null, yearsSource: '', experienceDetails: '',
  resumeSource: '', titles: [], cities: [], districts: [], regions: [], excluded: [], blockedTerms: [],
  remote: 'any', type: '', minSalary: 0, maxSalary: 0, currency: 'CNY', period: 'month',
  maxDegree: '', minMatch: 0, showUncertain: false, matchBasis: 'resume', resumeIds: [],
};

function legacyResumeFingerprint(record) {
  const name = String(record?.name ?? '').toLowerCase().trim();
  const size = Number(record?.size) || 0;
  const text = String(record?.sourceText ?? '').slice(0, 100000);
  return createHash('sha256').update(name + '|' + size + '|' + text).digest('hex').slice(0, 32);
}
function resumeTime(record) {
  return Date.parse(record?.createdAt || record?.updatedAt || 0) || 0;
}
function clearResumeParsed(profile) {
  return { ...profile, ...clearedProfileFields };
}

export function workbenchService({ path, openDatabase, sessions, dialog, notify, openExternal, defaultRules, presetRules = [], onBrowse, onHandover, modelRequest, vault }) {
  const store=openStore(path,openDatabase);
  const hasAnyResume=()=>store.getSetting('resumeLibrary',[]).length>0 ||
    store.getProfiles().some(item=>Boolean(String(item.resumeSource ?? '').trim()));
  const effectiveProfile=()=>{
    const active=store.activeProfile();
    return hasAnyResume()?active:clearResumeParsed({...active,name:'我的求职方向'});
  };
  if(!hasAnyResume()){
    const activeId=store.getSetting('profile');
    for(const item of store.getProfiles()){
      store.updateProfile(clearResumeParsed({...item,name:'我的求职方向',resumeIds:[]}));
    }
    if(activeId)store.selectProfile(activeId);
  }
  const custom=()=>store.getSetting('adapters',[]).filter(rule=>rule.id!=='apac-remote-feed');
  const reload=()=>portals.splice(0,portals.length,...[...defaultRules,...custom()].map(validateAdapter));
  reload();
  const ruleFor=id=>{ const rule=portals.find(r=>r.id===id); if(!rule) throw new Error('请选择来源。'); return rule; };
  const modelSettings=createModelSettings(store,vault);
  let ai,ranking,rankOff,modelConfig,modelChange;
  let rankingRevision=0, quotaSwitchPromise=null;
  const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
  const consentKey=()=>modelConfig.consentKey;
  function modelIdentity(model,connection) {
    const destination=connection?.id==='custom'?`custom:${hash(connection.endpoint)}`:connection?.id;
    const target=connection?hash([destination,model,connection.api,connection.outputFormat,connection.tokenLimit]):'';
    const provider=connection?.name||'';
    const recipient=connection?.id==='custom' && provider!==new URL(connection.endpoint).host
      ? `${provider}（${new URL(connection.endpoint).host}）` : provider;
    return {destination,target,provider,recipient,
      rankingModel:connection?.api==='responses' && destination===legacyModelProvider(model)?model:target,
      consentKey:`rankingConsent:experience:${destination||'none'}`};
  }
  function bindRanking(rankingModel) {
    ranking=createRanking(store,ai.evaluate?evaluateWithFallback:null,rankingModel,{collectedOnly:true,consentKey:consentKey()});
    rankOff=ranking.subscribe((run,id)=>{
      if(run.profileId!==store.activeProfile().id) return;
      const revision=++rankingRevision;
      notify('ai-score-updated',id?{id,profileId:run.profileId,item:run.items[id],revision}:{run,revision});
    });
  }
  function configureModel({key,model,source,connection,issue}) {
    const identity=modelIdentity(model,connection);
    modelConfig={name:model||'',source,provider:identity.provider,recipient:identity.recipient,connection,target:identity.target,
      hasSavedKey:source==='local'&&Boolean(key),keyHint:source==='local'?maskedModelKey(key):'',issue,consentKey:identity.consentKey};
    ai=modelService(store,{key,model,connection:source==='unavailable'?null:connection,
      cap:Number(process.env.CAREER_RADAR_DAILY_TOKENS ?? 0),request:modelRequest});
    bindRanking(identity.rankingModel);
  }
  async function switchModelOnQuota() {
    if (quotaSwitchPromise) return quotaSwitchPromise;
    quotaSwitchPromise = (async () => {
      for (const fallback of modelSettings.profileSummaries().filter((item) => !item.active && item.hasKey)) {
        let detail, key;
        try {
          detail = modelSettings.profileDetail(fallback.id);
          key = await modelSettings.profileKey(fallback.id);
        } catch { continue; }
        if (!detail?.connection || !detail.model || !key) continue;
        const identity = modelIdentity(detail.model, detail.connection);
        const next = modelService(store, { key, model: detail.model, connection: detail.connection,
          cap: Number(process.env.CAREER_RADAR_DAILY_TOKENS ?? 0), request: modelRequest });
        if (!next.evaluate) continue;
        const previous = ai;
        ai = next;
        modelConfig = { ...modelConfig, name: detail.model, provider: identity.provider, recipient: identity.recipient,
          connection: detail.connection, source: 'local', hasSavedKey: true, keyHint: maskedModelKey(key), issue: '',
          target: identity.target, consentKey: identity.consentKey };
        rankOff?.();
        bindRanking(identity.rankingModel);
        previous.close();
        modelSettings.activateProfile(fallback.id);
        notify('career:notice', `模型服务商额度不足，已自动切换到 ${modelConfig.provider} · ${modelConfig.name}。`);
        return true;
      }
      return false;
    })().finally(() => { quotaSwitchPromise = null; });
    return quotaSwitchPromise;
  }
  async function evaluateWithFallback(criteria, job, signal) {
    try { return await ai.evaluate(criteria, job, signal); }
    catch (error) {
      if (error.code !== 'quota' || !await switchModelOnQuota()) throw error;
      return ai.evaluate(criteria, job, signal);
    }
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
  const portalName=id=>portals.find(rule=>rule.id===id)?.name || id;
  const sourceBaseId=rule=>rule ? (rule.baseId || (rule.id.startsWith('smart-') && defaultRules.some(item=>item.id===rule.id.slice(6)) ? rule.id.slice(6) : '')) : '';
  const sourceLabel=rule=>{ const base=sourceBaseId(rule); return base ? portalName(base) : rule.name; };
  const searchSources=()=>portals.filter(rule=>!rule.importOnly && !sourceBaseId(rule));
  const searchKey=()=>String(process.env.CAREER_RADAR_BRAVE_SEARCH_KEY ?? '').trim();
  const accounts=async counts=>Promise.all(portals.map(async rule=>{
    const {id,name,url,domains,mode}=rule;
    const canLogin=supportsLogin(rule);
    const raw=canLogin?await sessions.status(rule).catch(()=> '暂时无法读取登录状态'):'';
    const confirmedAt=store.getSetting(loginKey(id))?.at;
    const automatic=raw==='已检测到登录凭据' || raw==='本次登录已确认';
    const state=automatic?raw:confirmedAt && !rule.loginCookie?'登录已手动确认':raw;
    const derived=portals.find(item=>sourceBaseId(item)===id && item.id!==id);
    const authorization=mode==='authorized' ? null : portals.find(item=>item.mode==='authorized' && sourceBaseId(item)===id);
    const authorizationId=mode==='authorized' ? id : authorization?.id || '';
    const revokeId=[mode==='authorized'?rule:authorization].filter(item=>item && !defaultRules.some(defaultRule=>defaultRule.id===item.id)).map(item=>item.id)[0] || '';
    const isBuiltIn=defaultRules.some(item=>item.id===id);
    const exportId=!isBuiltIn ? id : (derived && !defaultRules.some(item=>item.id===derived.id) ? derived.id : '');
    const removeId=!isBuiltIn && !sourceBaseId(rule) ? id : '';
    return {id,name,url,domains,mode,state,confirmedAt:confirmedAt||null,canLogin,authenticated:automatic || Boolean(confirmedAt && !rule.loginCookie),
      windowOpen:openedSources.has(id),loginPending:openedSources.get(id)?.loginPending===true,
      canPasteLink:!rule.importOnly&&Boolean(rule.detailPattern),jobCount:(counts[id]||0)+(derived ? counts[derived.id]||0 : 0),
      startUrl:rule.startUrl||rule.url,search:rule.search||adapterTemplate.search,
      canSmartConnect:!rule.importOnly&&!rule.feed,
      baseId:sourceBaseId(rule),authorizationId,authorized:mode==='authorized'||Boolean(authorization),revokeId,exportId,removeId,
      article:rule.article===true,mini:Boolean(rule.parameters),importOnly:rule.importOnly===true,custom:!isBuiltIn,
      permissionUrl:rule.permissionUrl||''};
  }));
  const syncSources=()=>portals.filter(rule=>rule.mode==='authorized').map(rule=>({id:rule.id,name:sourceLabel(rule),ready:true}));
  const collection=()=>{
    const tasks=scheduler.list();
    const finished=tasks.filter(t=>t.status==='done'&&t.finishedAt).sort((a,b)=>b.finishedAt.localeCompare(a.finishedAt))[0];
    return {sources:syncSources(),
      active:tasks.some(t=>['queued','running'].includes(t.status)),last:finished || null};
  };
  schedules=createSchedules({store,scheduler,sources:syncSources,notify:()=>notify('tasks-updated')});
  schedules.progress(scheduler.list());
  const defaultBoardPreferences={view:'auto',sort:'auto',density:'comfortable',aiExpanded:false,setupDismissed:false,filtersOpen:false};
  const boardPreferences=()=>{
    const saved=store.getSetting('board:preferences',{});
    return {...defaultBoardPreferences,...saved,aiExpanded:Boolean(saved.aiExpanded),setupDismissed:Boolean(saved.setupDismissed),filtersOpen:Boolean(saved.filtersOpen)};
  };
  const state=()=>{
    const hasResumes=hasAnyResume();
    const activeProfile=effectiveProfile();
    const allProfiles=hasResumes?store.getProfiles():store.getProfiles().map(item=>clearResumeParsed({...item,name:'我的求职方向'}));
    return {workflowVersion:3,profiles:allProfiles,profile:activeProfile,zone,sources:store.getSources(),
      lastSync:null,syncHistory:[],refreshing:false,lastBrowse:store.getSetting('browse:last',''),
      portals:searchSources().map(rule=>({id:rule.id,name:rule.name,url:rule.url,domain:rule.domains?.[0]||''})),
      sourceNames:Object.fromEntries(portals.map(rule=>[rule.id,sourceLabel(rule)])),
      recommended:[],employers:store.getSetting('targetEmployers',[]),syncProgress:null,browserCapture:false,
      jobImport:{titles:hasResumes?matchingTitles(activeProfile):[]},funnel:{configured:ranking.configured,provider:modelConfig.provider,
        model:modelConfig.name,recipient:modelConfig.recipient,target:modelConfig.target,consent:ranking.configured&&store.getSetting(consentKey(),false),
        usage:ai.usage(),cap:Number.isFinite(ai.limit)?ai.limit:0},
      sourcePresets:presetRules.filter(preset=>!portals.some(rule=>rule.id===preset.id && rule.mode==='authorized'))
        .map(({id,name})=>({id,name})),collection:collection(),
      websiteSearch:{domestic:true,configured:Boolean(searchKey()),queries:hasResumes?portalQueries(activeProfile,searchSources()):[]},
      boardPreferences:boardPreferences(),resumes:store.getSetting('resumeLibrary',[])};
  };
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
    const profile=effectiveProfile();
    switch(name) {
      case 'state':return state();
      case 'preferences:get': case 'preferences/get':return boardPreferences();
      case 'resumes':return store.getSetting('resumeLibrary',[]);
      case 'resume/save':{
        const items=store.getSetting('resumeLibrary',[]);
        const saved={...body,id:String(body?.id ?? '')};
        if(!saved.id) throw new Error('缺少简历编号。');
        const index=items.findIndex(item=>item.id===saved.id);
        const formal=!(saved.source==='manual'&&saved.status==='draft');
        if(index<0 && formal && items.filter(item=>item.source!=='manual'||item.status!=='draft').length>=5)
          throw new Error('最多保存 5 份简历，请先移除一份。草稿简历不限数量。');
        const record={id:saved.id,name:String(saved.name ?? '简历').slice(0,200),size:Number(saved.size) || 0,
          sourceText:String(saved.sourceText ?? '').slice(0,100000),parsed:saved.parsed && typeof saved.parsed==='object' ? saved.parsed : {},
          pinned:Boolean(saved.pinned ?? items[index]?.pinned),source:['manual','upload'].includes(saved.source) ? saved.source : items[index]?.source ?? 'upload',
          status:['draft','complete'].includes(saved.status) ? saved.status : items[index]?.status ?? 'complete',
          fingerprint:String(saved.fingerprint ?? legacyResumeFingerprint(saved)),
          createdAt:items[index]?.createdAt ?? new Date().toISOString(),updatedAt:new Date().toISOString()};
        if(index<0) items.push(record); else items[index]={...items[index],...record};
        store.putSetting('resumeLibrary',items);
        return items;
      }
      case 'resume/reorder':{
        const items=store.getSetting('resumeLibrary',[]);
        const ids=Array.isArray(body?.ids) ? body.ids.map(String) : [];
        if(ids.length!==items.length || new Set(ids).size!==items.length) throw new Error('简历排序数据不完整。');
        const ordered=ids.map(id=>items.find(item=>item.id===id)).filter(Boolean);
        store.putSetting('resumeLibrary',ordered);
        return ordered;
      }
      case 'resume/dedupe':{
        const items=store.getSetting('resumeLibrary',[]);
        const key=item=>String(item.fingerprint ?? legacyResumeFingerprint(item));
        const latestByKey=new Map();
        for(const item of [...items].sort((a,b)=>resumeTime(a)-resumeTime(b))) latestByKey.set(key(item),item);
        const kept=items.filter(item=>latestByKey.get(key(item))?.id===item.id);
        const removed=items.filter(item=>!kept.some(keep=>keep.id===item.id));
        const replacement=new Map(removed.map(item=>[item.id,latestByKey.get(key(item)).id]));
        if(removed.length){
          store.putSetting('resumeLibrary',kept);
          for(const profile of store.getProfiles()){
            const ids=(profile.resumeIds ?? []).map(id=>replacement.get(id) ?? id).filter((id,index,all)=>all.indexOf(id)===index);
            if(ids.length!==(profile.resumeIds ?? []).length || ids.some((id,index)=>id!==profile.resumeIds[index])) store.updateProfile({...profile,resumeIds:ids});
          }
          store.selectProfile(profile.id);
        }
        return {resumes:kept,removedIds:removed.map(item=>item.id)};
      }
      case 'resume/pin':{
        const items=store.getSetting('resumeLibrary',[]);
        const target=items.find(item=>item.id===String(body?.id));
        if(!target) throw new Error('找不到这份简历。');
        const wasPinned=Boolean(target.pinned);
        if(!wasPinned) for(const item of items) item.pinned=false;
        target.pinned=!wasPinned;
        const ordered=[...items.filter(item=>item.pinned),...items.filter(item=>!item.pinned)];
        store.putSetting('resumeLibrary',ordered);
        return ordered;
      }
      case 'resume/remove':{
        const id=String(body?.id ?? '');
        const items=store.getSetting('resumeLibrary',[]).filter(item=>item.id!==id);
        store.putSetting('resumeLibrary',items);
        const activeId=store.getSetting('profile');
        if(!items.length){
          for(const item of store.getProfiles()){
            store.updateProfile(clearResumeParsed({...item,name:'我的求职方向',resumeIds:[]}));
          }
        } else {
          for(const item of store.getProfiles().filter(entry=>(entry.resumeIds ?? []).includes(id))){
            const nextIds=(item.resumeIds ?? []).filter(value=>value!==id);
            const fallback=items.find(entry=>entry.id===nextIds[0]);
            store.updateProfile(fallback?.parsed
              ? {...clearResumeParsed(item),...fallback.parsed,id:item.id,name:item.name,resumeIds:nextIds}
              : clearResumeParsed({...item,resumeIds:nextIds}));
          }
        }
        store.selectProfile(activeId);
        return items;
      }
      case 'resume/clear':{
        store.putSetting('resumeLibrary',[]);
        const activeId=store.getSetting('profile');
        for(const item of store.getProfiles())store.updateProfile(clearResumeParsed({...item,name:'我的求职方向',resumeIds:[]}));
        store.selectProfile(activeId);
        return [];
      }
      case 'preferences:save': case 'preferences/save':{
        const current=boardPreferences();
        const patch=body && typeof body==='object' ? body : {};
        const views=['auto','collected','collected-all','fresh','domestic','automatic','candidates','matched','tracked','due','hidden'];
        const next={...current,
          view:views.includes(patch.view) ? patch.view : current.view,
          sort:['auto','match','recent','ai','followup'].includes(patch.sort) ? patch.sort : current.sort,
          density:['comfortable','compact'].includes(patch.density) ? patch.density : current.density,
          aiExpanded:Boolean(patch.aiExpanded ?? current.aiExpanded),
          setupDismissed:Boolean(patch.setupDismissed ?? current.setupDismissed),
          filtersOpen:Boolean(patch.filtersOpen ?? current.filtersOpen)};
        store.putSetting('board:preferences',next);
        return next;
      }
      case 'tasks':{
        const tasks=scheduler.list();
        schedules.progress(tasks);
        const snap=schedules.snapshot();
        return {...snap,directions:hasAnyResume()?snap.directions:[],tasks,syncSources:syncSources(),parallel:scheduler.parallelInfo()};
      }
      case 'portal-search':{
        const key=searchKey();
        if(!key) throw new Error('尚未配置在线搜索密钥，请直接点击招聘网站搜索链接。');
        const queries=portalQueries(profile,searchSources());
        if(!queries.length) throw new Error('请先保存至少一个目标城市和岗位。');
        return searchPortals(queries,key,profile);
      }
      case 'jobs':{
        const limit=Math.min(20,Math.max(5,Number.parseInt(q.limit,10)||10));
        return store.list(q,profile,q.offset===undefined?limit:24,ranking.get(profile)?.items);
      }
      case 'detail':{
        const job=store.detail(q.id);
        return {...job,canApplyInApp:Boolean(job.applyUrl && sessionRule(job,job.applyUrl))};
      }
      case 'ranking/snapshot':return {run:ranking.get(profile),revision:rankingRevision};
      case 'accounts':{
        const {totals:{sourceCounts,acquired,eligible}}=store.list({view:'collected'},profile,1);
        return {accounts:await accounts(sourceCounts),tasks:scheduler.list(),usage:ai.usage(),cap:Number.isFinite(ai.limit)?ai.limit:0,storagePath:path,acquired,eligible};
      }
      case 'collection':if(body)collectAll(profile); return collection();
      case 'adapter/smart':{
        const source=body?.id ? ruleFor(body.id) : null;
        const base=normalizeWebInput(body?.startUrl || body?.url) || webUrl(source?.startUrl || source?.search?.url || source?.url);
        if(!base) throw new Error('请选择招聘网站，或填写有效的招聘网址（例如 https://careers.company.cn/）。');
        const parsed=new URL(base);
        if(parsed.port) throw new Error('智能接入暂不支持带端口的网址。');
        const domain=parsed.hostname.toLowerCase().replace(/^www\./,'');
        const known=source || defaultRules.find(rule=>(rule.domains ?? []).some(item=>domain===item || domain.endsWith('.'+item)));
        const inferredSearch=inferSearchFromUrl(parsed);
        const search=source?.search ?? known?.search ?? inferredSearch ?? adapterTemplate.search;
        const activeProfile=effectiveProfile();
        const term=value=>String(value ?? '').trim().slice(0,120);
        const title=term(body?.title ?? activeProfile?.titles?.[0]);
        const city=term(body?.city ?? activeProfile?.cities?.[0]);
        const start=new URL(base);
        for(const [key,value] of [['title',title],['city',city]]) {
          const param=search?.[key];
          if(param && value && !start.searchParams.has(param)) start.searchParams.set(param,value);
          else if(param && value && (source || body?.title || body?.city)) start.searchParams.set(param,value);
        }
        const startUrl=start.href;
        const requestedMode=body?.mode==='browse'?'browse':'authorized';
        const homeUrl=normalizeWebInput(body?.url) || webUrl(source?.url || parsed.origin+'/');
        const permissionUrl=requestedMode==='authorized'
          ? (normalizeWebInput(body?.permissionUrl) || webUrl(source?.permissionUrl || parsed.origin+'/'))
          : (normalizeWebInput(body?.permissionUrl) || undefined);
        if(requestedMode==='authorized' && !permissionUrl) throw new Error('许可说明网址无效。');
        const builtIn=Boolean(source && defaultRules.some(rule=>rule.id===source.id));
        const id=source ? (builtIn ? `smart-${source.id}` : source.id) :
          'site-'+domain.replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,42);
        const label=source ? (source.name.endsWith('（授权同步）') ? source.name : `${source.name}（授权同步）`) : domain;
        const maxPages=Math.min(20,Math.max(1,Number.parseInt(body?.maxPages,10)||(source?.maxPages ?? 4)));
        const rule=validateAdapter({
          id,name:term(body?.name || label).slice(0,80),mode:requestedMode,
          ...(builtIn || sourceBaseId(source) ? {baseId:builtIn ? source.id : sourceBaseId(source)} : {}),
          url:homeUrl,domains:source?.domains?.length ? source.domains : [domain],
          ...(permissionUrl ? {permissionUrl} : {}),startUrl,
          detailPattern:source?.detailPattern ?? known?.detailPattern ?? smartDefaultDetailPattern,
          ...(source?.detailQueryRequiredPath ? {detailQueryRequiredPath:source.detailQueryRequiredPath} : {}),
          ...(source?.detailPathIdentity ? {detailPathIdentity:source.detailPathIdentity} : {}),
          search,maxPages,
          verification:source?.verification ?? known?.verification ?? adapterTemplate.verification,
          dom:{...smartDefaultDom,...(source?.dom ?? known?.dom ?? {})},
          ...(source?.loginCookie ? {loginCookie:source.loginCookie} : {}),
          ...(source?.loginUrl ? {loginUrl:source.loginUrl} : {}),
          ...(source?.loginStatusUrl ? {loginStatusUrl:source.loginStatusUrl} : {}),
        });
        return rule;
      }
      case 'adapter/preview':{
        const rawText=String(body?.text ?? '').replace(/^\uFEFF/,'').trim();
        if(!rawText) throw new Error('请先选择规则文件，或粘贴规则内容 / 招聘网址。');
        if(rawText.length>200000) throw new Error('规则内容过长，请控制在 200 KB 以内。');
        const singleUrl=!rawText.startsWith('{') && !rawText.startsWith('[') && !rawText.includes('\n') ? normalizeWebInput(rawText) : '';
        if(singleUrl) {
          const generated=await request('adapter/smart',{url:singleUrl});
          const existing=custom().some(r=>r.id===generated.id);
          return {
            autoGeneratedFromUrl:true,
            items:[{
              valid:true,error:'',updatingExisting:existing,rule:generated,
              summary:{
                id:generated.id,name:generated.name,mode:generated.mode,
                domains:generated.domains,url:generated.url,startUrl:generated.startUrl||generated.url,
                permissionUrl:generated.permissionUrl||'',maxPages:generated.maxPages||4,
                extractionKind:'页面智能识别',
              },
            }],
          };
        }
        const candidates=[];
        for(const m of rawText.matchAll(/```(?:json)?\s*([\s\S]*?)```/gi)) {
          if(m[1]?.trim()) candidates.push(m[1].trim());
        }
        if(rawText.startsWith('{') || rawText.startsWith('[')) candidates.unshift(rawText);
        else {
          const firstObj=rawText.indexOf('{'), lastObj=rawText.lastIndexOf('}');
          const firstArr=rawText.indexOf('['), lastArr=rawText.lastIndexOf(']');
          if(firstArr>=0 && lastArr>firstArr && (firstObj<0 || firstArr<firstObj)) candidates.push(rawText.slice(firstArr,lastArr+1));
          else if(firstObj>=0 && lastObj>firstObj) candidates.push(rawText.slice(firstObj,lastObj+1));
        }
        let parsedJson=null;
        for(const snippet of candidates) {
          try { parsedJson=JSON.parse(snippet); break; } catch { /* Try next candidate */ }
        }
        if(!parsedJson || typeof parsedJson!=='object') {
          throw new Error('未能识别规则格式。请选择有效的 .json 规则文件、粘贴 AI 生成的规则代码块，或直接切到「智能接入网站」粘贴网址。');
        }
        const rawList=Array.isArray(parsedJson) ? parsedJson : Array.isArray(parsedJson.rules) ? parsedJson.rules : [parsedJson];
        if(!rawList.length || rawList.length>20) throw new Error('单次请导入 1 至 20 条来源规则。');
        const items=rawList.map((entry,idx)=>{
          if(!entry || typeof entry!=='object' || Array.isArray(entry)) {
            return {valid:false,error:`第 ${idx+1} 项不是有效的规则对象。`,summary:{name:`规则 #${idx+1}`}};
          }
          const modeRaw=String(entry.mode ?? entry.模式 ?? 'authorized').trim().toLowerCase();
          const mode=(modeRaw==='browse' || modeRaw==='仅浏览' || modeRaw==='手动') ? 'browse' : 'authorized';
          const primaryUrl=normalizeWebInput(entry.url ?? entry.网址 ?? entry.首页 ?? entry.startUrl ?? entry.列表页);
          const startUrl=normalizeWebInput(entry.startUrl ?? entry.列表页 ?? primaryUrl);
          let hostDomain='';
          try { if(primaryUrl) hostDomain=new URL(primaryUrl).hostname.toLowerCase().replace(/^www\./,''); } catch {}
          const rawDomains=Array.isArray(entry.domains ?? entry.域名)
            ? (entry.domains ?? entry.域名)
            : typeof (entry.domains ?? entry.域名)==='string'
              ? String(entry.domains ?? entry.域名).split(/[,，\s]+/).filter(Boolean)
              : (hostDomain ? [hostDomain] : []);
          const domains=rawDomains.map(d=>String(d).trim().toLowerCase().replace(/^https?:\/\//,'').replace(/\/.*$/,'').replace(/^www\./,'')).filter(Boolean);
          let rawId=String(entry.id ?? entry.标识 ?? '').trim().toLowerCase().replace(/[^a-z0-9_-]+/g,'-').replace(/^-|-$/g,'').slice(0,48);
          if(!rawId && domains[0]) rawId='site-'+domains[0].replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,42);
          if(defaultRules.some(r=>r.id===rawId) || portals.some(r=>r.id===rawId && r.domains.join()!==domains.join())) {
            rawId=('custom-'+rawId).slice(0,48);
          }
          const name=String(entry.name ?? entry.名称 ?? domains[0] ?? `导入来源 ${idx+1}`).trim().slice(0,80);
          const permissionUrl=mode==='authorized'
            ? (normalizeWebInput(entry.permissionUrl ?? entry.许可说明 ?? primaryUrl) || '')
            : (normalizeWebInput(entry.permissionUrl ?? entry.许可说明) || undefined);
          const draft={
            ...entry,
            id:rawId,
            name,
            mode,
            url:primaryUrl || (startUrl ? new URL(startUrl).origin+'/' : ''),
            domains,
            ...(startUrl ? {startUrl} : {}),
            ...(permissionUrl ? {permissionUrl} : {}),
            detailPattern:entry.detailPattern ?? smartDefaultDetailPattern,
            dom:entry.network || entry.feed ? entry.dom : {...smartDefaultDom,...(entry.dom || {})},
            maxPages:entry.maxPages ?? 4,
          };
          delete draft.名称; delete draft.网址; delete draft.首页; delete draft.列表页; delete draft.域名; delete draft.模式; delete draft.标识; delete draft.许可说明;
          try {
            const validated=validateAdapter(draft);
            if(validated.domains.some(d=>d==='example.org' || d.endsWith('.example.org'))) {
              return {
                valid:false,
                error:'当前内容仍为模板占位域名（example.org），请替换为真实的招聘网站地址后再导入。',
                summary:{id:validated.id,name:validated.name,mode:validated.mode,domains:validated.domains,url:validated.url},
              };
            }
            if(scheduler.list().some(t=>t.platformId===validated.id && !['done','cancelled'].includes(t.status))) {
              return {
                valid:false,
                error:`来源「${validated.name}」当前有正在运行的任务，请先完成或取消任务后再更新。`,
                summary:{id:validated.id,name:validated.name,mode:validated.mode,domains:validated.domains,url:validated.url},
              };
            }
            const extractionKind=validated.network || validated.feed ? '授权数据接口 (API)' : entry.dom ? '自定义页面选择器' : '页面智能识别';
            return {
              valid:true,error:'',
              updatingExisting:custom().some(r=>r.id===validated.id),
              rule:validated,
              summary:{
                id:validated.id,name:validated.name,mode:validated.mode,
                domains:validated.domains,url:validated.url,startUrl:validated.startUrl||validated.url,
                permissionUrl:validated.permissionUrl||'',maxPages:validated.maxPages||4,extractionKind,
              },
            };
          } catch (err) {
            return {
              valid:false,
              error:err.message || '规则字段校验未通过，请检查网址与域名是否一致。',
              summary:{id:rawId,name,mode,domains,url:draft.url||''},
            };
          }
        });
        return {autoGeneratedFromUrl:false,items};
      }
      case 'adapter/custom-list':{
        return custom().map(rule=>({
          id:rule.id,
          name:rule.name,
          mode:rule.mode,
          url:rule.url,
          startUrl:rule.startUrl || rule.url,
          domains:rule.domains,
          baseId:sourceBaseId(rule),
          isBuiltInAuth:Boolean(sourceBaseId(rule)),
          extractionKind:rule.network || rule.feed ? '接口直连' : '页面提取',
        }));
      }
      case 'adapter/export':{
        const list=custom();
        const target=body?.all===true ? list : list.filter(r=>r.id===body?.id);
        if(!target.length) throw new Error('没有找到可导出的自定义来源规则。');
        const safeTitle=body?.all===true
          ? '全部自定义招聘来源规则'
          : String(target[0].name||target[0].id).replace(/[\\/:*?"<>|\s]+/g,'-').slice(0,40);
        const result=await dialog.showSaveDialog({
          defaultPath:`职途职达-${safeTitle}.json`,
          filters:[{name:'JSON 规则包',extensions:['json']}],
        });
        if(result.canceled)return false;
        const payload=target.length===1 ? target[0] : target;
        await writeFile(result.filePath,JSON.stringify(payload,null,2)+'\n','utf8');
        return true;
      }
      case 'adapter/remove':{
        const id=String(body?.id ?? '');
        if(!id || defaultRules.some(r=>r.id===id)) throw new Error('系统内置来源不支持移除。');
        const target=custom().find(r=>r.id===id);
        if(!target) throw new Error('找不到要移除的自定义来源。');
        for(const task of scheduler.list().filter(t=>t.platformId===id && t.status!=='done')) scheduler.cancel(task.id);
        const opened=openedSources.get(id);
        if(opened && !opened.win.isDestroyed()) opened.win.close();
        store.putSetting('adapters',custom().filter(r=>r.id!==id));
        reload();
        notify('tasks-updated');
        return true;
      }
      case 'adapter/template':{
        const result=await dialog.showSaveDialog({defaultPath:'招聘来源规则模板.json',filters:[{name:'JSON',extensions:['json']}]});
        if(result.canceled)return false;
        await writeFile(result.filePath,JSON.stringify(adapterTemplate,null,2)+'\n','utf8');
        return true;
      }
      case 'adapter/preset':
      case 'adapter/install':{
        const supplied=name==='adapter/preset'?{...presetRules.find(preset=>preset.id===body?.id),confirmed:body?.confirmed}:body;
        const {confirmed,...input}=supplied || {};
        const rule=validateAdapter(input);
        if(defaultRules.some(r=>r.id===rule.id) || portals.some(r=>r.id===rule.id && r.domains.join()!==rule.domains.join()))throw new Error('请为新来源使用独立标识。');
        if(scheduler.list().some(t=>t.platformId===rule.id && !['done','cancelled'].includes(t.status)))throw new Error('请先完成或取消这个来源的现有任务。');
        if(rule.mode==='authorized' && !confirmed && !(await dialog.showMessageBox({type:'question',message:'确认此来源许可自动读取岗位？',detail:`许可说明：${rule.permissionUrl}\n岗位列表：${rule.startUrl}`,buttons:['取消','确认接入'],defaultId:0,cancelId:0})).response)throw new Error('已取消。');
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
        return {...config,configured:ranking.configured,canSave:await modelSettings.available(),presets:modelPresets,protocols:modelProtocols,lastProbe,usage:ai.usage(),cap:Number.isFinite(ai.limit)?ai.limit:0};
      }
      case 'model/list':{
        const connection=modelConnection(body);
        const current=await modelSettings.load();
        let key=modelLookupKey(body?.key);
        if(!key&&body?.profileId) {
          const detail=modelSettings.profileDetail(body.profileId);
          if(sameModelDestination(detail.connection,connection))key=await modelSettings.profileKey(body.profileId);
        }
        if(!key&&sameModelDestination(current.connection,connection))key=current.key;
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
        const service=modelService(store,{key,model:detail.model,connection:detail.connection,cap:Number.isFinite(ai.limit)?ai.limit:0,request:modelRequest});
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
      case 'portal-links':{
        const keyword=String(body?.keyword ?? profile?.titles?.[0] ?? '').trim().slice(0,80);
        const city=String(body?.city ?? profile?.cities?.[0] ?? '').trim().slice(0,40);
        return searchSources().map(source=>{
          const domain=source.domains[0];
          const terms=[city && `"${city}"`,keyword && `"${keyword}"`].filter(Boolean).join(' ');
          const query=`site:${domain}${terms?' '+terms:''}`;
          return {
            id:source.id,name:source.name,url:source.url,query,
            directUrl:buildDirectSearchUrl(source,keyword,city),
            searchUrl:'https://cn.bing.com/search?'+new URLSearchParams({q:query}),
          };
        });
      }
      case 'jobs/import':{
        const preview=body?.preview===true;
        const acquisition={id:'batch-import',name:'批量导入',at:new Date().toISOString()};
        const result=store.importJobBatch(body?.text,{preview,acquisition,selectedRows:body?.selectedRows});
        if(!preview)onIngest(result);
        return result;
      }
      case 'jobs/import-file':{
        const rawBytes=body?.bytes;
        const buffer=rawBytes instanceof ArrayBuffer ? Buffer.from(rawBytes)
          : ArrayBuffer.isView(rawBytes) ? Buffer.from(rawBytes.buffer,rawBytes.byteOffset,rawBytes.byteLength)
          : Array.isArray(rawBytes) ? Buffer.from(rawBytes) : null;
        if(!buffer?.length || buffer.length>8*1024*1024) throw new Error('请选择 8 MB 以内的 Excel 或 CSV 文件。');
        const ext=extname(String(body?.filename||'jobs.xlsx')).toLowerCase();
        const tableRows=extractSheetRows(buffer,ext);
        const preview=body?.preview!==false;
        const acquisition={id:'batch-import',name:'批量导入',at:new Date().toISOString()};
        const result=store.importJobBatch(tableRows,{preview,acquisition,selectedRows:body?.selectedRows});
        if(!preview)onIngest(result);
        return result;
      }
      case 'jobs/import-template':{
        const result=await dialog.showSaveDialog({defaultPath:'职途职达岗位批量导入模板.xlsx',filters:[{name:'Excel 工作簿',extensions:['xlsx']}]});
        if(result.canceled)return false;
        const sampleSite=searchSources()[0];
        const sampleHost=sampleSite?.domains?.[0] ? 'https://careers.company-example.cn/jobs/1001' : 'https://careers.company-example.cn/jobs/1001';
        const templateRows=[
          ['岗位名称','公司名称','工作地点','薪资待遇','职位链接','职位描述'],
          ['高级产品经理','示例数字科技有限公司','西安高新区','18-25K·14薪',sampleHost,'负责B端产品规划、需求调研、原型设计与研发协同交付。'],
          ['数据分析师','示例信息技术集团','上海浦东新区','15-22K','https://careers.company-example.cn/jobs/1002','负责核心业务指标建设、SQL分析建模与数据看板搭建。'],
        ];
        await writeFile(result.filePath,xlsx([{name:'岗位导入清单',rows:templateRows,widths:[22,26,16,18,44,54]}]));
        return true;
      }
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
