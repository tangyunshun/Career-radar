import { clean, jobText, jobTitle, salaryLabel, urlKey, webUrl } from './text.mjs';
import { setTimeout as delay } from 'node:timers/promises';

export function permitted(rule, value) {
  const href = webUrl(value);
  if (!href) return '';
  const { hostname, port } = new URL(href);
  return !port && rule.domains.some(d => hostname === d || hostname.endsWith('.' + d)) ? href : '';
}

export function jobDetailUrl(rule, value) {
  const href = permitted(rule,value);
  if (!href || !rule.detailPattern) return '';
  const {pathname,search,hash} = new URL(href);
  if (!search && rule.detailQueryRequiredPath && new RegExp(rule.detailQueryRequiredPath,'i').test(pathname)) return '';
  const detail = new RegExp(rule.detailPattern,'i');
  return (detail.test(pathname) || detail.test(pathname + search + hash)) ? href : '';
}

export function normalizedPageRows(rule, base, rows = []) {
  const resolve = value => typeof value==='string' && value.trim() ? permitted(rule,URL.parse(value,base)?.href) : '';
  return rows.flatMap(row=>{
    const url = resolve(row?.url);
    if (!url) return [];
    return [{...row,url,applyUrl:resolve(row.applyUrl),contactUrl:resolve(row.contactUrl),
      title:jobTitle(row.title),company:jobText(row.company),location:jobText(row.location),
      salary:salaryLabel(row.salary),description:jobText(row.description,8000),
      experience:jobText(row.experience),education:jobText(row.education)}];
  });
}

export function pageJobKey(rule, url) {
  if (!rule.detailPathIdentity || !jobDetailUrl(rule,url)) return urlKey(url);
  const address = new URL(url);
  address.search = address.hash = '';
  return urlKey(address.href);
}

export const completePageRows = rows => Boolean(rows.length && rows.every(row=>
  row.title && row.company && row.location && row.description && (row.salary || Number.isFinite(row.salaryMax))));

export function mergePageRows(rule, preferred, fallback) {
  const jobs = new Map();
  for (const job of [...fallback,...preferred]) {
    const key = pageJobKey(rule,job.url);
    const fields = Object.fromEntries(Object.entries(job).filter(([,value])=>value!=='' && value!=null));
    jobs.set(key,{...jobs.get(key),...fields});
  }
  return [...jobs.values()];
}

export function validateAdapter(raw) {
  if (!raw || !/^[a-z0-9][a-z0-9_-]{0,49}$/.test(raw.id) || !clean(raw.name) ||
      !Array.isArray(raw.domains) || !raw.domains.length || raw.domains.length > 15 ||
      raw.domains.some(d => typeof d !== 'string' || !/^(?:[a-z0-9-]+\.)+[a-z]{2,}$/i.test(d))) throw new Error('请检查来源标识、名称和域名列表。');
  const rule = { ...raw, name: clean(raw.name, 80), domains: raw.domains.map(d => d.toLowerCase()), mode: raw.mode || 'browse' };
  if (!['browse','authorized'].includes(rule.mode) || !permitted(rule, rule.url) ||
      [rule.loginUrl,rule.loginStatusUrl].some(url=>url && !permitted(rule,url))) throw new Error('来源主页或登录地址不在允许范围。');
  if (rule.loginCookie && (typeof rule.loginCookie !== 'string' || !/^[!#$%&'*+.^_`|~\w-]{1,150}$/.test(rule.loginCookie))) {
    throw new Error('登录凭据名称格式有误。');
  }
  if (rule.mode === 'authorized' && (!webUrl(rule.permissionUrl) || !permitted(rule, rule.startUrl))) throw new Error('自动任务需要许可说明链接和有效起始页。');
  if ([rule.feed, rule.network].some(config => config && (!permitted(rule, config.url) || rule.mode !== 'authorized'))) {
    throw new Error('数据接口必须是此来源许可的 HTTPS 地址。');
  }
  for (const mapping of [rule.feed, rule.network].filter(Boolean)) {
    if (!mapping.fields || !['title', 'url'].every(key => clean(mapping.fields[key])) ||
        [mapping.items, mapping.nextField].some(path => path !== undefined && typeof path !== 'string')) {
      throw new Error('JSON 映射须提供岗位名称和原站地址。');
    }
  }
  const feed = rule.feed;
  if (feed?.minInterval !== undefined &&
      (!Number.isSafeInteger(feed.minInterval) || feed.minInterval < 3000 || feed.minInterval > 86400000)) {
    throw new Error('来源重复同步间隔须为 3 秒至 24 小时。');
  }
  if (feed?.cursorParam !== undefined &&
      (!feed.nextField || !/^[a-zA-Z][\w-]{0,49}$/.test(feed.cursorParam))) throw new Error('分页游标规则无效。');
  if (feed?.status && (!permitted(rule,feed.status.url) ||
      !['idsParam','items','idField','stateField'].every(key => typeof feed.status[key] === 'string' && clean(feed.status[key],100)))) {
    throw new Error('岗位状态接口须提供同来源 URL、参数名和字段映射。');
  }
  if (feed?.workMode !== undefined && !['remote','onsite','hybrid'].includes(feed.workMode)) throw new Error('来源工作方式规则无效。');
  for (const config of [rule.dom, rule.search, rule.parameters, rule.feed?.fields, rule.network?.fields]) {
    if (config === undefined) continue;
    if (!config || typeof config !== 'object' || Array.isArray(config) ||
        Object.values(config).some(value => typeof value !== 'string' || value.length > 500)) {
      throw new Error('提取和映射规则须为由字符串组成的对象。');
    }
  }
  if (rule.verification !== undefined && (!Array.isArray(rule.verification) || rule.verification.length > 20 ||
      rule.verification.some(value => typeof value !== 'string' || value.length > 500))) {
    throw new Error('验证页面规则须为 CSS 选择器数组。');
  }
  for (const pattern of [rule.detailPattern, rule.detailQueryRequiredPath, rule.verificationPath]) {
    if (pattern === undefined) continue;
    if (typeof pattern !== 'string' || pattern.length > 200) throw new Error('职位路径规则过长。');
    new RegExp(pattern, 'i');
  }
  if (rule.detailPathIdentity && (!rule.detailPattern || rule.detailQueryRequiredPath)) throw new Error('按路径去重需要独立的岗位详情路径。');
  rule.maxPages = Math.min(50, Math.max(1, parseInt(rule.maxPages, 10) || 1));
  rule.scroll = rule.mode === 'authorized';
  return rule;
}

function verificationVisible(selectors, pathPattern) {
  return Boolean(pathPattern && new RegExp(pathPattern,'i').test(location.pathname)) || /安全验证|人机验证|请完成验证|captcha|^(?:access )?verification$/i.test(document.title.trim()) ||
    /为了更好的访问体验，请进行验证/.test((document.body?.innerText||'').slice(0,500)) || selectors.some(css => {
    return [...document.querySelectorAll(css)].some(node=>node.getClientRects().length > 0 && node.checkVisibility?.() !== false);
  });
}

export const detectVerification = (win, rule) => win.webContents.executeJavaScriptInIsolatedWorld(1010, [{
  code: '(' + verificationVisible.toString() + ')(...' + JSON.stringify([rule.verification || [],rule.verificationPath]) + ')',
}]);

// This function executes in an isolated page world. All selectors are data.
export function readPage(rule, isVerification = verificationVisible, readable = jobText) {
  const visible = el => el && el.getClientRects().length && el.checkVisibility?.() !== false;
  const select = (base, css) => css ? base.querySelector(css) : null;
  const text = (base, css, key) => {
    if (!css) return '';
    for (const el of base.querySelectorAll(css)) {
      if (!visible(el)) continue;
      for (const value of [el.innerText,el.getAttribute('aria-label'),el.getAttribute('title')]) {
        const result = readable(value,key==='description'?8000:300,{numeric:key==='salary'});
        if (result) return result;
      }
    }
    return '';
  };
  if (isVerification(rule.verification || [],rule.verificationPath)) return { verification: true };
  const dom = rule.dom || {};
  const next = select(document, dom.next);
  const detail = rule.detailPattern && new RegExp(rule.detailPattern, 'i');
  const detailNeedsQuery = rule.detailQueryRequiredPath && new RegExp(rule.detailQueryRequiredPath, 'i');
  const isDetail = url => (!detail || detail.test(url.pathname + url.search + url.hash) || detail.test(url.pathname)) &&
    (!detailNeedsQuery || !detailNeedsQuery.test(url.pathname) || Boolean(url.search));
  const details = Boolean(detail && isDetail(location));
  const address = value => {
    if (!value) return null;
    try { return new URL(value,location.href); } catch { return null; }
  };
  const root = document.querySelector('main,[role=main]') || document.body;
  const structured = [];
  function parse(node) {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) return node.forEach(parse);
    if (node['@graph']) parse(node['@graph']);
    if (![node['@type']].flat().includes('JobPosting')) return;
    const address = [node.jobLocation].flat()[0]?.address;
    const pay = node.baseSalary?.value;
    structured.push({ title: node.title, company: node.hiringOrganization?.name, location: address?.addressLocality || address?.addressRegion,
      url: node.url || (details ? location.href : ''), externalId: node.identifier?.value,
      salary: pay ? [node.baseSalary.currency, pay.minValue != null && pay.maxValue != null ? pay.minValue+'-'+pay.maxValue : pay.value, pay.unitText].filter(Boolean).join(' ') : '',
      experience:typeof node.experienceRequirements==='string'?node.experienceRequirements:
        Number.isFinite(node.experienceRequirements?.monthsOfExperience)?node.experienceRequirements.monthsOfExperience+'个月工作经验':'',
      education:typeof node.educationRequirements==='string'?node.educationRequirements:node.educationRequirements?.credentialCategory,
      benefits: Array.isArray(node.jobBenefits) ? node.jobBenefits.join(' · ') : typeof node.jobBenefits==='string' ? node.jobBenefits : '',
      description: new DOMParser().parseFromString(String(node.description || ''), 'text/html').body.textContent.slice(0,8000) });
  }
  // 微数据（schema.org 的内联嵌入形式）：新站零配置时的第二层结构化来源。
  function parseMicrodata() {
    for (const scope of document.querySelectorAll('[itemtype*="JobPosting"]')) {
      const prop = name => scope.querySelector('[itemprop="'+name+'"]');
      const value = el => el ? String(el.getAttribute('content') ?? el.innerText ?? el.getAttribute('href') ?? '').trim() : '';
      const org = prop('hiringOrganization'), loc = prop('jobLocation');
      const addr = loc?.querySelector('[itemprop="addressLocality"],[itemprop="addressRegion"]');
      const payEl = prop('baseSalary');
      structured.push({ title: value(prop('title')), company: org ? String(org.getAttribute('content') ?? org.innerText ?? '').trim() : '',
        location: addr ? String(addr.getAttribute('content') ?? addr.innerText ?? '').trim() : (loc ? loc.innerText.trim() : ''),
        url: details ? location.href : '', externalId: value(prop('identifier')).slice(0,150),
        salary: readable(payEl ? String(payEl.getAttribute('content') ?? payEl.innerText ?? '') : '',300,{numeric:true}),
        experience: value(prop('experienceRequirements')).slice(0,300), education: value(prop('educationRequirements')).slice(0,300),
        benefits: value(prop('benefits')).slice(0,600),
        description: value(prop('description')).slice(0,8000) });
    }
  }
  for (const script of root.ownerDocument.querySelectorAll('script[type="application/ld+json"]')) {
    if (script.textContent.length < 300000) try { parse(JSON.parse(script.textContent)); } catch {}
  }
  if (!structured.length) try { parseMicrodata(); } catch {}

  // ===== 通用挖取层：任何招聘站零配置可用的中文招聘词库与结构识别 =====
  const salaryLine = line => /(?:^|[\s：:])面议/u.test(line) ||
    /[\d.]+\s*(?:K|k|千|万|元)\s*[-–—至~]\s*[\d.]+\s*(?:K|k|千|万|元)?/u.test(line) ||
    /[\d.]+\s*[-–—至~]\s*[\d.]+\s*(?:K|k|千|万|元)/u.test(line) ||
    /[\d.]+\s*(?:K|k|千|万|元)\s*(?:\/|每)?\s*(?:月|年|日|天|时|周)/u.test(line) ||
    /\d+\s*元\s*\/\s*(?:月|年|日|天|时|周)/u.test(line);
  const benefitWords = ['五险一金','补充医疗保险','补充公积金','补充住房公积金','商业保险','带薪年假','带薪休假','法定节假日','年终奖','绩效奖金','项目奖金','全勤奖','加班补助','加班费','出差补贴','通讯补贴','交通补贴','住房补贴','高温补贴','采暖补贴','节日福利','节日礼品','员工体检','定期体检','免费班车','免费工作餐','免费停车','提供住宿','员工宿舍','员工旅游','团建活动','下午茶','健身房','专业培训','培训发展','岗位晋升','晋升机会','期权激励','股票期权','股权激励','弹性工作','弹性办公','探亲假','陪产假','大小周','工作餐','饭补','餐补','五险','公积金','双休','单休','年假','体检','旅游','住宿','期权','股权','培训','晋升','旅游'].sort((a,b)=>b.length-a.length);
  const mineBenefits = scopeText => {
    const content = String(scopeText||'');
    const hits = [];
    for (const word of benefitWords) if (content.includes(word) && !hits.some(hit => hit.includes(word) || word.includes(hit))) hits.push(word);
    return hits.join(' · ');
  };
  const sweep = {
    title: 'h1,[class*="job-name"],[class*="position"],[class*="post-name"],[class*="job-title"]',
    company: '[class*="company"],[class*="employer"],[itemprop="hiringOrganization"],a[href*="gongsi"],a[href*="/company"],a[href*="firm"]',
    location: '[class*="location"],[class*="address"],[class*="city"],[class*="area"],[class*="region"],[class*="workplace"],[class*="place"],[itemprop="jobLocation"]',
    salary: '[class*="salary"],[class*="pay"],[class*="money"],[class*="wage"],[itemprop="baseSalary"]',
    description: '[class*="desc"],[class*="require"],[class*="job-sec"],[class*="job-msg"],[class*="duty"],[class*="detail"],[class*="content"],[itemprop="description"],article',
  };
  // 通用属性扫描：普通字段取“最具体”的短节点，描述取最长的正文块（过长的整页容器排除）。
  const universalText = (scope, key) => {
    let best = '';
    for (const el of scope.querySelectorAll(sweep[key])) {
      if (!visible(el)) continue;
      const value = readable(el.innerText, key==='description'?6000:300, {numeric:key==='salary'});
      if (!value) continue;
      if (key === 'description') { if (value.length <= 4000 && value.length > best.length) best = value; continue; }
      if (key === 'company' && (/\d/.test(value) || value.length > 40)) continue;
      if (key === 'salary' && !salaryLine(value)) continue;
      if (key === 'title' && value.length > 80) continue;
      if (key === 'location' && value.length > 60) continue;
      if (!best || value.length < best.length) best = value;
    }
    return key === 'description' ? (best.length >= 80 ? best.slice(0,8000) : '') : best;
  };
  // 中文招聘站文本行兜底：选择器与属性扫描都落空时，按版式惯例辨认公司与地点。
  const lineScan = (scope, kind, exclude, limit = 14) => {
    for (const raw of String(scope?.innerText || '').split('\n').slice(0, limit)) {
      const line = raw.trim();
      if (!line || line === exclude || /\d/.test(line) || /(?:经验|学历|薪)/u.test(line)) continue;
      if (kind === 'company' && !line.includes('·') &&
          /(?:公司|集团|银行|研究院|设计院|事务所|工作室|学院|学校|医院|中心)$/u.test(line) &&
          /^[\u4e00-\u9fa5A-Za-z\s（）()]{2,40}$/u.test(line)) return line;
      if (kind === 'location' && /^[\u4e00-\u9fa5A-Za-z·\-\s]{2,24}$/u.test(line) &&
          (line.includes('·') || /(?:区|县|镇|市|旗)$/u.test(line))) return line;
    }
    return '';
  };
  const lines = (node,limit) => String(node?.innerText||'').split('\n').map(l=>l.trim()).filter(Boolean).slice(0,limit);
  const salaryFromLines = ls => { for (const line of ls) if (salaryLine(line)) { const value = readable(line,300,{numeric:true}); if (value) return value; } return ''; };
  // 零配置列表页的通用卡片识别：含详情链接的最内层重复结构。
  const universalCards = () => {
    const candidates = [...document.querySelectorAll('[class*="job"],[class*="position"],[class*="card"],[class*="listitem"],[class*="list-item"],[class*="item"],li,article')]
      .filter(el => visible(el) && el.querySelector('a[href]'));
    return candidates.filter(el => !candidates.some(other => other !== el && el.contains(other)))
      .filter(el => { const t=(el.innerText||'').trim(); return t.length > 8 && t.split('\n').length >= 2; }).slice(0,500);
  };
  const matchedCards = dom.card ? [...document.querySelectorAll(dom.card)].filter(visible) : [];
  const cards = details ? [root] : matchedCards.length ? matchedCards : universalCards();
  const value = (card,key) => {
    const detailKey = 'detail' + key[0].toUpperCase() + key.slice(1);
    return (details && text(document,dom[detailKey],key)) || text(card,dom[key],key);
  };
  const tagValue = (card,pattern) => {
    const selector=details?dom.detailTags:dom.tags;
    if (!selector) return '';
    for (const tag of (details?document:card).querySelectorAll(selector)) {
      const value=visible(tag)?readable(tag.innerText):'';
      if(pattern.test(value))return value;
    }
    return '';
  };
  const rows = cards.slice(0,500).map(card => {
    const links = dom.link ? [...card.querySelectorAll(dom.link)] : [];
    if (dom.link && card.matches(dom.link)) links.unshift(card);
    if (!links.length) links.push(...card.querySelectorAll('a[href]'));
    const anchor = links.find(el=>{
      const url = visible(el) && address(el.href);
      return url && isDetail(url);
    });
    const href = details ? location.href : anchor?.href;
    const link = address(href);
    if (!link || !isDetail(link)) return null;
    const anchorTitle=readable(anchor?.innerText?.split('\n')[0],300);
    const scope = details ? root : card;
    const scopeLines = lines(scope, details ? 60 : 14);
    const title = value(card,'title') || (details ? text(root,'h1','title') : anchorTitle) || universalText(scope,'title');
    return { title,
      company: value(card,'company') || universalText(scope,'company') || lineScan(scope,'company',title,details?60:14),
      location: value(card,'location') || universalText(scope,'location') || lineScan(scope,'location',title,details?60:14),
      salary: value(card,'salary') || universalText(scope,'salary') || salaryFromLines(scopeLines),
      experience:value(card,'experience')||tagValue(card, /^(?:经验不限|在校|应届|无经验|\d+\s*(?:[-–至]\s*\d+)?\s*年(?:及?以上|以内|以下)?(?:经验)?)$/u),
      education:value(card,'education')||tagValue(card,/^(?:学历不限|初中|高中|中专|大专|本科|硕士|博士)(?:及?以上)?$/u),
      benefits: mineBenefits(scope.innerText),
      description: (value(card,'description') || universalText(scope,'description')).slice(0,8000),
      url: link.href,
      applyUrl: select(card, dom.apply)?.href, contactUrl: select(card, dom.contact)?.href };
  });
  const byUrl = new Map();
  for (const row of [...rows, ...structured.slice(0,500)]) {
    if (!row?.url) continue;
    let url;
    try { url = new URL(row.url, location.href).href; } catch { continue; }
    if (details && new URL(url).pathname !== location.pathname) continue;
    for (const key of ['title','company','location','description','salary','experience','education','benefits']) row[key] = readable(row[key],key==='description'?8000:key==='benefits'?600:300,{numeric:key==='salary'});
    const fields = Object.fromEntries(Object.entries(row).filter(([,value]) => value));
    byUrl.set(url, { ...byUrl.get(url), ...fields, url });
  }
  return { rows: [...byUrl.values()].slice(0,500), next: visible(next) ? next.href : '' };
}

export function extractPage(win, rule) {
  return win.webContents.executeJavaScriptInIsolatedWorld(1010, [{ code: '(' + readPage.toString() + ')(' +
    JSON.stringify({ dom: rule.dom, verification: rule.verification, verificationPath:rule.verificationPath,detailPattern: rule.detailPattern,
      detailQueryRequiredPath: rule.detailQueryRequiredPath }) + ',(' + verificationVisible.toString() + '),(' + jobText.toString() + '))' }]);
}
export function scrollPage(win) {
  return win.webContents.executeJavaScriptInIsolatedWorld(1010, [{
    code: 'window.scrollBy({top: Math.max(200,window.innerHeight-80),behavior:"smooth"});',
  }]);
}
export const atPath = (obj, path) => String(path || '').split('.').filter(Boolean).reduce((value, key) =>
  value && Object.hasOwn(value, key) ? value[key] : undefined, obj);

export function mapFeed(json, feed) {
  const values = atPath(json, feed.items);
  if (!Array.isArray(values) || values.length > 500) throw new Error('授权接口未返回有效的岗位数组。');
  return values.map(row => ({ ...(feed.workMode ? { workMode:feed.workMode } : {}), ...Object.fromEntries(Object.entries(feed.fields || {}).map(([key, path]) => {
    const value = atPath(row, path);
    return [key, typeof value === 'number' && ['externalId','salary'].includes(key) ? String(value) : value];
  })) }));
}

export function decodeJobJson(bytes) {
  let text;
  try { text = new TextDecoder('utf-8',{fatal:true}).decode(bytes); }
  catch { text = new TextDecoder('gb18030',{fatal:true}).decode(bytes); }
  return JSON.parse(text);
}

async function within(promise, milliseconds, signal) {
  const timer = new AbortController();
  const deadline = signal ? AbortSignal.any([timer.signal,signal]) : timer.signal;
  try { return await Promise.race([promise, delay(milliseconds,null,{ signal:deadline,ref:false })]); }
  finally { timer.abort(); }
}

// 通用嗅探映射：无来源配置时，按常见岗位 JSON 字段名猜测岗位数组（平台无关）。
const sniffFields = { title:['title','name','jobName','jobTitle','positionName'],
  company:['companyName','brandName','company','companyFullName','companyShortName'],
  location:['cityDistrict','workLocation','jobArea','location','area','city','workAddress','address'],
  salary:['salaryDesc','salary','salaryReal','pay','money'], url:['url','link','detailUrl','jobUrl','href'] };

export function sniffJobRows(json) {
  let best = null;
  const visit = (value, depth) => {
    if (!value || typeof value !== 'object' || depth > 8) return;
    if (!Array.isArray(value)) { for (const child of Object.values(value)) visit(child, depth + 1); return; }
    const items = value.filter(item => item && typeof item === 'object' && !Array.isArray(item)).slice(0,500);
    const rows = new Map();
    for (const item of items) {
      const row = {};
      for (const [key,names] of Object.entries(sniffFields)) {
        for (const name of names) {
          const candidate = item[name];
          if (typeof candidate === 'string' && candidate.trim()) { row[key] = candidate.trim(); break; }
        }
      }
      if (!row.title || !row.url || !/^(?:https?:\/\/|\/)/.test(row.url)) continue;
      rows.set(row.url, row);
    }
    if (rows.size >= 3 && (!best || rows.size > best.size)) best = rows;
    for (const item of items) visit(item, depth + 1);
  };
  visit(json, 0);
  return [...(best?.values() || [])];
}

export async function watchPageJson(win, mapping, signal) {
  const debuggerClient = win.webContents.debugger;
  if (!debuggerClient) return null;
  const expected = mapping ? new URL(mapping.url) : null;
  // 无映射时进入通用嗅探模式：仅接受与当前页面同注册域的 XHR/Fetch JSON。
  const registrable = value => String(value || '').replace(/^www\./,'').split('.').slice(-2).join('.');
  const pending = new Set();
  const requested = new Set();
  const matches = value => {
    const url = URL.parse(value);
    if (!expected) {
      try { return Boolean(url?.hostname) && registrable(url.hostname) === registrable(URL.parse(win.webContents.getURL())?.hostname); }
      catch { return false; }
    }
    return url?.origin === expected.origin && url.pathname === expected.pathname &&
      (!expected.search || url.search === expected.search);
  };
  let responseBody, latest, generation = 0, ownsDebugger = false;
  const onMessage = (_event, method, { request,response,requestId,encodedDataLength,type }) => {
    const dataRequest = ['XHR','Fetch'].includes(type);
    if (method === 'Network.requestWillBeSent' && dataRequest && matches(request?.url) && requested.size < 20) requested.add(requestId);
    if (method === 'Network.loadingFailed') { requested.delete(requestId); pending.delete(requestId); }
    if (method === 'Network.responseReceived' && response && (dataRequest || requested.has(requestId)) && pending.size < 20) {
      const headers = Object.entries(response.headers || {});
      const contentType = headers.find(([key])=>key.toLowerCase()==='content-type')?.[1];
      if (matches(response.url) && response.status >= 200 && response.status < 300 &&
          [response.mimeType,contentType].some(value=>String(value).toLowerCase().includes('json'))) pending.add(requestId);
    }
    if (method !== 'Network.loadingFinished') return;
    requested.delete(requestId);
    if (!pending.delete(requestId) || encodedDataLength > 2e6) return;
    const captured = generation;
    const pageUrl = win.webContents.getURL();
    responseBody = debuggerClient.sendCommand('Network.getResponseBody', { requestId }).then(({ body, base64Encoded }) => {
      if (captured !== generation) return null;
      if (typeof body !== 'string' || body.length > 2.7e6) return null;
      const bytes = base64Encoded ? Buffer.from(body,'base64') : Buffer.from(body,'utf8');
      if (bytes.length > 2e6) return null;
      const json=decodeJobJson(bytes);
      const rows=mapping ? mapFeed(json,mapping) : sniffJobRows(json);
      if (!rows.some(row=>typeof row.url==='string'&&row.url.trim())) return null;
      latest={rows,next:mapping?.nextField ? atPath(json,mapping.nextField)||'' : '',pageUrl,sniffed:!mapping};
      return latest;
    }).catch(() => null);
  };
  function close() {
    generation++; pending.clear(); requested.clear(); responseBody=latest=undefined;
    debuggerClient.removeListener('message', onMessage);
    if (ownsDebugger && !win.isDestroyed() && debuggerClient.isAttached()) debuggerClient.detach();
  }
  try {
    if (debuggerClient.isAttached()) return null;
    debuggerClient.attach('1.3'); ownsDebugger = true;
    debuggerClient.on('message', onMessage);
    const enabled = await within(debuggerClient.sendCommand('Network.enable',
      { maxTotalBufferSize: 4e6, maxResourceBufferSize: 2e6 }).then(() => true),3000,signal);
    if (!enabled) { close(); return null; }
    return {
      async read(waitMs = 1200) {
        const deadline = Date.now() + waitMs;
        while (!responseBody && Date.now() < deadline) await delay(50, undefined, { signal });
        if (!responseBody) return null;
        return await within(responseBody,Math.max(1,deadline-Date.now()),signal) || latest || null;
      },
      reset() { generation++; pending.clear(); requested.clear(); responseBody=latest=undefined; },
      close,
    };
  } catch {
    close(); return null;
  }
}

export function miniature(rule, href) {
  if (!permitted(rule, href) || !rule.parameters) throw new Error('请为来源配置分享链接参数。');
  const params = new URL(href).searchParams;
  const row = Object.fromEntries(Object.entries(rule.parameters).map(([key, name]) => [key, params.get(name) || '']));
  return { ...row, url:href, applyUrl:permitted(rule,row.applyUrl) || permitted(rule,row.url) };
}
