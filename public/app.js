import { cityChoices, cityName, cityTerms, districtCatalog, targetLocation } from './location-data.js';

const icons = {
  radar: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="m12 12 7-7"/><circle cx="12" cy="12" r="1"/>',
  grid: '<rect x="3.5" y="4" width="7" height="7" rx="1"/><rect x="13.5" y="4" width="7" height="7" rx="1"/><rect x="3.5" y="14" width="7" height="7" rx="1"/><rect x="13.5" y="14" width="7" height="7" rx="1"/>',
  flag: '<path d="M5 22V4m0 1c5-5 9 4 15 0v10c-6 4-10-5-15 0"/>',
  person: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  refresh: '<path d="M20 7v5h-5M4 17v-5h5m-4.2-3A8 8 0 0 1 18 5l2 3m-.8 7A8 8 0 0 1 6 19l-2-3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  spark: '<path d="M12 2c0 7 3 10 10 10-7 0-10 3-10 10 0-7-3-10-10-10 7 0 10-3 10-10z"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  external: '<path d="M13 5h6v6M19 5l-8 8m6 1v5H5V7h5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  link: '<path d="m10 14 4-4m-5 6-2 2a3.5 3.5 0 0 1-5-5l4-4a3.5 3.5 0 0 1 5 0m2-1 2-2a3.5 3.5 0 0 1 5 5l-4 4a3.5 3.5 0 0 1-5 0"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  upload: '<path d="M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4"/>',
  file: '<path d="M7 3h7l4 4v14H7zM14 3v5h4M10 13h5m-5 4h5"/>',
};
const icon = (name) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icons[name] + '</svg>';
const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const $ = (query, parent = document) => parent.querySelector(query);
const main = $('#main');
const dialog = $('#dialog');
const dialogBody = $('#dialog-content');
const pages = { jobs: '岗位匹配', tracker: '投递跟进', sources: '来源与账号', tasks:'定时任务', models:'AI 模型' };
const stages = { inbox: '待查看', opened: '已打开入口', saved: '已收藏', contacted: '已联系', applied: '已投递', interview: '面试中', done: '已结束', hidden: '已隐藏' };
const types = { '': '不限', fulltime: '全职', parttime: '兼职', intern: '实习', contract: '合同制', temporary: '临时' };
const workModes = { remote: '远程', onsite: '到岗', hybrid: '混合办公' };
const views = { all: '全部机会', fresh: '今日发现', collected: '平台同步', domestic: '国内招聘网站', automatic: '自动同步的候选岗位', candidates: '匹配及相关岗位', matched: '较匹配岗位', tracked: '跟进列表', due: '待跟进', hidden: '已隐藏' };
views['collected-all'] = '全部已导入岗位';
const degreeOptions = { '': '请选择', secondary: '高中／职高', associate: '大专／专科', bachelor: '本科／学士', master: '硕士', doctorate: '博士' };
const profileReady = (profile) => Boolean(profile.titles.length || profile.cities.length || profile.regions.length ||
  Number(profile.minSalary) || Number(profile.maxSalary) || profile.maxDegree || profile.type || profile.remote === 'only' ||
  profile.matchBasis !== 'manual' && (profile.skills.length || profile.education || profile.workHistory?.some((item) => item.title)));
const hasResume = (profile) => Boolean(profile.personName || profile.currentRole || profile.skills.length ||
  profile.education || profile.years != null || profile.workHistory?.length || profile.resumeSource);
const resumeFormats = '.pdf,.docx,.xlsx,.csv,.tsv,.pptx,.txt,.text,.md,.markdown,.html,.htm,.png,.jpg,.jpeg,.webp,.bmp';
const currencies = { CNY: 'CNY 人民币', TWD: 'TWD 新台币', USD: 'USD 美元', HKD: 'HKD 港币', SGD: 'SGD 新加坡元', JPY: 'JPY 日元', EUR: 'EUR 欧元' };
const options = (items, value) => Object.entries(items).map(([key, label]) => `<option value="${escape(key)}"${key === String(value ?? '') ? ' selected' : ''}>${escape(label)}</option>`).join('');
const btn = (label, action, glyph = '', kind = 'secondary', extra = '') =>
  `<button type="button" class="button ${kind}" data-action="${action}" ${extra}>${glyph ? icon(glyph) : ''}${label}</button>`;
const anchor = (label, href, kind = 'secondary', extra = '') =>
  `<a class="button ${kind}" href="${escape(href)}" target="_blank" rel="noopener noreferrer" ${extra}>${label}${icon('external')}</a>`;
const field = (label, element, note = '', full = false) =>
  `<label class="field ${full ? 'span2' : ''}"><span>${label}</span>${element}${note ? '<small>' + note + '</small>' : ''}</label>`;
const input = (name, value = '', attrs = '') => `<input name="${name}" value="${escape(value)}" ${attrs}>`;
const dropdown = (name, items, value, attrs = '') => `<select name="${name}" ${attrs}>${options(items, value)}</select>`;
const textArea = (name, value = '', attrs = '') => `<textarea name="${name}" ${attrs}>${escape(value)}</textarea>`;
const tag = (value, style = '', title = '') => `<span class="tag ${style}"${title ? ` title="${escape(title)}"` : ''}>${escape(value)}</span>`;
const formatDate = (value, full = false) => value ? new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai', ...(full ? { year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false } :
  { month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }),
}).format(new Date(value)) : '尚无记录';
async function loadPdf(file) {
  const { getDocument, GlobalWorkerOptions } = await import('../vendor/pdfjs/build/pdf.min.mjs');
  GlobalWorkerOptions.workerSrc = new URL('../vendor/pdfjs/build/pdf.worker.min.mjs', import.meta.url).href;
  return getDocument({
    data: await file.arrayBuffer(), cMapUrl: new URL('../vendor/pdfjs/cmaps/', import.meta.url).href, cMapPacked: true,
    standardFontDataUrl: new URL('../vendor/pdfjs/standard_fonts/', import.meta.url).href, useWasm: false, isEvalSupported: false,
  });
}

const formValues = (form) => Object.fromEntries(new FormData(form));
const pageName = () => Object.hasOwn(pages, location.hash.slice(1)) ? location.hash.slice(1) : 'jobs';

let state, totals = { all: 0, fresh: 0, matched: 0, tracked: 0, due: 0 }, visibleJobs = [];
let page = pageName(), view = 'matched', query = '', source = '', stage = '', sort = 'match', pageIndex = 1, pendingBoard;
const hasCandidateWorkflow = () => Array.isArray(state?.employers);
const matchView = () => state?.collection ? 'collected' : state?.websiteSearch?.domestic ? 'domestic' : state?.websiteSearch ? 'automatic' : hasCandidateWorkflow() ? 'candidates' : 'matched';
const updateNotice = () => state?.collection ? '' :
  '<p class="notice warning spaced">当前后台服务是旧版。重启服务后可查看新的平台同步结果。</p>';
let resultVersion = 0, queryTimer, toastTimer, busy = false, currentDialogJob, pendingProfile = null;
let editorMode = null, setupError = '', resumePaste = '', resumePreview = null, searchOutcome = null, searching = false;
let showResumeIntake = true;
let selectedResume = null, resumeRequest = 0, pdfPreview = null;
let savedResume = null, resumeReplacement = false;
let resumeReading = false, resumeFeedback = null;
let focusProfileOnJobs = false;
const editorDrafts = {resume:null,manual:null};
const dirtyProfileModes = new Set();
const confirmedProfileSubmissions = new WeakSet();
let syncTimer = null;
let websiteResults = null, websitePending = false, websiteSearchVersion = 0;
let rankingStream, rankingRun, clipReview, dialogToastTimer, modelTestState = {};
const desktop = window.careerDesktop;
let collectionTimer;
let salaryFilter = '', minimumScore = '', jobFiltersOpen = false;
const jobCardSnapshots = new WeakMap();
for (const element of document.querySelectorAll('[data-icon]')) element.innerHTML = icon(element.dataset.icon);

async function api(path, method = 'GET', body) {
  try {
    return await desktop.request(path,body instanceof Blob ? await body.arrayBuffer() : body ?? (method === 'POST' ? {} : undefined));
  } catch (error) {
    throw new Error(String(error?.message ?? error).replace(/^Error invoking remote method '[^']+':\s*(?:Error:\s*)?/,''));
  }
}
function notify(text, error = false) {
  // 模态对话框处于浏览器顶层，会盖住右下角 toast：对话框打开时把提示显示在对话框内部。
  const inDialog = dialog.open;
  const banner = inDialog ? $('#dialog-toast') : $('#toast');
  if (!banner) return;
  banner.textContent = text;
  banner.classList.toggle('error', error);
  banner.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { banner.hidden = true; }, inDialog ? (error ? 10000 : 5000) : (error ? 8500 : 4200));
}
async function withButton(button, action) {
  if (button?.disabled) return;
  if (button) button.disabled = true;
  try { await action(); }
  catch (error) { notify(error.message, true); }
  finally { if (button) button.disabled = false; }
}
function header(title, description, actions = '', small = false) {
  return `<header class="workspace-heading ${small ? 'compact' : ''}"><div><h1>${title}</h1><p>${description}</p></div>
    ${actions ? '<div class="actions">' + actions + '</div>' : ''}</header>`;
}
function syncButton() {
  return btn(busy || state.refreshing ? '同步中…' : '立即刷新', 'refresh', 'refresh', 'primary', busy || state.refreshing ? 'disabled' : '');
}
function showDialog(title, html, layout = '', jobScore = '') {
  releasePdfPreview();
  const heading = $('#dialog-title');
  heading.textContent = title;
  $('.job-detail-score', dialog)?.remove();
  if (layout === 'job') {
    heading.title = title;
    $('#close-dialog').insertAdjacentHTML('beforebegin', `<div class="job-detail-score">${jobScore}</div>`);
  } else heading.removeAttribute('title');
  dialog.classList.toggle('job-sheet',layout==='job');
  dialog.classList.toggle('document-preview',layout==='document');
  dialogBody.innerHTML = html;
  const banner = $('#dialog-toast');
  if (banner) { clearTimeout(dialogToastTimer); banner.hidden = true; }
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function syncNotice() {
  const result = state.lastSync;
  if (!result) return '';
  const message = result.succeeded ? (result.added ? '新增 ' + result.added + ' 条' : '暂无新增') : '同步失败';
  const failed = result.failed ? ' · ' + result.failed + ' 个来源失败' : '';
  return '<p class="notice ' + (result.failed ? 'warning' : '') + '">' + escape(formatDate(result.completedAt) + ' · ' + message + failed) + '</p>';
}

function searchSummary() {
  if (state.websiteSearch?.domestic) return '';
  const progress = state.syncProgress;
  if (progress) {
    const details = new Map(progress.details.map((item) => [item.id, item]));
    const rows = progress.sources.map((item) => {
      const detail = details.get(item.id);
      return '<li>' + escape(item.name + ' · ' + (detail ? detail.error || '已读取 ' + detail.count + ' 条' : '等待返回')) + '</li>';
    });
    return '<div role="status" class="notice spaced"><p>已完成 ' + details.size + ' / ' + progress.sources.length +
      ' 个来源。同步期间可先查看本机已有的岗位。</p><ul>' + rows.join('') + '</ul></div>';
  }
  const result = searchOutcome ? searchOutcome.result : state.lastSync;
  if (!result && !searchOutcome) return '';
  let text, warning = false;
  if (!result) {
    text = '求职条件已保存。启用职位源后即可拉取新岗位。';
    warning = true;
  } else if (!result.succeeded) {
    text = '本次同步失败。仍可查看本机已有的岗位。';
    warning = true;
  } else {
    const checked = result.details.reduce((count, entry) => count + (entry.count ?? 0), 0);
    text = '最近一次从 ' + result.succeeded + ' 个来源读取 ' + checked + ' 条岗位（含之前已有的岗位）。';
    if (result.failed) text += '另有 ' + result.failed + ' 个来源连接失败。';
    warning = Boolean(result.failed);
  }
  const details = result?.details ?? [];
  return '<div role="status" class="notice spaced ' + (warning ? 'warning' : '') + '"><p>' + escape(text) +
    (warning ? ' <a href="#sources">查看来源与同步</a>' : '') + '</p>' +
    (details.length ? '<ul>' + details.map((entry) => '<li>' + escape(entry.name + ' · ' +
      (entry.error || entry.count + ' 条，新增 ' + entry.added + ' 条')) + '</li>').join('') + '</ul>' : '') + '</div>';
}

const listViews = {
  jobs:[['collected','通过初筛','eligible'],['collected-all','全部导入','acquired'],['fresh','今日发现','fresh']],
  tracker:[['tracked','全部跟进','tracked'],['due','待跟进','due'],['hidden','已隐藏','hidden']],
};

function refreshViewNavigation() {
  for (const button of main.querySelectorAll('[data-view-total]')) {
    button.setAttribute('aria-pressed',String(button.dataset.view===view));
    $('[data-view-count]',button).textContent = totals[button.dataset.viewTotal] ?? 0;
  }
}

function renderJobPage() {
  const tracking = page === 'tracker';
  const profileForm = $('#profile-form');
  if (!tracking && profileForm && dirtyProfileModes.has(editorMode)) {
    editorDrafts[editorMode] = pendingProfile = readProfile(profileForm);
  }
  const sourceNames = { ...Object.fromEntries([...state.sources, ...state.portals].map((item) => [item.id, item.name])), ...state.sourceNames, manual: '其他手动录入' };
  const controls = tracking ? btn('导出 Excel','export-xlsx','download','secondary') +
    (state.collection ? btn('批量导入', 'batch-import', 'upload', 'secondary') : '') + btn('记录岗位', 'manual', 'plus', 'primary') : '';
  main.innerHTML = (tracking ? header('投递跟进', '查看当前进度和下次跟进日期。', controls, true) : renderMatchStart()) +
    `<div class="results-layout spaced">
      <section class="panel pad results-panel" id="match-results" tabindex="-1">
        <div class="section-top"><div><h2>${tracking ? '投递记录' : desktop ? '岗位看板' : state.collection ? '平台同步的岗位' : '查找结果'}</h2></div>
          ${tracking || state.collection ? '' : '<div class="actions">' + btn('保存外部岗位', 'manual', 'plus', 'text') +
            btn('批量回传岗位', 'batch-import', 'upload', 'primary') +
            (!state.websiteSearch?.domestic && profileReady(state.profile) && state.sources.some((item) => item.enabled) ? syncButton() : '') + '</div>'}</div>
        ${tracking ? '' : state.collection ? '<section id="collection-status">' + collectionStatus() + '</section>' :
          `<section class="spaced" id="website-results" aria-label="招聘网站线索">${renderWebsiteResults()}</section>`}
        ${updateNotice()}
        ${tracking ? '' : `${state.collection ? '' : '<h3 class="spaced">职位库匹配</h3>'}
          <div id="match-status">${searching ? searchingMessage : searchSummary()}</div>
          <div id="result-coverage"></div>`}
        ${tracking ? '' : '<div id="ranking-toolbar">' + rankingToolbar() + '</div>'}
        <div class="view-navigation" role="group" aria-label="${tracking?'跟进范围':'岗位范围'}">
          ${listViews[page].map(([id,label,key])=>btn(label+' <span data-view-count>'+ (totals[key]??0)+'</span>','set-view','','text',
            'data-view="'+id+'" data-view-total="'+key+'" aria-pressed="'+(id===view)+'"')).join('')}
        </div>
        <div class="results-filters" role="group" aria-label="筛选职位">
          <div class="toolbar results-filter-main">
            ${field('搜索', input('job-search', query, 'id="job-search" type="search" placeholder="岗位、公司或城市"'))}
            ${tracking ? field('跟进状态', dropdown('stage', { '': '全部状态', ...stages }, stage, 'id="job-stage"')) :
              field('岗位来源', dropdown('source', { '': '所有来源', ...sourceNames }, source, 'id="job-source"'))}
            ${field('排序', dropdown('sort', tracking?{followup:'按跟进日期',recent:'按发现时间'}:{match:'按本地匹配',recent:'按发现时间',
              ...(state.funnel?.configured?{ai:'按综合匹配分'}:{})}, sort, 'id="job-sort"'))}
            ${tracking ? '' : btn('更多筛选 <span class="filter-selected-count" hidden></span>','toggle-job-filters','chevron','secondary filter-toggle',`aria-controls="job-extra-filters" aria-expanded="${jobFiltersOpen}"`)}
          </div>
          ${tracking ? '' : `<div class="toolbar filter-disclosure" id="job-extra-filters" ${jobFiltersOpen?'':'hidden'}>
            ${field('跟进状态', dropdown('stage', { '': '全部状态', ...stages }, stage, 'id="job-stage"'))}
            ${field('薪资', dropdown('salary', { '': '所有薪资', fit: '符合期望薪资', known: '已披露薪资', unknown: '薪资待确认' }, salaryFilter, 'id="job-salary"'))}
            ${field('匹配分', dropdown('minimum', { '': '所有匹配分', 60: '60 分及以上', 75: '75 分及以上', 90: '90 分及以上' }, minimumScore, 'id="job-minimum"'))}
          </div>`}
        </div>
        <div class="results-status">${btn('清除筛选','clear-filters','','text','id="clear-filters" hidden')}
          <div class="results-pagination"><p id="count" aria-live="polite"></p>
            ${tracking ? '' : '<nav class="pagination" data-job-pagination="top" aria-label="上方岗位分页" tabindex="-1" hidden></nav>'}</div>
        </div>
        ${tracking ? '<div id="tracker-columns" class="tracker-row tracker-columns" aria-hidden="true" hidden><span>岗位 / 公司</span><span>进度</span><span>下次跟进</span><span>操作</span></div>' : ''}
        <div id="job-results" aria-live="polite"><p class="muted">正在读取职位…</p></div>
      </section>
    </div>`;
  if (!tracking) renderMatchEditor();
  void loadJobs();
}

function renderWebsiteResults() {
  const settings = state.websiteSearch;
  if (!settings) return '';
  if (!settings.queries.length) return '<h3>到招聘网站查找</h3><p class="form-note">保存至少一个目标城市和岗位后，这里会生成分站搜索。</p>';
  if (!settings.configured) return '<h3>到招聘网站查找</h3><p class="form-note">点击渠道，按已保存的城市和岗位搜索。打开具体职位后，可用「浏览器导入」带回这里核对并保存。</p>' +
    '<div class="actions">' + settings.queries.map((item) => anchor(escape(item.name), item.searchUrl, 'secondary')).join('') + '</div>';
  const results = new Map((websiteResults?.items ?? []).map((item) => [item.id, item]));
  return '<h3>国内招聘网站在线查询</h3>' +
    '<p class="form-note">只向搜索服务发送目标城市和岗位关键词。打开职位原页核对是否仍在招聘。</p>' +
    btn(websitePending ? '正在搜索网站…' : '查找招聘网站线索', 'search-websites', 'refresh', 'secondary', websitePending ? 'disabled' : '') +
    (websiteResults?.error ? '<p class="notice warning" role="status">' + escape(websiteResults.error) + '</p>' : '') +
    settings.queries.map((item) => {
      const result = results.get(item.id);
      const status = result?.error || (result ? result.links.length ? ' · ' + result.links.length + ' 条线索' : ' · 未找到职位详情页' : '');
      return '<details class="run-record"' + (result?.links.length ? ' open' : '') + '><summary>' +
        escape(item.name + (result?.error ? ' · ' : '') + status) + '</summary><div class="actions">' +
        anchor('按已保存条件搜索', item.searchUrl, 'text') + anchor('打开招聘网站', item.url, 'text') + '</div>' +
        (result?.links.length ? result.links.map((link) => {
          const facts = [link.company, link.location || '城市待核对', link.salary || '薪资待核对'].filter(Boolean).map(escape).join(' · ');
          return '<article class="job"><div class="job-heading"><strong>' + escape(link.title) + '</strong>' +
            (link.score == null ? '' : tag(link.score + '% 匹配', 'neutral')) + '</div><p class="metadata">' + facts + '</p>' +
            (link.reasons?.length ? '<p>' + escape(link.reasons.join(' · ')) + '</p>' : '') +
            anchor('去原站查看和投递', link.url, 'text') + '</article>';
        }).join('') : '') +
        '</details>';
    }).join('');
}

async function searchWebsites() {
  if (!state.websiteSearch?.configured || !state.websiteSearch.queries.length || websitePending) return;
  const version = ++websiteSearchVersion;
  websitePending = true;
  websiteResults = null;
  if ($('#website-results')) $('#website-results').innerHTML = renderWebsiteResults();
  try {
    const items = await api('portal-search', 'POST', {}, 65000);
    if (version === websiteSearchVersion) websiteResults = { items };
  } catch (error) {
    if (version === websiteSearchVersion) websiteResults = { error: error.message };
  } finally {
    if (version === websiteSearchVersion) {
      websitePending = false;
      if ($('#website-results')) $('#website-results').innerHTML = renderWebsiteResults();
    }
  }
}
const jobSalaryText = job => job.match?.salary || job.salary?.label || '薪资未提供';
const jobEducation = requirements => requirements?.education || (requirements?.degree && degreeOptions[requirements.degree]) || '';

function jobCard(job) {
  const title = escape(job.title || '岗位名称待补充');
  const salary = jobSalaryText(job);
  const sourceName = job.sourceName || job.acquisition?.name || '来源未注明';
  const channel = job.batchImport ? '批量导入' : job.browserCapture ? '浏览器导入' : job.manual ? '手动录入' :
    job.acquisition?.name !== sourceName ? job.acquisition?.name : '';
  const sources = [tag(sourceName, 'neutral', sourceName), channel ? tag(channel, 'neutral', channel) : '',
    job.links.length > 1 ? tag(job.links.length + ' 个入口', 'neutral') : ''].join('');
  const followup = job.status !== 'inbox' && stages[job.status] ? tag(stages[job.status], 'neutral') : '';
  const reminders = [
    job.batchImport && !job.reference ? tag('原站内容待核对', 'warning') : '',
    job.stale ? tag('待重新核验', 'warning') : '',
    !job.active ? tag(job.closedAt ? '来源已确认关闭' : '岗位暂不可用', 'warning') : '',
    job.match.related ? tag('求职条件待核对', 'warning') : '',
  ].join('');
  const badgeGroup = (label, tags) => tags ? `<div class="job-tag-group"><span class="job-tag-label">${label}</span><div class="chips job-tag-items">${tags}</div></div>` : '';
  const company = escape(job.company);
  const requirements = job.match.requirements;
  const facts = [job.location, requirements?.experience, jobEducation(requirements)].filter(Boolean).map(escape).join(' · ');
  const when = [job.lastVerified ? '最近核验 ' + formatDate(job.lastVerified) : '记录时间 ' + formatDate(job.firstSeen),
    job.nextFollowUp ? '下次跟进 ' + job.nextFollowUp : ''].filter(Boolean).join(' · ');
  const canApply = job.active && job.applyUrl;
  const canContact = job.active && job.contactUrl && job.contactUrl !== job.applyUrl;
  return `<article class="job" data-job-id="${escape(job.id)}">
    <header class="job-heading"><div class="job-heading-main"><button class="job-title" type="button" data-action="detail" data-id="${escape(job.id)}" title="${title}"><span class="job-title-label">${title}</span></button>
      <span class="job-salary${salary === '薪资未提供' ? ' muted' : ''}">${escape(salary)}</span></div>
      <div class="job-card-score">${jobMatchBadge(rankingRun?.items[job.id], job.match.score)}</div></header>
    <div class="job-summary"><div class="metadata">${company ? `<span class="job-company" title="${company}">${company}</span>` : ''}
      ${facts ? `<span class="job-location job-facts" title="${facts}">${facts}</span>` : ''}</div></div>
    <div class="chips job-tags">${badgeGroup('来源', sources)}${badgeGroup('跟进', followup)}${badgeGroup('提醒', reminders)}</div>
    <div class="rank-result job-ai-summary">${rankingCard(job.id, job.match)}</div>
    <div class="job-foot"><span class="job-when">${escape(when)}</span>
      <div class="actions">
        ${canApply ? anchor('去投递', job.applyUrl, 'primary', 'data-open="apply" data-id="' + escape(job.id) + '"') :
          anchor('查看原站', job.url, 'primary', 'data-open="view" data-id="' + escape(job.id) + '"')}
        ${canContact ? anchor('原站沟通', job.contactUrl, 'text', 'data-open="contact" data-id="' + escape(job.id) + '"') : ''}
        ${job.status === 'inbox' && !job.hidden ? btn('收藏', 'save-job', '', 'text', 'data-id="' + escape(job.trackId) + '"') : ''}
        ${job.status === 'opened' && !job.hidden ? btn('标记已投递', 'mark-applied', '', 'text', 'data-id="' + escape(job.trackId) + '"') : ''}
        ${hasCandidateWorkflow() ? btn(job.hidden ? '恢复显示' : '隐藏岗位', 'hide-job', '', 'text', 'data-id="' + escape(job.trackId) + '" data-hidden="' + !job.hidden + '"') : ''}
      </div></div>
  </article>`;
}

function trackingRow(job) {
  const attrs='data-id="'+escape(job.id)+'"';
  const status=job.hidden?'已隐藏':stages[job.status]||'待跟进';
  const due=job.nextFollowUp && !job.hidden && job.status!=='done' && job.nextFollowUp<=new Intl.DateTimeFormat('sv-SE',{timeZone:state.zone}).format(new Date());
  return `<article class="tracker-row" data-job-id="${escape(job.id)}">
    <div class="tracker-role"><button type="button" class="job-title" data-action="detail" ${attrs}>${escape(job.title||'待补充岗位名称')}</button>
    <p class="metadata">${escape([job.company,job.location].filter(Boolean).join(' · ')||'岗位资料待补充')}</p></div>
    <div><span class="tracker-cell-label">进度</span>${tag(status,job.hidden||job.status==='done'?'neutral':'')}</div>
    <div class="tracker-date ${due?'tracker-due':''}"><span class="tracker-cell-label">下次跟进</span>${escape(job.nextFollowUp||'未安排')}${due?tag('已到期','warning'):''}</div>
    <div class="actions">${job.hidden ? btn('恢复','hide-job','','text','data-id="'+escape(job.trackId)+'" data-hidden="false"') :
      btn('更新跟进','edit-tracking','','text',attrs)}</div></article>`;
}
async function loadJobs() {
  const token = ++resultVersion;
  const params = new URLSearchParams({ q: query, view, source, status: stage, sort, page: pageIndex });
  const isJobBoard = page === 'jobs';
  if (isJobBoard) {
    params.set('salary', salaryFilter);
    params.set('minimum', minimumScore);
  }
  try {
    const result = await api('jobs?' + params);
    if (token !== resultVersion || !$('#job-results')) return;
    ({ totals, items: visibleJobs } = result);
    pageIndex = result.page;
    refreshViewNavigation();
    const filtered=query||source||stage||(isJobBoard&&(salaryFilter||minimumScore));
    $('#clear-filters').hidden = !filtered;
    const extraCount = $('.filter-selected-count');
    if (extraCount) {
      const enabled = [stage, salaryFilter, minimumScore].filter(Boolean).length;
      extraCount.textContent = enabled ? `已选 ${enabled}` : '';
      extraCount.hidden = !enabled;
    }
    const trackerColumns=$('#tracker-columns');
    if(trackerColumns)trackerColumns.hidden=!result.items.length;
    if ($('#ranking-toolbar')) $('#ranking-toolbar').innerHTML = rankingToolbar();
    const countText = `共 ${result.count} 条职位`;
    $('#count').textContent = countText;
    if ($('#result-coverage') && result.coverage) $('#result-coverage').innerHTML = coverageSummary(result.coverage);
    updateDue();
    const isMatching = ['candidates', 'matched', 'automatic', 'domestic', 'collected'].includes(view);
    const noCriteria = page === 'jobs' && isMatching && !profileReady(state.profile);
    const emptyTitle = filtered ? '没有符合筛选的岗位' : noCriteria ? '先设置求职条件' : page === 'tracker' ?
      (view==='due'?'没有到期待跟进的岗位':view==='hidden'?'没有隐藏的岗位':'还没有跟进记录') : view === 'fresh' ? '今天暂无发现' : '暂无可显示的岗位';
    const emptyText = filtered ? '可以清除筛选再查看。' : noCriteria ? '导入简历或填写岗位、城市、薪资。' : page === 'tracker' ?
      (view==='due'?'在岗位详情中设置下次跟进日期，到期后会出现在这里。':view==='hidden'?'隐藏后可以在这里恢复。':'从岗位看板收藏，或记录你在其他渠道找到的岗位。') :
      view === 'collected' && desktop ? '看板还没有岗位。点击上方「打开招聘网站」挑选原站，浏览到合适岗位后点「提取当前页岗位」保存。' :
      view === 'collected' ? '当前没有平台取得且符合条件的岗位。同步状态见上方。' :
      view === 'domestic' ? '当前没有已获取且符合条件的国内岗位。在线查询的状态见上方。' :
      isMatching ? (state.lastSync?.failed ? '部分或全部来源同步失败，请在「来源与同步」查看原因。' : '可使用上方的招聘网站搜索。') :
      state.lastSync?.failed ? '可在「来源与同步」查看失败原因，或先从招聘原站保存岗位。' :
      state.sources.length ? '你可以刷新已接入的来源，或添加从原站找到的岗位。' : '添加真实企业职位源，或粘贴你在招聘原站找到的岗位链接。';
    const browseAction = desktop ? btn('打开招聘网站找岗位','desktop-browse','','secondary') : '<a class="button secondary" href="#sources">查找招聘来源</a>';
    const emptyAction = filtered ? btn('清除筛选','clear-filters','','secondary') : isMatching ? (noCriteria ? btn('设置求职条件', 'jump-methods', '', 'secondary') : browseAction) :
      page === 'tracker' ? (view==='tracked'?btn('记录岗位', 'manual', 'plus'):btn('查看全部跟进','set-view','','secondary','data-view="tracked"')) : browseAction;
    const pageButtons = result.pages > 1 ? `${btn('上一页', 'prev', '', 'secondary', result.page === 1 ? 'disabled' : '')}
      <span>第 ${result.page} / ${result.pages} 页</span>${btn('下一页', 'next', '', 'secondary', result.page === result.pages ? 'disabled' : '')}` : '';
    if (isJobBoard) {
      const topPages = $('[data-job-pagination="top"]');
      const pageKey = `${result.page}/${result.pages}`;
      if (topPages.dataset.pages !== pageKey) {
        topPages.dataset.pages = pageKey;
        topPages.innerHTML = pageButtons;
        topPages.hidden = !pageButtons;
      }
      if (result.items.length) {
        renderJobResults(result, pageButtons ? `<span class="pagination-count">${countText}</span>${pageButtons}` : '');
        return;
      }
    }
    const pagination = pageButtons ? `<div class="pagination">${pageButtons}</div>` : '';
    const container = $('#job-results');
    const formerFocus=document.activeElement.closest('[data-job-id]');
    const focusJob=formerFocus?.dataset.jobId;
    const focusAction=formerFocus && document.activeElement.dataset.action;
    container.innerHTML = result.items.length ? result.items.map(trackingRow).join('') + pagination :
      `<div class="empty"><div class="empty-icon">${icon('radar')}</div><h3>${emptyTitle}</h3><p>${emptyText}</p>${emptyAction}</div>`;
    if(focusJob && focusAction) $(`[data-job-id="${CSS.escape(focusJob)}"] [data-action="${CSS.escape(focusAction)}"]`,container)?.focus({preventScroll:true});
  } catch (error) {
    if (token === resultVersion && $('#job-results')) $('#job-results').textContent = '读取职位失败。' + error.message;
  }
}

function renderJobResults(result, pageButtons) {
  const container = $('#job-results');
  if (!$('#job-viewport', container)) {
    container.innerHTML = '<div id="job-viewport" class="job-viewport" role="region" aria-label="岗位列表" tabindex="0"><div class="job-window"><div class="job-window-rows"></div></div></div>' +
      '<nav class="pagination" data-job-pagination="bottom" aria-label="下方岗位分页" hidden></nav>';
  }
  const controls = $('[data-job-pagination="bottom"]', container);
  const pages = `${result.page}/${result.pages}/${result.count}`;
  if (controls.dataset.pages !== pages) {
    controls.dataset.pages = pages;
    controls.innerHTML = pageButtons;
    controls.hidden = !pageButtons;
  }
  const rows = $('.job-window-rows', container);
  const active = document.activeElement;
  const focusCard = rows.contains(active) ? active.closest('[data-job-id]')?.dataset.jobId : null;
  const focusAction = active.dataset?.action;
  const previous = new Map([...rows.children].map(card => [card.dataset.jobId, card]));
  const template = document.createElement('template');
  let before = rows.firstElementChild;
  for (const item of result.items) {
    let card = previous.get(item.id);
    previous.delete(item.id);
    const snapshot = JSON.stringify(item);
    if (!card || jobCardSnapshots.get(card) !== snapshot) {
      template.innerHTML = jobCard(item);
      const next = template.content.firstElementChild;
      jobCardSnapshots.set(next, snapshot);
      if (card) {
        if (before === card) before = next;
        card.replaceWith(next);
      }
      card = next;
    }
    if (card !== before) rows.insertBefore(card, before);
    before = card.nextElementSibling;
  }
  for (const card of previous.values()) card.remove();
  if (focusCard && focusAction) {
    const card = [...rows.children].find(item => item.dataset.jobId === focusCard);
    card?.querySelector('[data-action="' + CSS.escape(focusAction) + '"]')?.focus({ preventScroll: true });
  }
  reorderRankedCards();
}

function rankingStatus(id, item) {
  if (item?.status === 'local') return '<p class="muted rank-message">' + escape(item.reason || '当前使用本地匹配结果。') + '</p>';
  if (!item) return '';
  if (item.status === 'pending') return '<p class="muted">' + (rankingRun.status === 'running' ? 'AI 深度评估中…' : 'AI 评估已暂停') + '</p>';
  if (item.status === 'failed') return '<div class="rank-failed"><p class="notice warning"><span class="rank-message">AI ' + escape(item.error) + '，本地匹配结果仍可使用。</span></p>' +
    (rankingRun.status !== 'running' ? btn('重试评估', 'retry-ranking', '', 'text', 'data-id="' + escape(id) + '"') : '') + '</div>';
  return '';
}

const rankingLines = (value) => Array.isArray(value) ? [...new Set(value.filter(line => typeof line === 'string').map(line => line.trim()).filter(Boolean))] : [];

function jobMatchBadge(item, localScore) {
  const ai = item?.status === 'done';
  const score = ai || item?.status === 'local' ? item.score ?? localScore : localScore;
  if (!Number.isFinite(score)) return '';
  const label = ai ? 'AI 匹配' : '本地匹配';
  return `<div class="job-match"><span class="tag match-score job-match-badge"><span class="job-match-label">${label}</span> <strong class="job-match-value">${score}%</strong></span></div>`;
}

function rankingCard(id, match = {}) {
  const item = rankingRun?.items[id];
  if (item?.status !== 'done') {
    const reason = match.reasons?.[0] || match.mismatch?.[0] || match.uncertain?.[0];
    return rankingStatus(id, item) + (reason ? `<p class="match-reason" title="${escape(reason)}">${escape(reason)}</p>` : '');
  }
  const highlights = rankingLines(item.highlights ?? item.strengths);
  const risks = rankingLines(item.risks ?? item.checks);
  const highlight = escape(highlights[0] || '本次评估未列出匹配的地方。');
  const risk = escape(risks.find(line => /缺少|欠缺|不足|未达到|不具备|不满足|不符合|未满足|falls short|does not meet|lacks?\b/i.test(line)) || risks[0] || '本次评估未列出待确认事项。');
  return `<p class="job-ai-summary-row job-ai-fit" title="${highlight}"><strong>匹配的地方</strong><span class="rank-message">${highlight}</span></p>
    <p class="job-ai-summary-row job-ai-risk" title="${risk}"><strong>需要确认</strong><span class="rank-message">${risk}</span></p>`;
}

function rankingDetail(id, match) {
  const item = rankingRun?.items[id];
  const done = item?.status === 'done';
  const highlights = done ? rankingLines(item.highlights ?? item.strengths) : [];
  const risks = done ? rankingLines(item.risks ?? item.checks) : [];
  const list = (lines, empty) => lines.length ? '<ul>' + lines.map(line => {
    const topic = line.match(/^([^：:\n]{2,18})[：:]\s*(.+)$/s);
    return '<li>' + (topic ? `<strong>${escape(topic[1])}</strong>：${escape(topic[2])}` : escape(line)) + '</li>';
  }).join('') + '</ul>' : `<p class="muted">${empty}</p>`;
  const requirements = match.requirements || {};
  const education = jobEducation(requirements);
  const thresholds = [requirements.experience && '经验 ' + requirements.experience, education && '学历 ' + education].filter(Boolean);
  return `<div class="job-ai-detail">
    ${rankingStatus(id, item)}
    <div class="job-ai-comparison">
      <section class="job-ai-point" aria-label="简历优势匹配点"><h4>你的核心优势（基于简历）</h4>
        ${state.profile.matchBasis === 'manual' ? '<p class="muted">当前方向使用手填求职资料。</p>' : ''}
        ${list(highlights, done ? '本次评估未列出匹配的地方。' : '暂无 AI 简历优势分析。')}</section>
      <section class="job-ai-risk" aria-label="岗位要求与待确认事项"><h4>岗位要求和需要确认的地方</h4>
        ${thresholds.length ? `<p class="job-ai-threshold"><strong>职位要求</strong> · ${escape(thresholds.join(' · '))}</p>` : ''}
        ${list(risks, done ? '本次评估未列出待确认事项。' : '暂无 AI 待确认事项。')}</section>
    </div></div>`;
}

function rankingToolbar() {
  if (!state.funnel) return '';
  const count = Object.values(rankingRun?.items ?? {});
  const running = rankingRun?.status === 'running';
  const done = count.filter((item) => item.status !== 'pending').length;
  const label = [state.funnel.provider,state.funnel.model].filter(Boolean).join(' · ');
  const run = running ? btn('暂停 AI 精排', 'pause-ranking', '', 'secondary') :
    btn(rankingRun?.status === 'paused' ? '恢复 AI 精排' : '开始 AI 精排', 'start-ranking', 'spark', 'secondary');
  const status = state.funnel.configured ?
    'AI 精排' + (count.length ? ' · 已处理 ' + done + '/' + count.length + ' 条' : '') +
    (typeof totals.eligible==='number' ? ' · ' + totals.eligible + ' 条通过本地初筛' : '') +
    ' · AI 分数、亮点和待核对事项将逐条更新。' :
    '当前使用本地匹配。AI 精排需配置模型服务。';
  const quota = state.funnel.cap ? Math.round((state.funnel.usage || 0) / state.funnel.cap * 100) : 0;
  return '<div class="actions spaced">' +
    (state.funnel.configured ? run : btn('配置模型', 'model-config', '', 'text')) +
    (state.funnel.consent ? btn('撤销 AI 评估授权', 'revoke-ranking', '', 'text') : '') + '</div>' +
    '<p class="form-note" role="status">' + escape(status) +
    (label && state.funnel.configured ? '<span class="rank-model">当前模型：' + escape(label) + '</span>' : '') +
    (state.funnel.configured && quota >= 100 ? '<span class="rank-model quota-warn">今日额度已用尽，评估已回落本地匹配；可在「AI 模型」页启用其他模型继续。</span>'
      : state.funnel.configured && quota >= 80 ? '<span class="rank-model quota-warn">今日额度已用 ' + quota + '%，临近上限，建议更换模型。</span>' : '') + '</p>';
}

function collectionStatus() {
  const { sources, active, last } = state.collection;
  const ready = sources.filter((item) => item.ready);
  const status = active ? '正在同步' : last?.status === 'interrupted' ? '上次同步中断，可重新同步。' :
    last ? '最近同步 ' + formatDate(last.finishedAt, true) : '尚未同步';
  if (desktop) return '<div class="actions spaced">' + btn('打开招聘网站', 'desktop-browse', '', 'primary') +
    btn('提取当前页岗位', 'desktop-capture', '', 'secondary') +
    (ready.length ? btn(active ? '同步中…' : '同步授权来源', 'collect-jobs', 'refresh', 'text', active ? 'disabled' : '') : '') +
    '</div><p class="form-note board-hint">在内置浏览器中搜索并打开岗位，点「提取当前页岗位」核对保存后，岗位就会出现在下方看板。</p>' +
    (ready.length ? '<p class="form-note" role="status">' + escape(status) + '</p>' : '');
  return '<div class="actions spaced">' + (ready.length ? btn(active ? '同步中…' : '同步岗位', 'collect-jobs', 'refresh', 'primary', active ? 'disabled' : '') :
    '<a class="button primary" href="#sources">查看来源设置</a>') + '</div><p class="form-note" role="status">' +
    escape(ready.length ? ready.map((item) => item.name).join('、') + ' · ' + status :
      sources.length ? '授权岗位 API 等待你确认发送搜索条件。' : '尚未配置可自动同步的国内数据源。') + '</p>' +
    (last?.results?.length ? '<ul>' + last.results.map((item) => '<li>' + escape(item.name + ' · ' + (item.error ||
      '收到 ' + item.received + ' 条，新增 ' + item.added + ' 条，无效 ' + item.rejected + ' 条')) + '</li>').join('') + '</ul>' : '');
}

function updateCollection() {
  const area = $('#collection-status');
  if (area && state.collection) area.innerHTML = collectionStatus();
}

function watchCollection() {
  if (!state.collection?.active || collectionTimer) return;
  collectionTimer = setTimeout(async () => {
    try {
      state.collection = await api('collection', 'GET', undefined, 8000);
      updateCollection();
      if (page === 'jobs') void loadJobs();
    } catch (error) {
      state.collection.active = false;
      updateCollection();
      notify('无法读取同步进度。' + error.message, true);
    }
    finally {
      collectionTimer = null;
      if (state.collection?.active) watchCollection();
    }
  }, 2000);
}

function reorderRankedCards() {
  if (desktop || page !== 'jobs' || sort !== 'ai') return;
  const container = $('.job-window-rows');
  if (!container) return;
  const score = (card) => rankingRun?.items[card.dataset.jobId]?.score ?? -1;
  const cards = [...container.querySelectorAll('[data-job-id]')].sort((a, b) => score(b) - score(a));
  container.append(...cards);
}

function connectRanking() {
  rankingStream?.close();
  rankingRun = null;
  if (!state.funnel) return;
  const update = (event) => {
    if ('run' in event) rankingRun = event.run;
    else if (rankingRun?.profileId === event.profileId) rankingRun.items[event.id] = event.item;
    const toolbar = $('#ranking-toolbar');
    if (toolbar) toolbar.innerHTML = rankingToolbar();
    for (const card of document.querySelectorAll('[data-job-id]')) {
      if (!event.id || event.id === card.dataset.jobId) {
        const area = $('.rank-result', card);
        if (area) {
          const { jobId } = card.dataset;
          const match = visibleJobs.find(job => job.id === jobId)?.match;
          const score = $('.job-card-score', card);
          if (score) score.innerHTML = jobMatchBadge(rankingRun?.items[jobId], match?.score);
          area.innerHTML = rankingCard(jobId, match);
        }
      }
    }
    const detail = $('[data-ranking-detail]', dialogBody);
    if (dialog.open && detail && currentDialogJob?.match && (!event.id || event.id === detail.dataset.rankingDetail)) {
      const id = detail.dataset.rankingDetail;
      const match = currentDialogJob.match;
      const score = $('.job-detail-score', dialog);
      if (score) score.innerHTML = jobMatchBadge(rankingRun?.items[id], match.score);
      detail.innerHTML = rankingDetail(id, match);
    }
    reorderRankedCards();
    if (desktop && page === 'jobs' && (sort === 'ai' || minimumScore) && $('#job-results')) {
      clearTimeout(rankListTimer);
      rankListTimer = setTimeout(() => void loadJobs(), 170);
    }
  };
  rankingStream = { close: desktop.watchRanking(update, () => notify('无法读取 AI 评估进度。', true)) };
}
let rankListTimer;

function rankingConsentDialog() {
  currentDialogJob = null;
  showDialog('允许 AI 精排', `<p>精排会向 ${escape(state.funnel.recipient)} 发送岗位原文、城市、薪资条件、技能、学历、工作年限和脱敏职责摘录。请确认你有权发送本次岗位资料。简历原件、姓名字段、出生日期和联络方式保存在本机。</p>
    <form data-form="ranking-consent">${input('modelTarget',state.funnel.target,'type="hidden"')}
    <label class="check"><input type="checkbox" required>我同意本次精排，以及此后保存条件、导入岗位或刷新授权岗位文件时的精排。</label>
    <div class="actions spaced"><button type="submit" class="button primary">同意并开始精排</button></div></form>`);
}

function showImportedJobs(sourceId = '') {
  pendingBoard = {view:'collected-all',source:sourceId};
  if (page!=='jobs') {
    location.hash = 'jobs';
    return;
  }
  applyBoardView();
  renderJobPage();
  jumpTo($('#match-results'));
}

function applyBoardView() {
  ({view,source} = pendingBoard);
  pendingBoard = null;
  query = stage = salaryFilter = minimumScore = '';
  pageIndex = 1;
}

async function startJobRanking() {
  const {totals: counts} = await api('jobs?view=collected-ranking&offset=0');
  if (!counts.acquired || !counts.eligible) {
    currentDialogJob = null;
    showDialog('AI 岗位精排', counts.acquired ? `<p>已导入 ${counts.acquired} 条岗位。当前没有岗位通过本地初筛。</p>
      <p>查看已导入岗位的匹配说明，或调整求职方向的城市、薪资和排除条件。</p>
      <div class="actions">${btn('查看已导入岗位', 'account-jobs', '', 'primary')}</div>` :
      '<p>岗位库还没有可精排的岗位。先从原站提取并保存一条岗位，或同步已授权来源，再回来开始精排。</p><div class="actions"><a class="button primary" href="#sources">前往招聘来源</a></div>');
    return;
  }
  await confirmIncompleteProfile(state.profile, async () => {
    if (!state.funnel.consent) return rankingConsentDialog();
    await api('ranking/start','POST',{modelTarget:state.funnel.target});
    if (page==='sources') showImportedJobs();
  });
}
function coverageSummary(coverage) {
  const areas = [...state.profile.cities, ...state.profile.regions];
  const terms = [areas.length ? '地点：' + areas.join('、') : '', coverage.titles.length ? '岗位：' + coverage.titles.join('、') : ''].filter(Boolean);
  const criteria = terms.length ? '<p class="metadata match-criteria"><span class="criteria-label">匹配条件</span>' + escape(terms.join(' · ')) + '</p>' : '';
  if (view === 'domestic' || view === 'collected') return criteria;
  const geographic = coverage.outsideTarget ? coverage.automatic + ' 条已同步岗位中，' + coverage.outsideTarget + ' 条不在目标地点。' : '';
  const allButton = view === 'all' || !totals.all ? '' : btn('查看全部已获取岗位', 'set-view', '', 'text', 'data-view="all"');
  return '<p class="metadata">看板汇总：自动同步候选 ' + coverage.automaticCandidates + ' 条 · 手动录入 ' + coverage.manualCandidates +
    ' 条 · 较匹配 ' + totals.matched + ' 条</p>' +
    criteria +
    (geographic ? '<p class="form-note">' + escape(geographic) + '</p>' : '') + allButton;
}
function updateDue() {
  const badge = $('#nav-due');
  badge.hidden = !totals.due;
  badge.textContent = totals.due;
  const count = $('#due-count');
  if (count) count.textContent = totals.due;
}


function renderMatchStart() {
  const profile = pendingProfile ?? state.profile;
  const enabled = state.sources.filter((item) => item.enabled);
  const saved=profileReady(state.profile);
  const criteria=[...[state.profile.titles.join('、'),state.profile.cities.join('、')].filter(Boolean),
    state.profile.minSalary ? '薪资从 '+state.profile.minSalary.toLocaleString('zh-CN')+' '+state.profile.currency+'/'+(state.profile.period==='year'?'年':'月') : ''];
  return `<section class="match-start" id="match-start" aria-labelledby="match-heading">
    <header class="workspace-heading"><div><h1 id="match-heading" tabindex="-1">岗位匹配</h1><p>查看本地初筛结果，再用 AI 核对匹配细节。</p></div></header>
    <div class="method-tabs" role="group" aria-label="匹配方式">
      ${btn('<span><strong>上传简历</strong><small>识别经历与技能，再核对求职条件</small></span>','resume-profile','upload','text','aria-pressed="false" aria-controls="resume-intake match-editor"')}
      ${btn('<span><strong>手动填写</strong><small>直接设置岗位、地点和薪资</small></span>','manual-profile','target','text','aria-pressed="false" aria-controls="match-editor"')}
    </div>
    <details id="profile-panel" class="profile-panel" ${!saved||editorMode?'open':''}><summary><span><strong>${saved?escape(state.profile.name):'求职方向'}</strong>
      <small>${saved?escape(criteria.filter(Boolean).join(' · ')||'查看简历和求职意向'):'导入简历，或手动填写目标岗位、地点和薪资'}</small></span><span class="profile-panel-action"><span id="profile-unsaved" class="profile-unsaved" ${profileHasEdits()?'':'hidden'}>有未保存的修改</span> ${saved?'查看与修改':'设置方向'} ${icon('chevron')}</span></summary>
      <div id="selected-resume">${selectedResumeCard()}</div>
      <div id="import-status" class="inline-status" role="status" hidden></div>
      <section class="resume-intake" id="resume-intake" aria-label="简历文件">
        <form data-form="resume" id="resume-form">
          <label class="resume-drop file-picker" id="resume-drop"><input type="file" name="resumeFile" accept="${resumeFormats}" aria-describedby="resume-format-hint" aria-label="选择简历文件" ${resumeReading?'disabled':''}>
            <span class="resume-drop-icon">${icon('upload')}</span><strong id="resume-upload-label">点击选择或拖放简历</strong>
            <small id="resume-format-hint">PDF、DOCX、XLSX、CSV、TSV、PPTX、TXT、Markdown、HTML 或图片，单文件最大 8 MB</small></label>
          <details class="setup-disclosure resume-paste" ${resumePaste?'open':''}><summary>改用粘贴文字</summary>
            ${field('简历文字', textArea('resumeText', resumePaste, 'rows="5" maxlength="100000" placeholder="粘贴简历正文，可包含工作经历、教育与技能"'))}
            <div class="actions"><button class="button secondary" type="submit" ${resumeReading?'disabled':''}>解析粘贴内容</button></div>
          </details>
        </form>
      </section>
    ${desktop || state.websiteSearch?.domestic ? '' : `<div class="match-sources"><span>${enabled.length ? '已启用 ' + enabled.length + ' 个职位源' : '当前未启用自动同步源'}<small>${enabled.length ? escape(enabled.map((item) => item.name).join('、')) : '请在「来源与同步」选择想自动查找的企业。'}</small></span>
      <a href="#sources" class="button text">查看接入来源 ${icon('chevron')}</a></div>`}
    <section id="profile-progress" class="profile-progress" aria-label="求职资料完成度">
      <div class="profile-progress-title"><strong>资料完成度 <span class="profile-percent"></span></strong><span class="profile-progress-count"></span></div>
      <progress value="0" max="100" aria-label="求职资料完成度"></progress>
      <p class="profile-missing" role="status"></p>
      ${btn('补充资料', 'complete-profile', '', 'secondary')}
    </section>
    <div id="match-editor"></div></details>
  </section>`;
}
function profileSelector(profile) {
  return `<div class="actions setup-switch">${state.profiles.length > 1 ? dropdown('profile-id',
    Object.fromEntries(state.profiles.map((item) => [item.id, item.name])), state.profile.id,
    'id="profile-switch" aria-label="切换求职方向"') : ''}
    ${profile.id === '' ? btn('取消新建', 'cancel-profile', '', 'text') :
      profileReady(state.profile) ? btn('新建求职方向', 'new-profile', 'plus', 'text') : ''}</div>`;
}

function dutyList(duties) {
  return duties.length ? '<ul class="duty-list">' + duties.map((duty) => '<li>' + escape(duty) + '</li>').join('') + '</ul>' :
    '<p class="muted">可在下方补充职责。</p>';
}

function workMeta(entry) {
  return [['岗位',entry.company?entry.title:''],['部门／团队',entry.department],['任职时间',entry.period],['所属行业',entry.industry]]
    .filter(([,value])=>value).map(([label,value])=>`<span><strong>${label}</strong> ${escape(value)}</span>`).join('');
}

function workCard(entry, index) {
  const prefix = 'work-' + index + '-';
  const meta = workMeta(entry);
  return `<li class="work-card" data-work-index="${index}">
    <div class="work-header"><span class="work-number">${index + 1}</span><div class="work-heading">
      <h3 class="work-title">${escape(entry.company || entry.title || '工作经历')}</h3>
      <p class="work-meta muted"${meta ? '' : ' hidden'}>${meta}</p>
    </div>${btn('编辑', 'edit-work', '', 'secondary', 'data-index="' + index + '" aria-controls="' + prefix + 'editor" aria-expanded="false"')}</div>
    <div class="work-editor" id="${prefix}editor" hidden>
      <div class="form-grid">
        ${field('岗位', input(prefix + 'title', entry.title, 'maxlength="1000"'))}
        ${field('公司', input(prefix + 'company', entry.company, 'maxlength="1000"'))}
        ${field('部门／团队', input(prefix + 'department', entry.department, 'maxlength="1000"'))}
        ${field('任职时间', input(prefix + 'period', entry.period, 'maxlength="1000" placeholder="例如 2022.06–2024.03"'))}
        ${field('所属行业', input(prefix + 'industry', entry.industry, 'maxlength="1000"'))}
        ${field('工作职责（每行一条）', textArea(prefix + 'duties', entry.duties.join('\n'), 'rows="2" maxlength="100000" data-autogrow'), '', true)}
        ${field('工作成果（每行一条）', textArea(prefix + 'achievements', entry.achievements?.join('\n') ?? '', 'rows="2" maxlength="100000" data-autogrow'), '', true)}
      </div><div class="actions">${btn('移除这段经历', 'remove-work', '', 'text', 'data-index="' + index + '"')}</div>
    </div>
    <details class="work-entry" open><summary>职责与成果</summary>
      <div class="work-evidence"><h4>工作职责 <span class="work-duty-count">${entry.duties.length} 条</span></h4>
        <div class="work-duty-content">${dutyList(entry.duties)}</div>
        <div class="work-achievements" ${entry.achievements?.length?'':'hidden'}><h4>工作成果 <span class="work-achievement-count">${entry.achievements?.length ?? 0} 条</span></h4>
        <div class="work-achievement-content">${dutyList(entry.achievements ?? [])}</div></div></div>
    </details></li>`;
}

function editWork(card, open) {
  if (!card) return;
  const editor = $('.work-editor', card);
  editor.hidden = !open;
  $('[data-action="edit-work"]', card).setAttribute('aria-expanded', String(open));
  if (open) {
    fitTextAreas(editor);
    jumpTo($('input', editor));
  }
}

function readWorkCard(card) {
  const prefix = '[name="work-' + card.dataset.workIndex + '-';
  return {
    title: $(prefix + 'title"]', card).value.trim(),
    company: $(prefix + 'company"]', card).value.trim(),
    department: $(prefix + 'department"]', card).value.trim(),
    period: $(prefix + 'period"]', card).value.trim(),
    industry: $(prefix + 'industry"]', card).value.trim(),
    duties: $(prefix + 'duties"]', card).value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean),
    achievements: resumeLines($(prefix + 'achievements"]',card).value),
  };
}

function districtSelections(form) {
  return [...form.querySelectorAll('.district-city')].flatMap((section) => {
    const choices = [...section.querySelectorAll('input[type="checkbox"]:checked')].map((item) => item.value);
    const custom = cleanTerms($('input[type="text"]', section).value);
    return [...new Set([...choices, ...custom])].map((district) => ({ city: section.dataset.city, district }));
  });
}

function renderDistricts(cities, selected) {
  if (!cities.length) return '<p class="muted">添加目标城市后，可继续选择区县。</p>';
  return cities.map((city) => {
    const known = Object.hasOwn(districtCatalog, city) ? districtCatalog[city] : [];
    const chosen = selected.filter((item) => cityName(item.city) === city).map((item) => item.district);
    return `<details class="district-city" data-city="${escape(city)}"${cities.length === 1 || chosen.length ? ' open' : ''}>
      <summary>${escape(city)} · ${chosen.length ? '已选 ' + chosen.length + ' 个区县' : '不限区县'}</summary>
      <div class="district-list">${known.map((district) => `<label class="check"><input type="checkbox" value="${escape(district)}"${chosen.includes(district) ? ' checked' : ''}>${escape(district)}</label>`).join('')}</div>
      ${field(known.length ? '其他区县（选填）' : '填写想找的区县（选填）',
        '<input type="text" value="' + escape(chosen.filter((district) => !known.includes(district)).join('、')) + '" placeholder="多个区县用逗号分开">')}
    </details>`;
  }).join('');
}

const districtDrafts = new WeakMap();
function updateCities(form) {
  const districts = districtSelections(form);
  const draft = districtDrafts.get(form) ?? new Map();
  for (const section of form.querySelectorAll('.district-city')) {
    draft.set(section.dataset.city,districts.filter(item => item.city === section.dataset.city));
  }
  districtDrafts.set(form,draft);
  const entered = targetLocation(form.elements.cities.value);
  $('#district-options', form).innerHTML = renderDistricts(entered.cities,[...draft.values()].flat().concat(entered.districts));
  updateIntentReview(form);
}

const payUnits = { 元: '1', K: '1000', 万: '10000' };
const payRanges = [[0, 0], [3000, 5000], [5000, 10000], [10000, 15000], [15000, 20000], [20000, 30000], [30000, 50000], [50000, 100000], [100000, 0]];
function payPresets(period) {
  const multiplier = period === 'year' ? 12 : 1;
  return Object.fromEntries([['', '选择区间，或手动填写'], ...payRanges.map(([low, high]) => {
    const min = low * multiplier, max = high * multiplier;
    const label = low ? min / 1000 + 'K' + (max ? '–' + max / 1000 + 'K' : ' 以上') : '不限薪资';
    return [min + ',' + max, label];
  })]);
}

function payNumber(value, factor) {
  const text = String(value ?? '').normalize('NFKC').trim().replaceAll(',', '');
  if (!text) return { amount: 0 };
  const match = text.match(/^(?:[¥Y]\s*)?(\d+(?:\.\d+)?)\s*(K|万|萬|元|Y|¥)?(?:\s*[/／]\s*([YM年月]))?$/i);
  if (!match) return { amount: 0, invalid: true };
  const unit = match[2]?.toUpperCase();
  const multiplier = unit === 'K' ? 1000 : ['万', '萬'].includes(unit) ? 10000 : unit || /^[¥Y]/i.test(text) ? 1 : factor;
  const amount = Number(match[1]) * multiplier;
  const period = /[Y年]/i.test(match[3] ?? '') ? 'year' : /[M月]/i.test(match[3] ?? '') ? 'month' : '';
  return { amount, period, invalid: !Number.isFinite(amount) || amount <= 0 || amount > 1000000000 };
}

function payInput(form) {
  const unit = Number(form.elements.payUnit.value);
  const min = payNumber(form.elements.minSalary.value, unit);
  const max = payNumber(form.elements.maxSalary.value, unit);
  const period = min.period || max.period || form.elements.period.value;
  return { minSalary: min.amount, maxSalary: max.amount, period,
    invalid: min.invalid || max.invalid || Boolean(min.period && max.period && min.period !== max.period) };
}

function skillList(skills) {
  const numbered = skills.some(line => /^(?:\d{1,3}[.、)）]|[一二三四五六七八九十]+[、.]|[（(]\d{1,3}[）)])/u.test(line));
  const list = numbered ? 'ul' : 'ol';
  return skills.length ? '<' + list + ' class="resume-lines' + (numbered?' has-numbers':'') + '">' + skills.map((skill) => '<li>' + escape(skill) + '</li>').join('') + '</' + list + '>' :
    '<p class="muted">未识别到技能，可在下方补充。</p>';
}

function readProfile(form) {
  const values = formValues(form);
  for (const name of Object.keys(values)) if (name.startsWith('work-')) delete values[name];
  const current = pendingProfile ?? state.profile;
  const { invalid: invalidSalary, ...pay } = payInput(form);
  delete values.payUnit;
  delete values.payPreset;
  return {
    ...current, ...values, ...pay, invalidSalary,
    rawMinSalary: values.minSalary, rawMaxSalary: values.maxSalary,
    titles: cleanTerms(values.titles), cities: cityTerms(values.cities), districts: districtSelections(form), regions: cleanTerms(values.regions),
    matchBasis: editorMode,
    resumeSource: editorMode === 'resume' ? current.resumeSource : current.id === '' ? '' : state.profile.resumeSource,
    yearsSource: values.years !== '' && (current.years == null || Number(values.years) !== Number(current.years)) ? 'edited'
      : editorMode === 'resume' && values.years === '' ? '' : current.yearsSource,
    skills: form.elements.skills ? cleanTerms(values.skills) : current.skills,
    skillLines: form.elements.skillLines ? resumeLines(values.skillLines) : current.skillLines,
    capabilities: form.elements.capabilities ? resumeLines(values.capabilities) : current.capabilities,
    resumeAchievements: form.elements.resumeAchievements ? resumeLines(values.resumeAchievements) : current.resumeAchievements,
    socialAccounts: editorMode === 'resume' ? resumeLines(values.socialAccounts) : current.socialAccounts,
    excluded: cleanTerms(values.excluded), blockedTerms: cleanTerms(values.blockedTerms),
    workHistory: [...form.querySelectorAll('[data-work-index]')].map(readWorkCard),
    resumeIntent: [
      ...(Array.isArray(current.resumeIntent) ? current.resumeIntent : []).filter(line => !/^(?:期望行业|到岗时间|求职状态)\s*[:：]/.test(line)),
      ...[values.industry ? '期望行业：' + values.industry.trim() : '', values.availability ? '到岗时间：' + values.availability.trim() : '',
        values.jobStatus ? '求职状态：' + values.jobStatus : ''].filter(Boolean),
    ],
    showUncertain: values.showUncertain === 'on',
  };
}

const cleanTerms = (value) => String(value ?? '').split(/[,，、;；\n]+/).map((term) => term.trim()).filter(Boolean);
const resumeLines = value => String(value ?? '').split(/\r?\n/).map(line => line.trim()).filter(Boolean);

function profileMissing(profile) {
  const hasArea = profile.cities.length || profile.regions.length || profile.remote === 'only';
  const hasYears = profile.years != null && String(profile.years).trim() !== '' &&
    Number.isFinite(Number(profile.years)) && Number(profile.years) >= 0 && Number(profile.years) <= 80;
  const hasExperience = String(profile.projectExperience ?? '').trim() ||
    profile.workHistory?.some(entry => entry.title || entry.company || entry.duties?.length || entry.achievements?.length);
  return [
    ['目标岗位', 'titles', profile.titles.length],
    ['工作地点', 'cities', hasArea],
    ['工作年限', 'years', hasYears],
    ['最高学历', 'education', profile.education],
    ['职业技能', 'skills', profile.skills.length || profile.skillLines?.length],
    ['工作或项目经历', 'projectExperience', hasExperience],
  ].filter(([, , complete]) => !complete);
}

const savedEditorMode = () => hasResume(state.profile) && state.profile.matchBasis !== 'manual' ? 'resume' : 'manual';
const profileHasEdits = () => dirtyProfileModes.size > 0 || Boolean(resumePaste.trim()) || resumeReading;

function updateProfileProgress(form = $('#profile-form')) {
  const panel = $('#profile-progress');
  if (!panel) return;
  const profile = form ? readProfile(form) : pendingProfile ?? state.profile;
  const missing = profileMissing(profile);
  const complete = 6 - missing.length;
  const percent = Math.round(complete * 100 / 6);
  const dirty = profileHasEdits();
  $('#profile-unsaved').hidden = !dirty;
  const saveStatus = $('.profile-save-status');
  if (saveStatus) saveStatus.hidden = !dirty;
  $('progress', panel).value = percent;
  $('.profile-percent', panel).textContent = percent + '%';
  $('.profile-progress-count', panel).textContent = complete + '/6 项';
  $('[data-action="complete-profile"]', panel).hidden = !missing.length;
  const summary = $('.profile-missing', panel);
  const message = missing.length ? '待补充：' + missing.map(([label]) => label).join('、') : '匹配所需的资料已填写。';
  if (summary.textContent !== message) summary.textContent = message;
}

function resetProfileDrafts() {
  pendingProfile = resumePreview = null;
  editorDrafts.resume = editorDrafts.manual = null;
  dirtyProfileModes.clear();
  resumeRequest++;
  resumeReading = false;
  releaseResumeFile();
  resumeFeedback = null;
  resumePaste = setupError = '';
}

function confirmDiscardProfile(proceed, label = '放弃修改并离开') {
  currentDialogJob = null;
  showDialog('求职资料尚未保存', `<p>你有尚未保存的求职资料。可以返回表单继续编辑和保存。</p>
    <div class="actions spaced">${btn('返回编辑', 'keep-profile-draft', '', 'primary', 'autofocus')}
    ${btn(label, 'discard-profile-draft', '', 'secondary')}</div>`);
  $('[data-action="keep-profile-draft"]', dialog).onclick = () => {
    dialog.close();
    if ($('#profile-panel') && !$('#profile-panel').open) $('#profile-panel').open = true;
  };
  $('[data-action="discard-profile-draft"]', dialog).onclick = () => {
    dialog.close();
    resetProfileDrafts();
    proceed();
  };
}

function fitTextAreas(scope = main) {
  for (const area of scope.querySelectorAll('textarea[data-autogrow]')) {
    if (!area.getClientRects().length) continue;
    area.style.height = 'auto';
    area.style.height = (area.scrollHeight + 2) + 'px';
  }
}

function jumpTo(element) {
  if (!element) return;
  element.focus({ preventScroll: true });
  element.scrollIntoView({ block: 'start' });
}

function chooseMatchMode(mode, showUpload = true) {
  if (busy) return;
  const form = $('#profile-form');
  if (form && editorMode && dirtyProfileModes.has(editorMode)) editorDrafts[editorMode]=readProfile(form);
  const previous=editorMode;
  const candidate=editorDrafts[mode];
  pendingProfile=candidate ?? (previous===mode || pendingProfile?.id==='' ? pendingProfile : null);
  editorMode = mode;
  showResumeIntake = showUpload;
  if ($('#profile-panel')) $('#profile-panel').open = true;
  setupError = '';
  renderMatchEditor();
}

function focusMissingProfileField() {
  if (page !== 'jobs') {
    focusProfileOnJobs = true;
    location.hash = 'jobs';
    return;
  }
  if (!$('#profile-form')) {
    const mode = dirtyProfileModes.has('manual') ? 'manual' :
      resumePreview || dirtyProfileModes.has('resume') ? 'resume' : savedEditorMode();
    chooseMatchMode(mode, false);
  }
  const form = $('#profile-form');
  if (!form) return;
  const name = profileMissing(readProfile(form))[0]?.[1];
  const target = name ? form.elements.namedItem(name) : $('#match-editor-title');
  for (let section = target?.closest('details'); section; section = section.parentElement.closest('details')) section.open = true;
  jumpTo(target);
}

async function confirmIncompleteProfile(profile, proceed) {
  const missing = profileMissing(profile);
  if (!missing.length) return proceed();
  currentDialogJob = null;
  const canMatch = profileReady(profile);
  showDialog('求职资料待补充', `<p>${canMatch ? '补充下列资料，能让岗位匹配更准确。你也可以先用现有条件匹配。' : '请先填写目标岗位、工作地点或其他求职条件。'}</p>
    <ul class="profile-missing-list">${missing.map(([label]) => '<li>' + label + '</li>').join('')}</ul>
    <div class="actions spaced">${btn('补充资料', 'edit-incomplete-profile', '', 'primary', 'autofocus')}
    ${canMatch ? btn('用现有资料匹配', 'match-incomplete-profile', '', 'secondary') : ''}</div>`);
  $('[data-action="edit-incomplete-profile"]', dialog).onclick = () => {
    dialog.close();
    focusMissingProfileField();
  };
  const control = $('[data-action="match-incomplete-profile"]', dialog);
  if (control) control.onclick = () => {
    dialog.close();
    void withButton(control, proceed);
  };
}

function reviewHint(key, value, help = '') {
  if (!resumePreview) return help;
  const present = value != null && value !== '' && (value !== 0 || key === 'years');
  const found = resumePreview.extracted.has(key);
  const label = key === 'titles' && resumePreview.titleFromCurrent ? '根据最近岗位建议，请确认' :
    found ? '已识别' : present ? '沿用已填写资料，请核对' : '未识别，可补填';
  return '<span data-review-key="' + key + '" class="review-field-hint ' + (found ? '' : 'needs-review') + '">' + label + '</span>' + (help ? ' ' + help : '');
}

function yearsHint(profile) {
  if (profile.yearsSource === 'estimated') return '按任职区间估算，重叠月份只算一次。请核对。';
  if (profile.yearsSource === 'stated') return '来自简历自述。';
  if (profile.yearsSource === 'edited') return '已手动核对。';
  return reviewHint('years', profile.years, '可输入小数。');
}

function residenceCity(place) {
  const value = String(place || '').trim();
  const city = value.match(/(?:^|[省縣县])([\p{Script=Han}]{2,7}市)/u)?.[1];
  return city || (/^[\p{L}\s,，-]{2,35}$/u.test(value) && !/[区區路街巷段号號]/.test(value) ? value : '');
}

function intentReview(profile) {
  const missing = [];
  if (!profile.titles.length) missing.push('目标岗位');
  if (!profile.cities.length && !profile.regions.length) missing.push('工作地点');
  const salary = Number(profile.minSalary) || Number(profile.maxSalary);
  const fromResume = resumePreview?.extracted.has('minSalary') || resumePreview?.extracted.has('maxSalary');
  const city = residenceCity(profile.residence);
  return `<div class="intent-review ${missing.length || !salary ? 'needs-review' : ''}">
    ${missing.length ? '<p>请补充 ' + missing.join('、') + '，以便查找更准确。</p>' : '<p>目标岗位和地点已填写。</p>'}
    <p>${salary ? fromResume ? '已识别期望薪资，请核对金额、币种和周期。' : resumePreview ? '简历未识别到薪资金额，请核对当前填写的期望薪资。' : '将按当前填写的期望薪资筛选。' :
      '请补充期望薪资，留空则不限薪资。'}</p>
    ${resumePreview?.salaryText && !salary ? '<p>简历薪资原文「' + escape(resumePreview.salaryText) + '」。</p>' : ''}
    ${city && !profile.cities.length ? btn('把居住地填入目标城市', 'residence-city', '', 'text') : ''}</div>`;
}

function renderMatchEditor() {
  const container = $('#match-editor');
  if (!container) return;
  const profile = pendingProfile ?? state.profile;
  const displayedMode=editorMode || (profileReady(state.profile) ? savedEditorMode() : 'resume');
  for(const mode of ['resume','manual']) $(`[data-action="${mode}-profile"]`,main)?.setAttribute('aria-pressed',String(displayedMode===mode));
  $('#resume-intake').hidden=displayedMode !== 'resume' ||
    (editorMode === 'resume' && !showResumeIntake && hasResume(profile));
  repaintResumeFile();
  if (!editorMode || editorMode==='resume' && !resumePreview && !hasResume(profile)) {
    container.innerHTML = '';
    updateProfileProgress(null);
    return;
  }
  const fromResume = editorMode === 'resume';

  const work = profile.workHistory ?? [];
  const enabled = state.sources.filter((item) => item.enabled).length;
  const intentLine = label => (profile.resumeIntent ?? []).find(line => line.startsWith(label + '：'))?.slice(label.length + 1).trim() ?? '';
  // 工作经历与职业概况两种模式都可编辑：手动用户同样需要完整的匹配信息。
  const workSection = `<section class="panel pad"><div class="section-top"><h2 id="resume-work-title" tabindex="-1">工作经历</h2>
    <div class="actions">${work.length > 1 ? btn('展开全部', 'expand-work', '', 'text') + btn('折叠全部', 'collapse-work', '', 'text') : ''}${btn('添加一段经历', 'add-work', 'plus', 'text')}</div></div>
    ${work.length ? '<ol class="work-list">' + work.map(workCard).join('') + '</ol>' :
      `<p class="muted">${fromResume ? '这里会显示简历中的工作经历和职责，也可以手动添加。' : '手动添加工作经历后，匹配会结合你的经验年限与职责技能。'}</p>`}
  </section>`;
  const careerSection = `<details class="panel pad source-resume" ${profile.careerSummary || profile.projectExperience || profile.capabilities?.length || profile.resumeAchievements?.length ? 'open' : ''}>
    <summary>职业概况与项目经验</summary><div class="form-grid">
      ${field('职业概况', textArea('careerSummary', profile.careerSummary, 'rows="2" maxlength="12000" data-autogrow'), fromResume ? '' : '概括你的背景与优势，供 AI 评估参考。', true)}
      ${field('职责与专业能力（每行一条）', textArea('capabilities', (profile.capabilities ?? []).join('\n'), 'rows="3" maxlength="24000"'), '', true)}
      ${field('职业成果（每行一条）', textArea('resumeAchievements', (profile.resumeAchievements ?? []).join('\n'), 'rows="3" maxlength="24000"'), '', true)}
      ${field('项目或实践经验', textArea('projectExperience', profile.projectExperience, 'rows="2" maxlength="24000" data-autogrow'), '', true)}
    </div></details>`;
  container.innerHTML = `<section class="match-editor" aria-labelledby="match-editor-title">
    <div class="section-top"><h2 id="match-editor-title" tabindex="-1">${fromResume ? '核对简历与求职条件' : '填写求职意向'}</h2>${profileSelector(profile)}</div>
    <p class="review-next">${desktop ? '确认目标岗位、地点和薪资后保存。下方看板会使用这些条件匹配已取得的岗位。' : fromResume ? '先核对识别出的资料，再确认目标岗位和期望薪资，最后点「保存并查找岗位」。'
      : '填写你想找的岗位、地点和薪资，完成后点「保存并查找岗位」。'}</p>
    ${fromResume && resumePreview ? '<p class="notice setup-notice">' + escape(resumePreview.message) + '</p>' : ''}
    ${fromResume ? '<div class="actions setup-review-nav">' + btn('查看工作经历', 'jump-work', '', 'text') + btn('去核对求职条件', 'jump-conditions', 'chevron', 'text') +
      (profile.resumeSource ? btn('重新解析原文', 'reparse-resume', '', 'text') : '') + '</div>' : ''}
    ${setupError ? '<p id="setup-error" class="notice warning setup-notice" tabindex="-1" role="alert">' + escape(setupError) + '</p>' : ''}
    <form data-form="profile" id="profile-form">
      <div class="setup-review ${fromResume ? '' : 'intent-only'}">
        ${fromResume ? `<div class="stack">
          <details class="panel pad setup-profile-card" open><summary>
            <strong>简历资料</strong>
            ${[profile.personName, profile.currentRole, profile.education && degreeOptions[profile.education]].some(Boolean)
              ? '<span class="muted">' + [profile.personName, profile.currentRole, profile.education && degreeOptions[profile.education]].filter(Boolean).map(escape).join(' · ') + '</span>' : ''}
          </summary>
            <div class="form-grid">
              ${field('当前或最近岗位', input('currentRole', profile.currentRole, 'maxlength="150"'), reviewHint('currentRole', profile.currentRole))}
              ${field('教育经历与专业', textArea('educationDetails', profile.educationDetails, 'rows="2" maxlength="12000" data-autogrow'), reviewHint('educationDetails', profile.educationDetails), true)}
              <div class="span2"><h3>职业技能</h3><div id="resume-skills">${skillList(profile.skillLines?.length ? profile.skillLines : profile.skills)}</div>
                <details class="setup-disclosure"><summary>编辑技能</summary>
                ${field('简历技能原文（每行一项）', textArea('skillLines', (profile.skillLines ?? []).join('\n'), 'rows="3" maxlength="24000"'))}
                ${field('用于匹配的技能词', textArea('skills', profile.skills.join('\n'), 'rows="3" maxlength="12000" placeholder="例如 SQL、项目管理、Power BI"'), reviewHint('skills', profile.skills.length, '可用换行或逗号分开。'))}</details></div>
              <details class="span2 setup-disclosure resume-private"><summary>个人资料与联系方式</summary>
                <p class="form-note">性别、联系方式和账号供本人核对。</p><div class="form-grid">
                  ${field('姓名', input('personName', profile.personName, 'maxlength="80"'), reviewHint('personName', profile.personName))}
                  ${field('居住地', input('residence', profile.residence, 'maxlength="200"'), reviewHint('residence', profile.residence))}
                  ${field('性别', input('gender', profile.gender, 'maxlength="30"'))}
                  ${field('简历所填年龄', input('personalAge', profile.personalAge, 'maxlength="8" inputmode="numeric"'))}
                  ${field('出生日期', input('birthDate', profile.birthDate, 'maxlength="20" placeholder="YYYY-MM-DD"'), reviewHint('birthDate', profile.birthDate))}
                  ${field('手机或电话', input('phone', profile.phone, 'type="tel" maxlength="40"'))}
                  ${field('邮箱', input('email', profile.email, 'inputmode="email" maxlength="200"'))}
                  ${field('社交账号与个人链接（每行一项）', textArea('socialAccounts', (profile.socialAccounts ?? []).join('\n'), 'rows="3" maxlength="15000"'), '', true)}
                </div></details>
            </div>
          </details>` : ''}
        ${workSection}
        ${careerSection}
        ${fromResume && profile.resumeSections?.length ? `<section class="panel pad resume-supplements"><h2>其他简历章节</h2>
          ${profile.resumeSections.map(section => `<details class="setup-disclosure source-resume"><summary>${escape(section.title)}</summary><pre class="resume-text-preview">${escape(section.lines.join('\n'))}</pre></details>`).join('')}</section>` : ''}
        ${fromResume && desktop && state.funnel?.configured ? '<div class="actions">' + btn('用 AI 整理职业概况', 'desktop-profile-summary', 'spark', 'secondary') + '</div>' : ''}

        <section class="panel pad">${fromResume ? '<div class="section-top"><h2>求职条件</h2></div>' : ''}
          ${fromResume ? '<p class="form-note">以下条件用于筛选和匹配岗位。</p>' : ''}
          ${fromResume ? '<div id="intent-review" aria-live="polite">' + intentReview(profile) + '</div>' : ''}
          ${fromResume && profile.resumeIntent?.length ? '<details class="setup-disclosure source-resume"><summary>简历上的求职意向</summary><pre class="resume-text-preview">' + escape(profile.resumeIntent.join('\n')) + '</pre></details>' : ''}
          <div class="form-grid">
            ${field('求职方向名称', input('name', profile.name, 'maxlength="50"'), '保存后可在定时任务中选用，例如「上海数据分析」。', true)}
            ${field('目标岗位', input('titles', profile.titles.join('，'), 'placeholder="例如 数据分析师、Data Analyst"'), fromResume ? reviewHint('titles', profile.titles.length, '多个岗位可用逗号分开。') : '可填多个岗位，用逗号分开。', true)}
            ${field('目标城市（可多个）', input('cities', profile.cities.join('，'), 'placeholder="例如 西安、上海"'),
              (fromResume ? reviewHint('cities', profile.cities.length) + ' ' : '') + '可用逗号分隔。')}
            ${field('从列表添加城市', dropdown('cityChoice', { '': '选择城市', ...Object.fromEntries(cityChoices.map((city) => [city, city])) }, '', 'id="city-choice"'))}
            <section class="span2 location-districts"><h3>目标区县（可选）</h3><div id="district-options">${renderDistricts(cityTerms(profile.cities), profile.districts ?? [])}</div></section>
            ${field('目标地区（选填）', input('regions', profile.regions.join('，'), 'placeholder="例如 陕西、长三角"'), '填写目标城市时按城市与区县筛选。', true)}
            ${field('工作年限（年）', input('years', profile.years ?? '', 'type="number" min="0" max="80" step="0.1" placeholder="例如 6.5"'), fromResume ? yearsHint(profile) : '你的累计工作年限，用于匹配岗位的经验要求。')}
            ${field('最高学历', dropdown('education', degreeOptions, profile.education), fromResume ? reviewHint('education', profile.education) : '用于对照岗位的学历要求。')}
            ${field('币种', dropdown('currency', currencies, profile.currency))}
            ${field('薪资周期', dropdown('period', { month: '月薪', year: '年薪' }, profile.period))}
            ${field('期望薪资区间', dropdown('payPreset', payPresets(profile.period), ''), '上下限均留空时不限薪资。', true)}
            ${field('期望薪资下限', input('minSalary', profile.invalidSalary ? profile.rawMinSalary : profile.minSalary || '', 'placeholder="如 15K 或 15000"'))}
            ${field('期望薪资上限', input('maxSalary', profile.invalidSalary ? profile.rawMaxSalary : profile.maxSalary || '', 'placeholder="如 25K，可留空"'))}
            ${field('手填单位', '<select name="payUnit" data-previous="1"><option value="1">元（¥）</option><option value="1000">K（千）</option><option value="10000">万</option></select>',
              '也可直接输入 15K、2.5万、¥15000 或 Y15000。/Y 表示每年，/M 表示每月。', true)}
          </div>
          ${fromResume ? '' : `<div class="span2"><h3>职业技能</h3><div id="resume-skills">${skillList(profile.skillLines?.length ? profile.skillLines : profile.skills)}</div>
            <details class="setup-disclosure"><summary>编辑技能</summary>
            ${field('技能原文（每行一项）', textArea('skillLines', (profile.skillLines ?? []).join('\n'), 'rows="3" maxlength="24000"'))}
            ${field('用于匹配的技能词', textArea('skills', profile.skills.join('\n'), 'rows="3" maxlength="12000" placeholder="例如 SQL、项目管理、Power BI"'), '可用换行或逗号分开，用于与岗位描述比对。')}</details></div>`}
          <details class="setup-disclosure"><summary>求职意向细节（选填）</summary><div class="form-grid">
            ${field('期望行业', input('industry', intentLine('期望行业'), 'maxlength="80" placeholder="例如 互联网、金融"'))}
            ${field('到岗时间', input('availability', intentLine('到岗时间'), 'maxlength="60" placeholder="例如 一个月内、随时"'))}
            ${field('求职状态', dropdown('jobStatus', { '': '不限', '在职看机会': '在职看机会', '离职随时到岗': '离职随时到岗', '在校生': '在校生' }, intentLine('求职状态')))}
          </div></details>
          <details class="setup-disclosure"><summary>更多筛选条件</summary><div class="form-grid">
            ${field('工作方式', dropdown('remote', { any: '不限', allow: '可接受其他地区远程', only: '仅远程', no: '排除全远程' }, profile.remote))}
            ${field('用工类型', dropdown('type', types, profile.type))}
            ${field('岗位学历要求上限', dropdown('maxDegree', { ...degreeOptions, '': '不限' }, profile.maxDegree))}
            ${field('最低匹配度（%）', input('minMatch', profile.minMatch, 'type="number" min="0" max="100"'))}
            ${field('排除公司', input('excluded', profile.excluded.join('，'), 'placeholder="用逗号分隔"'), '', true)}
            ${field('排除招聘词', input('blockedTerms', (profile.blockedTerms ?? []).join('，'), 'placeholder="例如 外包、驻场、大小周"'), '命中职位名称或描述的词会排除该岗位。', true)}
            <label class="check span2"><input type="checkbox" name="showUncertain" ${profile.showUncertain ? 'checked' : ''}>保留有条件待确认的岗位</label>
          </div></details>
          ${desktop ? '' : `<p class="form-note setup-source">${enabled ? enabled + ' 个来源已启用自动同步。' : '当前没有启用自动同步的来源。'} <a href="#sources">查看来源</a></p>`}
        </section>
      </div>
      <div class="setup-footer actions">
        ${btn('收起表单', 'close-editor', '', 'text')}
        <span class="profile-unsaved profile-save-status" hidden>有未保存的修改</span>
        <button class="button primary" type="submit" value="${desktop?'save':'search'}">${desktop ? '保存求职条件' : '保存并查找岗位'} ${icon('chevron')}</button>
        ${desktop && state.collection?.sources.length ? '<button class="button secondary" type="submit" value="search">保存并同步已授权来源</button>' : ''}
      </div>
    </form></section>`;
  $('#profile-form').inert = busy;
  updateProfileProgress();
  requestAnimationFrame(() => fitTextAreas());
}

const imageResume = /\.(?:png|jpe?g|webp|bmp)$/i;
const pdfResume = /\.pdf$/i;

function currentResumeFile() {
  if (resumeReplacement) return selectedResume;
  return pendingProfile?.id !== '' && savedResume?.profileId === state.profile.id ? savedResume : null;
}

function parsedResumeText() {
  if (resumeReplacement) return editorDrafts.resume?.resumeSource ?? '';
  return pendingProfile?.id === '' ? '' : state.profile.resumeSource ?? '';
}

function selectedResumeCard() {
  const resume = currentResumeFile();
  const text = parsedResumeText();
  if (!resume && !text) return '';
  const name = resume?.name;
  const format = name?.split('.').at(-1).toUpperCase();
  const available = Boolean(resume && resume.available !== false);
  const clear = resumeReading || busy ? 'disabled' : '';
  const detail = available ? (resumeReplacement ? '已解析，待保存' : '已保存') + ' · ' + Math.max(1, Math.round(resume.size / 1024)) + ' KB' :
    resume ? '简历文件无法读取，请重新上传。' : '仅保存了简历文字，重新上传可预览文件。';
  return `<section class="resume-file" aria-label="已保存的简历"><div class="resume-file-name"><span class="resume-file-icon">${icon('file')}</span>
    <div><div class="resume-file-title"><strong>${escape(name ?? '我的简历')}</strong>${format ? tag(format, 'resume-file-format') : ''}</div>
    <p>${detail}</p></div></div><div class="actions">
      ${btn('预览', 'preview-resume', '', 'primary', available || text ? '' : 'disabled')}
      ${btn('重新上传', 'replace-resume', '', 'secondary', clear)}
      ${btn('移除', 'remove-resume', '', 'secondary resume-remove', clear)}
    </div></section>`;
}

function repaintResumeFile() {
  const panel = $('#selected-resume');
  if (panel) {
    panel.innerHTML = selectedResumeCard();
    panel.hidden = !panel.firstElementChild;
  }
  const form=$('#resume-form');
  if (!form) return;
  $('#resume-drop', form).hidden = !panel.hidden;
  form.elements.resumeFile.disabled=resumeReading;
  $('button[type="submit"]',form).disabled=resumeReading;
  const reparse = $('[data-action="reparse-resume"]', main);
  if (reparse) reparse.hidden = !parsedResumeText();
  const status=$('#import-status');
  status.textContent=resumeFeedback?.text ?? '';
  status.hidden = !status.textContent;
  for (const name of ['failed','resume-file-error']) status.classList.toggle(name,Boolean(resumeFeedback?.error));
}

function releaseResumeFile() {
  if (selectedResume?.url) URL.revokeObjectURL(selectedResume.url);
  selectedResume = null;
  resumeReplacement = false;
  resumeReading = false;
  resumeFeedback = null;
  repaintResumeFile();
}

function setSavedResume(resume) {
  if (savedResume?.url) URL.revokeObjectURL(savedResume.url);
  savedResume = resume;
}

async function restoreSavedResume(id) {
  const link = await desktop.resumeLinkInfo(id).catch(() => null);
  setSavedResume(link ? { ...link, profileId: id, linked: true } : null);
}

async function saveResumeAttachment(id) {
  const upload = selectedResume && { name: selectedResume.name, bytes: selectedResume.bytes };
  const link = await desktop.saveResumeLink(id, upload);
  setSavedResume(link ? { ...link, profileId: id, linked: true } : null);
  if (selectedResume?.url) URL.revokeObjectURL(selectedResume.url);
  selectedResume = null;
  resumeReplacement = false;
}

function removeResumeDialog() {
  const resume = currentResumeFile();
  if ((!resume && !parsedResumeText()) || resumeReading || busy) return;
  currentDialogJob = null;
  showDialog('移除简历？', `<p>将移除工作台中的简历文件和预览文字。已填写的求职资料可继续用于岗位匹配。</p>
    <div class="actions spaced">${btn('取消', 'cancel-resume-removal', '', 'secondary', 'autofocus')}
    ${btn('移除简历', 'confirm-resume-removal', '', 'danger')}</div>`);
  $('[data-action="cancel-resume-removal"]', dialog).onclick = () => dialog.close();
  const confirm = $('[data-action="confirm-resume-removal"]', dialog);
  confirm.onclick = () => void withButton(confirm, async () => {
    if (currentResumeFile() !== resume) return;
    if (resumeReplacement) {
      releaseResumeFile();
      resumeReplacement = true;
    } else {
      const {id} = state.profile;
      await desktop.saveResumeLink(id, null);
      setSavedResume(null);
      try {
        const {profile} = await api('profile', 'POST', {id, resumeSource: ''});
        state.profile = profile;
      } finally { repaintResumeFile(); }
    }
    resumePreview = null;
    for (const draft of [pendingProfile, editorDrafts.resume, editorDrafts.manual]) {
      if (draft) draft.resumeSource = '';
    }
    dialog.close();
    if (editorMode === 'resume') {
      showResumeIntake = true;
      $('#resume-intake').hidden = false;
    }
    repaintResumeFile();
    const source = $('#resume-intake').hidden ? $('[data-action="resume-profile"]') : $('#resume-form').elements.resumeFile;
    source?.focus({ preventScroll: true });
    notify('简历已移除。已填写的求职资料保留。');
  });
}

async function previewResume() {
  const resume = currentResumeFile();
  if (!resume) return previewResumeText();
  if (resume.linked) {
    const link = await desktop.resumeLinkInfo(resume.profileId);
    if (page !== 'jobs' || currentResumeFile() !== resume) return;
    resume.available = Boolean(link?.available);
    if (!resume.available) repaintResumeFile();
  }
  if (resume.available === false) return previewResumeText();
  const { name } = resume;
  const image = imageResume.test(name);
  if (!image && !pdfResume.test(name)) return openNativeResume(resume);
  if (!resume.url) {
    const bytes = resume.bytes ?? await desktop.readResumeLink(resume.profileId);
    if (page !== 'jobs' || currentResumeFile() !== resume) return;
    if (!image) return openPdfPreview(new File([bytes], name, { type: 'application/pdf' }));
    const extension = name.split('.').at(-1).toLowerCase();
    resume.url = URL.createObjectURL(new Blob([bytes], { type: 'image/' + (extension === 'jpg' ? 'jpeg' : extension) }));
  }
  currentDialogJob = null;
  showDialog(name, '<img class="resume-preview-image" alt="简历原图" src="' + escape(resume.url) + '">', 'document');
}

function openNativeResume(resume) {
  return resume.linked ? desktop.openResumeLink(resume.profileId) :
    desktop.openResumeFile({ name: resume.name, bytes: resume.bytes });
}

function previewResumeText() {
  currentDialogJob = null;
  showDialog('简历预览', '<p class="form-note">预览已保存的简历文字。</p>' +
    '<pre class="resume-text-preview">' + escape(parsedResumeText()) + '</pre>', 'document');
}

async function showPdfPage(preview, number) {
  if (!preview.pdf || preview.rendering || number < 1 || number > preview.pdf.numPages) return;
  const { panel } = preview;
  const previous = $('[data-action="pdf-preview-prev"]', panel), next = $('[data-action="pdf-preview-next"]', panel);
  previous.disabled = next.disabled = preview.rendering = true;
  try {
    const page = await preview.pdf.getPage(number);
    if (pdfPreview !== preview) return;
    const standard = page.getViewport({ scale: 1 });
    const scale = Math.min(window.devicePixelRatio || 1, 2) * Math.max(panel.clientWidth, 240) / standard.width;
    const viewport = page.getViewport({ scale });
    const canvas = $('canvas', panel);
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    const render = page.render({ canvas, canvasContext: canvas.getContext('2d'), viewport });
    await render.promise;
    preview.page = number;
    $('.pdf-page-counter', panel).textContent = '第 ' + number + ' / ' + preview.pdf.numPages + ' 页';
  } catch (error) {
    if (pdfPreview === preview) {
      $('.pdf-page-counter', panel).textContent = '这一页无法预览。' + error.message;
      $('[data-action="open-resume-original"]', panel).hidden = false;
    }
  } finally {
    preview.rendering = false;
    previous.disabled = preview.page <= 1;
    next.disabled = preview.page >= preview.pdf.numPages;
  }
}

async function openPdfPreview(file) {
  currentDialogJob = null;
  showDialog(file.name, `<div class="pdf-preview">
    <div class="actions pdf-preview-tools">${btn('上一页', 'pdf-preview-prev', '', 'text', 'disabled')}
      <p class="pdf-page-counter" role="status">正在加载 PDF…</p>${btn('下一页', 'pdf-preview-next', '', 'text', 'disabled')}</div>
    ${btn('用系统应用打开', 'open-resume-original', 'external', 'secondary', 'hidden')}
    <canvas aria-label="PDF 原版式预览"></canvas></div>`,'document');
  const panel = $('.pdf-preview', dialog);
  let task;
  try {
    task = await loadPdf(file);
    if (!panel.isConnected || !dialog.open) { await task.destroy(); return; }
    const preview = { task, panel, page: 1 };
    pdfPreview = preview;
    preview.pdf = await task.promise;
    if (pdfPreview === preview) await showPdfPage(preview, 1);
  } catch {
    if (!panel.isConnected || !dialog.open) return;
    $('.pdf-page-counter', panel).textContent = '工作台无法预览此 PDF。';
    $('[data-action="open-resume-original"]', panel).hidden = false;
    if (task && pdfPreview?.task !== task) await task.destroy().catch(() => {});
  }
}

function releasePdfPreview() {
  const preview = pdfPreview;
  pdfPreview = null;
  if (preview) void preview.task.destroy().catch(() => {});
}

async function parseAndFill(form, values, {reparse=false}={}) {
  const file = values.resumeFile;
  if (resumeReading || busy) return;
  const request = ++resumeRequest;
  if (!reparse) resumePaste = values.resumeText ?? '';
  const hasFile = Boolean(file?.name);
  resumeReading = true;
  resumeFeedback = {text:hasFile ? '正在读取 ' + file.name + '…' : '正在读取简历…'};
  repaintResumeFile();
  try {
    if (hasFile && /\.(?:doc|xls|ppt)$/i.test(file.name)) throw new Error('请用 Office 将旧版文件另存为 DOCX、XLSX 或 PPTX 后重新上传。');
    if (hasFile && !resumeFormats.split(',').includes(file.name.slice(file.name.lastIndexOf('.')).toLowerCase())) throw new Error('暂不支持此文件格式，请按上方格式重新选择。');
    if (file?.size > 8 * 1024 * 1024) throw new Error('简历文件不能超过 8 MB。');
    if (hasFile && !file.size) throw new Error('这个文件是空的，请重新上传。');
    const body = file?.size ? file : new Blob([String(values.resumeText ?? '').trim()]);
    const filename = body === file ? file.name : 'resume.txt';
    if (!body.size) throw new Error('请选择简历文件或粘贴简历文字。');
    const bytes = await body.arrayBuffer();
    const result = await api('resume?' + new URLSearchParams({ filename }), 'POST', bytes);
    if (request !== resumeRequest) return;
    if (!reparse) {
      if (selectedResume?.url) URL.revokeObjectURL(selectedResume.url);
      selectedResume = hasFile ? { name: filename, size: bytes.byteLength, bytes } : null;
      resumeReplacement = true;
    }
    resumeFeedback = hasFile ? null : {text:reparse?'已按简历原文重新解析。':'已解析简历文字。'};
    if (busy) return;
    const profileForm = $('#profile-form');
    const draft = { ...(profileForm && editorMode==='resume' ? readProfile(profileForm) : editorDrafts.resume ?? (pendingProfile?.id===''?pendingProfile:state.profile)) };
    for (const key of ['personName', 'birthDate', 'residence', 'gender', 'personalAge', 'phone', 'email', 'socialAccounts', 'currentRole', 'education', 'years', 'yearsSource',
      'educationDetails', 'skills', 'workHistory', 'careerSummary', 'projectExperience','skillLines','capabilities','resumeAchievements','resumeIntent','resumeSections']) {
      draft[key] = result[key];
    }
    draft.resumeSource = result.text;
    if (result.minSalary || result.maxSalary) {
      draft.minSalary = result.minSalary;
      draft.maxSalary = result.maxSalary;
    }
    const keepTitles = result.titleFromCurrent && draft.titles.length > 0;
    for (const key of ['titles', 'cities', 'districts', 'regions', 'currency', 'period']) {
      const value = result[key];
      if (value == null || value === '' || Array.isArray(value) && !value.length) continue;
      if (key === 'titles' && keepTitles) continue;
      draft[key] = value;
    }
    editorDrafts.resume = draft;
    dirtyProfileModes.add('resume');
    const count = result.workHistory?.length ?? 0;
    const suggestions = keepTitles ? '这份简历未写明目标岗位，已保留之前填写的目标。'
      : result.titleFromCurrent ? '目标岗位暂按最近岗位建议，请核对。' : '';
    const salary = (result.minSalary || result.maxSalary) && (!result.currency || !result.period) ? '简历薪资原文为「' + result.salaryText + '」，请核对币种和周期。' : '';
    resumePreview = {
      text: result.text,
      extracted: new Set(Object.keys(result).filter((key) => keepTitles && key === 'titles' ? false :
        Array.isArray(result[key]) ? result[key].length : result[key] != null && result[key] !== '' && (result[key] !== 0 || key === 'years'))),
      titleFromCurrent: result.titleFromCurrent && !keepTitles,
      salaryText: result.salaryText,
      message: (count ? '已识别 ' + count + ' 段工作经历，职责和成果可逐段核对。' : '已读取简历，可核对识别出的资料。') +
        (result.ocrPages ? '有 '+result.ocrPages+' 页通过本机文字识别，请对照原件核对姓名、日期和数字。' : '') + suggestions + salary,
    };
    if(editorMode==='manual')return;
    pendingProfile = draft;
    editorMode = 'resume';
    setupError = '';
    if ($('#match-editor')) {
      renderMatchEditor();
    }
  } catch (error) {
    if (request !== resumeRequest) return;
    resumeFeedback = {text:hasFile ? file.name + ' · ' + error.message : error.message,error:true};
  } finally {
    if (request === resumeRequest) {
      resumeReading = false;
      form.elements.resumeFile.value = '';
      repaintResumeFile();
      updateProfileProgress();
    }
  }
}

function importResumeFile(form, file) {
  if (editorMode !== 'resume') chooseMatchMode('resume', false);
  void parseAndFill(form, { ...formValues(form), resumeFile: file });
}

const searchingMessage = '<div class="notice searching-state" role="status"><span class="search-spinner" aria-hidden="true"></span><p>正在提交查找请求，下方仍可查看已有岗位。</p></div>';

function renderFinding(synchronize) {
  const status = $('#match-status');
  if (!status) return;
  if (synchronize) {
    status.innerHTML = searchingMessage;
    jumpTo($('#match-results'));
  } else status.textContent = '正在保存求职条件…';
}

let sourcesVersion = 0;
const taskStates = { queued: '排队中', running: '同步中', waiting: '等待原站验证', suspended: '已暂停', done: '已完成', cancelled:'已取消' };

function sourceRow(item) {
  const attrs = 'data-id="' + escape(item.id) + '"';
  const pending = item.loginPending && !item.authenticated;
  const loginLabels = { '待原站确认':'登录未确认', '未检测到登录凭据':'未登录', '已检测到登录凭据':'已登录',
    '本次登录已确认':'已登录', '登录已手动确认':'已手动确认', '暂时无法读取登录状态':'暂无法读取' };
  const login = pending ? '待确认登录' : loginLabels[item.state] || item.state;
  const openLabel = item.windowOpen ? '返回原站' : item.authenticated ? '继续找岗位' : '打开原站';
  return `<article class="source-card source-row" data-source-key="${escape(item.id)}">
    <div class="source-identity"><span class="source-mark">${icon('layers')}</span><div class="source-card-title"><h3>${escape(item.name)}</h3>
      <small>${item.windowOpen?'原站窗口已打开':item.mode==='authorized'?'支持授权同步':'浏览与手动导入'}</small></div></div>
    <div class="source-account"><span class="source-cell-label">账号</span>
      ${item.canLogin ? tag(login, pending?'warning':item.authenticated?'source-signed-in':'neutral', item.state) : '<small class="muted">无需登录操作</small>'}
      ${item.canLogin && !item.authenticated ? btn(pending?'确认登录':'登录账号',pending?'account-confirm':'account-login','','text',attrs) : ''}</div>
    <div class="source-library"><span class="source-cell-label">已导入</span>
      ${item.jobCount ? btn(`<strong>${item.jobCount}</strong><span> 条岗位</span>${icon('chevron')}`,'account-jobs','','text',attrs+' aria-label="查看已导入的 '+escape(item.name)+' 岗位"') : '<span class="muted">0 条岗位</span>'}</div>
    <div class="source-row-actions"><div class="actions">
      ${item.windowOpen ? btn('提取当前页','account-capture','file','primary',attrs) : ''}
      ${btn(openLabel,'account-browse','external',item.windowOpen?'secondary':'primary',attrs)}
      ${item.canPasteLink ? btn('粘贴岗位链接','account-paste','link','text',attrs) : ''}</div></div></article>`;
}

function sourceImportCard(item) {
  const attrs = 'data-id="' + escape(item.id) + '"';
  const articleReady = state.funnel.configured;
  const help = item.article ? (articleReady ? '粘贴文章正文或上传招聘图片。' : '配置 AI 模型后可提取招聘文章。') : '粘贴分享链接，核对带入的岗位信息。';
  return `<article class="source-import-card" data-source-key="${escape(item.id)}">
    <span class="source-mark">${icon(item.article?'file':'link')}</span><div class="source-import-main"><h3>${escape(item.name)}</h3><p>${help}</p>
    <div class="actions">${item.article ? articleReady ? btn('导入文章','source-article','','secondary',attrs) : '<a class="button secondary" href="#models">配置 AI 模型</a>' : ''}
      ${item.mini ? btn('导入分享链接','source-mini','','secondary',attrs) : ''}
      ${item.jobCount ? btn(`查看已导入 ${item.jobCount} 条`,'account-jobs','','text',attrs) : ''}</div></div></article>`;
}

function sourceSyncList(accounts, tasks) {
  const authorized = accounts.filter(item=>item.mode==='authorized');
  if (!authorized.length) return '<p class="source-sync-empty">暂无已授权来源。导入获许可的规则后，可在这里同步或创建定时计划。</p>';
  return authorized.map(item=>{
    const task = tasks.find(task=>task.platformId===item.id && !['done','cancelled'].includes(task.status));
    const attrs = 'data-id="' + escape(item.id) + '"';
    return `<div class="source-sync-item" data-source-key="${escape(item.id)}"><div><strong>${escape(item.name)}</strong>
      <small>${task ? escape(taskStates[task.status] || task.status) : '已授权同步'}</small></div><div class="actions">
      ${task ? '' : btn('立即同步','task-start','','secondary',attrs)}${item.custom ? btn('撤销授权','adapter-revoke','','text',attrs) : ''}</div></div>`;
  }).join('');
}

async function refreshSources() {
  const token = ++sourcesVersion;
  try {
    const { accounts, tasks } = await api('accounts');
    if (page !== 'sources' || token !== sourcesVersion || !$('#account-list')) return;
    const sourceFocus=document.activeElement.closest('[data-source-key]');
    const action=document.activeElement.dataset.action;
    const sites=accounts.filter(item=>!item.importOnly), imports=accounts.filter(item=>item.article||item.mini);
    $('#account-list').innerHTML = sites.length ? '<div class="source-directory-head" aria-hidden="true"><span>网站</span><span>账号</span><span>已导入</span><span>岗位操作</span></div>' + sites.map(sourceRow).join('') :
      '<p class="muted">导入来源配置后即可打开原站。</p>';
    $('#import-list').innerHTML=imports.map(sourceImportCard).join('');
    $('#import-channels').hidden=!imports.length;
    $('#source-sync-list').innerHTML=sourceSyncList(accounts,tasks);
    if(sourceFocus&&action) $(`[data-source-key="${CSS.escape(sourceFocus.dataset.sourceKey)}"] [data-action="${CSS.escape(action)}"]`,main)?.focus({preventScroll:true});
  } catch (error) {
    if (page === 'sources' && token === sourcesVersion && $('#account-list')) {
      $('#account-list').textContent = '读取来源失败。' + error.message;
      $('#source-sync-list').textContent = '暂时无法读取同步来源。';
    }
  }
}

function renderSources() {
  main.innerHTML = header('来源与账号', '找岗位、确认账号登录、管理导入渠道。', '', true) +
    `<div class="stack sources-workspace spaced">
      <section class="panel pad source-directory-panel"><div class="section-top"><div><h2>招聘网站</h2><p>打开原站找岗位，或直接粘贴职位详情链接。</p></div></div>
        <div id="account-list" class="source-cards source-directory"><p class="muted">正在读取来源…</p></div></section>
      <div class="source-support-layout">
        <section id="import-channels" class="panel pad" hidden><div class="section-top"><h2>文章与分享导入</h2></div>
          <div id="import-list" class="source-import-list"></div></section>
        <section class="panel pad source-sync-panel"><div class="section-top"><h2>授权同步</h2></div>
          <div id="source-sync-list"><p class="muted">正在读取同步来源…</p></div>
          <div class="actions source-sync-footer"><a class="button secondary" href="#tasks">${icon('clock')}管理定时任务</a>
            ${btn('导入来源规则','adapter-install','','text')}</div></section>
      </div>
    </div>`;
  void refreshSources();
}

let taskWorkspace, taskPlanId, taskDraft, taskFormBaseline, taskRefreshVersion=0, taskRecordScope='all', taskStatusScope='all', taskEditorNeedsRefresh=false;
const scheduleModes={off:'仅手动运行',fixed:'每天固定时间',window:'每天在时段内运行一次'};
const scheduleRules={off:'保存后，可随时点「立即运行」执行一次。',fixed:'每天在设定的这一分钟触发。工作台未开启或休眠错过时，等到下一天。',
  window:'每天在所选时段内安排一个触发时间。错过整个时段后，等到下一天。'};
const taskIdAttrs=id=>'data-id="'+escape(id)+'"';
const liveTask=task=>!['done','cancelled'].includes(task.status);
const taskPlan=()=>taskWorkspace?.schedules.find(plan=>plan.id===taskPlanId);

function directionDetails(direction) {
  if (!direction?.eligible) return '请先在「岗位匹配」填写并保存求职条件。';
  const locations=direction.cities.map(city=>{
    const districts=direction.districts.filter(item=>item.city===city).map(item=>item.district);
    return districts.length ? `${city}（${districts.join('、')}）` : city;
  });
  const {minSalary,maxSalary,currency,period}=direction;
  const pay=minSalary&&maxSalary ? `${minSalary}–${maxSalary}` : minSalary ? `${minSalary} 起` : maxSalary ? `最高 ${maxSalary}` : '';
  return [direction.titles.join('、'),(locations.length?locations:direction.regions).join('、'),
    pay && `${pay} ${currency}／${period==='year'?'年':'月'}`].filter(Boolean).join(' · ') || '使用已保存的筛选和匹配条件';
}

function scheduleSummary(plan) {
  if (!plan) return '保存计划后可运行。';
  const direction=taskWorkspace.directions.find(item=>item.id===plan.profileId);
  const allowed=taskWorkspace.syncSources.filter(item=>plan.sourceIds.includes(item.id));
  if (!direction?.eligible || !allowed.length) return '<strong>计划待修正</strong><p>请核对求职方向和来源授权。</p>';
  return `<strong>${plan.paused ? '自动触发已暂停' : plan.nextAt ? '下次触发 · '+escape(formatDate(plan.nextAt,true)) : '等待手动运行'}</strong>
    <p>${escape(direction.name)} · ${escape(allowed.map(item=>item.name).join('、'))}</p>`;
}

function taskRow(task) {
  const title=task.sourceName || state.sourceNames[task.platformId] || task.platformId;
  const options=taskIdAttrs(task.id);
  const criteria=[task.criteria?.title,task.criteria?.city].filter(Boolean);
  return `<div class="schedule-task-row"><div><strong>${escape(title)}</strong> ${tag(taskStates[task.status] || task.status)}
    ${criteria.length?'<small>'+escape(criteria.join(' · '))+'</small>':''}
    <small>${task.pages} 页 · 新增 ${task.added} · 更新 ${task.updated} · 忽略 ${task.rejected}</small>
    ${task.message?'<small>'+escape(task.message)+'</small>':''}
    ${task.deadline?'<small>请在 '+escape(formatDate(task.deadline,true))+' 前处理</small>':''}
    ${task.retryAt?'<small>可继续时间 '+escape(formatDate(task.retryAt,true))+'</small>':''}</div>
    <div class="actions">${['waiting','suspended'].includes(task.status)?btn(task.status==='waiting'?'验证后继续':'继续','task-resume','','secondary',options):''}
    ${['queued','running','waiting'].includes(task.status)?btn('暂停','task-pause','','text',options):''}
    ${liveTask(task)?btn('取消本项','task-cancel','','text',options):''}
    ${task.added||task.updated?btn('查看来源岗位','schedule-jobs','','text',taskIdAttrs(task.platformId)+' data-profile="'+escape(task.profileId)+'"'):''}</div></div>`;
}

function renderTaskRecords() {
  const target=$('#task-list');
  const expanded=new Set([...target.querySelectorAll('.schedule-run[open]')].map(item=>item.dataset.run));
  const known=new Set([...target.querySelectorAll('.schedule-run')].map(item=>item.dataset.run));
  const {scheduleRuns,tasks}=taskWorkspace;
  const terminalTask=status=>status==='done'||status==='cancelled';
  const runs=scheduleRuns.filter(run=>taskRecordScope==='all' || !taskPlanId || run.planId===taskPlanId)
    .filter(run=>{
      if (taskStatusScope==='all') return true;
      const live=run.tasks.some(task=>!terminalTask(task.status));
      return taskStatusScope==='active'?live:!live;
    });
  target.innerHTML='<p class="form-note flush">'+runs.length+' 条运行记录</p>'+(runs.map((run,index)=>{
    const waiting=run.tasks.some(task=>task.status==='waiting');
    const status=run.reason || (!run.tasks.length?'未加入队列':waiting?'等待原站验证':run.tasks.some(task=>task.status==='running')?'同步中':
      run.tasks.some(task=>task.status==='queued')?'排队中':run.tasks.some(liveTask)?'有待继续的来源':
      run.tasks.every(task=>task.status==='cancelled')?'已取消':run.tasks.some(task=>task.status==='cancelled')||run.skipped.length?'部分完成':'已完成');
    const open=expanded.has(run.id) || (!known.has(run.id) && (index===0 || run.tasks.some(liveTask)));
    const imported=run.tasks.reduce((sum,task)=>sum+task.added,0);
    return `<details class="schedule-run" data-run="${escape(run.id)}" ${open?'open':''}><summary>
      <span><strong>${escape(run.name)}</strong><small>${escape(run.direction)} · ${run.trigger==='automatic'?'自动':'手动'} · ${escape(formatDate(run.at,true))}</small></span>${tag(status)}</summary>
      ${run.tasks.map(taskRow).join('')}${run.skipped.map(item=>`<div class="schedule-task-row"><div><strong>${escape(item.name)}</strong><small>${escape(item.reason)}</small></div>${tag('已跳过')}</div>`).join('')}
      ${imported?'<p class="form-note spaced">本次新增 '+imported+' 个岗位。</p>':''}
    </details>`;
  }).join('') || '<p class="muted">当前筛选下暂无运行记录。</p>');
  $('#task-record-filter').disabled=!taskPlanId;
  $('#task-record-filter').value=taskPlanId?taskRecordScope:'all';
  const statusFilter=$('#task-status-filter');
  if (statusFilter) { statusFilter.disabled=!scheduleRuns.length; statusFilter.value=taskStatusScope; }
  const other=tasks.filter(task=>!task.runId);
  $('#other-source-tasks').hidden=!other.length;
  $('#other-source-tasks-list').innerHTML=[...other.filter(liveTask),...other.filter(task=>!liveTask(task)).slice(-8).reverse()].map(taskRow).join('');
}

function scheduleValues(form) {
  return {id:form.elements.id.value,name:form.elements.name.value.trim(),profileId:form.elements.profileId.value,
    mode:form.elements.mode.value,start:form.elements.start.value,end:form.elements.end.value,sourceIds:[...new FormData(form).getAll('sourceIds')],
    paused:form.elements.planPaused?.checked===true};
}

function updateScheduleForm() {
  const form=$('form[data-form=schedule]');
  if (!form) return;
  const values=scheduleValues(form);
  const mode=values.mode, plan=taskPlan();
  const dirty=JSON.stringify(values)!==taskFormBaseline;
  taskDraft=dirty?values:null;
  $('#schedule-times').hidden=mode==='off';
  $('#schedule-end').hidden=mode!=='window';
  const pauseRow=$('#schedule-pause-row'); if (pauseRow) pauseRow.hidden=mode==='off';
  form.elements.start.disabled=mode==='off';
  form.elements.end.disabled=mode!=='window';
  $('#schedule-start-label').textContent=mode==='window'?'时段开始':'每天运行时间';
  $('#schedule-rule-note').textContent=scheduleRules[mode];
  $('#schedule-direction-note').textContent=directionDetails(taskWorkspace.directions.find(item=>item.id===values.profileId));
  const hasSource=values.sourceIds.some(id=>taskWorkspace.syncSources.some(item=>item.id===id));
  const currentSources=plan?.sourceIds.some(id=>taskWorkspace.syncSources.some(item=>item.id===id));
  const validDirection=taskWorkspace.directions.some(item=>item.id===values.profileId && item.eligible);
  const allowDraft=!hasSource && values.paused===true;
  $('button[type=submit]',form).disabled=!validDirection || (!hasSource && !allowDraft);
  $('[data-action=schedule-run]',form).disabled=dirty || !plan || !currentSources || !validDirection;
  $('[data-action=schedule-reset]',form).hidden=!dirty;
  const pause=$('[data-action=schedule-pause]');
  if (pause) pause.disabled=dirty;
  $('#schedule-edit-status').textContent=dirty?'有尚未保存的修改。':plan?'运行使用这份已保存的计划。':'';
}

function renderTaskEditor() {
  const plan=taskPlan();
  const {directions,syncSources}=taskWorkspace;
  const eligible=directions.filter(item=>item.eligible);
  const defaults={name:'',profileId:eligible.length===1?eligible[0].id:'',mode:'off',start:'09:00',end:'11:00',sourceIds:[]};
  const value={...defaults,...plan,...taskDraft};
  const authorized=new Set(syncSources.map(item=>item.id));
  const revoked=plan?.sourceIds.filter(id=>!authorized.has(id)) ?? [];
  const profileOptions={'':'选择已经保存的求职方向',...Object.fromEntries(eligible.map(item=>[item.id,`${item.name} · ${directionDetails(item)}`]))};
  if (plan?.profileId && !eligible.some(item=>item.id===plan.profileId)) value.profileId='';
  $('#schedule-editor').innerHTML=`<div class="section-top"><h2>${plan?'编辑计划':'新建计划'}</h2><div class="actions">
    ${plan && plan.mode!=='off'?btn(plan.paused?'恢复自动触发':'暂停自动触发','schedule-pause','','text',taskIdAttrs(plan.id)):''}
    ${plan?btn('删除计划','schedule-remove','','text',taskIdAttrs(plan.id)):''}</div></div>
    <div class="notice schedule-status" id="schedule-summary" role="status">${scheduleSummary(plan)}</div>
    <form data-form="schedule" class="stack">${input('id',plan?.id||'','type="hidden"')}
      ${field('任务名称',input('name',value.name,'maxlength="80" required placeholder="例如 工作日上午查看上海数据岗"'))}
      <div>${field('使用哪个求职方向',dropdown('profileId',profileOptions,value.profileId,'required id="schedule-profile"'))}
        <p class="form-note schedule-linked"><span id="schedule-direction-note"></span> <a href="#profile">${eligible.length?'管理或新建求职方向':'去保存求职方向'}</a></p></div>
      ${field('运行规则',dropdown('mode',scheduleModes,value.mode,'id="schedule-mode"'))}
      <p id="schedule-rule-note" class="form-note"></p>
      <div class="form-grid" id="schedule-times">
        ${field('<span id="schedule-start-label">每天运行时间</span>',input('start',value.start,'type="time" required'))}
        <div id="schedule-end">${field('时段结束',input('end',value.end,'type="time" required'))}</div></div>
      ${field('','<label class="check" id="schedule-pause-row"><input type="checkbox" name="planPaused" '+(plan?.paused?'checked':'')+'>保存后暂不启用</label>')}
      <fieldset class="schedule-sources"><legend>同步来源</legend>
        ${syncSources.length?syncSources.map(item=>`<label class="check"><input type="checkbox" name="sourceIds" value="${escape(item.id)}" ${value.sourceIds.includes(item.id)?'checked':''}>${escape(item.name)}</label>`).join('')
        :`<div class="schedule-source-guide">
          <p class="form-note">暂无授权来源，定时同步暂不可用；手动提取岗位不受影响。</p>
          <div class="actions"><a class="button secondary" href="#sources">去添加授权来源</a></div></div>`}
        ${revoked.length?'<p class="form-note">已失去同步授权 · '+escape(revoked.map(id=>plan.sourceNames?.[id]||state.sourceNames[id]||id).join('、'))+'</p>':''}
      </fieldset>
      <p class="form-note schedule-linked">北京时间 · 自动触发需工作台保持开启</p>
      <div class="actions"><button class="button primary" type="submit">保存计划</button>${btn('立即运行','schedule-run','refresh','secondary')}${btn('撤销修改','schedule-reset','','text')}</div>
      <p class="form-note" id="schedule-edit-status" role="status"></p>
    </form>`;
  const rendered=scheduleValues($('form[data-form=schedule]'));
  if (!taskDraft) taskFormBaseline=JSON.stringify(rendered);
  updateScheduleForm();
}

function renderTaskPlans() {
  $('#schedule-plans').innerHTML=taskWorkspace.schedules.map(plan=>{
    const attrs=taskIdAttrs(plan.id);
    const next=plan.paused?' · 已停用':plan.nextAt?' · 下次 '+escape(formatDate(plan.nextAt,true)):'';
    return `<div class="schedule-plan${plan.id===taskPlanId?' current':''}" data-action="schedule-select" ${attrs} role="button" tabindex="0" aria-pressed="${plan.id===taskPlanId}">
      <strong>${escape(plan.name)}</strong>
      <small>${escape(scheduleModes[plan.mode])}${plan.mode==='fixed'?' · '+escape(plan.start):plan.mode==='window'?' · '+escape(plan.start+'–'+plan.end):''}${next}</small>
      <div class="schedule-plan-actions">
        ${plan.mode!=='off'?btn(plan.paused?'启用':'停用','schedule-toggle','','text',attrs):''}
        ${btn('删除','schedule-remove','','text',attrs)}</div></div>`;
  }).join('') || '<p class="muted">尚未保存计划。点右上角「新建计划」创建第一份；创建后默认启用，也可勾选「保存后暂不启用」，稍后在列表一键启用。</p>';
}

async function refreshTasks(forceEditor=false) {
  const workspace=$('#schedule-workspace');
  if (!workspace) return;
  taskEditorNeedsRefresh ||= forceEditor;
  const version=++taskRefreshVersion;
  try {
    const data=await api('tasks');
    if (version!==taskRefreshVersion || !workspace.isConnected) return;
    if (taskPlanId===undefined) taskPlanId=data.schedules[0]?.id || '';
    const changed=!taskWorkspace || JSON.stringify(taskWorkspace.directions)!==JSON.stringify(data.directions) ||
      JSON.stringify(taskWorkspace.syncSources)!==JSON.stringify(data.syncSources);
    taskWorkspace=data;
    const parallelLimit=$('#task-parallel-limit');
    if (parallelLimit && data.parallel) parallelLimit.textContent=data.parallel.limit;
    renderTaskPlans();
    if (taskEditorNeedsRefresh || changed || !$('#schedule-mode')) { renderTaskEditor(); taskEditorNeedsRefresh=false; }
    else $('#schedule-summary').innerHTML=scheduleSummary(taskPlan());
    renderTaskRecords();
  } catch (error) { if(workspace.isConnected) notify(error.message,true); }
}

function renderTasks() {
  main.innerHTML=header('定时任务','按已保存的求职方向和来源执行同步，查看进度并处理原站验证。',btn('新建计划','schedule-new','plus','primary'),true)+
    `<div id="schedule-workspace" class="schedule-workspace"><div class="schedule-layout">
      <section class="panel pad"><h2>我的计划</h2><div id="schedule-plans" class="schedule-plans"></div></section>
      <section class="panel pad" id="schedule-editor"><p class="muted" role="status">正在读取计划…</p></section></div>
      <section class="panel pad schedule-records"><div class="section-top"><h2>运行记录</h2>
        <div class="actions">${dropdown('taskRecordScope',{all:'全部计划',current:'当前计划'},taskRecordScope,'id="task-record-filter" aria-label="按计划筛选运行记录"')}
        ${dropdown('taskStatusScope',{all:'全部状态',active:'进行中或待继续',done:'已完成或已取消'},taskStatusScope,'id="task-status-filter" aria-label="按状态筛选运行记录"')}</div></div>
      <p class="form-note">任务并行执行，同一来源同时只跑一个；最多 <span id="task-parallel-limit">2</span> 个任务并行。原站要求验证时请在弹窗中处理。</p><div id="task-list"></div>
      <details class="setup-disclosure" id="other-source-tasks" hidden><summary>其他来源同步</summary><div id="other-source-tasks-list"></div></details></section></div>`;
  void refreshTasks();
}

function importAdapterDialog() {
  currentDialogJob = null;
  showDialog('导入自定义规则', `<p>规则由已授权的来源提供，或按模板填写。它定义原站域名、字段、职位链接及允许同步的范围。已有国内来源可直接使用。</p>
    <div class="actions">${btn('下载 JSON 模板','adapter-template','download','secondary')}</div><form data-form="desktop-adapter"><div class="stack">
    ${field('选择 JSON 文件', '<input name="file" type="file" accept=".json,application/json">')}
    ${field('或粘贴 JSON', textArea('json', '', 'rows="8" maxlength="64000"'))}
    <button class="button primary" type="submit">导入来源</button></div></form>`);
}

function profileCard(profile, activeProfileId) {
  const attrs='data-id="'+escape(profile.id)+'"';
  const isActive=profile.id===activeProfileId;
  const stateText=isActive?'使用中':profile.enabled?'已启用':'已停用';
  return `<article class="job model-profile" data-profile-id="${escape(profile.id)}">
    <div class="job-heading"><div><strong class="job-title-text">${escape(profile.name||profile.model)}</strong>
      <p class="metadata">${escape([profile.provider==='custom'?'自定义服务':profile.provider,profile.model].join(' · '))}${profile.hasKey?' · 密钥已保存':' · 未保存密钥'} · ${escape(formatDate(profile.savedAt,true))}</p></div>
      ${isActive?tag('使用中','match-score'):tag(stateText,'neutral')}</div>
    ${isActive?'<p class="form-note">当前用于岗位精排与文章解析。</p>':''}
    <div class="model-foot">
      <div class="actions">
        ${isActive?btn('停用','model-profile-disable','','secondary',attrs)+btn('测试连接','model-profile-test','','secondary',attrs)
          :btn('启用使用','model-profile-activate','','primary',attrs)+btn('测试连接','model-profile-test','','secondary',attrs)
            +btn('编辑','model-profile-edit','','secondary',attrs)+btn('删除','model-profile-remove','','danger',attrs)}
      </div>
      ${modelTestState[profile.id]?'<span class="model-test-state" data-test-id="'+escape(profile.id)+'">'+escape(modelTestState[profile.id])+'</span>':''}
    </div></article>`;
}

function renderModels() {
  main.innerHTML=header('AI 模型','管理岗位精排与文章解析使用的模型连接。',btn('添加模型','model-config','spark','primary'),true)+
    `<div class="stack source-workspace spaced"><section class="panel pad"><h2>当前连接</h2>
      <p class="model-connection-name">${state.funnel.configured?escape(state.funnel.provider+' · '+state.funnel.model):'尚未配置模型，岗位继续使用本地匹配。'}</p>
      <p id="model-usage" class="form-note" role="status"></p>
      <div id="model-quota-warn" hidden></div></section>
      <section class="panel pad"><div class="section-top"><h2>已保存的模型</h2>
        <span class="form-note">可保存多份模型，随时启用切换、测试或删除。</span></div>
        <div id="model-profile-list"><p class="muted">正在读取…</p></div>
        <div id="model-save-current" class="actions spaced" hidden><button class="button secondary" type="button" data-action="model-profile-save-current">保存当前连接为预设</button>
          <span class="form-note">把当前使用的模型配置也存进列表，便于随时切换。</span></div></section>
      <section class="panel pad"><h2>资料授权</h2>
      <p class="form-note">${state.funnel.consent?'已授权向当前模型服务发送脱敏的职业资料以评估岗位。':(state.funnel.configured?'尚未向当前模型服务授权。启用 AI 精排前需确认资料授权。':'AI 精排需在岗位匹配页确认资料授权。')}</p>
      <div class="actions">${state.funnel.consent?btn('撤销 AI 评估授权','revoke-ranking','','secondary'):
        (state.funnel.configured?btn('授权资料评估','ranking-consent-dialog','','secondary'):'<a class="button text" href="#jobs">前往岗位匹配</a>')}</div></section></div>`;
  const usage=$('#model-usage'),warn=$('#model-quota-warn');
  void api('model/profiles').then(data=>{
    const list=$('#model-profile-list'); if(!list.isConnected)return;
    list.innerHTML=data.profiles.length?data.profiles.map(profile=>profileCard(profile,data.activeProfileId)).join(''):
      '<p class="muted">还没有保存的模型。点右上角「添加模型」配置第一份，或把当前使用的连接保存为预设。</p>';
    const saveCurrent=$('#model-save-current');
    if (saveCurrent) saveCurrent.hidden=Boolean(data.activeProfileId)||!state.funnel.configured;
  }).catch(error=>{const list=$('#model-profile-list'); if(list)list.textContent=error.message;});
  void api('model/config').then(data=>{
    if(usage.isConnected)usage.textContent='今日用量 '+data.usage.toLocaleString()+' / '+data.cap.toLocaleString()+' token';
    if (warn?.isConnected && data.cap>0 && data.usage/data.cap>=0.8) {
      warn.hidden=false;
      const percent=Math.round(data.usage/data.cap*100);
      const others=data.profiles.filter(item=>!item.active);
      warn.innerHTML='<p class="notice warning">'+(data.usage>=data.cap
        ?'今日额度已用尽（'+percent+'%），AI 评估已回落本地匹配。'+(others.length?'可在下方一键启用其他模型继续；':'')+'也可明日后自动恢复。'
        :'今日额度已用 '+percent+'%，临近上限。'+(others.length?'建议启用下方其他已保存的模型，':'')+'或提高每日限额。')+'</p>';
    }
  }).catch(error=>{if(usage.isConnected)usage.textContent=error.message;});
}

function modelFormValues(form) {
  const {protocol,compatibleApi,modelChoice,...values}=formValues(form);
  return {...values,api:protocol==='custom'?compatibleApi:protocol};
}

async function modelConfigDialog(profileId='') {
  currentDialogJob=null;
  const config=await api('model/config');
  let profile=null, connection=null, savedCustom=false;
  let model='';
  if (profileId) {
    profile=await api('model/profile-detail','POST',{id:profileId});
    connection=profile.connection; savedCustom=connection?.id==='custom';
    model=profile.model;
  }
  const hasSavedKey=profile?profile.hasKey:false;
  const chosenProtocol=connection?.protocolName?'custom':connection?.api||'';
  showDialog(profileId?'编辑模型':'添加模型',`${profileId?`<div class="model-connection-current">
    <strong>${escape(profile?.name||model||'模型配置')}</strong><small>本机配置 · 保存修改后立即生效</small></div>`:''}
    ${config.canSave?`<form data-form="desktop-model" class="stack">
      ${profileId?input('profileId',profileId,'type="hidden"'):''}
      <div class="form-grid">
        ${field('接口协议',dropdown('protocol',{'':'请选择接口协议',...config.protocols,custom:'手动输入协议名称'},chosenProtocol,'required'))}
        ${field('服务商',dropdown('provider',{'':'请先选择协议'},'','required'))}
      </div>
      <fieldset class="model-custom form-grid" id="custom-protocol" aria-label="自定义协议" hidden disabled>
        ${field('协议名称',input('protocolName',connection?.protocolName||'','required maxlength="80" placeholder="填写服务商文档中的协议名称"'))}
        ${field('兼容的请求格式',dropdown('compatibleApi',config.protocols,connection?.api||'chat'))}
      </fieldset>
      <fieldset class="model-custom form-grid" id="custom-model-service" aria-label="自定义服务商" hidden disabled>
        ${field('服务商名称',input('label',connection?.label||'','maxlength="80" placeholder="例如公司网关"'))}
        ${field('API 地址',input('endpoint',savedCustom?connection.endpoint:'','type="url" required maxlength="1000" placeholder="https://服务商域名/v1" spellcheck="false"'))}
        <label class="check span2"><input type="checkbox" name="exactEndpoint" ${connection?.exactEndpoint?'checked':''}>使用填写的完整接口地址</label>
        ${field('模型列表地址（选填）',input('catalog',savedCustom?connection.catalog:'','type="url" maxlength="1000" placeholder="https://服务商域名/v1/models" spellcheck="false"'),'须与 API 地址同源。',true)}
        ${field('JSON 输出',dropdown('outputFormat',{json:'接口 JSON 模式',prompt:'提示词要求 JSON'},connection?.outputFormat||'json'))}
        ${field('输出长度参数',dropdown('tokenLimit',{max_tokens:'max_tokens',max_completion_tokens:'max_completion_tokens'},connection?.tokenLimit||'max_tokens'))}
      </fieldset>
      <div class="model-fields">
        ${field('模型名称',input('model',model,'required maxlength="180" autocomplete="off" spellcheck="false"'))}
        <div class="model-list-controls"><button id="fetch-models" class="button secondary" type="button">获取可用模型</button>
          <label id="model-options" class="field" hidden><span>选择可用模型</span><select name="modelChoice"></select></label></div>
        <p id="model-catalog-status" class="form-note" role="status"></p>
        ${field('API 密钥','<input name="key" type="password" maxlength="512" autocomplete="new-password" spellcheck="false">','<span id="model-key-note"></span>')}
      </div>
      <div class="actions"><button class="button primary" type="submit">${profileId?'保存修改':'保存配置'}</button>
        <button class="button secondary" type="submit" value="test">保存并测试连接</button></div>
      </form>`:'<p class="form-note">系统密钥存储不可用。可通过环境变量配置服务商、模型名称和 API 密钥。</p>'}
    <p class="form-note">连接测试只发送固定的测试岗位与条件。</p>
    ${profileId?'<p id="model-test-result" class="model-test-result" role="status"></p>':''}`);

  const form=$('[data-form="desktop-model"]',dialogBody);
  if(!form)return;
  const elements=form.elements;
  const listButton=$('#fetch-models',form), dropdownField=$('#model-options',form), status=$('#model-catalog-status',form);
  let listVersion=0;
  function updateFields(preferred=elements.provider.value) {
    const manualProtocol=elements.protocol.value==='custom';
    const api=manualProtocol?elements.compatibleApi.value:elements.protocol.value;
    const providerItems=manualProtocol?[]:config.presets.filter(item=>item.apis.includes(api));
    const choices=api?Object.fromEntries([['','请选择服务商'],...providerItems.map(item=>[item.id,item.name]),['custom','手动添加其他服务商']]):{'':'请先选择协议'};
    elements.provider.innerHTML=options(choices,manualProtocol?'custom':preferred);
    const provider=elements.provider.value, custom=provider==='custom';
    for(const [selector,enabled] of [['#custom-protocol',manualProtocol],['#custom-model-service',custom]]) {
      const fields=$(selector,form);
      fields.hidden=fields.disabled=!enabled;
    }
    elements.provider.disabled=!api;
    elements.tokenLimit.closest('label').hidden=api!=='chat';
    elements.tokenLimit.disabled=api!=='chat';
    elements.exactEndpoint.closest('label').hidden=api==='gemini';
    elements.exactEndpoint.disabled=api==='gemini';
    elements.model.placeholder=config.presets.find(item=>item.id===provider)?.example||'填写模型名称，或从服务商列表选择';
    const same=connection?.id===provider && connection.api===api && (!custom||connection.endpoint===elements.endpoint.value.trim());
    const local=custom && /^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?=[:/]|$)/i.test(elements.endpoint.value);
    const saved=same&&hasSavedKey;
    elements.key.placeholder=saved?(profileId?'留空沿用此模型已保存的密钥。输入新密钥即可更换。':config.keyHint):'';
    elements.key.required=Boolean(provider)&&!saved&&!local;
    const providerLabel=config.presets.find(item=>item.id===provider)?.name||(custom?elements.label.value.trim():'');
    $('#model-key-note',form).textContent=saved?'留空沿用已保存的密钥。输入新密钥即可更换。':
      local?'本机服务需要密钥时再填写。':
      '「'+(providerLabel||'该服务商')+'」需要它签发的 API 密钥：填写后才能获取模型列表并调用。';
    listButton.disabled=!provider;
  }
  function invalidateModelList() {
    listVersion++;
    dropdownField.hidden=true;
    status.textContent='';
    listButton.textContent='获取可用模型';
  }
  elements.protocol.addEventListener('change',()=>{
    if(elements.protocol.value!==chosenProtocol)elements.model.value='';
    elements.key.value='';
    invalidateModelList();updateFields();
  });
  elements.provider.addEventListener('change',()=>{
    elements.model.value=elements.key.value='';
    invalidateModelList();updateFields();
  });
  for(const name of ['compatibleApi','endpoint','catalog','exactEndpoint','key']) {
    elements[name].addEventListener('input',()=>{invalidateModelList();updateFields();});
  }
  elements.modelChoice.addEventListener('change',()=>{
    if(elements.modelChoice.value)elements.model.value=elements.modelChoice.value;
  });
  const catalogStatus=(text,kind='')=>{
    status.textContent=text;
    status.className='form-note'+(kind==='error'?' catalog-error':kind==='ok'?' catalog-ok':'');
    if (kind==='error' && /密钥/.test(text)) { elements.key.focus(); elements.key.closest('label')?.scrollIntoView({block:'center'}); }
  };
  listButton.addEventListener('click',async()=>{
    const version=++listVersion;
    if (!elements.protocol.value || (!elements.provider.value && elements.protocol.value!=='custom')) {
      catalogStatus('请先选择接口协议和服务商，再获取模型列表。','error'); return;
    }
    const providerName=config.presets.find(item=>item.id===elements.provider.value)?.name
      || (elements.protocol.value==='custom'?(elements.label?.value||'自定义服务'):'所选服务商');
    if (!elements.key.value.trim() && !profile?.hasKey && !/^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?=[:/]|$)/i.test(elements.endpoint.value.trim())) {
      catalogStatus('「'+providerName+'」需要 API 密钥才能获取模型列表。请在下方「API 密钥」填写后重试；也可直接手动填写模型名称。','error');
      return;
    }
    listButton.disabled=true;
    listButton.textContent='正在获取…';
    dropdownField.hidden=true;
    catalogStatus('正在从 '+providerName+' 获取可用模型…');
    try {
      const {models}=await api('model/list','POST',modelFormValues(form));
      if(!form.isConnected||version!==listVersion)return;
      elements.modelChoice.innerHTML=options(Object.fromEntries([['','请选择模型'],...models.map(({name,label})=>[name,name===label?name:label+' · '+name])]),elements.model.value);
      dropdownField.hidden=!models.length;
      catalogStatus(models.length?'已找到 '+models.length+' 个模型，请从上方列表选择，或直接手动填写。':'该服务商未返回可选模型，请直接手动填写模型名称。',models.length?'ok':'error');
    } catch(error) {
      if(form.isConnected&&version===listVersion)catalogStatus('获取失败：'+error.message,'error');
    } finally {
      if(form.isConnected&&version===listVersion) {
        listButton.textContent='获取可用模型';
        listButton.disabled=false;
      }
    }
  });
  updateFields(connection?.id||'');
  return $('#model-test-result', dialogBody);
}

async function modelProfileTest(id, dialogResult) {
  const cardState = $(`.model-test-state[data-test-id="${CSS.escape(id)}"]`);
  const show = text => {
    if (cardState?.isConnected) cardState.textContent = text;
    if (dialog.open && dialogResult?.isConnected) dialogResult.textContent = text;
  };
  show('正在测试连接…');
  try {
    const probe = await api('model/profile-test','POST',{id});
    modelTestState[id] = '上次测试：通过 · ' + formatDate(new Date().toISOString(), true);
    show('连接通过 · ' + probe.provider + ' · ' + probe.model);
    if (!dialog.open) notify('连接通过。');
  } catch (error) {
    modelTestState[id] = '上次测试失败：' + error.message;
    show('测试连接失败 · ' + error.message);
    if (!dialog.open) notify('连接测试失败：' + error.message, true);
  }
  if (page === 'models') renderModels();
}

function sourceImportDialog(id, article) {
  currentDialogJob = null;
  if (article && !state.funnel.configured) {
    void modelConfigDialog().catch(error=>notify(error.message,true));
    return;
  }
  showDialog(article ? '导入招聘文章' : '导入小程序分享', `<form data-form="${article ? 'desktop-article' : 'desktop-mini'}" class="stack">
    ${input('id', id, 'type="hidden"')}
    ${field(article ? '文章原址' : 'HTTPS 分享链接', input('url', '', 'type="url" required maxlength="2000"'))}
    ${article ? input('modelTarget',state.funnel.target,'type="hidden"') + field('招聘正文', textArea('text', '', 'rows="8" maxlength="24000"')) +
      field('招聘图片（可选）', '<input name="image" type="file" accept="image/png,image/jpeg,image/webp">') +
      '<label class="check"><input name="allowed" type="checkbox" required>我同意将本次提供的招聘内容发给 ' + escape(state.funnel.recipient) + ' 提取岗位。</label>' : ''}
    <button class="button primary" type="submit">提取并核对岗位</button></form>`);
}


function employerDialog(item = {}) {
  currentDialogJob = null;
  showDialog(item.id ? '编辑目标企业' : '添加目标企业', `<p class="form-note">只填你掌握的官方渠道。如果招聘官网就是支持的职位板，保存后会加入自动同步。</p>
    <form data-form="employer"><input type="hidden" name="id" value="${escape(item.id)}">
      <div class="form-grid">${field('企业名称', input('name', item.name, 'required maxlength="80"'), '', true)}
      ${field('企业招聘官网', input('website', item.website, 'type="url" placeholder="https://"'), '', true)}
      ${field('招聘平台上的公司页', input('recruiting', item.recruiting, 'type="url" placeholder="https://"'), '', true)}
      ${field('微信公众号文章', input('wechat', item.wechat, 'type="url" placeholder="https://mp.weixin.qq.com/…"'), '', true)}
      ${field('微信小程序分享链接', input('miniProgram', item.miniProgram, 'type="url" placeholder="https://"'), '可以在支持该分享链接的设备上打开。', true)}
      ${field('可自动同步的公开职位板', input('board', item.board, 'type="url" placeholder="例如 https://careers.smartrecruiters.com/公司"'), '', true)}</div>
    <div class="actions"><button class="button primary" type="submit">保存目标企业</button></div></form>`);
}

function openBatchImport() {
  currentDialogJob = null;
  if (!state.jobImport) {
    showDialog('批量回传岗位', '<p>当前后台服务是旧版。请重启职途职达后再使用批量回传。</p>');
    return;
  }
  showDialog('批量回传岗位', `<p>把联网查找工具返回的多条岗位一次粘贴进来。预览时会校验原站链接、去重，并按当前求职条件计算匹配度。</p>
    <div class="actions spaced">${btn('复制联网查找指令', 'copy-job-search', '', 'secondary')}</div>
    <form data-form="batch-import" class="spaced">
      ${field('粘贴岗位表格或 JSON', textArea('text', '', 'required rows="8" maxlength="250000" placeholder="每行一条，按制表符分隔：岗位、公司、地点、薪资、原站链接、简述"'),
        '每批最多 50 条。支持工具返回的 JSON，以及从表格复制的制表符分隔内容。')}
      <div data-batch-preview aria-live="polite"></div>
      <div class="actions spaced"><button class="button secondary" type="submit" value="preview">预览匹配</button>
        <button class="button primary" type="submit" value="save" disabled>确认回传</button></div>
    </form>`);
  const form = $('[data-form="batch-import"]');
  form.elements.text.addEventListener('input', () => {
    $('[value="save"]', form).disabled = true;
    $('[data-batch-preview]', form).replaceChildren();
  });
}

function batchSearchInstruction() {
  const profile = state.profile;
  const areas = [...profile.cities, ...profile.regions].join('、') || '请先向我确认城市';
  const titles = state.jobImport.titles.join('、') || '请先向我确认岗位';
  const salary = profile.minSalary || profile.maxSalary ?
    [profile.minSalary ? '至少 ' + profile.minSalary : '', profile.maxSalary ? '至多 ' + profile.maxSalary : ''].filter(Boolean).join('，') +
      ' ' + profile.currency + (profile.period === 'year' ? '／年' : '／月') : '不限，优先有明确标注的岗位';
  return ['请联网查找中国国内招聘网站上的真实岗位。优先查 已配置的国内来源。',
    '工作地点：' + areas + '。目标岗位：' + titles + '。期望薪资：' + salary + '。',
    '可以纳入相近的职位名称。请逐条查验具体职位详情页，优先近期岗位。薪资和职位状态按原页填写，未披露的薪资留空。',
    '请返回 JSON 数组，每条有 title（岗位）、company（公司）、location（工作城市或区县）、salary（注明币种和周期）、url（原站 HTTPS 详情链接）、description（用自己的话简述职责）。',
    '请将 JSON 放进一个代码块，方便我一次复制导入职途职达。'].join('\n');
}

async function submitJobBatch(form, preview) {
  const text = form.elements.text.value;
  const result = await api('jobs/import', 'POST', { text, preview }, 12000);
  if (!form.isConnected || form.elements.text.value !== text) return;
  if (preview || !result.added && !result.duplicates) {
    const items = result.items.map((item) => '<li>' + escape([item.title, item.company, item.location, item.sourceName,
      item.exists ? '已存在' : item.outsideTarget ? '地点不符合' : item.score == null ? '待匹配' : item.score + '% 匹配'].join(' · ')) + '</li>');
    const errors = result.rows.map((item) => '<li>' + escape('第 ' + item.row + ' 条 · ' + item.error) + '</li>');
    $('[data-batch-preview]', form).innerHTML = '<p class="form-note">' + result.items.length + ' 条可读取，' +
      result.items.filter((item) => item.candidate).length + ' 条符合或相关，' + result.rows.length + ' 条需修正。</p><ul>' + items.concat(errors).join('') + '</ul>';
    $('[value="save"]', form).disabled = !result.items.some((item) => !item.exists);
    return;
  }
  dialog.close();
  view = state.collection ? 'tracked' : matchView();
  query = source = stage = '';
  pageIndex = 1;
  if (state.collection && page !== 'tracker') location.hash = 'tracker';
  else if (page === 'jobs' || page === 'tracker') renderJobPage();
  else location.hash = 'jobs';
  notify('已回传 ' + result.added + ' 条。已存在 ' + result.duplicates + ' 条，跳过 ' + result.rows.length + ' 条无效或重复输入。');
}

function openClipReview(result) {
  if (!result) return;
  clipReview = result;
  currentDialogJob = null;
  showDialog('核对剪藏岗位', `<p class="form-note">${escape(result.source)} · 找到 ${result.rows.length} 条原站岗位链接。${result.kind==='web' ? '缺少的字段可以留空，稍后在岗位详情补充。' : '勾选并核对要保存的岗位。'}</p>
    ${result.warning ? '<p class="notice warning">' + escape(result.warning) + '</p>' : ''}
    <form data-form="desktop-clip"><div class="actions"><label class="check"><input type="checkbox" data-clip-all> 全选</label>
    <span class="form-note" data-clip-count aria-live="polite"></span></div><div class="stack">
    ${result.rows.map((row, index) => `<details class="setup-disclosure" ${index === 0 ? 'open' : ''} data-clip-index="${index}">
      <summary>${escape(row.title || '待填写岗位名称')}${row.company ? ' · ' + escape(row.company) : ''}</summary>
      <label class="check"><input type="checkbox" data-clip-field="keep" ${row.title || result.rows.length === 1 ? 'checked' : ''}> 保存这条岗位</label>
      <div class="form-grid">
        ${field('岗位名称', input('title-' + index, row.title, 'data-clip-field="title" maxlength="300"'))}
        ${field('公司名称', input('company-' + index, row.company, 'data-clip-field="company" maxlength="300"'))}
        ${field('工作地点', input('location-' + index, row.location, 'data-clip-field="location" maxlength="300"'))}
        ${field('工作经验', input('experience-' + index, row.experience, 'data-clip-field="experience" maxlength="300"'))}
        ${field('学历要求', input('education-' + index, row.education, 'data-clip-field="education" maxlength="300"'))}
        ${field('原站薪资（选填）', input('salary-' + index, row.salary, 'data-clip-field="salary" maxlength="300"'))}
        ${field('岗位描述（选填）', textArea('description-' + index, row.description, 'data-clip-field="description" maxlength="8000"'), '', true)}
      </div>
      <div class="actions spaced"><a href="${escape(row.url)}" data-desktop-link>查看来源原页</a>
      ${row.applyUrl ? '<a href="' + escape(row.applyUrl) + '" data-desktop-link>核对投递入口</a>' : ''}
      ${row.contactUrl ? '<a href="' + escape(row.contactUrl) + '" data-desktop-link>核对联系入口</a>' : ''}</div>
    </details>`).join('')}</div>
    <p data-clip-error role="alert" class="form-note"></p>
    <button type="submit" class="button primary">批量保存所选岗位</button></form>`);
  updateClipSelection($('[data-form="desktop-clip"]',dialogBody));
}

function updateClipSelection(form, changed) {
  const all = $('[data-clip-all]',form);
  const rows = [...form.querySelectorAll('[data-clip-field="keep"]')];
  if (changed===all) for (const row of rows) row.checked = all.checked;
  const selected = rows.filter(row=>row.checked).length;
  all.checked = selected===rows.length;
  all.indeterminate = selected>0 && selected<rows.length;
  $('[data-clip-count]',form).textContent = '已选 ' + selected + ' / ' + rows.length + ' 条';
  $('button[type="submit"]',form).disabled = selected===0;
}

function sourceLinkDialog(id) {
  currentDialogJob = null;
  showDialog('粘贴岗位链接', `<form data-form="source-link" class="stack">
    ${input('id',id,'type="hidden"')}
    ${field('职位详情链接',input('url','','type="url" required maxlength="2000"'),'从这条岗位的原站详情页复制链接。')}
    <div class="actions"><button type="submit" class="button primary" value="capture">打开原站并提取</button>
    <button type="submit" class="button secondary">手动核对</button></div></form>`);
}

async function saveClipReview(form) {
  const error = $('[data-clip-error]', form);
  const rows = [];
  for (const item of form.querySelectorAll('[data-clip-index]')) {
    const value = (name) => $(`[data-clip-field="${name}"]`, item).value.trim();
    if (!$('[data-clip-field="keep"]', item).checked) continue;
    if (!value('title')) {
      item.open = true;
      error.textContent = '请补充已勾选岗位的名称，或取消勾选。公司名称可留空，稍后在岗位详情补充。';
      return;
    }
    rows.push({ index:Number(item.dataset.clipIndex), url: clipReview.rows[Number(item.dataset.clipIndex)].url, title: value('title'), company: value('company'),
      location: value('location'), salary: value('salary'), experience:value('experience'), education:value('education'), description: value('description'),
      benefits: clipReview.rows[Number(item.dataset.clipIndex)].benefits });
  }
  if (!rows.length) { error.textContent = '请至少勾选一条岗位。'; return; }
  error.textContent = '';
  let result;
  try { result = await desktop.saveClip({ id: clipReview.id, rows }); }
  catch (failure) { error.textContent = failure.message; return; }
  if (!result.added && !result.duplicates) { error.textContent = result.rows[0]?.error || '暂无可保存的岗位。'; return; }
  clipReview = null;
  dialog.close();
  showImportedJobs(result.sourceId);
  notify('新增 ' + result.added + ' 条岗位，更新 ' + result.duplicates + ' 条已有岗位。' +
    (result.rows.length ? ' 跳过 ' + result.rows.length + ' 条无效或重复输入。' : ''));
}

function manualDialog(draft) {
  currentDialogJob = null;
  showDialog(draft ? '核对从浏览器带回的岗位' : '保存外部岗位',
    `<p class="form-note flush">${draft ? '核对自动填入的内容，并补充工作城市。保存后会按简历或求职意向重新匹配，也可在投递跟进中查看。' :
      '在招聘网站或公司官网看到想跟进的岗位，可以把链接存到这里。'}</p>
    <form data-form="manual" class="spaced"><div class="form-grid">
      ${draft ? '<input type="hidden" name="browserCapture" value="true">' : ''}
      ${field('岗位名称', input('title', draft?.title, 'required maxlength="300"'))}
      ${field('公司名称', input('company', draft?.company, 'required maxlength="300"'))}
      ${field('外部岗位链接', input('url', draft?.url, 'type="url" required maxlength="2000" placeholder="粘贴那条岗位的 https:// 链接"'), '', true)}
      ${draft ? field('工作城市', input('location', draft.location, 'required maxlength="500" placeholder="例如 西安长安区"')) +
        field('原站披露薪资', input('salary', draft.salary, 'maxlength="500" placeholder="例如 人民币 20–30K/月"'), '请按原站标注填写币种和周期，未知可留空。') : ''}
    </div><details class="setup-disclosure"><summary>补充地点、薪资或投递信息（选填）</summary><div class="form-grid">
      ${draft ? '' : field('地点', input('location', '', 'maxlength="500"')) + field('原站披露薪资', input('salary', '', 'maxlength="500" placeholder="可留空"'))}
      ${field('原站投递链接', input('applyUrl', '', 'type="url" maxlength="2000" placeholder="可留空"'))}
      ${field('联系链接或公开招聘邮箱', input('contactUrl', '', 'maxlength="2000" placeholder="可留空"'))}
      ${field('职位描述', textArea('description', '', 'maxlength="40000" placeholder="可粘贴原站公开描述，用于匹配"'), '', true)}
    </div></details><div class="actions"><button class="button primary" type="submit">${draft ? '保存并匹配岗位' : '保存到投递跟进'}</button></div></form>`);
}

const jdListItem = /^([ \t]*)(?:[•●▪◦*+\-]\s+|(\d{1,3})[.、)）]\s*)(\S.*)$/u;

function jobSkillKeywords(description = '') {
  const heading = /^(?:#+\s*|[【\[]\s*)?(?:核心技能|必备技能|专业技能|岗位技能|技能关键词|技能要求|技术栈|(?:required |technical )?skills|tech(?:nology)? stack)\s*[】\]]?\s*(?:[:：]\s*(.*))?$/iu;
  const otherSection = /^(?:#+\s*|[【\[]\s*)?(?:岗位职责|职位描述|工作内容|岗位要求|任职要求|任职资格|加分项|优先条件|福利待遇|公司简介|responsibilities|qualifications|requirements|benefits|about us)\s*[】\]]?(?:\s*[:：]|\s*$)/iu;
  const technologies = /(?<![a-z\d_+#])(?:Power\s+BI|SQL Server|JavaScript|TypeScript|Node\.js|C\+\+|C#|CI\/CD|\.NET|PostgreSQL|MySQL|Python|Java|SQL|Excel|Tableau|Spark|Hadoop|Flink|Kafka|Redis|MongoDB|Docker|Kubernetes|Linux|Git|React|Vue|HTML|CSS|Figma|AutoCAD|SolidWorks|SAP|ERP|CRM|ETL|AWS|Azure|RPA|PMP)(?![a-z\d_+#])|数据分析|数据建模|财务分析|需求分析|项目管理|统计建模|供应链管理|用户研究/giu;
  const excluded = /不要求|无需|无须|不限制|无经验要求|not required|no experience required/i;
  const skillCue = /熟悉|精通|掌握|使用|经验|具备|要求|必须|擅长|\b(?:proficient|experience|familiar|knowledge|required)\b/i;
  const keywords = new Map();
  let inSkillList = false;
  for (const raw of description.split(/\r?\n/)) {
    const line = (raw.match(jdListItem)?.[3] ?? raw).trim();
    const label = line.match(heading);
    if (label) inSkillList = !label[1];
    else if (!line || otherSection.test(line)) inSkillList = false;
    const explicit = Boolean(label) || inSkillList;
    if (label && !label[1]) continue;
    for (const sentence of (label?.[1] ?? line).split(/[。！？；;]/u)) {
      const clauses = sentence.split(/[，,|｜]/u).filter(clause => !excluded.test(clause));
      if (!explicit && !clauses.some(clause => skillCue.test(clause))) continue;
      for (const clause of clauses.flatMap(clause => clause.split('、'))) {
        const detected = clause.match(technologies) ?? [];
        const phrase = clause.replace(/^\s*(?:熟练使用|熟练掌握|熟悉|精通|掌握|擅长)\s*/u, '').trim();
        const terms = explicit && !detected.length && /^[\p{L}\p{N} .+#/&()-]{2,28}$/u.test(phrase) &&
          !/能力|经验|学历|本科|硕士|优先|以上|负责|完成|进行|能够|协助|相关|^可|^需|^有|^具备/u.test(phrase) ? [phrase] : detected;
        for (const term of terms) {
          const key = term.toLowerCase().replace(/\s+/g, ' ');
          if (!keywords.has(key)) keywords.set(key, term);
        }
      }
    }
  }
  return [...keywords.values()].slice(0, 12);
}

function jobDescriptionMarkup(description) {
  if (!description?.trim()) return '<p class="muted">暂无可显示的职位描述。</p>';
  const blocks = [];
  for (const line of description.split(/\r?\n/)) {
    const item = line.match(jdListItem);
    const kind = item ? (item[2] ? 'ol' : 'ul') : 'p';
    if (blocks.at(-1)?.kind !== kind) blocks.push({kind, lines:[]});
    const {lines} = blocks.at(-1);
    lines.push(item ? `<li${item[2] ? ` value="${Number(item[2])}"` : ''}>${escape(item[1] + item[3])}</li>` : escape(line));
  }
  return blocks.map(({kind, lines}) => kind === 'p' ? `<p>${lines.join('\n')}</p>` : `<${kind} class="job-jd-list">${lines.join('')}</${kind}>`).join('');
}

async function openDetail(id) {
  const summary = visibleJobs.find((item) => item.id === id) ?? currentDialogJob?.summary;
  const trackId = summary?.trackId || id;
  const getDetail = (jobId) => api('detail?' + new URLSearchParams({ id: jobId }));
  const job = await getDetail(id);
  const trackJob = id === trackId ? job : await getDetail(trackId);
  const { match } = job;
  currentDialogJob = { id, trackId, summary, match };
  const active = job.active && summary?.active !== false;
  const reasons = [...match.reasons, ...match.uncertain, ...match.mismatch];
  const history = id === trackId ? job.history : [...job.history, ...trackJob.history].sort((a, b) => b.at.localeCompare(a.at));
  const action = (label, url, kind, purpose) => anchor(label, url, kind, 'data-open="' + purpose + '" data-id="' + escape(id) + '"');
  const requirements = match.requirements || {};
  const salary = jobSalaryText(job);
  const skills = jobSkillKeywords(job.description);
  const facts = [['工作地点', job.location], ['工作经验', requirements.experience], ['学历', jobEducation(requirements)],
    ['用工类型', job.type && types[job.type]], ['工作方式', workModes[job.workMode]],
    ['年龄', [requirements.ageText, requirements.ageHint].filter(Boolean).join(' · ')]];
  const factRows = facts.filter(([, value]) => value).map(([label, value]) => `<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`).join('');
  const inside = active && job.applyUrl && job.canApplyInApp;
  const primary = active && job.applyUrl ? (inside ? action('用内置窗口投递', job.applyUrl, 'primary', 'apply') :
    anchor('用系统浏览器投递', job.applyUrl, 'primary', 'data-open="apply" data-external="true" data-id="' + escape(id) + '"')) : action('查看原站', job.url, 'primary', 'view');
  showDialog(job.title || '岗位名称待补充', `<div class="job-detail">
    <section class="job-detail-hero" aria-label="岗位概览">
    <div class="job-detail-hero-main"><p class="job-company">${escape(job.company || '公司待补充')}</p>
      <p class="job-salary${salary === '薪资未提供' ? ' muted' : ''}">${escape(salary)}</p></div>
    <div class="chips job-tags">${tag(job.batchImport ? job.sourceName + (job.reference ? ' · 批量回传，公开页已核对' : ' · 批量回传，待核对') :
      job.browserCapture ? job.sourceName + ' · 浏览器导入' :
      job.reference ? job.sourceName + ' · 公开页核对' : job.manual ? '手动录入 · 未自动核验' : job.sourceName)}${!active ? tag(job.closedAt ? '来源已确认关闭' : '岗位暂不可用', 'warning') : ''}
    ${job.stale ? tag('来源同步失败，待重新核验', 'warning') : ''}</div>
    <p class="form-note">${job.postedAt ? '原站发布时间 ' + escape(formatDate(job.postedAt, true)) + ' · ' : ''}${job.lastVerified ? '最近核验 ' + escape(formatDate(job.lastVerified, true)) : '记录时间 ' + escape(formatDate(job.firstSeen, true))}</p>
    <div class="actions job-detail-links">${primary}${active && job.applyUrl ? action('查看原站', job.url, 'secondary', 'view') : ''}
      ${active && job.contactUrl && job.contactUrl !== job.applyUrl ? action('原站沟通', job.contactUrl, 'secondary', 'contact') : ''}
      ${inside ? anchor('用系统浏览器投递', job.applyUrl, 'text', 'data-open="apply" data-external="true" data-id="' + escape(id) + '"') :
        !active || !job.applyUrl ? anchor('用系统浏览器打开原站', job.url, 'text', 'data-open="view" data-external="true" data-id="' + escape(id) + '"') : ''}</div>
    </section>
    ${skills.length ? `<section class="detail-section job-detail-block job-detail-skills"><h3>核心技能</h3><p class="form-note">来自职位描述</p>
      <div class="chips job-skill-tags">${skills.map(skill => tag(skill, 'neutral job-skill-pill')).join('')}</div></section>` : ''}
    ${factRows ? `<section class="detail-section job-detail-block job-detail-facts"><h3>职位信息</h3><dl>${factRows}</dl></section>` : ''}
    <section class="detail-section job-detail-block"><h3>职位描述</h3><div class="detail-copy job-detail-jd">${jobDescriptionMarkup(job.description)}</div></section>
    <section class="detail-section job-detail-block"><h3>AI 深度分析</h3><div data-ranking-detail="${escape(id)}">${rankingDetail(id, match)}</div></section>
    <details class="detail-section job-detail-block job-detail-local"><summary>本地匹配依据</summary>
      ${match.dimensions.length ? '<div class="match-dimensions">' + match.dimensions.map((item) =>
        '<div><strong>' + escape(item.label) + '</strong>' + tag(item.status === 'match' ? item.score + '% 命中' : item.status === 'check' ? '待确认' : '不符',
          item.status === 'check' ? 'warning' : 'neutral') + '</div>').join('') + '</div>' : ''}
      ${reasons.length ? '<ul>' + reasons.map((reason) => '<li>' + escape(reason) + '</li>').join('') + '</ul>' : '<p class="muted">设置求职关键词和技能后可查看匹配说明。</p>'}
      </details>
    ${job.benefits ? '<section class="detail-section job-detail-block"><h3>福利待遇</h3><div class="chips">' + job.benefits.split(' · ').filter(Boolean).map(item => tag(item,'neutral')).join('') + '</div></section>' : ''}
    ${summary?.links.length > 1 ? `<details class="detail-section job-detail-block"><summary>其他来源入口</summary><div class="actions">${summary.links.filter(link => link.url !== job.url)
      .map(link => anchor(escape(link.sourceName), link.url, 'secondary', 'data-open="view" data-id="' + escape(link.id) + '"')).join('')}</div></details>` : ''}
    <section class="detail-section job-detail-block job-detail-tracking"><h3>跟进记录</h3>
      <form data-form="tracking"><div class="form-grid">
        ${field('当前状态', dropdown('status', stages, trackJob.track.status))}
        ${field('下次跟进日期', input('nextFollowUp', trackJob.track.nextFollowUp, 'type="date"'))}
        ${field('备注', textArea('note', trackJob.track.note, 'maxlength="4000"'), '', true)}
      </div><div class="actions"><button class="button primary" type="submit">保存跟进</button></div></form>
      <details class="spaced"><summary>新增沟通、投递或面试记录</summary>
        <form data-form="tracking-event" class="spaced"><div class="form-grid">
          ${field('记录类别', dropdown('kind', { communication: '沟通', application: '投递', interview: '面试', other: '其他' }, 'communication'))}
          ${field('渠道', input('channel', '', 'maxlength="120" placeholder="例如招聘网站、邮箱、电话"'))}
          ${field('记录内容', textArea('detail', '', 'required maxlength="4000" placeholder="填写实际沟通内容、提交结果或下一步"'), '', true)}
        </div><div class="actions"><button type="submit" class="button secondary">添加记录</button></div></form>
      </details>
      ${history.length ? '<ul class="timeline">' + history.map((entry) =>
        '<li><strong>' + escape(entry.action) + '</strong> · ' + escape(formatDate(entry.at, true)) +
        (entry.channel ? ' · ' + escape(entry.channel) : '') +
        (entry.detail ? '<p class="detail-copy">' + escape(entry.detail) + '</p>' : '') + '</li>').join('') + '</ul>' : ''}
    </section>
    <section class="detail-section job-detail-block job-detail-management"><h3>岗位管理</h3>
      ${job.acquisition?.id==='web' ? `<details class="setup-disclosure spaced"><summary>补充岗位资料</summary>
        <form data-form="job-details"><div class="form-grid">${input('id',job.id,'type="hidden"')}
          ${field('岗位名称',input('title',job.title,'maxlength="300"'))}
          ${field('公司名称',input('company',job.company,'maxlength="300"'))}
          ${field('工作地点',input('location',job.location,'maxlength="300"'))}
          ${field('原站薪资',input('salary',job.salary?.label,'maxlength="300"'))}
          ${field('工作经验',input('experience',job.experience,'maxlength="300"'))}
          ${field('学历要求',input('education',job.education,'maxlength="300"'))}
          ${field('福利待遇（用 · 或换行分隔）',input('benefits',job.benefits,'maxlength="600"'))}
          ${field('岗位描述',textArea('description',job.description,'maxlength="8000" rows="5"'),'',true)}
        </div><div class="actions"><button type="submit" class="button primary">保存岗位资料</button></div></form></details>` : ''}
      <div class="actions job-detail-management-actions">${btn('永久删除岗位','delete-job','','danger','data-id="'+escape(job.id)+'"')}</div></section></div>`,'job',jobMatchBadge(rankingRun?.items[id], match.score));
}


function render() {
  $('#breadcrumb').textContent = pages[page];
  document.querySelectorAll('[data-page]').forEach((link) => {
    if (link.dataset.page === page) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  if (page === 'sources') renderSources();
  else if (page === 'tasks') renderTasks();
  else if (page === 'models') renderModels();
  else renderJobPage();
}

function setView(value) {
  if (value === 'tracked' && page === 'jobs') { location.hash = 'tracker'; return; }
  if (!Object.hasOwn(views, value)) return;
  view = value;
  pageIndex = 1;
  refreshViewNavigation();
  void loadJobs();
}

function watchSync() {
  if (!state.syncProgress || syncTimer !== null) return;
  syncTimer = setTimeout(async () => {
    const { startedAt, details } = state.syncProgress ?? {};
    try {
      const status = await api('sync/status', 'GET', undefined, 8000);
      Object.assign(state, status, { refreshing: Boolean(status.syncProgress) });
      if (!status.syncProgress && status.lastSync?.startedAt === startedAt) searchOutcome = { result: status.lastSync };
      if ($('#match-status') && !searching) $('#match-status').innerHTML = searchSummary();
      if (status.syncProgress?.details.length !== details?.length && page === 'jobs') void loadJobs();
      if (page === 'sources' && !dialog.open && !main.contains(document.activeElement)) renderSources();
      for (const button of document.querySelectorAll('[data-action="refresh"]')) {
        button.disabled = state.refreshing || busy;
        button.lastChild.textContent = state.refreshing || busy ? '同步中…' : '立即刷新';
      }
    } catch {
      if ($('#match-status') && !searching) $('#match-status').textContent = '暂时无法读取同步进度，将自动重试。下方仍可查看已有岗位。';
    } finally {
      syncTimer = null;
      watchSync();
    }
  }, 2000);
}

async function refresh() {
  if (!state.sources.some((item) => item.enabled)) {
    location.hash = 'sources';
    notify('添加并启用一个企业职位源后即可刷新。');
    return;
  }
  if (busy || state.refreshing) return;
  busy = true;
  const control = $('[data-action="refresh"]');
  if (control) { control.disabled = true; control.lastChild.textContent = '同步中…'; }
  try {
    const background = Object.hasOwn(state, 'syncProgress');
    const result = await api('refresh', 'POST', { background }, background ? 10000 : undefined);
    if (page === 'jobs') searchOutcome = background ? null : { result };
    if (background && result.syncProgress) notify('已开始更新岗位，可先查看已有结果。');
  } finally {
    busy = false;
    state = await api('state', 'GET', undefined, 10000);
    watchSync();
    if (page !== 'jobs' || !editorMode) render();
  }
}

document.addEventListener('click', (event) => {
  const preview = event.target.closest('[data-desktop-link]');
  if (desktop && preview) {
    event.preventDefault();
    void desktop.openBrowser(preview.href).catch((error) => notify(error.message, true));
    return;
  }
  const link = event.target.closest('[data-open]');
  if (link) {
    if (desktop) event.preventDefault();
    void api('open', 'POST', { id: link.dataset.id, action: link.dataset.open, url: link.href, external:link.dataset.external==='true' }).then(() => {
      if ($('#job-results')) void loadJobs();
    }).catch((error) => notify(error.message, true));
    return;
  }
  const button = event.target.closest('[data-action]');
  if (!button) return;
  if (pdfPreview && ['pdf-preview-prev', 'pdf-preview-next'].includes(button.dataset.action)) {
    void showPdfPage(pdfPreview, pdfPreview.page + (button.dataset.action === 'pdf-preview-next' ? 1 : -1));
    return;
  }
  void withButton(button, async () => {
    const { action, id } = button.dataset;
    if (action === 'desktop-browse') {
      if (!state.lastBrowse) state = await api('state');
      const last = state.lastBrowse && state.portals.some(item => item.id === state.lastBrowse) ? state.lastBrowse : '';
      if (!last) location.hash = 'sources';
      else try {
        await api('browse', 'POST', { id: last });
        notify('已打开 ' + (state.portals.find(item => item.id === last)?.name || '招聘网站') +
          '。在原站浏览到合适岗位后，回到本页点「提取当前页岗位」。');
      } catch (error) {
        location.hash = 'sources';
        notify(error.message + ' 已转到来源页，可手动选择其他网站。', true);
      }
    }
    if (action === 'adapter-install') importAdapterDialog();
    if (action === 'adapter-template' && await api('adapter/template','POST')) notify('已下载来源规则模板。');
    if (action === 'adapter-preset') {
      await api('adapter/preset', 'POST', {id});
      state = await api('state');
      if (page === 'sources') renderSources();
      notify('来源已接入，可在列表中开始同步。');
    }
    if (action === 'model-config') await modelConfigDialog();
    if (action === 'model-profile-activate') {
      await api('model/profile-activate','POST',{id});
      state = await api('state');
      notify('已启用该模型，精排与文章解析将使用它。');
      if (page === 'models') renderModels();
    }
    if (action === 'model-profile-disable') {
      await api('model/profile-disable','POST',{id,enabled:false});
      state = await api('state');
      notify('已停用。AI 精排暂不可用，可随时重新启用。');
      if (page === 'models') renderModels();
    }
    if (action === 'model-profile-test') await modelProfileTest(id);
    if (action === 'model-profile-edit') await modelConfigDialog(id);
    if (action === 'model-profile-remove') {
      const data = await api('model/profiles');
      const target = data.profiles.find(item => item.id === id);
      const removeAttrs = 'data-id="' + escape(id) + '"';
      showDialog('删除模型配置', `<p class="notice warning">删除后「${escape(target?.name || target?.model || '该模型')}」将无法用于精排与文章解析，可随时重新添加。</p>
        <div class="actions spaced">${btn('确认删除','model-profile-remove-confirm','','danger',removeAttrs)}
        ${btn('取消','model-profile-remove-cancel','','secondary')}</div>`);
    }
    if (action === 'model-profile-remove-confirm') {
      await api('model/profile-remove','POST',{id});
      state = await api('state');
      dialog.close();
      notify('已删除该模型配置。');
      if (page === 'models') renderModels();
    }
    if (action === 'model-profile-remove-cancel') dialog.close();
    if (action === 'model-profile-save-current') {
      await api('model/profile-save-current','POST');
      state = await api('state');
      notify('已把当前连接保存为预设。');
      if (page === 'models') renderModels();
    }
    if (action === 'ranking-consent-dialog') rankingConsentDialog();
    if (action === 'model-clear') {
      state = await api('model/clear', 'POST', {});
      if (page === 'models') renderModels();
      await modelConfigDialog();
    }
    if (action === 'schedule-new' || action === 'schedule-select' || action === 'schedule-reset') {
      if (!taskWorkspace) return;
      if (action!=='schedule-reset' && taskDraft) throw new Error('请先保存当前计划或点「撤销修改」。');
      if (action!=='schedule-reset') taskPlanId=id || '';
      taskDraft=null;
      renderTaskPlans();
      renderTaskEditor();
      renderTaskRecords();
      if (action==='schedule-new') $('#schedule-editor [name=name]').focus({preventScroll:true});
    }
    if (action === 'schedule-remove') {
      showDialog('删除计划',`<p>删除「${escape(taskPlan().name)}」的后续计划。已排队或暂停的任务可在运行记录里单独处理。</p>
        <form data-form="schedule-remove">${input('id',id,'type="hidden"')}<div class="actions spaced"><button type="submit" class="button primary">确认删除计划</button></div></form>`);
    }
    if (action === 'schedule-run') {
      const result=await api('schedule/run','POST',{id:taskPlanId});
      await refreshTasks();
      notify(result.started.length ? '已排队 '+result.started.length+' 个来源。' : '本次未加入队列，请查看运行记录中的原因。');
    }
    if (action === 'schedule-pause') {
      const paused=!taskPlan().paused;
      await api('schedule/pause','POST',{id,paused});
      await refreshTasks(true);
      notify(paused?'已暂停后续自动触发。':'已恢复自动触发。');
    }
    if (action === 'schedule-toggle') {
      const plan=taskWorkspace.schedules.find(item=>item.id===id);
      const paused=plan?.paused!==true;
      await api('schedule/pause','POST',{id,paused});
      await refreshTasks(true);
      notify(paused?'计划已停用，不再自动运行；需要时可一键启用。':'计划已启用，将按规则自动运行。');
    }
    if (action === 'schedule-jobs') {
      const profileId=button.dataset.profile;
      if (profileId && profileId!==state.profile.id && state.profiles.some(item=>item.id===profileId)) {
        state=await api('profile/select','POST',{id:profileId});
        pendingProfile=resumePreview=searchOutcome=null;
        editorMode=null;
        editorDrafts.resume=editorDrafts.manual=null;
        resumeRequest++;
        releaseResumeFile();
        connectRanking();
      }
      showImportedJobs(id);
    }
    if (action === 'source-article' || action === 'source-mini') sourceImportDialog(id, action === 'source-article');
    if (action === 'account-login') {
      await api('login', 'POST', { id });
      notify('请在原站完成登录，再点击窗口上方的「登录完成」。');
    }
    if (action === 'account-confirm') await api('login/confirm','POST',{id});
    if (action === 'account-capture') openClipReview(await api('clip/source','POST',{id}));
    if (action === 'account-paste') sourceLinkDialog(id);
    if (action === 'account-jobs') {
      if (dialog.open) dialog.close();
      showImportedJobs(id);
    }
    if (action === 'adapter-revoke') {
      const name = state.sourceNames[id] || '此来源';
      showDialog('撤销同步授权', `<p>撤销「${escape(name)}」的授权后，该来源将停止自动同步。正在排队或运行的任务也会取消。</p>
        <div class="actions spaced">${btn('确认撤销','adapter-revoke-confirm','','danger','data-id="'+escape(id)+'"')}</div>`);
    }
    if (['task-start', 'task-resume', 'task-pause', 'task-cancel', 'adapter-revoke-confirm'].includes(action)) {
      const endpoint = action === 'adapter-revoke-confirm' ? 'adapter/revoke' : action.replace('-', '/');
      await api(endpoint, 'POST', { id });
      if (action === 'adapter-revoke-confirm' && dialog.open) dialog.close();
      state = await api('state');
      if (page === 'sources') void refreshSources();
      if (page === 'tasks') void refreshTasks();
      updateCollection();
      if (action === 'task-start') notify('已加入同步队列，可在「定时任务」查看进度。');
      if (action === 'adapter-revoke-confirm') notify('已撤销同步授权。');
    }
    if (action === 'export-xlsx') await api('export','POST');
    if (action === 'desktop-capture') openClipReview(await desktop.capture());
    if (action === 'desktop-profile-summary') {
      currentDialogJob = null;
      showDialog('确认发送 AI 画像资料', `<p>本次会发送岗位意向、学历、工作年限、技能及职责摘录。请先移除职责中的敏感内容。简历原件、姓名字段、出生日期和联络方式留在本机。</p>
        <form data-form="desktop-profile-summary">
          ${input('modelTarget',state.funnel.target,'type="hidden"')}
          <label class="check"><input name="allowed" type="checkbox" required>同意 ${escape(state.funnel.recipient)} 处理本次资料</label>
          <div class="actions spaced"><button type="submit" class="button primary">确认并整理</button></div>
        </form>`);
    }
    if (action === 'manual') manualDialog();
    if (action === 'batch-import') openBatchImport();
    if (action === 'collect-jobs') {
      await confirmIncompleteProfile(state.profile, async () => {
        state.collection = await api('collection', 'POST', {}, 10000);
        updateCollection();
        watchCollection();
      });
    }
    if (action === 'consent-collection') {
      currentDialogJob = null;
      const provider = state.collection.sources.find((item) => item.id === 'authorized-api');
      showDialog('确认岗位 API 授权', `<p>平台会将保存的城市、目标岗位和薪资条件发送给 ${escape(provider?.host)}。请确认接口许可覆盖查询和在本机展示结果。</p>
        <form data-form="collection-consent"><label class="check"><input type="checkbox" required>我确认已获得接口许可，同意发送上述搜索条件。</label>
        <div class="actions spaced"><button type="submit" class="button primary">确认授权</button></div></form>`);
    }
    if (action === 'revoke-collection') {
      state.collection = await api('collection/consent', 'POST', { allowed: false });
      renderSources();
      notify('已撤销 API 查询授权。');
    }
    if (action === 'start-ranking') await startJobRanking();
    if (action === 'retry-ranking') await api('ranking/start', 'POST', { id,modelTarget:state.funnel.target });
    if (action === 'pause-ranking') await api('ranking/pause', 'POST');
    if (action === 'revoke-ranking') {
      await api('ranking/consent', 'POST', { allowed: false,modelTarget:state.funnel.target });
      if (page === 'models') {
        state = await api('state');
        renderModels();
      }
      state.funnel.consent = false;
      if ($('#ranking-toolbar')) $('#ranking-toolbar').innerHTML = rankingToolbar();
      notify('已撤销发送匹配字段的授权。');
    }
    if (action === 'copy-job-search') {
      await navigator.clipboard.writeText(batchSearchInstruction());
      notify('已复制查找指令。可粘贴到联网查找工具。');
    }
    if (action === 'edit-employer') employerDialog((state.employers ?? []).find((item) => item.id === id));
    if (action === 'account-browse') { await api('browse','POST',{id}); state.lastBrowse = id; }
    if (action === 'detail') await openDetail(id);
    if (action === 'edit-tracking') {
      await openDetail(id);
      $('[data-form="tracking"] [name="status"]',dialogBody)?.focus();
    }
    if (action === 'refresh') await refresh();
    if (action === 'set-view') setView(button.dataset.view);
    if (action === 'toggle-job-filters') {
      const filters = $('#job-extra-filters');
      if (filters) {
        jobFiltersOpen = filters.hidden;
        filters.hidden = !jobFiltersOpen;
        button.setAttribute('aria-expanded', String(jobFiltersOpen));
      }
    }
    if (action === 'clear-filters') {
      query=source=stage=salaryFilter=minimumScore='';
      pageIndex=1;
      for(const id of ['job-search','job-source','job-stage','job-salary','job-minimum']) {
        const control=$('#'+id);
        if(control)control.value='';
      }
      $('#job-search')?.focus();
      await loadJobs();
    }
    if (action === 'search-websites') await searchWebsites();
    if (action === 'next' || action === 'prev') {
      pageIndex += action === 'next' ? 1 : -1;
      await loadJobs();
      if (page === 'jobs') jumpTo($('[data-job-pagination="top"]:not([hidden])') || $('#job-viewport'));
    }
    if (action === 'hide-job') {
      const hidden = button.dataset.hidden === 'true';
      await api('jobs/hidden', 'POST', { id, hidden });
      await loadJobs();
      notify(hidden ? '岗位已隐藏，可在「投递跟进 → 已隐藏」恢复。' : '岗位已恢复显示。');
    }
    if (action === 'delete-job' && await api('jobs/delete','POST',{id})) {
      if (dialog.open) dialog.close();
      await loadJobs();
      notify('已永久删除本机岗位及跟进。');
    }
    if (action === 'save-job' || action === 'mark-applied') {
      const { track } = await api('detail?' + new URLSearchParams({ id }));
      await api('tracking', 'POST', { ...track, id, status: action === 'mark-applied' ? 'applied' : 'saved' });
      await loadJobs();
      notify(action === 'mark-applied' ? '已标记为已投递。' : '已收藏岗位。');
    }
    if (action === 'manual-profile' || action === 'resume-profile') chooseMatchMode(action === 'manual-profile' ? 'manual' : 'resume');
    if (action === 'complete-profile') focusMissingProfileField();
    if (action === 'jump-methods') {
      jumpTo($('[data-action="resume-profile"]'));
    }
    if (action === 'preview-resume') await previewResume();
    if (action === 'open-resume-original' && currentResumeFile()) await openNativeResume(currentResumeFile());
    if (action === 'replace-resume' && !resumeReading && !busy) {
      $('#resume-form').elements.resumeFile.click();
    }
    if (action === 'reparse-resume') {
      const resumeSource=(pendingProfile ?? state.profile).resumeSource;
      if (resumeSource) await parseAndFill($('#resume-form'),{resumeText:resumeSource},{reparse:true});
    }

    if (action === 'remove-resume') removeResumeDialog();
    if (action === 'residence-city') {
      const form = $('#profile-form');
      const city = residenceCity(form?.elements.residence?.value);
      if (city && form) {
        form.elements.cities.value = city;
        updateCities(form);
        updateFieldReview(form.elements.cities);
        dirtyProfileModes.add(editorMode);
        updateProfileProgress(form);
        jumpTo(form.elements.cities);
      }
    }
    if (action === 'jump-conditions') jumpTo($('[name="titles"]'));
    if (action === 'jump-work') jumpTo($('#resume-work-title'));
    if (action === 'expand-work' || action === 'collapse-work') {
      for (const entry of main.querySelectorAll('.work-entry')) {
        entry.open = action === 'expand-work';
      }
    }
    if (!busy && (action === 'close-editor' || action === 'new-profile' || action === 'cancel-profile')) {
      const form = $('#profile-form');
      if (action === 'close-editor' && form && editorMode) editorDrafts[editorMode]=pendingProfile=readProfile(form);
      const changeProfile = () => {
        if (action === 'new-profile') pendingProfile = {
          id: '', name: '我的求职方向', titles: [], cities: [], regions: [], excluded: [], skills: [],
          workHistory: [], currency: state.profile.currency, period: state.profile.period, remote: 'any',
          minMatch: 55, showUncertain: true,
        };
        editorMode = action === 'new-profile' ? 'manual' : null;
        setupError = '';
        renderJobPage();
        jumpTo(action === 'new-profile' ? $('#match-editor-title') : $('#match-heading'));
      };
      if (action !== 'close-editor' && profileHasEdits()) confirmDiscardProfile(changeProfile, '放弃本次修改');
      else {
        if (action !== 'close-editor') resetProfileDrafts();
        changeProfile();
      }
    }
    if (action === 'edit-work') {
      const card = button.closest('.work-card');
      editWork(card, $('.work-editor', card).hidden);
    }
    if (!busy && (action === 'add-work' || action === 'remove-work')) {
      pendingProfile = readProfile($('#profile-form'));
      const work = pendingProfile.workHistory;
      if (action === 'add-work') work.push({ title: '', company: '', period: '', duties: [] });
      else work.splice(Number(button.dataset.index), 1);
      dirtyProfileModes.add(editorMode);
      renderMatchEditor();
      if (action === 'add-work') {
        editWork($('[data-work-index="' + (work.length - 1) + '"]'), true);
      } else $('[data-action="add-work"]').focus({ preventScroll: true });
    }
    if (action === 'add-recommended' || action === 'toggle-source') {
      if (action === 'add-recommended') {
        const item = state.recommended.find((entry) => entry.board === button.dataset.board);
        await api('sources', 'POST', item);
      } else await api('sources/enabled', 'POST', { id, enabled: button.dataset.enabled === 'true' });
      state = await api('state');
      if (page === 'sources') renderSources();
      notify(action === 'add-recommended' ? '已添加职位源，可以点击「立即刷新」。' : '职位源设置已保存。');
    }

  });
});

document.addEventListener('change', (event) => {
  const select = event.target;
  if (select.matches('[data-clip-all],[data-clip-field="keep"]')) updateClipSelection(select.form,select);
  if (select.id === 'city-choice' && select.value) {
    const cities = select.form.elements.cities;
    cities.value = cityTerms([...cityTerms(cities.value), select.value]).join('、');
    select.value = '';
    updateCities(select.form);
    updateFieldReview(cities);
  }
  if (select.form?.id === 'profile-form' && ['period', 'payPreset', 'payUnit'].includes(select.name)) {
    const form = select.form;
    if (select.name === 'payUnit') {
      for (const name of ['minSalary', 'maxSalary']) {
        const amount = payNumber(form.elements[name].value, Number(select.dataset.previous));
        if (amount.amount && !amount.invalid) form.elements[name].value = String(amount.amount / Number(select.value)) +
          (amount.period ? (amount.period === 'year' ? '/Y' : '/M') : '');
      }
      select.dataset.previous = select.value;
    }
    if (select.name === 'payPreset' && select.value) {
      const [min, max] = select.value.split(',').map(Number), unit = Number(form.elements.payUnit.value);
      form.elements.minSalary.value = min ? min / unit : '';
      form.elements.maxSalary.value = max ? max / unit : '';
      resumePreview?.extracted.delete('minSalary');
      resumePreview?.extracted.delete('maxSalary');
    }
    if (select.name === 'period') {
      form.elements.payPreset.innerHTML = options(payPresets(select.value), '');
      for (const name of ['minSalary', 'maxSalary']) form.elements[name].value = form.elements[name].value.replace(/\s*[/／]\s*[YM年月]$/i, '');
    }
    updateIntentReview(form);
  }
  if (select.form?.id === 'profile-form' && ['minSalary', 'maxSalary'].includes(select.name)) {
    const form = select.form, pay = payInput(form);
    if (!pay.invalid && pay.period !== form.elements.period.value) {
      form.elements.period.value = pay.period;
      form.elements.payPreset.innerHTML = options(payPresets(pay.period), '');
    }
  }
  if (select.closest('.district-city')) {
    const section = select.closest('.district-city');
    const count = districtSelections(select.closest('form')).filter((item) => item.city === section.dataset.city).length;
    $('summary', section).textContent = section.dataset.city + ' · ' + (count ? '已选 ' + count + ' 个区县' : '不限区县');
  }
  if (select.name === 'resumeFile' && select.files.length) {
    importResumeFile(select.form, select.files[0]);
  }
  if (select.closest('form[data-form=schedule]')) updateScheduleForm();
  if (select.id==='task-record-filter') { taskRecordScope=select.value; renderTaskRecords(); }
  if (select.id==='task-status-filter') { taskStatusScope=select.value; renderTaskRecords(); }
  if (select.name==='planPaused') updateScheduleForm();
  if (select.id === 'profile-switch' && !busy) {
    const id = select.value;
    select.value = state.profile.id;
    const selectProfile = () => void withButton(select, async () => {
      state = await api('profile/select', 'POST', { id });
      connectRanking();
      resetProfileDrafts();
      await restoreSavedResume(id);
      searchOutcome = null;
      websiteSearchVersion++;
      websiteResults = null;
      websitePending = false;
      editorMode = savedEditorMode();
      showResumeIntake = false;
      if (page === 'jobs') { renderJobPage(); jumpTo($('#match-editor-title')); }
    });
    if (profileHasEdits()) confirmDiscardProfile(selectProfile, '放弃修改并切换');
    else selectProfile();
  }
  if (['job-stage', 'job-source', 'job-sort', 'job-salary', 'job-minimum'].includes(select.id)) {
    if (select.id === 'job-stage') stage = select.value;
    if (select.id === 'job-source') source = select.value;
    if (select.id === 'job-sort') sort = select.value;
    if (select.id === 'job-salary') salaryFilter = select.value;
    if (select.id === 'job-minimum') minimumScore = select.value;
    pageIndex = 1;
    void loadJobs();
  }
  if (select.form?.id === 'profile-form') {
    dirtyProfileModes.add(editorMode);
    updateProfileProgress(select.form);
  }
});

document.addEventListener('dragover', (event) => {
  const area = event.target.closest('#resume-drop, .resume-file');
  if (!area || !event.dataTransfer.types.includes('Files')) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = busy || resumeReading ? 'none' : 'copy';
  if (!busy && !resumeReading) area.classList.add('dragging');
});
document.addEventListener('dragleave',event=>{
  const area=event.target.closest('#resume-drop, .resume-file');
  if(area && !area.contains(event.relatedTarget))area.classList.remove('dragging');
});
document.addEventListener('drop', (event) => {
  const area=event.target.closest('#resume-drop, .resume-file');
  if (!area) return;
  area.classList.remove('dragging');
  const file = event.dataTransfer.files[0];
  if (!file) return;
  event.preventDefault();
  if (busy || resumeReading) return;
  if(event.dataTransfer.files.length!==1) {notify('每次可上传一份简历，请重新拖入一个文件。',true);return;}
  importResumeFile($('#resume-form'), file);
});

document.addEventListener('toggle', (event) => {
  const panel = event.target;
  if (!panel.open || !panel.closest('#match-start')) return;
  if (panel.id === 'profile-panel' && !editorMode && (profileReady(state.profile) || pendingProfile)) {
    const mode = pendingProfile?.matchBasis ?? (dirtyProfileModes.has('resume') ? 'resume' : savedEditorMode());
    chooseMatchMode(mode, false);
  }
  requestAnimationFrame(() => fitTextAreas(panel));
}, true);
addEventListener('resize', () => fitTextAreas());
function updateFieldReview(target) {
  const label = target.closest('label');
  const hint = label && $('[data-review-key="' + target.name + '"]', label);
  if (!hint) return;
  hint.textContent = target.value.trim() ? '已填写' : '可补填';
  hint.classList.toggle('needs-review', !target.value.trim());
}

function updateIntentReview(form) {
  const panel = $('#intent-review');
  if (!panel) return;
  panel.innerHTML = intentReview({
    titles: cleanTerms(form.elements.titles.value), cities: cleanTerms(form.elements.cities.value),
    regions: cleanTerms(form.elements.regions.value), residence: form.elements.residence.value,
    ...payInput(form),
  });
}

document.addEventListener('input', (event) => {
  if (event.target.closest('form[data-form=schedule]')) updateScheduleForm();
  const target = event.target;
  if (target.form?.id === 'profile-form') {
    if (target.name === 'cities') updateCities(target.form);
    else if (['titles', 'regions', 'residence', 'minSalary', 'maxSalary'].includes(target.name)) {
      if (['minSalary', 'maxSalary'].includes(target.name)) {
        resumePreview?.extracted.delete(target.name);
        target.form.elements.payPreset.value = '';
      }
      updateIntentReview(target.form);
    }
    if (['skills','skillLines'].includes(target.name)) {
      const originals = resumeLines(target.form.elements.skillLines.value);
      $('#resume-skills').innerHTML = skillList(originals.length ? originals : cleanTerms(target.form.elements.skills.value));
    }
    if (target.name) updateFieldReview(target);
    dirtyProfileModes.add(editorMode);
    updateProfileProgress(target.form);
  }
  if (target.matches('textarea[data-autogrow]')) fitTextAreas(target.parentElement);
  if (target.name === 'resumeText') {
    resumePaste = target.value;
    updateProfileProgress();
  }
  const work = target.closest('.work-editor')?.closest('.work-card');
  if (work) {
    const entry = readWorkCard(work);
    const meta = $('.work-meta', work);
    $('.work-title', work).textContent = entry.company || entry.title || '工作经历';
    meta.innerHTML = workMeta(entry);
    meta.hidden = !meta.textContent;
    $('.work-duty-count', work).textContent = entry.duties.length + ' 条';
    $('.work-duty-content', work).innerHTML = dutyList(entry.duties);
    $('.work-achievements', work).hidden = !entry.achievements.length;
    $('.work-achievement-count', work).textContent = entry.achievements.length + ' 条';
    $('.work-achievement-content', work).innerHTML = dutyList(entry.achievements);
  }
  if (target.id !== 'job-search') return;
  clearTimeout(queryTimer);
  query = event.target.value;
  queryTimer = setTimeout(() => { pageIndex = 1; if ($('#job-results')) void loadJobs(); }, 180);
});

document.addEventListener('submit', (event) => {
  const form = event.target;
  if (!form.dataset.form) return;
  event.preventDefault();
  const values = formValues(form);
  void withButton(event.submitter, async () => {
    if (form.dataset.form === 'desktop-clip') await saveClipReview(form);
    if (form.dataset.form === 'job-details') {
      await api('jobs/details','POST',values);
      if (form.isConnected && dialog.open) await openDetail(values.id);
      notify('岗位资料已更新。');
    }
    if (form.dataset.form === 'source-link') {
      form.inert = true;
      try {
        const review = await api('clip/link','POST',{...values,capture:event.submitter?.value==='capture'},60000);
        if (form.isConnected && dialog.open) openClipReview(review);
      } finally { form.inert = false; }
    }
    if (form.dataset.form === 'desktop-model') {
      form.inert = true;
      try {
        const saved = await api('model/profile-save','POST',{...modelFormValues(form), profileId: values.profileId || ''});
        state = await api('state');
        form.elements.key.value = '';
        const dialogResult = await modelConfigDialog(saved.id);
        if (event.submitter?.value==='test') await modelProfileTest(saved.id, dialogResult);
        else notify(saved.activated ? '模型已保存并启用。' : '模型已保存。');
      } finally { form.inert = false; }
      if (page === 'models') renderModels();
    }
    if (form.dataset.form === 'desktop-adapter') {
      const file = values.file;
      if (file?.size > 64000) throw new Error('来源配置最大 64 KB。');
      const text = file?.size ? await file.text() : values.json;
      let rule;
      try { rule = JSON.parse(text.replace(/^\uFEFF/, '')); }
      catch { throw new Error('请提供有效的 JSON 配置。'); }
      await api('adapter/install', 'POST', rule);
      state = await api('state');
      dialog.close();
      renderSources();
      notify('来源已导入。');
    }
    if (form.dataset.form === 'desktop-article' || form.dataset.form === 'desktop-mini') {
      const { id, url, text, image, allowed, modelTarget } = values;
      if (image?.size > 3 * 1024 * 1024 - 128) throw new Error('招聘图片最大 3 MB。');
      const dataUrl = image?.size ? await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('无法读取招聘图片。'));
        reader.readAsDataURL(image);
      }) : undefined;
      openClipReview(await api(form.dataset.form === 'desktop-article' ? 'article' : 'mini', 'POST',
        { id, url, text, image: dataUrl, allowed: allowed === 'on', modelTarget }));
      if (page === 'sources') void refreshSources();
    }
    if (form.dataset.form === 'desktop-profile-summary') {
      const profileForm = $('#profile-form');
      if (!profileForm) throw new Error('请先打开已解析简历。');
      const profile = readProfile(profileForm);
      const result = await api('profile/summary', 'POST', { allowed: values.allowed === 'on', profile,modelTarget:values.modelTarget });
      if (!form.isConnected || !dialog.open || !profileForm.isConnected) return;
      pendingProfile = { ...profile, careerSummary: result.summary, skills: [...new Set([...profile.skills, ...result.skills])] };
      dirtyProfileModes.add(editorMode);
      dialog.close();
      renderMatchEditor();
      notify('职业概况已整理。核对后点击保存。');
    }
    if (form.dataset.form === 'profile') {
      if (busy) return;
      if (resumeReading) {
        notify('正在读取简历，请等待解析完成。');
        return;
      }
      const profile = readProfile(form);
      const savedMode=editorMode;
      pendingProfile = profile;
      const synchronize = !desktop || event.submitter?.value === 'search';
      if (profile.invalidSalary || profile.minSalary && profile.maxSalary && profile.minSalary > profile.maxSalary) {
        setupError = '请核对薪资格式、周期及区间。可输入 15000、15K 或 1.5万，下限不能高于上限。';
        renderMatchEditor();
        jumpTo($('#setup-error'));
        return;
      }
      if (!confirmedProfileSubmissions.delete(form) && profileMissing(profile).length) {
        await confirmIncompleteProfile(profile, () => {
          if (!form.isConnected) return;
          confirmedProfileSubmissions.add(form);
          form.requestSubmit(event.submitter ?? undefined);
        });
        return;
      }
      if (!profileReady(profile)) {
        setupError = '请先填写目标岗位、城市或其他求职条件。';
        renderMatchEditor();
        jumpTo($('#setup-error'));
        return;
      }
      busy = true;
      searching = true;
      form.inert = true;
      renderFinding(synchronize);
      try {
        const background = Object.hasOwn(state, 'syncProgress');
        const response = await api(synchronize?'profile/search':'profile', 'POST', { ...profile, background, domestic: state.websiteSearch?.domestic === true }, background ? 10000 : undefined);
        pendingProfile = { ...profile, id: response.profile.id };
        state = await api('state', 'GET', undefined, 10000);
        if (savedMode === 'resume' && resumeReplacement) {
          editorDrafts.resume = pendingProfile;
          try { await saveResumeAttachment(response.profile.id); }
          catch (error) { throw new Error('求职条件已保存，简历文件保存失败。请重试。' + error.message); }
        }
        connectRanking();
        pendingProfile = null;
        editorDrafts[savedMode]=null;
        dirtyProfileModes.delete(savedMode);
        setupError = '';
        searching = false;
        busy = false;
        searchOutcome = state.websiteSearch?.domestic || response.syncProgress ? null : { result: response.result };
        websiteSearchVersion++;
        websiteResults = null;
        websitePending = false;
        editorMode = null;
        if (savedMode === 'resume') {
          resumePreview = null;
          resumePaste = '';
        }
        watchSync();
        if (page === 'jobs') {
          view = matchView();
          query = source = stage = '';
          sort = desktop && state.funnel?.configured ? 'ai' : 'match';
          pageIndex = 1;
          renderJobPage();
          jumpTo($('#match-results'));
        }
        if (state.collection) watchCollection();
        else void searchWebsites();
      } catch (error) {
        setupError = error.message;
        if (page === 'jobs') {
          searching = busy = false;
          $('#match-status').innerHTML = searchSummary();
          renderMatchEditor();
          jumpTo($('#setup-error'));
        } else notify(error.message, true);
      } finally {
        searching = busy = false;
        form.inert = false;
      }
    }

    if (form.dataset.form === 'resume') await parseAndFill(form, values);

    if (form.dataset.form === 'employer') {
      await api('employers', 'POST', values);
      dialog.close();
      state = await api('state');
      if (page === 'sources') renderSources();
      notify('目标企业已保存。');
    }
    if (form.dataset.form === 'manual') {
      const browserCapture = values.browserCapture === 'true';
      const result = await api('manual', 'POST', { ...values, browserCapture });
      dialog.close();
      if (browserCapture && page === 'jobs' && !state.collection) {
        view = matchView();
        query = source = stage = '';
        pageIndex = 1;
        renderJobPage();
        jumpTo($('#match-results'));
        notify('已保存并重新匹配。也可在「投递跟进」查看。');
      } else {
        if (page !== 'tracker') location.hash = 'tracker';
        else await loadJobs();
        notify(result.existed ? '这个岗位已在投递跟进中。' : '岗位已保存，可记录沟通或投递进度。');
      }
    }
    if (form.dataset.form === 'batch-import') await submitJobBatch(form, event.submitter?.value !== 'save');
    if (form.dataset.form === 'collection-consent') {
      state.collection = await api('collection/consent', 'POST', { allowed: true });
      dialog.close();
      if (page === 'sources') renderSources();
      notify('已授权。现在可点击「同步岗位」。');
    }
    if (form.dataset.form === 'ranking-consent') {
      await api('ranking/consent', 'POST', { allowed: true,modelTarget:values.modelTarget });
      state.funnel.consent = true;
      dialog.close();
      await api('ranking/start', 'POST', {modelTarget:values.modelTarget});
      if (page==='sources') showImportedJobs();
    }
    if (form.dataset.form === 'tracking-event') {
      const selected = currentDialogJob;
      if (!selected) return;
      await api('tracking/event', 'POST', { ...values, id: selected.trackId });
      if ($('#job-results')) await loadJobs();
      if (dialog.open && currentDialogJob === selected) await openDetail(selected.id);
      notify('记录已添加。');
    }
    if (form.dataset.form === 'tracking') {
      const selected = currentDialogJob;
      if (!selected) return;
      const scroll=dialog.scrollTop;
      await api('tracking', 'POST', { ...values, id: selected.trackId });
      if ($('#job-results')) await loadJobs();
      if (dialog.open && currentDialogJob === selected) {await openDetail(selected.id);dialog.scrollTop=scroll;}
      notify('跟进已保存。');
    }
    if (form.dataset.form === 'schedule') {
      const saved=await api('schedule','POST',scheduleValues(form));
      state = await api('state');
      taskPlanId=saved.id;
      taskDraft=null;
      if(page==='tasks')await refreshTasks(true);
      notify('定时计划已保存。'+(saved.loginHint?' '+saved.loginHint:''));
    }
    if (form.dataset.form === 'schedule-remove') {
      await api('schedule/remove','POST',values);
      dialog.close();
      taskPlanId=undefined;
      taskDraft=null;
      if(page==='tasks')await refreshTasks(true);
      notify('已删除后续计划。');
    }
    if (form.dataset.form === 'source') {
      await api('sources', 'POST', values);
      state = await api('state');
      if (page === 'sources') renderSources();
      notify('职位源已添加，可以点击「立即刷新」。');
    }
  });
});

    $('#close-dialog').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => {
  // The previous dialog's close event may arrive after the next dialog opens.
  if (dialog.open) return;
  currentDialogJob = null;
  releasePdfPreview();
  const banner = $('#dialog-toast');
  if (banner) {
    clearTimeout(dialogToastTimer);
    banner.hidden = true;
  }
});
function changePage() {
  page = pageName();
  view = page === 'tracker' ? 'tracked' : matchView();
  sort = page==='tracker' ? 'followup' : state?.funnel?.configured ? 'ai' : 'match';
  query = source = stage = '';
  pageIndex = 1;
  const openBoard = pendingBoard && page==='jobs';
  if (openBoard) applyBoardView();
  if (dialog.open) dialog.close();
  if (state) {
    openLegacyProfileLink();
    render();
  }
  if (openBoard) jumpTo($('#match-results'));
  else if (focusProfileOnJobs && page === 'jobs') {
    focusProfileOnJobs = false;
    focusMissingProfileField();
  }
  else { scrollTo(0, 0); main.focus({ preventScroll: true }); }
}
addEventListener('hashchange', () => {
  if (page === 'jobs' && pageName() !== 'jobs' && (profileHasEdits() || searching)) {
    const destination = location.hash;
    history.replaceState(null, '', '#jobs');
    if (searching) {
      notify('正在保存求职资料，请稍候。');
      return;
    }
    confirmDiscardProfile(() => {
      editorMode = null;
      history.replaceState(null, '', destination);
      changePage();
    });
    return;
  }
  changePage();
});
addEventListener('beforeunload', event => {
  if (!profileHasEdits() && !searching) return;
  event.preventDefault();
  event.returnValue = '';
});

function openLegacyProfileLink() {
  if (location.hash !== '#profile') return;
  editorMode = hasResume(state.profile) && state.profile.matchBasis !== 'manual' ? 'resume' : 'manual';
  showResumeIntake = false;
  history.replaceState(null, '', '#jobs');
}

try {
  if (!desktop) throw new Error('请双击 start-desktop.cmd 启动桌面版。');
  state = await api('state');
  if (state.workflowVersion !== 3) throw new Error('请退出工作台后重新启动桌面版。');
  await restoreSavedResume(state.profile.id);
  openLegacyProfileLink();
  view = page === 'tracker' ? 'tracked' : matchView();
  sort = page==='tracker' ? 'followup' : state.funnel?.configured ? 'ai' : 'match';
  const clock=$('#local-date');
  const clockFormat=new Intl.DateTimeFormat('zh-CN',{timeZone:state.zone,month:'long',day:'numeric',weekday:'short',
    hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
  const tick=()=>{const now=new Date();clock.textContent=clockFormat.format(now);clock.dateTime=now.toISOString();};
  tick();
  const clockTimer=setInterval(tick,1000);
  addEventListener('pagehide',()=>clearInterval(clockTimer),{once:true});
  render();
  connectRanking();
  desktop?.onClip(openClipReview);
  desktop?.onNotice((message) => notify(message, true));
  desktop.onAccounts(event => {
    if (page === 'sources') void refreshSources();
    if (event?.confirmed || event?.state==='已检测到登录凭据' || event?.state==='本次登录已确认') {
      notify((state.sourceNames?.[event.id] || '原站') + '登录已确认。继续找岗位，再提取并保存。');
    }
  });
  desktop.onTaskAttention(event => notify(event.name + ' 等待原站验证。完成后点「继续」，五分钟后将保存进度。'));
  desktop.onTasks(() => {
    if (page === 'sources') void refreshSources();
    if (page === 'tasks') void refreshTasks();
    void api('collection').then(result => { state.collection = result; updateCollection(); }).catch(() => {});
  });
  desktop.onJobs(() => { if ($('#job-results')) void loadJobs(); if (page==='sources') void refreshSources(); });
  watchSync();
  watchCollection();
  setInterval(async () => {
    if (document.hidden || busy || syncTimer !== null || dialog.open || page === 'jobs' && editorMode || page === 'sources' && main.contains(document.activeElement)) return;
    try {
      const latest = await api('state');
      const upgraded = !hasCandidateWorkflow() && Array.isArray(latest.employers);
      const changed = upgraded || state.lastSync?.completedAt !== latest.lastSync?.completedAt || state.refreshing !== latest.refreshing ||
        state.collection?.last?.finishedAt !== latest.collection?.last?.finishedAt;
      state = latest;
      watchSync();
      watchCollection();
      if (upgraded && page === 'jobs' && view === 'matched') view = matchView();
      if (changed && page === 'jobs' && searchOutcome && latest.lastSync) searchOutcome = { result: latest.lastSync };
      if (changed && !['tasks','models'].includes(page)) render();
      else if (page === 'tracker') void loadJobs();
    } catch { /* The next poll can recover after a local restart. */ }
  }, 15000);
} catch (error) {
  main.textContent = '无法打开工作台。' + error.message;
}

