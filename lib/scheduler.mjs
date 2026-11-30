import { randomInt, randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { atPath, completePageRows, decodeJobJson, detectVerification, extractPage, jobDetailUrl, permitted, mapFeed, mergePageRows, normalizedPageRows, scrollPage, watchPageJson } from './adapter.mjs';
import { matchingTitles } from './match.mjs';

export function startScheduler({ store, sessions, rules, ingest, notify, onHandover = () => {}, onIngest = () => {},
  read = extractPage, detect = detectVerification, scroll = scrollPage, watch = watchPageJson,
  handoverMs = 300000, interval = () => randomInt(3000, 7001) }) {
  let tasks = store.getSetting('tasks', []).map(task => ['running','waiting','queued'].includes(task.status) ?
    { ...task, status:'suspended', message:'上次退出时尚未完成' } : task);
  let draining, stopped = false;
  // 并行执行池：多个求职方向的任务可同时运行；同一来源同时只跑一个，避免同一站点并发触发风控。
  const live = new Map();
  const maxParallel = () => Math.max(1, Math.min(4, Number(process.env.CAREER_RADAR_PARALLEL_TASKS) || 2));
  const finished = task => ['done','cancelled'].includes(task.status);
  const nextAccess = new Map();
  function persist() { store.putSetting('tasks', tasks); notify(); }
  persist();
  function check(task, state) {
    if (stopped || state.controller.signal.aborted || task.status === 'suspended') throw new Error('任务已挂起。');
  }
  async function paced(rule, url, signal, action) {
    const host = new URL(url).hostname;
    const domain = rule.domains.find(item => host === item || host.endsWith('.' + item)) || host;
    const remaining = (nextAccess.get(domain) || 0) - Date.now();
    if (remaining > 0) await delay(remaining, undefined, { signal });
    signal.throwIfAborted();
    try { return await action(); }
    finally {
      if (!stopped) nextAccess.set(domain, Date.now() + (typeof interval === 'function' ? interval() : interval));
    }
  }
  async function readJson(rule, url, state) {
    const response = await sessions.get(rule).fetch(url, { redirect:'error', credentials:rule.feed.useSession === true ? 'include' : 'omit',
      signal: AbortSignal.any([state.controller.signal, AbortSignal.timeout(15000)]) });
    if (!response.ok || !response.headers.get('content-type')?.includes('json')) {
      await response.body?.cancel();
      if ([429,503].includes(response.status)) {
        const header = response.headers.get('retry-after');
        const now = Date.now();
        const after = header && /^\d+$/.test(header) ? now + Number(header) * 1000 : Date.parse(header);
        const retryAt = Math.max(now + 3000, Number.isFinite(after) ? after : now + 60000);
        throw Object.assign(new Error('来源暂缓请求，请等待到 ' + new Date(retryAt).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai'}) + ' 后恢复。'),{retryAt});
      }
      throw new Error('授权接口未返回岗位 JSON。');
    }
    const chunks = [];
    let length = 0;
    for await (const chunk of response.body) {
      length += chunk.byteLength;
      if (length > 2e6) throw new Error('接口响应超过 2 MB。');
      chunks.push(chunk);
    }
    return decodeJobJson(Buffer.concat(chunks));
  }
  async function readFeed(rule, task, state) {
    const json = await readJson(rule,task.url,state);
    const mapping = rule.feed;
    let next = mapping.nextField ? atPath(json,mapping.nextField) : '';
    if (next && mapping.cursorParam) {
      if (typeof next !== 'string' || next.length > 900) throw new Error('来源返回无效分页游标。');
      const page = new URL(task.url);
      page.searchParams.set(mapping.cursorParam,next);
      next = page.href;
    }
    return { rows:mapFeed(json,mapping),next };
  }
  async function verifyAvailability(rule, task, state) {
    const mapping = rule.feed.status;
    const ids = store.sourceOpenIds(rule.id);
    for (let offset = 0; offset < ids.length; offset += 100) {
      check(task,state);
      const batch = ids.slice(offset,offset + 100);
      const url = new URL(mapping.url);
      url.searchParams.set(mapping.idsParam,batch.join(','));
      const json = await paced(rule,url.href,state.controller.signal,() => readJson(rule,url.href,state));
      check(task,state);
      const items = atPath(json,mapping.items);
      if (!Array.isArray(items) || items.length > 100) throw new Error('来源未返回有效的岗位状态。');
      const wanted = new Set(batch), statuses = new Map();
      for (const row of items) {
        const id = String(atPath(row,mapping.idField) ?? '');
        const status = atPath(row,mapping.stateField);
        if (wanted.has(id) && ['active','closed','unknown'].includes(status)) statuses.set(id,status);
      }
      if (statuses.size !== batch.length) throw new Error('来源返回的岗位状态不完整，原状态已保留。');
      const updated = store.setSourceAvailability(rule.id,statuses);
      if (updated) onIngest({ added:0,updated,rejected:0 },task);
    }
    Object.assign(task,{ status:'done',phase:null,message:'',finishedAt:new Date().toISOString() });
    persist();
  }
  async function load(win,url,signal) {
    let timer;
    const onAbort = () => { if (!win.isDestroyed()) win.destroy(); };
    signal.addEventListener('abort', onAbort, { once:true });
    try {
      await Promise.race([win.loadURL(url), new Promise((_,reject) => {
        timer = setTimeout(() => reject(new Error('页面加载超时。')), 30000);
      })]);
    } finally { clearTimeout(timer); signal.removeEventListener('abort',onAbort); }
  }

  async function requireVerificationCleared(task, rule, state, watcher) {
    let challenged = false;
    for (;;) {
      check(task, state);
      if (!permitted(rule, state.win.webContents.getURL())) throw new Error('页面超出来源范围。');
      if (!await detect(state.win, rule)) break;
      challenged = true;
      watcher?.reset?.();
      await new Promise((resolve, reject) => {
        const signal = state.controller.signal;
        const finish = error => {
          clearTimeout(state.timer);
          state.timer = undefined;
          signal.removeEventListener('abort', abort);
          state.continue = null;
          error ? reject(error) : resolve();
        };
        const abort = () => finish(new Error('窗口已关闭，断点已保存。'));
        state.continue = () => finish();
        state.timer = setTimeout(() => finish(new Error('等待已超时，断点已保存。')), handoverMs);
        signal.addEventListener('abort', abort, { once:true });
        if (signal.aborted) { abort(); return; }
        task.status = 'waiting';
        task.message = '请完成原站验证后点击继续';
        task.deadline = new Date(Date.now() + handoverMs).toISOString();
        persist();
        state.win.setAlwaysOnTop(true);
        state.win.show();
        state.win.focus();
        onHandover({ id:task.id, platformId:rule.id, name:rule.name, deadline:task.deadline },state.win);
      });
    }
    if (task.status === 'waiting') {
      task.status = 'running';
      task.message = '';
      task.deadline = null;
      state.win.setAlwaysOnTop(false);
      state.win.hide();
      persist();
    }
    return challenged;
  }

  async function readWindow(task, rule, state) {
    const signal = state.controller.signal;
    if (!state.win) {
      state.win = sessions.create(rule, false);
      state.win.once('closed', () => state.controller.abort());
      if (rule.network) await load(state.win,'about:blank',signal);
    }
    const watcher = await watch(state.win, rule.network, signal);
    try {
      await load(state.win,task.url,signal);
      await requireVerificationCleared(task, rule, state, watcher);
      if (rule.scroll) {
        await scroll(state.win);
        await delay(350, undefined, { signal });
        await requireVerificationCleared(task, rule, state, watcher);
      }
      const base = state.win.webContents.getURL();
      let json = await watcher?.read();
      if (await requireVerificationCleared(task, rule, state, watcher)) json = await watcher?.read(0);
      const networkRows = normalizedPageRows(rule,base,json?.rows).filter(row => !json?.sniffed || jobDetailUrl(rule,row.url));
      if (completePageRows(networkRows)) {
        return { rows:networkRows, next:json.next, base };
      }
      let page = await read(state.win,rule);
      // 客户端渲染站点兜底：load 后内容未挂载导致空结果时，等待后重读一次（对任何站点通用）。
      if (!page.verification && !page.rows?.length && !stopped) {
        await delay(1600, undefined, { signal });
        check(task,state);
        page = await read(state.win,rule);
      }
      while (page.verification) {
        await requireVerificationCleared(task,rule,state,watcher);
        json = null;
        page = await read(state.win,rule);
      }
      const pageUrl = state.win.webContents.getURL();
      const visible = normalizedPageRows(rule,pageUrl,page.rows);
      const samePage = json && pageUrl===base;
      return { rows:mergePageRows(rule,samePage?networkRows:[],visible), next:(samePage && json.next) || page.next, base:pageUrl };
    } finally { watcher?.close(); }
  }

  async function run(task,rule,state) {
    if (task.phase === 'availability') {
      if (!rule.feed?.status) throw new Error('来源已变更岗位状态规则。');
      return verifyAvailability(rule,task,state);
    }
    const visited = new Set(task.visited);
    while (task.pages < rule.maxPages) {
      check(task,state);
      if (visited.has(task.url)) throw new Error('下一页地址重复，请检查来源配置。');
      let result;
      if (rule.feed && !rule.network && !task.usePage) {
        try { result = await paced(rule,task.url,state.controller.signal,() => readFeed(rule,task,state)); }
        catch (e) {
          check(task,state);
          if (e.retryAt || task.pages || !rule.dom || !rule.startUrl) throw e;
          task.usePage = true;
          task.url = searchUrl(rule.startUrl, rule, task.criteria);
          persist();
        }
      }
      if (!result) result = await paced(rule,task.url,state.controller.signal,() => readWindow(task,rule,state));
      check(task,state);
      const base = result.base || task.url;
      const pendingVerification = Boolean(rule.feed?.status && !rule.network && !task.usePage);
      const rows = normalizedPageRows(rule,base,result.rows).filter(row => !pendingVerification || typeof row.externalId === 'string' && row.externalId.trim())
        .map(row=>({...row,pendingVerification,allowIncomplete:Boolean(row.title || row.company || jobDetailUrl(rule,row.url))}));
      const next = allowedLink(rule,result.next,base);
      visited.add(task.url);
      const pages = task.pages + 1;
      const done = !next || pages >= rule.maxPages;
      const verifying = done && pendingVerification;
      let checkpoint, stats;
      store.transaction(() => {
        stats = ingest(rule,'web',rows);
        checkpoint = { ...task, url:next && !done ? next : task.url, pages, visited:[...visited],
          added:task.added + stats.added, updated:task.updated + stats.updated,
          rejected:task.rejected + stats.rejected + (result.rows?.length || 0) - rows.length,
          status:done && !verifying ? 'done' : 'running', phase:verifying ? 'availability' : null,
          finishedAt:done && !verifying ? new Date().toISOString() : undefined, message:'' };
        store.putSetting('tasks',tasks.map(item => item === task ? checkpoint : item));
      });
      Object.assign(task,checkpoint);
      notify(); onIngest(stats,task);
      if (verifying) return verifyAvailability(rule,task,state);
      if (done) return;
    }
  }
  function startTask(task) {
    const rule = rules().find(r => r.id === task.platformId);
    const state = { controller:new AbortController(), task };
    live.set(task.id,state);
    void (async () => {
      try {
        if (!rule || rule.mode !== 'authorized' || !permitted(rule,task.url)) throw new Error('来源配置已更改。');
        if (!task.startedAt) {
          const remaining=cooldown(rule);
          const prior=store.getSetting('feed:run:'+rule.id);
          if (task.runId && remaining>0 && prior!==task.runId) {
            throw Object.assign(new Error('来源要求间隔后再同步，到时可继续本任务。'),{retryAt:Date.now()+remaining});
          }
          task.startedAt = Date.now();
          if (rule.feed?.minInterval) {
            store.putSetting('feed:start:' + rule.id, task.startedAt);
            store.putSetting('feed:run:' + rule.id,task.runId ?? '');
          }
        }
        task.status='running'; task.retryAt=null; task.message=''; persist();
        await run(task,rule,state);
      } catch (e) {
        if (!finished(task) && task.status!=='suspended') {
          Object.assign(task,{status:'suspended',retryAt:e.retryAt || null,message:e.message,deadline:null});
          persist();
        }
      }
      finally {
        clearTimeout(state.timer);
        state.controller.abort();
        if (state.win && !state.win.isDestroyed()) state.win.destroy();
        live.delete(task.id);
        runQueued();
      }
    })();
  }
  async function drain() {
    // 填满并行槽位：跳过同来源已在运行的任务（同一站点并发会触发风控）。
    for (;;) {
      if (stopped || live.size >= maxParallel()) return;
      const next = tasks.find(t => t.status==='queued' && !live.has(t.id) &&
        ![...live.values()].some(state => state.task.platformId === t.platformId));
      if (!next) return;
      startTask(next);
    }
  }
  function cooldown(rule) {
    return store.getSetting('feed:start:' + rule.id, 0) + (rule.feed?.minInterval || 0) - Date.now();
  }
  function runQueued() {
    if (!draining && !stopped) draining = Promise.resolve().then(drain).finally(() => { draining = null; });
  }
  function plannedTasks(rule,profile,runId) {
    const titles=runId ? matchingTitles(profile) : profile.titles;
    const fallbackTitle=runId ? '' : profile.currentRole || '';
    const pairs = (titles?.length ? titles : [fallbackTitle]).flatMap(title =>
      (profile.cities?.length ? profile.cities : ['']).map(city => ({title,city})));
    const searches = new Set();
    return pairs.flatMap(terms => {
      const url=searchUrl(rule.network ? rule.startUrl : rule.feed?.url || rule.startUrl,rule,terms);
      if (searches.has(url)) return [];
      searches.add(url);
      const criteria=runId ? Object.fromEntries(Object.entries(terms).filter(([key])=>rule.search?.[key])) : terms;
      return [{ id:randomUUID(), platformId:rule.id, profileId:profile.id, ...(runId?{runId}:{}), criteria, url, visited:[], pages:0,
        added:0, updated:0, rejected:0, status:'queued', message:'' }];
    });
  }
  function enqueueBatch(ids,profile,{skipUnavailable=false,runId,record}={}) {
    const available = rules();
    const pending = tasks.filter(task => !finished(task));
    const busy = new Set(pending.filter(task=>!runId || task.profileId===profile.id).map(task => task.platformId));
    const started=[], skipped=[], reasons=[], queuedTasks=[];
    for (const id of new Set(ids)) {
      const rule = available.find(item => item.id === id);
      if (rule?.mode !== 'authorized') throw new Error('此来源仅支持主动浏览和当前页提取。');
      const remaining = cooldown(rule);
      if (busy.has(id) || remaining > 0) {
        if (skipUnavailable) {
          skipped.push(rule.name);
          reasons.push({id,name:rule.name,reason:busy.has(id)?'该来源已有同一方向的任务待处理':`来源暂缓同步，约 ${Math.ceil(remaining / 60000)} 分钟后可运行`});
          continue;
        }
        if (busy.has(id)) throw new Error('请先处理该来源的已有任务。');
        throw new Error('该来源的下一次同步需等待约 ' + Math.ceil(remaining / 60000) + ' 分钟。');
      }
      queuedTasks.push(...plannedTasks(rule,profile,runId));
      started.push(rule.name);
    }
    const result = {started,skipped};
    Object.defineProperties(result,{
      reasons:{value:reasons,enumerable:false},
      queuedTasks:{value:queuedTasks,enumerable:false},
    });
    if (!started.length && !record) return result;
    const queued = pending.concat(queuedTasks,tasks.filter(finished).slice(-50));
    store.transaction(() => {
      if (started.length) store.putSetting('tasks',queued);
      record?.(result,queuedTasks,reasons);
    });
    if (started.length) tasks = queued;
    notify();
    runQueued();
    return result;
  }
  return { enqueue:(id,profile)=>enqueueBatch([id],profile), enqueueBatch, available:rule=>cooldown(rule) <= 0, list:()=>structuredClone(tasks), parallelInfo:()=>({limit:maxParallel(),active:live.size}), diagnostics:()=>({
    taskRunning:live.size>0, windowOpen:[...live.values()].some(state=>state.win && !state.win.isDestroyed()), handoverTimer:[...live.values()].some(state=>Boolean(state.timer)),
  }), resume(id) {
    const task=tasks.find(t=>t.id===id);
    const state=live.get(id);
    if (task?.status==='waiting' && state?.task===task) return state.continue?.();
    if (task?.status!=='suspended') throw new Error('此任务无法恢复。');
    if (task.retryAt > Date.now()) throw new Error(task.message+' 可继续时间 '+new Date(task.retryAt).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai'})+'。');
    Object.assign(task,{status:'queued',message:'',deadline:null}); persist(); runQueued();
  }, pause(id) {
    const task=tasks.find(t=>t.id===id);
    if (!task || !['queued','running','waiting'].includes(task.status)) throw new Error('此任务无法暂停。');
    Object.assign(task,{status:'suspended',message:'已手动暂停，继续时从已保存进度恢复。',deadline:null});
    const state=live.get(id);
    if (state?.task===task) state.controller.abort();
    persist();
  }, cancel(id) {
    const task=tasks.find(t=>t.id===id);
    if (!task || finished(task)) return;
    Object.assign(task,{status:'cancelled',finishedAt:new Date().toISOString(),deadline:null,message:'任务已取消，已入库岗位保留。'});
    const state=live.get(id);
    if (state?.task===task) state.controller.abort();
    persist();
  }, async close() {
    stopped=true;
    for(const state of live.values()) { state.controller.abort(); if(state.win && !state.win.isDestroyed()) state.win.destroy(); }
    live.clear();
    nextAccess.clear();
    for(const t of tasks) if(['running','waiting','queued'].includes(t.status)) {
      Object.assign(t,{status:'suspended',deadline:null,message:'工作台已关闭，从已保存进度继续。'});
    }
    persist();
    await draining;
  } };
}
function allowedLink(rule,value,base) {
  return typeof value === 'string' && value.trim() ? permitted(rule,URL.parse(value,base)?.href) : '';
}
function searchUrl(base,rule,criteria) {
  const url = new URL(base);
  for(const key of ['title','city']) if(rule.search?.[key] && criteria[key]) url.searchParams.set(rule.search[key],criteria[key]);
  return url.href;
}
