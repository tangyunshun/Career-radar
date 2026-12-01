import { openData } from './json-data.mjs';
import { pageJobKey } from './adapter.mjs';
import { fingerprint, sourceIdentity } from './identity.mjs';
import { randomInt, randomUUID } from 'node:crypto';
import { assess, groupJobs, matchingTitles, normalizeProfile, statuses } from './match.mjs';
import { clean, fold, includesTerm, isoDate, jobText, jobTitle, salaryLabel, urlKey, webUrl } from './text.mjs';
import { parseBoard, portalFor, portals } from './sources.mjs';
import { portalDetailUrl } from './portal-search.mjs';
import { readJobBatch } from './job-import.mjs';

export const zone = 'Asia/Shanghai';
export const localDay = (date = new Date()) => new Intl.DateTimeFormat('sv-SE', { timeZone: zone }).format(date);
export const defaultSchedule = { mode: 'off', start: '09:00', end: '11:00', nextAt: null };

export function nextSchedule(schedule, now = new Date(), afterToday = false) {
  if (schedule.mode === 'off') return { ...schedule, nextAt: null };
  const day = localDay(now);
  const start = Date.parse(day + 'T' + schedule.start + ':00+08:00');
  const end = schedule.mode === 'window' ? Date.parse(day + 'T' + schedule.end + ':00+08:00') : start;
  let lower = Math.max(start, Math.ceil(now.getTime() / 60000) * 60000);
  let upper = end;
  const lastAutomaticAt = Date.parse(schedule.lastAutomaticAt);
  if (lower > upper || afterToday || Number.isFinite(lastAutomaticAt) && localDay(new Date(lastAutomaticAt)) >= day) {
    lower = start + 86400000;
    upper = end + 86400000;
  }
  const minute = upper > lower ? randomInt((upper - lower) / 60000 + 1) : 0;
  return { ...schedule, nextAt: new Date(lower + minute * 60000).toISOString() };
}

const byNewest = (a, b) => (b.firstSeen ?? '').localeCompare(a.firstSeen ?? '');

function sourceSalary(row, previous) {
  const label = salaryLabel(row.salary);
  const currency = clean(row.salaryCurrency).toUpperCase();
  const period = ({year:'year',yearly:'year',annual:'year',month:'month',monthly:'month',
    week:'week',weekly:'week',day:'day',daily:'day',hour:'hour',hourly:'hour'})[clean(row.salaryPeriod).toLowerCase()];
  const max = row.salaryMax;
  if (/^[A-Z]{3}$/.test(currency) && period && Number.isFinite(max) && max > 0) {
    const min = Number.isFinite(row.salaryMin) && row.salaryMin > 0 && row.salaryMin <= max ? row.salaryMin : null;
    const unit = { year:'年',month:'月',week:'周',day:'天',hour:'小时' }[period];
    return {currency,period,min,max,label:label || currency + ' ' + (min ? min + '–' : '最高 ') + max + ' / ' + unit };
  }
  return label ? { label } : previous || { label:'' };
}

export function openStore(path, openDatabase = openData) {
  const db = openDatabase(path);
  const { transaction } = db;
  const getSetting = (key, fallback = null) => db.get('settings', key) ?? fallback;
  const putSetting = (key, data) => db.set('settings', key, data);
  const readProfile = (profile) => profile && { ...normalizeProfile(profile), id: profile.id };
  const getProfiles = () => db.values('profiles').map(readProfile);
  const getProfile = id => readProfile(db.get('profiles', id));
  const getSources = () => db.values('sources');
  const putSource = source => db.set('sources', source.id, source);
  const getJob = id => db.get('jobs', id);
  const putJob = job => db.set('jobs', job.id, job);
  const getTrack = id => db.get('tracking', id);
  const putTrack = (id, data) => db.set('tracking', id, data);
  const allJobs = () => db.values('jobs').filter(job => job.active || getTrack(job.id));
  const log = (id, action, at = new Date().toISOString(), detail = '', channel = '') =>
    db.set('history', id, [{ action, at, detail, channel }, ...(db.get('history', id) ?? [])]);
  const getSchedule = () => getSetting('schedule', defaultSchedule);

  if (!getProfiles().length) {
    transaction(() => {
      const profile = { ...normalizeProfile({}), id: randomUUID() };
      db.set('profiles', profile.id, profile);
      putSetting('profile', profile.id);
    });
  }
  const activeProfile = () => getProfile(getSetting('profile')) ?? getProfiles()[0];

  function updateProfile(body) {
    const current = getProfile(body.id);
    if (body.id && !current) throw new Error('找不到这个求职方向。');
    if (!current && getProfiles().length >= 10) throw new Error('最多可保存 10 个求职方向。');
    const profile = { ...normalizeProfile({ ...current, ...body }), id: current?.id ?? randomUUID() };
    return transaction(() => {
      db.set('profiles', profile.id, profile);
      putSetting('profile', profile.id);
      return profile;
    });
  }

  function putProfile(body) {
    const current=getProfile(body?.id);
    if (!body?.id) throw new Error('缺少求职方向编号。');
    if (!current && getProfiles().length >= 10) throw new Error('最多可保存 10 个求职方向。');
    const profile={...normalizeProfile({...current,...body}),id:body.id};
    return transaction(()=>{
      db.set('profiles',profile.id,profile);
      return profile;
    });
  }
  function selectProfile(id) {
    if (!getProfile(id)) throw new Error('找不到这个求职方向。');
    putSetting('profile', id);
  }

  function addSource({ name, board }) {
    const parsed = parseBoard(board);
    const label = clean(name, 70);
    if (!label) throw new Error('请输入雇主名称。');
    if (db.get('sources', parsed.id)) throw new Error('这个职位源已添加。');
    if (getSources().length >= 30) throw new Error('最多可添加 30 个职位源。');
    const source = { ...parsed, name: label, enabled: true, lastSuccess: null, lastCheck: null, count: null, error: '' };
    putSource(source);
    return source;
  }

  function setSourceEnabled(id, enabled) {
    const source = db.get('sources', id);
    if (!source) throw new Error('找不到这个职位源。');
    putSource({ ...source, enabled: enabled === true });
  }

  function saveEmployer(body) {
    const name = clean(body.name, 80);
    const channels = [['website', '招聘官网'], ['recruiting', '招聘平台公司页'], ['wechat', '微信公众号文章'], ['miniProgram', '微信小程序分享链接']];
    const employer = { id: clean(body.id, 100) || randomUUID(), name };
    if (!name) throw new Error('请填写目标企业名称。');
    for (const [key, label] of channels) {
      employer[key] = webUrl(body[key]);
      if (clean(body[key], 2000) && !employer[key]) throw new Error(label + '需要有效的 HTTPS 地址。');
    }
    const feed = clean(body.board, 2000);
    let parsed = null;
    if (feed) parsed = parseBoard(feed);
    else if (employer.website) {
      try { parsed = parseBoard(employer.website); } catch { /* Save the website as a navigation link. */ }
    }
    if (!channels.some(([key]) => employer[key]) && !parsed) throw new Error('至少填一个企业入口，或添加一个支持自动同步的职位板。');
    return transaction(() => {
      const saved = getSetting('targetEmployers', []);
      const index = saved.findIndex((item) => item.id === employer.id);
      if (index < 0 && saved.length >= 50) throw new Error('最多可保存 50 家目标企业。');
      if (parsed) {
        const current = db.get('sources', parsed.id);
        if (!current) addSource({ name, board: parsed.board });
        else if (!current.enabled) setSourceEnabled(parsed.id, true);
      }
      employer.sourceId = parsed?.id ?? '';
      employer.board = parsed?.board ?? '';
      if (index < 0) saved.push(employer);
      else saved[index] = employer;
      putSetting('targetEmployers', saved);
      return employer;
    });
  }

  function setJobHidden(id, hidden) {
    const { track } = detail(id);
    return transaction(() => {
      const job = getJob(id);
      const group = groupJobs(allJobs()).find((items) => items.some((entry) => entry.id === id)) ?? [job];
      for (const entry of group) {
        const previous = getTrack(entry.id);
        if (!previous && entry.id !== id) continue;
        const item = previous ?? track;
        putTrack(entry.id, { ...item, hidden: hidden === true, status: item.status === 'hidden' ? 'saved' : item.status,
          changedAt: item.changedAt ?? new Date().toISOString() });
      }
      log(id, hidden ? '从结果移除' : '恢复显示');
    });
  }

  function saveSync(id, received, now, error = '') {
    const source = db.get('sources', id);
    if (!source) throw new Error('找不到这个职位源。');
    if (error) { putSource({ ...source, lastCheck: now, error }); return null; }
    return transaction(() => {
      const open = allJobs().filter(job => job.active && job.sourceId === id);
      const incoming = new Set();
      let added = 0, closed = 0;
      for (const job of received) {
        const before = getJob(job.id);
        if (!before) added++;
        incoming.add(job.id);
        putJob({ ...job, firstSeen: before?.firstSeen ?? now, lastVerified: now, closedAt: null, active: true });
      }
      for (const job of open) {
        if (incoming.has(job.id)) continue;
        putJob({ ...job, active: false, closedAt: now });
        closed++;
      }
      putSource({ ...source, count: received.length, lastCheck: now, lastSuccess: now, error: '' });
      return { added, closed, count: received.length };
    });
  }

  function saveJob(body, existing, acquisition) {
    const title = clean(body.title), company = clean(body.company), url = webUrl(body.url);
    if (!title || !company || !url) throw new Error('请填写岗位名称、公司和有效的 HTTPS 原站链接。');
    const portal = portalFor(url);
    const reference = body.reference === true;
    const browserCapture = body.browserCapture === true;
    const batchImport = body.batchImport === true;
    if (browserCapture && !portalDetailUrl(portal?.id, url)) throw new Error('请导入具体岗位的详情链接。回到原站，打开这个岗位后再导入。');
    if (browserCapture && !clean(body.location)) throw new Error('请补充原站岗位的工作城市。');
    if (reference && !portal) throw new Error('公开岗位记录需要国内招聘网站的原始链接。');
    const id = 'manual/' + urlKey(url);
    const contact = clean(body.contactUrl, 2000);
    const email = /^[^\s@?%]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(contact) ? contact : '';
    const apply = clean(body.applyUrl, 2000);
    if (contact && !email && !webUrl(contact)) throw new Error('联系入口应为 HTTPS 链接或公开招聘邮箱。');
    if (apply && !webUrl(apply)) throw new Error('投递入口应为 HTTPS 链接。');
    const now = new Date().toISOString();
      const key = existing?.id ?? id;
      if (!existing || acquisition || reference && existing.manual && !batchImport) {
        putJob({
          id: key, title, company, url, fingerprint: fingerprint({ title, company, location: body.location }), sourceId: portal?.id ?? 'manual', sourceName: portal?.name ?? (clean(body.sourceName, 120) || '原站链接'),
          location: clean(body.location, 500), description: clean(body.description, 40000) || (acquisition && existing?.description) || '',
          applyUrl: webUrl(apply) || (acquisition && existing?.applyUrl) || (portal ? url : ''),
          contactUrl: email ? 'mailto:' + email : webUrl(contact) || (acquisition && existing?.contactUrl) || (portal?.contactViaDetail ? url : ''),
          salary: { label: clean(body.salary, 500) || (acquisition && existing?.salary?.label) || '' }, workMode: '', type: '', postedAt: isoDate(body.postedAt),
          updatedAt: null, firstSeen: existing?.firstSeen ?? now, lastVerified: reference ? now : null,
          closedAt: null, manual: !acquisition, reference, browserCapture, batchImport, acquisition, active: true,
        });
      }
      if (!acquisition && !reference && !getTrack(key)) {
        putTrack(key, { status: 'saved', note: '', nextFollowUp: '', changedAt: now });
        log(key, '已收藏', now);
      }
      return { id: key, existed: Boolean(existing) };
  }

  function manualJob(body) {
    return transaction(() => {
      const url = webUrl(body.url);
      const existing = url && allJobs().find((job) => urlKey(job.url) === urlKey(url));
      return saveJob(body, existing);
    });
  }

  function importJobBatch(text, { preview = false, verified = false, acquisition, selectedRows } = {}) {
    const { jobs: parsedJobs, rows } = readJobBatch(text, Boolean(acquisition));
    const selectedSet = Array.isArray(selectedRows) ? new Set(selectedRows.map(Number)) : null;
    const jobs = !preview && selectedSet ? parsedJobs.filter((job) => selectedSet.has(job.row)) : parsedJobs;
    const profile = activeProfile();
    function prepare() {
      const known = new Map(allJobs().map((job) => [urlKey(job.url), job]));
      return jobs.map((job) => {
        const existing = known.get(urlKey(job.url));
        const match = assess(existing ?? { ...job, sourceId: portalFor(job.url)?.id, salary: { label: job.salary } }, profile);
        return { job, existing, match };
      });
    }
    const summarize = (entries) => entries.map(({ job, existing, match }) => ({
      ...job, exists: Boolean(existing), score: match.score, candidate: match.recommended || match.related,
      outsideTarget: match.outsideTarget,
    }));
    if (preview) return { items: summarize(prepare()), rows };
    return transaction(() => {
      const entries = prepare();
      for (const { job, existing } of entries) {
        if (!existing || acquisition) saveJob({ ...job, batchImport: !acquisition || acquisition?.id === 'batch-import', reference: verified }, existing, acquisition);
      }
      const items = summarize(entries);
      return { items, rows, added: items.filter((item) => !item.exists).length, duplicates: items.filter((item) => item.exists).length };
    });
  }

  function ingest(source, kind, rows) {
    if (!Array.isArray(rows) || rows.length > 500) throw new Error('单批最多接收 500 条岗位。');
    return transaction(() => {
      const at = new Date().toISOString();
      const pool = db.values('jobs');
      const bySource = new Map(), byPrint = new Map(), byWebLink = new Map();
      const linkKey = (id,url)=>JSON.stringify([id,id===source.id?pageJobKey(source,url):urlKey(url)]);
      function referencesFor(job) {
        if (job.references) return job.references;
        const legacy = { sourceId: job.sourceId, sourceName: job.sourceName, kind: 'web', url: job.url, externalId: '' };
        return [{ ...legacy, key: sourceIdentity(legacy) }];
      }
      function index(job) {
        for (const ref of referencesFor(job)) {
          bySource.set(ref.key, job);
          if (ref.kind==='web') byWebLink.set(linkKey(ref.sourceId,ref.url),{job,ref});
        }
        const print = job.fingerprint || fingerprint(job);
        const group = byPrint.get(print) ?? [];
        if (!group.some(item => item.id === job.id)) group.push(job);
        byPrint.set(print, group);
      }
      pool.forEach(index);
      let added = 0, updated = 0, rejected = 0;
      for (const raw of rows) {
        const title = jobTitle(raw?.title), company = jobText(raw?.company), location = jobText(raw?.location);
        const url = webUrl(raw?.url);
        if (!url || ((!title || !company) && raw.allowIncomplete !== true)) { rejected++; continue; }
        const ref = { sourceId: source.id, sourceName: source.name, kind, url, externalId: clean(raw.externalId, 150),
          applyUrl:webUrl(raw.applyUrl), contactUrl:webUrl(raw.contactUrl), state:'active' };
        const previousLink = kind==='web' ? byWebLink.get(linkKey(source.id,url)) : null;
        if (!ref.externalId && previousLink) ref.externalId=previousLink.ref.externalId;
        ref.key = sourceIdentity({ ...ref, title, company, location });
        const print = fingerprint({ title, company, location });
        const candidates = title && company && location ? (byPrint.get(print) ?? []).filter(job =>
          !referencesFor(job).some(item => item.sourceId === source.id && item.key !== ref.key)) : [];
        const sameLink = previousLink && (!previousLink.ref.externalId || previousLink.ref.externalId===ref.externalId) ? previousLink : null;
        let job = bySource.get(ref.key) ?? sameLink?.job ?? (candidates.length === 1 ? candidates[0] : undefined);
        if (job) updated++;
        else {
          job = { id: randomUUID(), firstSeen: at, references: [], sourceId: source.id, sourceName: source.name, url,
            applyUrl: kind === 'web' ? url : '', contactUrl: '', type: '', workMode: '', description: '', salary: { label: '' } };
          added++;
        }
        const oldPrint = job.fingerprint || fingerprint(job);
        job.references = referencesFor(job);
        const prior = job.references.findIndex(item => item.key===ref.key || item.key===sameLink?.ref.key);
        ref.applyUrl ||= job.references[prior]?.applyUrl || '';
        ref.contactUrl ||= job.references[prior]?.contactUrl || '';
        if (raw.pendingVerification === true && ref.externalId) {
          ref.state = job.references[prior]?.state || 'unknown';
          ref.needsCheck = true;
        }
        if (prior < 0) job.references.push(ref);
        else job.references[prior] = ref;
        const savedTitle = title || job.title || '';
        const savedCompany = company || job.company || '';
        const savedLocation = location || job.location || '';
        const savedPrint = fingerprint({ title:savedTitle, company:savedCompany, location:savedLocation });
        if (oldPrint && oldPrint !== savedPrint) byPrint.set(oldPrint, (byPrint.get(oldPrint) || []).filter(item => item.id !== job.id));
        const active = job.references.some(item => !item.state || item.state === 'active');
        Object.assign(job, { title:savedTitle, company:savedCompany, location: savedLocation, fingerprint: savedPrint, active,
          updatedAt: at, closedAt:active ? null : job.closedAt,
          lastVerified:kind === 'web' && raw.pendingVerification !== true ? at : job.lastVerified,
          postedAt:isoDate(raw.postedAt) || job.postedAt,
          workMode:['remote','onsite','hybrid'].includes(raw.workMode) ? raw.workMode : job.workMode,
          acquisition: { id: kind, name: source.name, at }, manual: false,
          applyUrl:ref.applyUrl || job.applyUrl || (kind === 'web' ? url : ''),
          contactUrl:ref.contactUrl || job.contactUrl || (kind === 'web' && source.contactViaDetail ? url : ''),
          salary:sourceSalary(raw,job.salary),description:jobText(raw.description,8000) || job.description || '',
          experience:jobText(raw.experience)||job.experience||'', education:jobText(raw.education)||job.education||'',
          benefits:jobText(raw.benefits,600)||job.benefits||'' });
        putJob(job);
        index(job);
      }
      return { added, updated, rejected };
    });
  }

  function sourceOpenIds(sourceId) {
    return [...new Set(db.values('jobs').flatMap(job => (job.references ?? [])
      .filter(ref => ref.sourceId === sourceId && ref.externalId && (ref.state !== 'closed' || ref.needsCheck))
      .map(ref => ref.externalId)))];
  }

  function setSourceAvailability(sourceId, statuses) {
    return transaction(() => {
      const now = new Date().toISOString();
      let changed = 0;
      for (const job of db.values('jobs')) {
        const refs = job.references;
        if (!refs?.some(ref => ref.sourceId === sourceId && statuses.has(ref.externalId))) continue;
        for (const ref of refs) {
          if (ref.sourceId !== sourceId || !statuses.has(ref.externalId)) continue;
          const state = statuses.get(ref.externalId);
          if (state !== (ref.state || 'active')) changed++;
          ref.state = state;
          ref.checkedAt = now;
          delete ref.needsCheck;
        }
        const active = refs.filter(ref => !ref.state || ref.state === 'active');
        job.active = active.length > 0;
        job.closedAt = refs.every(ref => ref.state === 'closed') ? job.closedAt || now : null;
        const primary = active.find(ref => ref.url === job.url) || active[0];
        if (primary) {
          const previous = refs.find(ref => ref.url === job.url);
          if (previous !== primary) {
            Object.assign(job,{ url:primary.url,sourceId:primary.sourceId,sourceName:primary.sourceName });
          }
          const apply = active.find(ref => ref.applyUrl && ref.applyUrl === job.applyUrl || ref.kind === 'web' && ref.url === job.applyUrl) ||
            active.find(ref => ref.applyUrl || ref.kind === 'web');
          const contact = active.find(ref => ref.contactUrl && ref.contactUrl === job.contactUrl) || active.find(ref => ref.contactUrl);
          job.applyUrl = apply?.applyUrl || apply?.url || '';
          job.contactUrl = contact?.contactUrl || '';
          if (primary.sourceId === sourceId && primary.checkedAt === now) job.lastVerified = now;
        }
        putJob(job);
      }
      return changed;
    });
  }

  function detail(id) {
    const job = getJob(id);
    if (!job) throw new Error('找不到这条职位。');
    const track = getTrack(id) ?? { status: 'inbox', note: '', nextFollowUp: '' };
    const source = db.get('sources', job.sourceId);
    return { ...job, track, match: assess(job, activeProfile()), stale: Boolean(source?.error),
      history: (db.get('history', id) ?? []).slice(0, 40) };
  }

  function updateJobDetails(id, body) {
    const job = getJob(id);
    if (!job || job.acquisition?.id!=='web') throw new Error('这条岗位不能编辑提取字段。');
    const {title,company,location,salary,description,experience,education,benefits,type,workMode,postedAt}=body;
    const fields={title:jobTitle(title),company:jobText(company),location:jobText(location),description:jobText(description,8000),
      experience:experience===undefined?job.experience:jobText(experience),education:education===undefined?job.education:jobText(education),
      benefits:benefits===undefined?job.benefits:jobText(benefits,600),
      type:['fulltime','parttime','intern','contract','temporary'].includes(type)?type:job.type,
      workMode:['remote','onsite','hybrid'].includes(workMode)?workMode:job.workMode,
      postedAt:postedAt?isoDate(postedAt):job.postedAt};
    putJob({...job,...fields,fingerprint:fingerprint(fields),salary:salary===job.salary?.label?job.salary:{label:salaryLabel(salary)},updatedAt:new Date().toISOString()});
    return detail(id);
  }

  function deleteJob(id) {
    if (!getJob(id)) throw new Error('找不到这条岗位。');
    transaction(()=>{
      for (const table of ['jobs','tracking','history']) db.remove(table,id);
      for (const [key,run] of db.entries('settings')) {
        if (!key.startsWith('ranking:') || !Object.hasOwn(run?.items??{},id)) continue;
        delete run.items[id];
        putSetting(key,run);
      }
    });
  }

  function changeTracking(id, body) {
    const { track: previous } = detail(id);
    if (!Object.hasOwn(statuses, body.status)) throw new Error('请选择有效的跟进状态。');
    const nextFollowUp = Object.hasOwn(body,'nextFollowUp') ? clean(body.nextFollowUp, 40) : previous.nextFollowUp ?? '';
    if (nextFollowUp && (!/^\d{4}-\d{2}-\d{2}$/.test(nextFollowUp) || isoDate(nextFollowUp)?.slice(0,10)!==nextFollowUp)) throw new Error('请选择有效的跟进日期。');
    const note = Object.hasOwn(body,'note') ? clean(body.note, 4000) : previous.note ?? '';
    const data = { hidden: previous.hidden === true, status: body.status, note, nextFollowUp, changedAt: new Date().toISOString() };
    return transaction(() => {
      putTrack(id, data);
      if (previous.status !== data.status) log(id, statuses[data.status],data.changedAt);
      if ((previous.nextFollowUp ?? '') !== nextFollowUp) {
        log(id, nextFollowUp?'安排下次跟进':'取消跟进提醒',data.changedAt,nextFollowUp || previous.nextFollowUp);
      }
      return detail(id);
    });
  }

  function addTrackingEvent(id, body) {
    const { track } = detail(id);
    const labels = { communication: '沟通记录', application: '投递记录', interview: '面试记录', other: '其他进展' };
    if (!Object.hasOwn(labels, body.kind)) throw new Error('请选择记录类别。');
    const note = clean(body.detail, 4000), channel = clean(body.channel, 120);
    if (!note) throw new Error('请输入记录内容。');
    const given = Date.parse(body.at);
    const at = Number.isFinite(given) ? new Date(given).toISOString() : new Date().toISOString();
    return transaction(() => {
      if (!getTrack(id) || track.status === 'inbox') putTrack(id, { ...track, status: 'saved', changedAt: at });
      log(id, labels[body.kind], at, note, channel);
      return detail(id);
    });
  }

  function recordOpen(id, action) {
    const job = detail(id);
    if (!['view', 'apply', 'contact'].includes(action)) throw new Error('未知操作。');
    if (action === 'apply' && !job.applyUrl || action === 'contact' && !job.contactUrl) throw new Error('该职位未提供这个入口。');
    if (action !== 'view' && !job.active) throw new Error('该职位已从职位源移除。');
    transaction(() => {
      if (job.track.status === 'inbox') putTrack(id, {
        ...job.track, status: 'opened', changedAt: new Date().toISOString(),
      });
      log(id, { view: '打开原站职位', apply: '打开原站投递入口', contact: '打开原站联系入口' }[action]);
    });
    return action === 'apply' ? job.applyUrl : action === 'contact' ? job.contactUrl : job.url;
  }

  function list(options, profile = activeProfile(), pageSize = 20, ranked = {}) {
    const sourceMap = new Map(getSources().map((source) => [source.id, source]));
    const tracking = new Map(db.entries('tracking'));
    const today = localDay();
    const todayStart = Date.parse(today + 'T00:00:00+08:00');
    const groups = groupJobs(allJobs());
    const titles = matchingTitles(profile);
    const items = [];
    for (const group of groups) {
      const available = group.filter((job) => job.active && sourceMap.get(job.sourceId)?.enabled !== false);
      const autoOnly = ['collected', 'collected-all', 'collected-ranking'].includes(options.view);
      const acquired = autoOnly ? available.filter((job) => job.acquisition) : [];
      const visible = acquired.length ? acquired : available.length ? available : group;
      const evaluated = visible.map((job) => ({ job, match: assess(job, profile, titles) }));
      evaluated.sort((a, b) => Number(b.match.recommended) - Number(a.match.recommended) || Number(b.match.related) - Number(a.match.related) || Number(b.match.eligible) - Number(a.match.eligible) || (b.match.score ?? 0) - (a.match.score ?? 0) || Number(a.job.manual) - Number(b.job.manual) || byNewest(a.job, b.job));
      const { job, match } = evaluated[0];
      const withTrack = group.filter((entry) => tracking.has(entry.id))
        .sort((a, b) => tracking.get(b.id).changedAt.localeCompare(tracking.get(a.id).changedAt))[0];
      const track = tracking.get(withTrack?.id) ?? { status: 'inbox', nextFollowUp: '' };
      const hidden = group.some((entry) => tracking.get(entry.id)?.hidden === true || tracking.get(entry.id)?.status === 'hidden');
      const links = group.flatMap(job => (job.references || [job]).map(ref => ({
        id:job.id,sourceId:ref.sourceId,sourceName:ref.sourceName,url:ref.url,active:job.active && (!ref.state || ref.state === 'active'),
      })));
      const newest = group.reduce((earliest, entry) => entry.firstSeen < earliest ? entry.firstSeen : earliest, group[0].firstSeen);
      const { description, ...summary } = job;
      items.push({
        ...summary, firstSeen: newest, trackId: withTrack?.id ?? job.id, active: available.length > 0,
        status: track.status, hidden, nextFollowUp: track.nextFollowUp, links, match,
        preview: description.slice(0, 210), stale: Boolean(sourceMap.get(job.sourceId)?.error),
      });
    }
    const active = items.filter((job) => job.active && !job.hidden);
    const tracked = items.filter((job) => !job.hidden && !['inbox', 'hidden'].includes(job.status));
    const newToday = (job) => Date.parse(job.firstSeen) >= todayStart;
    const matches = active.filter((job) => job.match.recommended);
    const candidates = active.filter((job) => job.match.recommended || job.match.related);
    const domestic = candidates.filter((job) => portals.some(portal => portal.id === job.sourceId) &&
      !job.match.dimensions.some((item) => item.label === '薪资' && item.status === 'miss'));
    const acquired = active.filter(job => job.acquisition);
    const collected = acquired.filter(job => job.match.eligible && job.title);
    const sourceCounts = Object.create(null);
    for (const job of acquired) {
      for (const id of new Set(job.links.map(link=>link.sourceId))) sourceCounts[id] = (sourceCounts[id] || 0) + 1;
    }
    const coverage = {
      titles,
      automatic: active.filter((job) => !job.manual).length,
      outsideTarget: active.filter((job) => !job.manual && job.match.outsideTarget).length,
      automaticCandidates: candidates.filter((job) => !job.manual).length,
      manualCandidates: candidates.filter((job) => job.manual).length,
      domesticCandidates: domestic.length,
    };
    const totals = {
      all: active.length, matched: matches.length, candidates: candidates.length,
      fresh: active.filter(newToday).length, tracked: tracked.length,
      due: tracked.filter((job) => job.nextFollowUp && job.nextFollowUp <= today && job.status !== 'done').length,
      progressing: tracked.filter((job) => ['contacted', 'applied', 'interview'].includes(job.status)).length,
      interviewing: tracked.filter((job) => job.status === 'interview').length,
      saved: tracked.filter((job) => job.status === 'saved').length,
      acquired: acquired.length, eligible: collected.length, hidden: items.filter(job=>job.hidden).length, sourceCounts,
    };
    const sets = { all: active, matched: matches, candidates, domestic, collected, ranking: domestic.filter((job) => job.match.eligible),
      'collected-all': acquired,
      'collected-ranking': collected,
      automatic: candidates.filter((job) => !job.manual),
      fresh: active.filter(newToday), tracked, hidden: items.filter((job) => job.hidden),
      due: tracked.filter((job) => job.nextFollowUp && job.nextFollowUp <= today && job.status !== 'done') };
    let results = sets[options.view] ?? active;
    const keyword = clean(options.q, 180);
    if (keyword) results = results.filter((job) => includesTerm([job.title, job.company, job.location, job.preview].join(' '), keyword));
    if (options.source) results = results.filter((job) => job.links.some((link) => link.sourceId === options.source));
    if (Object.hasOwn(statuses, options.status)) results = results.filter((job) => job.status === options.status);
    if (options.salary === 'known' || options.salary === 'unknown') {
      results = results.filter((job) => Boolean(job.salary?.label && !/^(?:面议|薪资待定|未披露|保密)$/.test(job.salary.label)) === (options.salary === 'known'));
    }
    if (options.salary === 'fit') results = results.filter((job) => job.match.dimensions.some((item) => item.label === '薪资' && item.status === 'match'));
    const score = (job) => ranked[job.id]?.score ?? job.match.score ?? -1;
    const minimum = Number(options.minimum);
    if (minimum > 0 && minimum <= 100) results = results.filter((job) => score(job) >= minimum);
    results.sort((a, b) => options.sort==='followup' ? (a.nextFollowUp||'9999').localeCompare(b.nextFollowUp||'9999') || byNewest(a,b) : options.sort === 'recent' ? byNewest(a, b) :
      (options.sort === 'ai' ? score(b) - score(a) : 0) || Number(b.match.recommended) - Number(a.match.recommended) ||
      (b.match.score ?? -1) - (a.match.score ?? -1) || byNewest(a, b));
    const page = Math.max(1, Math.min(Math.ceil(results.length / pageSize) || 1, Number.parseInt(options.page, 10) || 1));
    if (options.offset !== undefined) {
      const offset = Math.max(0, Math.min(results.length - pageSize, Number.parseInt(options.offset, 10) || 0));
      return { totals, coverage, count: results.length, offset, items: results.slice(offset, offset + pageSize) };
    }
    return { totals, coverage, count: results.length, page, pages: Math.max(1, Math.ceil(results.length / pageSize)), items: results.slice((page - 1) * pageSize, page * pageSize) };
  }

  function rankingCandidates(profile, limit, collectedOnly = false) {
    return list({ view: collectedOnly ? 'collected-ranking' : 'ranking' }, profile, limit).items.map(({ id, title, location, salary, match }) => ({
      id, title, location, salary: match.salary||salaryLabel(salary?.label), localScore:match.score,
      experience:match.requirements.experience, education:match.requirements.education||match.requirements.degree, description: clean(getJob(id)?.description, 8000),
    }));
  }

  function trackingRows() {
    const rows = [['岗位', '公司', '地点', '福利待遇', '来源', '跟进状态', '下次跟进', '备注', '原站链接', '最后核验时间']];
    const events = [['岗位', '公司', '时间', '动作', '渠道', '记录内容', '原站链接']];
    for (const [id, track] of db.entries('tracking')) {
      const job = getJob(id);
      if (!job || track.status === 'inbox' && !track.note && !track.nextFollowUp) continue;
      const history = (db.get('history', job.id) ?? []);
      rows.push([job.title, job.company, job.location, job.benefits ?? '', job.sourceName, statuses[track.status], track.nextFollowUp, track.note, job.url, job.lastVerified]);
      for (const entry of history) events.push([job.title, job.company, entry.at, entry.action, entry.channel, entry.detail, job.url]);
    }
    return { rows, events };
  }

  return {
    getProfiles, getProfile, activeProfile, updateProfile, putProfile, selectProfile, getSources, addSource, setSourceEnabled, saveSync, saveEmployer, setJobHidden,
    ingest, sourceOpenIds, setSourceAvailability, manualJob, importJobBatch, detail, updateJobDetails, deleteJob, changeTracking, addTrackingEvent, recordOpen, list, rankingCandidates, trackingRows, getSchedule, getSetting, putSetting, transaction,
    close() { return db.close?.(); },
  };
}
