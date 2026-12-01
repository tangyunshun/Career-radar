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
  check: '<path d="m5 12 4 4L19 6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10h.01"/>',
  filter: '<path d="M4 6h16M7 12h10m-7 6h4"/>',
  bookmark: '<path d="M6 4h12v17l-6-4-6 4z"/>',
  pin: '<path d="M9 4h6l-1 5 3 3v2H7v-2l3-3-1-5m2 10v6"/>',
  up: '<path d="m6 15 6-6 6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3m-7 3v7m4-7v7m4-7v7M6 7l1 13h10l1-13"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  mapPin: '<path d="M12 21s-6-5.2-6-10a6 6 0 1 1 12 0c0 4.8-6 10-6 10z"/><circle cx="12" cy="11" r="2.2"/>',
  graduation: '<path d="m2 9 10-5 10 5-10 5-10-5z"/><path d="M6 11.5V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-4.5"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
};
const icon = (name) => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icons[name] + '</svg>';
const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const $ = (query, parent = document) => parent.querySelector(query);
const main = $('#main');
const dialog = $('#dialog');
const dialogBody = $('#dialog-content');
const pages = { jobs: '岗位匹配', tracker: '投递跟进', sources: '来源与账号', tasks: '定时任务', models: 'AI 模型' };
const stages = { inbox: '待查看', opened: '已打开入口', saved: '已收藏', contacted: '已联系', applied: '已投递', interview: '面试中', done: '已结束', hidden: '已隐藏' };
const types = { '': '不限', fulltime: '全职', parttime: '兼职', intern: '实习', contract: '合同制', temporary: '临时' };
const workModes = { remote: '远程', onsite: '到岗', hybrid: '混合办公' };
const views = { all: '全部机会', fresh: '今日发现', collected: '平台同步', domestic: '国内招聘网站', automatic: '自动同步的候选岗位', candidates: '匹配及相关岗位', matched: '较匹配岗位', tracked: '跟进列表', due: '待跟进', hidden: '已隐藏' };
views['collected-all'] = '全部已导入岗位';
const degreeOptions = { '': '请选择', secondary: '高中／职高', associate: '大专／专科', bachelor: '本科／学士', master: '硕士', doctorate: '博士' };
const profileReady = (profile) => Boolean(profile?.titles?.length || profile?.cities?.length || profile?.regions?.length ||
  Number(profile?.minSalary) || Number(profile?.maxSalary) || profile?.maxDegree || profile?.type || profile?.remote === 'only' ||
  profile?.matchBasis !== 'manual' && (profile?.skills?.length || profile?.education || profile?.workHistory?.some((item) => item?.title)));
const hasResume = (profile) => Boolean(profile?.personName || profile?.currentRole || profile?.skills?.length ||
  profile?.education || profile?.years != null || profile?.workHistory?.length || profile?.resumeSource);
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
let jobTab = 'jobs', skipRenderDraftCapture = false, pageSize = 10;
let selectedResume = null, resumeRequest = 0, pdfPreview = null;
let savedResume = null, resumeReplacement = false;
let resumeReading = false, resumeFeedback = null;
let resumeLibrary = [], activeResumeId = null, pendingResumeIds = null, uploadBatch = null;
let resumeLibraryQuery = '', resumeLibraryFilter = 'all', resumeLibraryPage = 1, resumeLibraryPageSize = 10;
let pendingTaskProfileId = null, pendingTaskProfileIds = null, afterProfileSaved = null;
let resumeSelectionInitialized = false;
let focusProfileOnJobs = false;
let pendingTrackerFocus = null;
const editorDrafts = { resume: null, manual: null };
const dirtyProfileModes = new Set();
const confirmedProfileSubmissions = new WeakSet();
let syncTimer = null;
let websiteResults = null, websitePending = false, websiteSearchVersion = 0;
let portalSearchDraft = null, batchImportState = null, adapterImportState = null;
let rankingStream, rankingRun, clipReview, dialogToastTimer, lastToastAt = 0, modelTestState = {};
const desktop = window.careerDesktop;
let collectionTimer;
let salaryFilter = '', minimumScore = '', jobFiltersOpen = false;
let boardSetupDismissed = false;
const baseBoardPreferences = { view: 'auto', sort: 'auto', density: 'comfortable', aiExpanded: false, setupDismissed: false, filtersOpen: false };
let boardPreferences = { ...baseBoardPreferences };
const jobCardSnapshots = new WeakMap();
const defaultBoardPreferences = () => ({ ...baseBoardPreferences });
for (const element of document.querySelectorAll('[data-icon]')) element.innerHTML = icon(element.dataset.icon);

async function api(path, method = 'GET', body) {
  try {
    return await desktop.request(path, body instanceof Blob ? await body.arrayBuffer() : body ?? (method === 'POST' ? {} : undefined));
  } catch (error) {
    throw new Error(String(error?.message ?? error).replace(/^Error invoking remote method '[^']+':\s*(?:Error:\s*)?/, ''));
  }
}
async function saveBoardPreferences(patch = {}) {
  boardPreferences = { ...boardPreferences, ...patch };
  try { await api('preferences:save', 'POST', boardPreferences); }
  catch (error) { notify('页面偏好保存失败。' + error.message, true); }
}
function applyBoardPreferences(saved = {}) {
  boardPreferences = { ...defaultBoardPreferences(), ...saved };
  boardSetupDismissed = boardPreferences.setupDismissed === true;
  jobFiltersOpen = boardPreferences.filtersOpen === true;
  if (page === 'jobs') {
    view = boardPreferences.view !== 'auto' && Object.hasOwn(views, boardPreferences.view) ? boardPreferences.view : matchView();
    sort = boardPreferences.sort !== 'auto' && ['match', 'recent', 'ai'].includes(boardPreferences.sort) ?
      boardPreferences.sort : state.funnel?.configured ? 'ai' : 'match';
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
  if (inDialog) {
    clearTimeout(dialogToastTimer);
    dialogToastTimer = setTimeout(() => { banner.hidden = true; }, error ? 10000 : 5000);
  } else {
    lastToastAt = Date.now();
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { banner.hidden = true; }, error ? 8500 : 4200);
  }
}
async function withButton(button, action) {
  if (button?.disabled) return;
  if (button) button.disabled = true;
  try { await action(); }
  catch (error) { notify(error.message, true); }
  finally { if (button) button.disabled = false; }
}
function confirmJobAction(title, message, confirmLabel, proceed, danger = false) {
  currentDialogJob = null;
  showDialog(title, `<p>${message}</p><div class="actions spaced">${btn('取消', 'cancel-job-action', '', 'secondary', 'autofocus')}
    ${btn(confirmLabel, 'confirm-job-action', danger ? 'trash' : 'chevron', danger ? 'danger' : 'primary')}</div>`);
  $('[data-action="cancel-job-action"]', dialog).onclick = () => dialog.close();
  const confirm = $('[data-action="confirm-job-action"]', dialog);
  confirm.onclick = () => void withButton(confirm, async () => {
    dialog.close();
    await proceed();
  });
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
  $('.job-detail-scroll', dialog)?.remove();
  if (layout === 'job') {
    heading.title = title;
    $('#close-dialog').insertAdjacentHTML('beforebegin', `<div class="job-detail-scroll">${btn('顶部', 'detail-top', 'up', 'text')}${btn('底部', 'detail-bottom', 'down', 'text')}</div><div class="job-detail-score">${jobScore}</div>`);
  } else heading.removeAttribute('title');
  dialog.classList.toggle('job-sheet', layout === 'job');
  dialog.classList.toggle('document-preview', layout === 'document');
  dialog.classList.toggle('batch', layout === 'batch');
  dialog.classList.toggle('adapter-dialog', layout === 'adapter');
  dialogBody.innerHTML = html;
  const banner = $('#dialog-toast');
  const outerToast = $('#toast');
  const carryToast = !dialog.open && outerToast && !outerToast.hidden && Date.now() - lastToastAt < 800
    ? { text: outerToast.textContent, error: outerToast.classList.contains('error') } : null;
  if (outerToast && !outerToast.hidden) {
    clearTimeout(toastTimer);
    outerToast.hidden = true;
  }
  if (banner) { clearTimeout(dialogToastTimer); banner.hidden = true; }
  if (!dialog.open) dialog.showModal();
  if (carryToast) notify(carryToast.text, carryToast.error);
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
  jobs: [['collected', '通过初筛', 'eligible'], ['collected-all', '全部导入', 'acquired'], ['fresh', '今日发现', 'fresh']],
  tracker: [['tracked', '全部跟进', 'tracked'], ['due', '待跟进', 'due'], ['hidden', '已隐藏', 'hidden']],
};

function refreshViewNavigation() {
  for (const button of main.querySelectorAll('[data-view-total]')) {
    button.setAttribute('aria-pressed', String(button.dataset.view === view));
    $('[data-view-count]', button).textContent = totals[button.dataset.viewTotal] ?? 0;
  }
}

const salaryFilterLabels = { fit: '符合期望薪资', known: '已披露薪资', unknown: '薪资待确认' };

function boardOverview() {
  const profile = pendingProfile ?? boardIntent();
  const complete = 6 - profileMissing(profile).length;
  const percent = Math.round(complete * 100 / 6);
  const ready = profileReady(boardIntent());
  const linked = resumeLibrary.filter((item) => linkedResumeIds().includes(item.id));
  const average = linked.length ? Math.round(linked.reduce((sum, item) => sum + resumeCompletion(item).percent, 0) / linked.length) : 0;
  const hasResumeContent = resumeLibrary.length > 0;
  const showProgress = hasResumeContent && (ready || linked.length > 0);
  const displayPercent = linked.length && !profileHasEdits() ? average : percent;
  const aiConfigured = Boolean(state.funnel?.configured);
  const aiCount = Object.keys(rankingRun?.items ?? {}).length;
  const aiStatus = !aiConfigured ? '条件初筛就绪' : rankingRun?.status === 'running' ? 'AI 正在逐条评估' :
    aiCount ? 'AI 评分已补充' : 'AI 精排待启动';
  return `<article class="board-stat board-stat-resume">
      <div class="board-stat-top"><span>${icon('target')}</span><small>求职简历</small></div>
      <strong>${showProgress ? displayPercent + '%' : '待设置'}</strong>
      <p>${linked.length ? `已选 ${linked.length} 份简历 · 完成度 ${average}%` : showProgress ? '核心资料已就绪' : '上传或在线填写简历'}</p>
    </article>
    <article class="board-stat board-stat-jobs">
      <div class="board-stat-top"><span>${icon('grid')}</span><small>当前可看</small></div>
      <strong>${totals.eligible ?? totals.all ?? 0} 条</strong>
      <p>较匹配 ${totals.matched ?? 0} 条 · 今日新增 ${totals.fresh ?? 0} 条</p>
    </article>
    <article class="board-stat board-stat-match">
      <div class="board-stat-top"><span>${icon('spark')}</span><small>匹配判断</small></div>
      <strong>${aiConfigured ? 'AI + 本地' : '条件匹配'}</strong>
      <p>${aiStatus} · 点击分数看依据</p>
    </article>`;
}

function refreshBoardOverview() {
  const area = $('#board-overview');
  if (area) area.innerHTML = boardOverview();
  const context = $('#board-context');
  if (context) context.textContent = boardContext();
}

const hasSystemResume = () => resumeLibrary.length > 0 || Boolean(state?.profile?.resumeSource);

function boardIntent() {
  if (!hasSystemResume()) return blankProfile();
  const record = activeResumeRecord();
  const parsed = record?.parsed;
  const terms = [...(parsed?.titles ?? []), ...(parsed?.cities ?? []), ...(parsed?.regions ?? [])].filter(Boolean);
  return terms.length ? parsed : state.profile;
}
function boardContext() {
  const label = views[view] || '岗位';
  const profile = boardIntent();
  const criteria = [...(profile.titles ?? []), ...(profile.cities ?? []), ...(profile.regions ?? [])].filter(Boolean);
  const sourceName = source ? (state.sourceNames[source] || state.sources.find((item) => item.id === source)?.name ||
    state.portals.find((item) => item.id === source)?.name || '所选来源') : '';
  const terms = [query ? '关键词“' + query + '”' : '', sourceName ? '来源“' + sourceName + '”' : '',
  stage ? '状态“' + stages[stage] + '”' : '', minimumScore ? minimumScore + ' 分以上' : '',
  salaryFilter ? salaryFilterLabels[salaryFilter] : ''].filter(Boolean);
  if (terms.length) return '范围：' + label + ' · 筛选：' + terms.join('、');
  if (criteria.length) return '范围：' + label + ' · 匹配意向：' + criteria.join('、');
  return '范围：' + label + ' · 设置求职意向后自动计算匹配度';
}

function activeFilterItems() {
  const sourceName = source ? (state.sourceNames[source] || state.sources.find((item) => item.id === source)?.name ||
    state.portals.find((item) => item.id === source)?.name || '所选来源') : '';
  return [
    query && ['关键词', query, 'query'],
    source && ['来源', sourceName, 'source'],
    stage && ['跟进', stages[stage], 'stage'],
    salaryFilter && ['薪资', salaryFilterLabels[salaryFilter], 'salary'],
    minimumScore && ['匹配分', minimumScore + ' 分以上', 'minimum'],
  ].filter(Boolean);
}

function renderActiveFilters() {
  const area = $('#active-filters');
  if (!area) return;
  const items = activeFilterItems();
  area.innerHTML = items.length ? '<span class="active-filter-label">已选条件</span>' + items.map(([label, value, key]) =>
    `<button type="button" class="active-filter" data-action="remove-filter" data-filter="${escape(key)}" aria-label="移除${escape(label)}筛选">${escape(label)}：${escape(value)} ${icon('close')}</button>`).join('') : '';
}

function showBoardNext(text) {
  const area = $('#board-next');
  if (!area) return;
  area.innerHTML = '<span>' + escape(text) + '</span>' + btn('去投递跟进', 'go-tracker', 'flag', 'secondary');
  area.hidden = false;
}

function quickFilterButtons() {
  const items = [
    ['high-match', '高匹配', minimumScore === '75'],
    ['salary-fit', '薪资合适', salaryFilter === 'fit'],
    ['known-salary', '薪资已公开', salaryFilter === 'known'],
    ['recent', '最近发现', sort === 'recent'],
  ];
  return items.map(([key, label, active]) => btn(label, 'quick-filter', '', 'secondary quick-filter',
    `data-filter="${key}" aria-pressed="${active}"`)).join('');
}

function trackerOverview() {
  const trackedCount = totals.tracked ?? 0;
  const dueCount = totals.due ?? 0;
  const progressingCount = totals.progressing ?? 0;
  const interviewCount = totals.interviewing ?? 0;
  const savedCount = totals.saved ?? 0;
  return `<article class="board-stat tracker-stat">
      <div class="board-stat-top"><span>${icon('flag')}</span><small>跟进池总览</small></div>
      <strong>${trackedCount} 条</strong>
      <p>已收藏待投 ${savedCount} 条 · 归档隐藏 ${totals.hidden ?? 0} 条</p>
    </article>
    <article class="board-stat board-stat-jobs tracker-stat">
      <div class="board-stat-top"><span>${icon('briefcase')}</span><small>推进中流程</small></div>
      <strong>${progressingCount} 条</strong>
      <p>面试阶段 ${interviewCount} 条 · 其余为已投递或沟通中</p>
    </article>
    <article class="board-stat board-stat-match tracker-stat${dueCount ? ' is-due-alert' : ''}">
      <div class="board-stat-top"><span>${icon('clock')}</span><small>跟进提醒</small></div>
      <strong>${dueCount ? dueCount + ' 条到期' : '暂无到期'}</strong>
      <p>${dueCount ? '建议优先切到「待跟进」逐条推进结果' : '在岗位详情设置下次跟进日后自动提醒'}</p>
    </article>`;
}

function refreshTrackerOverview() {
  const area = $('#tracker-overview');
  if (area) area.innerHTML = trackerOverview();
  for (const pill of document.querySelectorAll('[data-action="tracker-stage"]')) {
    pill.setAttribute('aria-pressed', String(stage === pill.dataset.stage));
  }
}

function trackerStageButtons() {
  const items = [
    ['', '全部阶段'],
    ['interview', '面试中'],
    ['applied', '已投递'],
    ['contacted', '已联系'],
    ['saved', '已收藏'],
    ['done', '已结束'],
  ];
  return items.map(([key, label]) => btn(label, 'tracker-stage', '', 'secondary quick-filter',
    `data-stage="${key}" aria-pressed="${stage === key}"`)).join('');
}

function refreshQuickFilters() {
  const active = {
    'high-match': minimumScore === '75',
    'salary-fit': salaryFilter === 'fit',
    'known-salary': salaryFilter === 'known',
    recent: sort === 'recent',
  };
  for (const button of document.querySelectorAll('[data-action="quick-filter"]')) {
    button.setAttribute('aria-pressed', String(Boolean(active[button.dataset.filter])));
  }
}

function syncJobFilterControls() {
  const values = { 'job-search': query, 'job-source': source, 'job-stage': stage, 'job-salary': salaryFilter, 'job-minimum': minimumScore, 'job-sort': sort };
  for (const [id, value] of Object.entries(values)) {
    const control = document.getElementById(id);
    if (control) control.value = value;
  }
}

function renderJobPage() {
  const tracking = page === 'tracker';
  syncResumeLibrary();
  ensureActiveResumeSelection();
  const profileForm = $('#profile-form');
  if (!tracking && !skipRenderDraftCapture && profileForm && dirtyProfileModes.has(editorMode)) {
    editorDrafts[editorMode] = pendingProfile = readProfile(profileForm);
  }
  const sourceNames = { ...Object.fromEntries([...state.sources, ...state.portals].map((item) => [item.id, item.name])), ...state.sourceNames, manual: '其他手动录入' };
  const viewNav = listViews[page].map(([id, label, key]) => btn(label + ' <span data-view-count>' + (totals[key] ?? 0) + '</span>', 'set-view', '', 'text',
    'data-view="' + id + '" data-view-total="' + key + '" aria-pressed="' + (id === view) + '"')).join('');
  const mainFilters = `<div class="toolbar results-filter-main">
      ${field('搜索', input('job-search', query, 'id="job-search" type="search" placeholder="岗位、公司或城市"'))}
      ${tracking ? field('跟进状态', dropdown('stage', { '': '全部状态', ...stages }, stage, 'id="job-stage"')) :
      field('岗位来源', dropdown('source', { '': '所有来源', ...sourceNames }, source, 'id="job-source"'))}
      ${field('排序', dropdown('sort', tracking ? { followup: '按跟进日期', recent: '按发现时间' } :
        { match: '按条件匹配', recent: '按发现时间', ...(state.funnel?.configured ? { ai: '按综合匹配分' } : {}) }, sort, 'id="job-sort"'))}
      ${tracking ? '' : btn('更多筛选 <span class="filter-selected-count" hidden></span>', 'toggle-job-filters', 'chevron', 'secondary filter-toggle',
          `aria-controls="job-extra-filters" aria-expanded="${jobFiltersOpen}"`)}
    </div>`;
  const extraFilters = tracking ? '' : `<div class="toolbar filter-disclosure" id="job-extra-filters" ${jobFiltersOpen ? '' : 'hidden'}>
      ${field('跟进状态', dropdown('stage', { '': '全部状态', ...stages }, stage, 'id="job-stage"'))}
      ${field('薪资', dropdown('salary', { '': '所有薪资', ...salaryFilterLabels }, salaryFilter, 'id="job-salary"'))}
      ${field('匹配分', dropdown('minimum', { '': '所有匹配分', 60: '60 分及以上', 75: '75 分及以上', 90: '90 分及以上' }, minimumScore, 'id="job-minimum"'))}
    </div>`;
  const listArea = '<div id="job-results" class="job-results" aria-live="polite"><p class="muted">正在读取职位…</p></div>';

  if (tracking) {
    main.innerHTML = header('投递跟进', '追踪收藏、投递、面试进展与到期提醒。', btn('返回岗位看板', 'go-board', 'grid', 'text') +
      btn('导出 Excel', 'export-xlsx', 'download', 'secondary') +
      (state.collection ? btn('批量导入', 'batch-import', 'upload', 'secondary') : '') + btn('录入岗位', 'manual', 'plus', 'primary'), false) +
      `<div id="tracker-overview" class="board-overview tracker-overview spaced">${trackerOverview()}</div>
      <div class="results-layout spaced">
        <section class="panel pad results-panel" id="match-results" tabindex="-1">
          <div class="section-top tracker-panel-top">
            <div class="view-navigation" role="group" aria-label="跟进范围">${viewNav}</div>
            <div class="results-pagination"><p id="count" aria-live="polite"></p></div>
          </div>
          <div class="results-filters" role="group" aria-label="筛选职位">${mainFilters}</div>
          <div class="quick-filters tracker-stage-filters" role="group" aria-label="按阶段快速筛选">${trackerStageButtons()}</div>
          <div id="active-filters" class="active-filters"></div>
          <div class="results-status">${btn('清除筛选', 'clear-filters', '', 'text', 'id="clear-filters" hidden')}</div>
          <div id="tracker-columns" class="tracker-row tracker-columns" aria-hidden="true" hidden><span>岗位 / 公司 / 备注</span><span>当前阶段</span><span>下次跟进</span><span>操作</span></div>
          ${listArea}
        </section>
      </div>`;
  } else {
    const sourceEntry = desktop ? btn('打开招聘网站', 'desktop-browse', 'external', 'text') :
      '<a class="button text" href="#sources">打开招聘网站</a>';
    const tabs = `<div class="method-tabs setup-tabs" role="tablist" aria-label="工作台模式">
      ${btn('上传简历', 'resume-profile', 'upload', 'text', `role="tab" aria-pressed="${jobTab === 'upload'}" aria-controls="setup-workspace"`)}
      ${btn('手动填写', 'manual-profile', 'target', 'text', `role="tab" aria-pressed="${jobTab === 'manual'}" aria-controls="setup-workspace"`)}
      ${btn('浏览岗位', 'skip-setup', 'grid', 'text', `role="tab" aria-pressed="${jobTab === 'jobs'}" aria-controls="match-results"`)}
    </div>`;
    main.innerHTML = header('岗位匹配', '解析与管理在线简历，精准筛选值得投递的岗位。', sourceEntry + btn('录入岗位', 'manual', 'plus', 'primary'), false) +
      `<div id="board-overview" class="board-overview spaced">${boardOverview()}</div>
      ${tabs}
      <div id="setup-workspace" class="setup-workspace spaced" role="tabpanel" ${jobTab === 'jobs' ? 'hidden' : ''}>${renderMatchStart()}</div>
      <section class="panel pad results-panel" id="match-results" tabindex="-1" role="tabpanel" ${jobTab === 'jobs' ? '' : 'hidden'}>
          <div class="section-top"><div><h2>岗位看板</h2><p id="board-context">${boardContext()}</p></div>
            <div class="actions">${!state.websiteSearch?.domestic && profileReady(state.profile) && state.sources.some((item) => item.enabled) ? syncButton() : ''}</div></div>
          ${updateNotice()}
          <div class="board-status-strip">
            <div id="collection-status" class="board-source-status">${state.collection ? collectionStatus() : ''}</div>
            <div id="ranking-toolbar" class="board-ranking-status">${rankingToolbar()}</div>
          </div>
          <div id="match-status">${searching ? searchingMessage : searchSummary()}</div>
          <div id="result-coverage"></div>
          <div class="view-navigation" role="group" aria-label="岗位范围">${viewNav}</div>
          <div class="results-filters" role="group" aria-label="筛选职位">${mainFilters}</div>
          <div class="quick-filters" role="group" aria-label="常用筛选">${quickFilterButtons()}</div>
          <div id="active-filters" class="active-filters"></div>
          ${extraFilters}
          <div class="results-status">${btn('清除筛选', 'clear-filters', '', 'text', 'id="clear-filters" hidden')}
            <div class="results-pagination"><p id="count" aria-live="polite"></p>
              <nav class="pagination" data-job-pagination="top" aria-label="上方岗位分页" tabindex="-1" hidden></nav></div></div>
          <div id="board-next" class="board-next" role="status" hidden></div>
          ${listArea}
        </section>`;
  }
  if (!tracking) renderMatchEditor();
  void loadJobs();
}

function defaultPortalSearchTerms() {
  if (!hasSystemResume()) return { keyword: '', city: '' };
  const intent = boardIntent();
  return {
    keyword: String(intent?.titles?.[0] ?? '').trim(),
    city: String(intent?.cities?.[0] ?? intent?.regions?.[0] ?? '').trim(),
  };
}

function currentPortalSearchTerms() {
  return portalSearchDraft ?? defaultPortalSearchTerms();
}

function portalPublicSearchUrl(domain, keyword, city) {
  const cleanDomain = String(domain || '').trim();
  const terms = [city && `"${city}"`, keyword && `"${keyword}"`].filter(Boolean).join(' ');
  const q = cleanDomain ? `site:${cleanDomain}${terms ? ' ' + terms : ''}` : terms;
  return 'https://cn.bing.com/search?' + new URLSearchParams({ q });
}

function portalLauncherHintMarkup(keyword, city) {
  if (keyword || city) {
    const label = [keyword || '不限岗位', city || '不限城市'].join(' · ');
    return `当前跨站检索词：<strong>${escape(label)}</strong> · 点击「内置窗口搜岗」可保留登录态直达原站搜索结果，点开具体职位后点击窗口顶部「提取当前页岗位」即可入库。`;
  }
  if (!hasSystemResume()) {
    return '当前系统暂无简历意向，可在上方直接输入岗位与城市跨站直达搜索，或<a href="#jobs">前往岗位匹配上传简历</a>自动带入求职意向。';
  }
  return '输入目标岗位或城市，一键在内置采集窗口打开各招聘网站搜索页。';
}

function updatePortalLauncherDom() {
  const root = $('#website-results');
  if (!root) return;
  const keyword = $('[data-portal-input="keyword"]', root)?.value.trim() ?? '';
  const city = $('[data-portal-input="city"]', root)?.value.trim() ?? '';
  const hint = $('[data-portal-hint]', root);
  if (hint) hint.innerHTML = portalLauncherHintMarkup(keyword, city);
  for (const link of root.querySelectorAll('[data-portal-bing]')) {
    link.href = portalPublicSearchUrl(link.dataset.portalBing, keyword, city);
  }
  const clearBtn = $('[data-action="portal-clear-terms"]', root);
  if (clearBtn) clearBtn.hidden = !keyword && !city;
  const defaults = defaultPortalSearchTerms();
  const syncBtn = $('[data-action="portal-sync-intent"]', root);
  if (syncBtn) syncBtn.hidden = !(hasSystemResume() && (defaults.keyword || defaults.city) && (defaults.keyword !== keyword || defaults.city !== city));
}

function renderWebsiteResults() {
  const settings = state.websiteSearch;
  if (!settings) return '';
  const { keyword, city } = currentPortalSearchTerms();
  const defaults = defaultPortalSearchTerms();
  const showSync = hasSystemResume() && (defaults.keyword || defaults.city) && (defaults.keyword !== keyword || defaults.city !== city);
  const portalsList = (state.portals ?? []).filter((item) => item?.id && item?.url);
  const results = new Map((websiteResults?.items ?? []).map((item) => [item.id, item]));
  const clueSection = settings.configured && settings.queries.length ? `<div class="portal-clue-results">
    ${websiteResults?.error ? '<p class="notice warning" role="status">' + escape(websiteResults.error) + '</p>' : ''}
    ${websiteResults?.items ? settings.queries.map((item) => {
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
  }).join('') : ''}</div>` : '';
  return `<div class="portal-launcher">
    <div class="portal-launcher-bar">
      <label class="field"><span>岗位关键词</span><input type="search" data-portal-input="keyword" value="${escape(keyword)}" maxlength="80" placeholder="例如 产品经理、前端开发"></label>
      <label class="field"><span>目标城市</span><input type="search" data-portal-input="city" value="${escape(city)}" maxlength="40" placeholder="例如 西安、上海"></label>
      <div class="actions portal-launcher-tools">
        ${btn('带入简历意向', 'portal-sync-intent', 'target', 'secondary', showSync ? '' : 'hidden')}
        ${btn('清空条件', 'portal-clear-terms', '', 'text', keyword || city ? '' : 'hidden')}
        ${settings.configured && settings.queries.length ? btn(websitePending ? '正在搜索网站…' : '查找招聘网站线索', 'search-websites', 'refresh', 'secondary', websitePending ? 'disabled' : '') : ''}
      </div>
    </div>
    <p class="form-note portal-launcher-hint" data-portal-hint>${portalLauncherHintMarkup(keyword, city)}</p>
    ${portalsList.length ? `<div class="portal-launcher-grid">${portalsList.map((item) => {
    let domain = item.domain || '';
    if (!domain) { try { domain = new URL(item.url).hostname.replace(/^www\./i, ''); } catch { domain = ''; } }
    return `<article class="portal-launch-card" data-portal-card="${escape(item.id)}">
        <div class="portal-launch-head"><span class="source-mark">${icon('layers')}</span>
          <div class="portal-launch-meta"><strong>${escape(item.name)}</strong><small>${escape(domain || '招聘渠道')}</small></div>
        </div>
        <div class="actions portal-launch-actions">
          ${btn('内置窗口搜岗', 'portal-direct-search', 'search', 'primary', `data-id="${escape(item.id)}"`)}
          <a class="button text" data-portal-bing="${escape(domain)}" href="${escape(portalPublicSearchUrl(domain, keyword, city))}" target="_blank" rel="noopener noreferrer">公开检索${icon('external')}</a>
        </div>
      </article>`;
  }).join('')}</div>` : '<p class="muted">暂无可用的招聘网站渠道。</p>'}
    ${clueSection}
  </div>`;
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

function jobDataIssues(job, detail = false) {
  const issues = [];
  if (typeof job.preview === 'string' ? !job.preview : !job.description) issues.push('岗位描述缺失');
  if (job.batchImport && !job.reference) issues.push('原站内容待核对');
  if (job.stale) issues.push('待重新核验');
  if (!job.active) issues.push(job.closedAt ? '来源已确认关闭' : '岗位暂不可用');
  if (job.match?.related) issues.push('求职条件待核对');
  if (detail) {
    if (!job.company) issues.push('公司待确认');
    if (!job.location) issues.push('地点待确认');
    if (!job.salary?.label && !job.match?.salary) issues.push('薪资待确认');
    const checked = job.lastVerified || job.firstSeen;
    if (checked && Date.now() - Date.parse(checked) > 7 * 24 * 60 * 60 * 1000) issues.push('超过 7 天未核验');
  }
  return [...new Set(issues)];
}

function jobEvidenceLine(job, item) {
  const source = job.sourceName || job.acquisition?.name || '来源未注明';
  const checked = job.lastVerified ? '来源核验 ' + formatDate(job.lastVerified) : '来源记录 ' + formatDate(job.firstSeen);
  const evaluated = item?.status === 'done' && item.evaluatedAt ? 'AI 评估 ' + formatDate(item.evaluatedAt) : '';
  const duplicate = job.links?.length > 1 ? job.links.length + ' 个入口已合并' : '';
  return [source, checked, evaluated, duplicate].filter(Boolean).join(' · ');
}

function jobMatchConclusion(job, item) {
  const score = item?.status === 'done' ? item.score ?? job.match?.score : job.match?.score;
  if (!Number.isFinite(score)) return ['浏览岗位要求', 'neutral'];
  if (score >= 85) return ['建议优先看', ''];
  if (score >= 70) return ['值得对比', ''];
  if (score >= 55) return ['看清楚再决定', 'warning'];
  return ['条件差异较大', 'warning'];
}

function jobCard(job) {
  const item = rankingRun?.items[job.id];
  const company = escape(job.company || '公司待补充');
  const title = escape(job.title || '岗位名称待补充');
  const headline = job.company ? company + ' · ' + title : title;
  const hasSalary = Boolean(job.match?.salary || job.salary?.label);
  const salary = hasSalary ? escape(jobSalaryText(job)) : '';
  const sourceName = job.sourceName || job.acquisition?.name || '来源未注明';
  const channel = job.batchImport ? '批量导入' : job.browserCapture ? '浏览器导入' : job.manual ? '手动录入' :
    job.acquisition?.name !== sourceName ? job.acquisition?.name : '';
  const [conclusion, conclusionStyle] = jobMatchConclusion(job, item);
  const issues = jobDataIssues(job);
  const requirements = job.match.requirements || {};
  const facts = [job.location, requirements.experience, jobEducation(requirements)].filter(Boolean).map(escape).join(' · ');
  const badgeGroup = (label, tags) => tags ? `<div class="job-tag-group"><span class="job-tag-label">${label}</span><div class="chips job-tag-items">${tags}</div></div>` : '';
  const highlights = [tag(conclusion, conclusionStyle, '按当前求职意向和已核验资料计算'),
  salary ? tag(job.match?.salary ? '薪资合适' : '薪资已公开', 'neutral') : tag('薪资待确认', 'warning'),
  workModes[job.workMode] ? tag(workModes[job.workMode], 'neutral') : '',
  job.reference ? tag('公开页已核对', 'neutral') : '',
  job.postedAt && Date.now() - Date.parse(job.postedAt) < 7 * 86400000 ? tag('近期发布', 'neutral') : ''].join('');
  const sources = [tag(sourceName, 'neutral', sourceName), channel ? tag(channel, 'neutral', channel) : '',
  job.links?.length > 1 ? tag(job.links.length + ' 个入口已合并', 'neutral') : ''].join('');
  const followup = job.status !== 'inbox' && stages[job.status] ? tag(stages[job.status], 'neutral') : '';
  const reminders = issues.slice(0, 2).map((issue) => tag(issue, 'warning')).join('');
  const when = job.nextFollowUp ? '下次跟进 ' + job.nextFollowUp : '';
  const canApply = job.active && job.applyUrl;
  const canContact = job.active && job.contactUrl && job.contactUrl !== job.applyUrl;
  const favorited = job.status !== 'inbox';
  const applied = ['applied', 'interview', 'done'].includes(job.status);
  const attrs = 'data-id="' + escape(job.id) + '"';
  return `<article class="job" data-job-id="${escape(job.id)}">
    <header class="job-heading"><div class="job-heading-main"><button class="job-title" type="button" data-action="detail" ${attrs} title="${headline}"><span class="job-title-label">${headline}</span></button>
      ${salary ? `<span class="job-salary">${salary}</span>` : ''}</div>
      <div class="job-card-score">${jobMatchBadge(item, job.match.score, job.match)}</div></header>
    <div class="job-summary"><div class="metadata">${facts ? `<span class="job-location job-facts" title="${facts}">${facts}</span>` : ''}</div></div>
    <div class="chips job-tags">${badgeGroup('判断', highlights)}${badgeGroup('来源', sources)}${badgeGroup('跟进', followup)}${badgeGroup('提醒', reminders)}</div>
    <div class="rank-result job-ai-summary">${rankingCard(job.id, job.match)}</div>
    <div class="job-foot"><span class="job-when">${escape(jobEvidenceLine(job, item))}${when ? ' · ' + escape(when) : ''}</span>
      <div class="actions">
        ${canApply ? anchor('去投递', job.applyUrl, 'primary', `data-open="apply" ${attrs} data-confirm="投递"`) :
      anchor('查看原站', job.url, 'primary', `data-open="view" ${attrs} data-confirm="查看原站"`)}
        ${canContact ? anchor('原站沟通', job.contactUrl, 'text', `data-open="contact" ${attrs} data-confirm="联系"`) : ''}
        ${favorited ? '' : btn('收藏', 'save-job', '', 'text', attrs)}
        ${applied ? '' : btn('标记已投递', 'mark-applied', '', 'text', attrs)}
        ${btn('删除岗位', 'delete-job', '', 'text resume-remove', attrs)}
      </div></div>
  </article>`;
}

function trackingRow(job) {
  const attrs = 'data-id="' + escape(job.id) + '"';
  const status = job.hidden ? '已隐藏' : stages[job.status] || '待跟进';
  const stageStyle = job.hidden || job.status === 'done' ? 'neutral' : job.status === 'interview' ? 'success' : ['applied', 'contacted'].includes(job.status) ? 'info' : '';
  const due = job.nextFollowUp && !job.hidden && job.status !== 'done' && job.nextFollowUp <= new Intl.DateTimeFormat('sv-SE', { timeZone: state.zone }).format(new Date());
  const hasSalary = Boolean(job.match?.salary || job.salary?.label);
  const salary = hasSalary ? escape(jobSalaryText(job)) : '';
  const note = String(job.note || '').trim();
  return `<article class="tracker-row${due ? ' is-due' : ''}" data-job-id="${escape(job.id)}">
    <div class="tracker-role">
      <div class="tracker-title-line">
        <button type="button" class="job-title" data-action="detail" ${attrs}>${escape(job.title || '待补充岗位名称')}</button>
        ${salary ? `<span class="tracker-salary">${salary}</span>` : ''}
      </div>
      <p class="metadata">${escape([job.company, job.location].filter(Boolean).join(' · ') || '岗位资料待补充')}</p>
      ${note ? `<p class="tracker-note" title="${escape(note)}">${escape(note)}</p>` : ''}
    </div>
    <div><span class="tracker-cell-label">进度</span>${tag(status, stageStyle)}</div>
    <div class="tracker-date ${due ? 'tracker-due' : ''}"><span class="tracker-cell-label">下次跟进</span>${escape(job.nextFollowUp || '未安排')}${due ? tag('已到期', 'warning') : ''}</div>
    <div class="actions tracker-actions">
      ${btn('更新跟进', 'edit-tracking', '', 'secondary', attrs)}
      ${job.url ? anchor('原站', job.url, 'text', `data-open="view" ${attrs}`) : ''}
    </div></article>`;
}
async function loadJobs() {
  const token = ++resultVersion;
  const params = new URLSearchParams({ q: query, view, source, status: stage, sort, page: pageIndex, limit: pageSize });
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
    refreshBoardOverview();
    refreshTrackerOverview();
    renderActiveFilters();
    refreshQuickFilters();
    const filtered = query || source || stage || (isJobBoard && (salaryFilter || minimumScore));
    $('#clear-filters').hidden = !filtered;
    const extraCount = $('.filter-selected-count');
    if (extraCount) {
      const enabled = [stage, salaryFilter, minimumScore].filter(Boolean).length;
      extraCount.textContent = enabled ? `已选 ${enabled}` : '';
      extraCount.hidden = !enabled;
    }
    const trackerColumns = $('#tracker-columns');
    if (trackerColumns) trackerColumns.hidden = !result.items.length;
    if ($('#ranking-toolbar')) $('#ranking-toolbar').innerHTML = rankingToolbar();
    const countText = `共 ${result.count} 条职位`;
    $('#count').textContent = countText;
    if ($('#result-coverage') && result.coverage) $('#result-coverage').innerHTML = coverageSummary(result.coverage);
    updateDue();
    const isMatching = ['candidates', 'matched', 'automatic', 'domestic', 'collected'].includes(view);
    const noCriteria = page === 'jobs' && isMatching && (!hasSystemResume() || !profileReady(boardIntent()));
    const emptyTitle = filtered ? '没有符合筛选的岗位' : noCriteria ? '先设置求职条件' : page === 'tracker' ?
      (view === 'due' ? '没有到期待跟进的岗位' : view === 'hidden' ? '没有隐藏的岗位' : '还没有跟进记录') : view === 'fresh' ? '今天暂无发现' : '暂无可显示的岗位';
    const emptyText = filtered ? '可以清除筛选再查看。' : noCriteria ? '导入简历或填写岗位、城市、薪资。' : page === 'tracker' ?
      (view === 'due' ? '在岗位详情中设置下次跟进日期，到期后会出现在这里。' : view === 'hidden' ? '隐藏后可以在这里恢复。' : '从岗位看板收藏，或记录你在其他渠道找到的岗位。') :
      view === 'collected' && desktop ? '看板还没有岗位。到「来源与账号」打开招聘网站，找到岗位后从来源卡片提取保存。' :
        view === 'collected' ? '当前没有平台取得且符合条件的岗位。同步状态见上方。' :
          view === 'domestic' ? '当前没有已获取且符合条件的国内岗位。在线查询的状态见「来源与账号」。' :
            isMatching ? (state.lastSync?.failed ? '部分或全部来源同步失败，请在「来源与账号」查看原因。' : '可到「来源与账号」打开招聘网站，或检查当前筛选。') :
              state.lastSync?.failed ? '可在「来源与账号」查看失败原因，或先从招聘原站保存岗位。' :
                state.sources.length ? '你可以刷新已接入的来源，或添加从原站找到的岗位。' : '添加真实企业职位源，或粘贴你在招聘原站找到的岗位链接。';
    const browseAction = '<a class="button secondary" href="#sources">打开招聘网站</a>';
    const emptyAction = filtered ? btn('清除筛选', 'clear-filters', '', 'secondary') : isMatching ? (noCriteria ? btn('设置求职条件', 'jump-methods', '', 'primary') + browseAction : browseAction) :
      page === 'tracker' ? (view === 'tracked' ? btn('去岗位看板挑选', 'go-board', 'grid', 'secondary') + btn('录入岗位', 'manual', 'plus', 'primary') : btn('查看全部跟进', 'set-view', '', 'secondary', 'data-view="tracked"')) : browseAction;
    const sizeControl = `<label class="page-size">每页 <select data-page-size aria-label="每页显示条数">${options({ 5: '5', 10: '10', 15: '15', 20: '20' }, pageSize)}</select> 条</label>`;
    const pageButtons = result.pages > 1 ? `${btn('上一页', 'prev', '', 'secondary', result.page === 1 ? 'disabled' : '')}
      <span>第 ${result.page} / ${result.pages} 页</span>${btn('下一页', 'next', '', 'secondary', result.page === result.pages ? 'disabled' : '')}` : '';
    const pager = sizeControl + pageButtons;
    if (isJobBoard) {
      const topPages = $('[data-job-pagination="top"]');
      const pageKey = `${result.page}/${result.pages}/${pageSize}`;
      if (topPages.dataset.pages !== pageKey) {
        topPages.dataset.pages = pageKey;
        topPages.innerHTML = pager;
        topPages.hidden = false;
      }
      if (result.items.length) {
        renderJobResults(result, `<span class="pagination-count">${countText}</span>${pager}`);
        return;
      }
    }
    const pagination = `<div class="pagination">${pager}</div>`;
    const container = $('#job-results');
    const formerFocus = document.activeElement.closest('[data-job-id]');
    const focusJob = formerFocus?.dataset.jobId;
    const focusAction = formerFocus && document.activeElement.dataset.action;
    container.innerHTML = result.items.length ? result.items.map(trackingRow).join('') + pagination :
      `<div class="empty"><div class="empty-icon">${icon('radar')}</div><h3>${emptyTitle}</h3><p>${emptyText}</p><div class="actions empty-actions">${emptyAction}</div></div>`;
    if (focusJob && focusAction) $(`[data-job-id="${CSS.escape(focusJob)}"] [data-action="${CSS.escape(focusAction)}"]`, container)?.focus({ preventScroll: true });
    if (page === 'tracker' && pendingTrackerFocus) {
      const target = $(`[data-job-id="${CSS.escape(pendingTrackerFocus)}"]`, container);
      if (target) {
        jumpTo(target);
        $('[data-action="edit-tracking"]', target)?.focus({ preventScroll: true });
        notify('已带入岗位信息，可更新跟进。');
      }
      pendingTrackerFocus = null;
    }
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
  const pages = `${result.page}/${result.pages}/${result.count}/${pageSize}`;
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
  if (item?.status === 'local') {
    const reason = item.reason || '当前使用条件匹配结果。';
    const message = /额度|quota|本地匹配|条件匹配/i.test(reason) ? '当前使用条件匹配结果（服务商额度不足）。' : reason;
    return '<p class="muted rank-message">' + escape(message) + '</p>';
  }
  if (!item) return '';
  if (item.status === 'pending') return '<p class="muted">' + (rankingRun.status === 'running' ? 'AI 深度评估中…' : 'AI 评估已暂停') + '</p>';
  if (item.status === 'failed') {
    const hint = { quota: '服务商额度不足', config: '模型配置或权限错误', service: '评估服务暂不可用' }[item.code] || '评估未完成';
    const detail = (item.error === '评估服务暂不可用' ? '旧记录未保留具体原因，请重试评估' : item.error || '未返回原因').replace(/[。.]+$/, '');
    return '<div class="rank-failed"><p class="notice warning"><span class="rank-message">AI 评估失败：' + escape(hint) + ' · ' + escape(detail) + '。条件匹配结果仍可使用。</span></p>' +
      (rankingRun.status !== 'running' ? btn('重试评估', 'retry-ranking', '', 'text', 'data-id="' + escape(id) + '"') : '') + '</div>';
  }
  return '';
}

const rankingLines = (value) => Array.isArray(value) ? [...new Set(value.filter(line => typeof line === 'string').map(line => line.trim()).filter(Boolean))] : [];

function jobMatchBadge(item, localScore, match) {
  const ai = item?.status === 'done';
  const score = ai || item?.status === 'local' ? item.score ?? localScore : localScore;
  if (!Number.isFinite(score)) return '';
  const label = ai ? 'AI 匹配' : '条件匹配';
  const basis = (match?.dimensions ?? []).map((dimension) => dimension.label);
  const hint = basis.length ? `依据 ${basis.length} 项条件：${basis.join('、')}` : '';
  return `<div class="job-match"><span class="tag match-score job-match-badge"${hint ? ` title="${escape(hint)}"` : ''}><span class="job-match-label">${label}</span> <strong class="job-match-value">${score}%</strong></span></div>`;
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
  const label = [state.funnel.provider, state.funnel.model].filter(Boolean).join(' · ');
  const run = running ? btn('暂停 AI 精排', 'pause-ranking', '', 'secondary') :
    btn(rankingRun?.status === 'paused' ? '恢复 AI 精排' : '开始 AI 精排', 'start-ranking', 'spark', 'secondary');
  const status = state.funnel.configured ?
    'AI 精排' + (count.length ? ' · 已评估 ' + done + '/' + count.length + ' 条' : '') +
    (typeof totals.eligible === 'number' ? ' · 初筛 ' + totals.eligible + ' 条' : '') :
    '当前按条件匹配，配置模型后可启用 AI 精排';
  return '<div class="status-pill-bar"><p class="form-note flush" role="status">' + escape(status) +
    (label && state.funnel.configured ? '<span class="rank-model"> · ' + escape(label) + '</span>' : '') + '</p>' +
    '<div class="actions">' +
    (state.funnel.configured ? run : btn('配置模型', 'model-config', 'spark', 'text')) +
    (state.funnel.consent ? btn('撤销 AI 评估授权', 'revoke-ranking', '', 'text') : '') + '</div></div>';
}

function collectionStatus() {
  const { sources, active, last } = state.collection;
  const ready = sources.filter((item) => item.ready);
  const status = active ? '正在同步' : last?.status === 'interrupted' ? '上次同步中断' :
    last ? '最近同步 ' + formatDate(last.finishedAt, true) : '尚未同步';
  const action = ready.length ? btn(active ? '同步中…' : '同步授权来源', 'collect-jobs', 'refresh', 'text', active ? 'disabled' : '') :
    '<a class="button text" href="#sources">接入来源</a>';
  return '<div class="status-pill-bar"><p class="form-note flush" role="status">' +
    escape(ready.length ? ready.map((item) => item.name).join('、') + ' · ' + status :
      sources.length ? '授权来源待确认同步条件' : '暂未配置自动同步源') + '</p>' +
    '<div class="actions">' + action + '</div></div>' +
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
    refreshBoardOverview();
    for (const card of document.querySelectorAll('[data-job-id]')) {
      if (!event.id || event.id === card.dataset.jobId) {
        const area = $('.rank-result', card);
        if (area) {
          const { jobId } = card.dataset;
          const match = visibleJobs.find(job => job.id === jobId)?.match;
          const score = $('.job-card-score', card);
          if (score) score.innerHTML = jobMatchBadge(rankingRun?.items[jobId], match?.score, match);
          area.innerHTML = rankingCard(jobId, match);
        }
      }
    }
    const detail = $('[data-ranking-detail]', dialogBody);
    if (dialog.open && detail && currentDialogJob?.match && (!event.id || event.id === detail.dataset.rankingDetail)) {
      const id = detail.dataset.rankingDetail;
      const match = currentDialogJob.match;
      const score = $('.job-detail-score', dialog);
      if (score) score.innerHTML = jobMatchBadge(rankingRun?.items[id], match.score, match);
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
    <form data-form="ranking-consent">${input('modelTarget', state.funnel.target, 'type="hidden"')}
    <label class="check"><input type="checkbox" required>我同意本次精排，以及此后保存条件、导入岗位或刷新授权岗位文件时的精排。</label>
    <div class="actions spaced"><button type="submit" class="button primary">同意并开始精排</button></div></form>`);
}

function showImportedJobs(sourceId = '') {
  jobTab = 'jobs';
  pendingBoard = { view: 'collected-all', source: sourceId };
  if (page !== 'jobs') {
    location.hash = 'jobs';
    return;
  }
  applyBoardView();
  renderJobPage();
  jumpTo($('#match-results'));
}

function applyBoardView() {
  ({ view, source } = pendingBoard);
  pendingBoard = null;
  query = stage = salaryFilter = minimumScore = '';
  pageIndex = 1;
}

async function startJobRanking() {
  const { totals: counts } = await api('jobs?view=collected-ranking&offset=0');
  if (!counts.acquired || !counts.eligible) {
    currentDialogJob = null;
    showDialog('AI 岗位精排', counts.acquired ? `<p>已导入 ${counts.acquired} 条岗位。当前没有岗位通过本地初筛。</p>
      <p>查看已导入岗位的匹配说明，或调整求职意向的城市、薪资和排除条件。</p>
      <div class="actions">${btn('查看已导入岗位', 'account-jobs', '', 'primary')}</div>` :
      '<p>岗位库还没有可精排的岗位。先从原站提取并保存一条岗位，或同步已授权来源，再回来开始精排。</p><div class="actions"><a class="button primary" href="#sources">前往招聘来源</a></div>');
    return;
  }
  await confirmIncompleteProfile(state.profile, async () => {
    if (!state.funnel.consent) return rankingConsentDialog();
    await api('ranking/start', 'POST', { modelTarget: state.funnel.target });
    if (page === 'sources') showImportedJobs();
  });
}
function coverageSummary(coverage) {
  const hasResumeData = hasSystemResume();
  const profile = boardIntent();
  const areas = hasResumeData ? [...(profile.cities ?? []), ...(profile.regions ?? [])] : [];
  const titles = hasResumeData ? (profile.titles?.length ? profile.titles : coverage.titles) : [];
  const terms = [areas.length ? '地点：' + areas.join('、') : '', titles.length ? '岗位：' + titles.join('、') : ''].filter(Boolean);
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
  const enabled = state.sources.filter((item) => item.enabled);
  const currentIntent = boardIntent();
  const saved = hasSystemResume() && profileReady(currentIntent);
  const criteria = [...[(currentIntent.titles ?? []).join('、'), (currentIntent.cities ?? []).join('、')].filter(Boolean),
  currentIntent.minSalary ? '薪资从 ' + currentIntent.minSalary.toLocaleString('zh-CN') + ' ' + currentIntent.currency + '/' + (currentIntent.period === 'year' ? '年' : '月') : ''];
  const full = resumeLibrary.length >= 5;
  const uploadVisible = jobTab === 'upload' && !full;
  const panelTitle = jobTab === 'jobs' && saved ? escape(state.profile.name) : jobTab === 'manual' ? '在线简历工作台' : '上传与管理简历';
  const panelSub = jobTab === 'jobs' && saved ? escape(criteria.filter(Boolean).join(' · ') || '查看简历和求职意向') :
    jobTab === 'manual' ? '支持随时暂存草稿，保存后自动生成在线简历' : '自动解析个人履历、工作时间线与求职条件';
  return `<section class="match-start" id="match-start" aria-labelledby="match-heading">
    <details id="profile-panel" class="profile-panel" ${jobTab !== 'jobs' || (!boardSetupDismissed && !saved) ? 'open' : ''}><summary><span><strong id="match-heading" tabindex="-1">${panelTitle}</strong>
      ${panelSub ? '<small>' + panelSub + '</small>' : ''}</span><span class="profile-panel-action"><button type="button" id="profile-unsaved" class="profile-unsaved" data-action="locate-unsaved" ${profileHasEdits() ? '' : 'hidden'}>有未保存的修改</button> ${jobTab === 'jobs' ? saved ? '查看与修改' : '设置求职意向' : ''} ${icon('chevron')}</span></summary>
      <div class="intake-stack">
        <section class="resume-intake" id="resume-intake" aria-label="简历文件" ${uploadVisible ? '' : 'hidden'}>
          <form data-form="resume" id="resume-form">
            <label class="resume-drop file-picker" id="resume-drop"><input type="file" name="resumeFile" accept="${resumeFormats}" multiple aria-describedby="resume-format-hint" aria-label="上传或拖入简历，最多 5 份" ${resumeReading ? 'disabled' : ''}>
              <span class="resume-drop-icon">${icon('upload')}</span>
              <span class="resume-drop-copy"><strong id="resume-upload-label">点击上传或拖入简历文件</strong>
                <small id="resume-format-hint">一次最多 5 份 · 支持 PDF、DOCX、XLSX、CSV、PPTX、Markdown、HTML、TXT 或图片（≤ 8 MB）</small></span>
              <span class="resume-drop-cta" aria-hidden="true">选择文件</span></label>
          </form>
        </section>
        <form data-form="resume-paste" id="resume-paste-form" class="resume-paste-card" ${uploadVisible ? '' : 'hidden'}>
          <details class="resume-paste" ${resumePaste ? 'open' : ''}><summary><strong>粘贴简历文本</strong><small>无现成文件时直接粘贴解析</small></summary>
            <div class="resume-paste-body">${textArea('resumeText', resumePaste, 'rows="4" maxlength="100000" aria-label="简历正文" placeholder="在此粘贴包含个人信息、工作经历、教育背景与技能的简历全文…"')}
            <div class="actions resume-paste-actions"><button class="button primary" type="submit" ${resumeReading ? 'disabled' : ''}>解析文本</button></div></div>
          </details>
        </form>
      </div>
      ${renderResumeLibrary(currentLibrarySource())}
      <div id="selected-resume">${selectedResumeCard()}</div>
      <div id="import-status" class="inline-status" role="status" hidden></div>
    ${desktop || state.websiteSearch?.domestic ? '' : `<div class="match-sources"><span>${enabled.length ? '已启用 ' + enabled.length + ' 个职位源' : '当前未启用自动同步源'}<small>${enabled.length ? escape(enabled.map((item) => item.name).join('、')) : '请在「来源与同步」选择想自动查找的企业。'}</small></span>
      <a href="#sources" class="button text">查看接入来源 ${icon('chevron')}</a></div>`}
    <section id="profile-progress" class="profile-progress" aria-label="求职简历完成度" hidden>
      <div class="profile-progress-title"><strong><span id="profile-progress-label">求职简历完成度</span> <span class="profile-percent"></span></strong><span class="profile-progress-count"></span></div>
      <progress value="0" max="100" aria-label="求职简历完成度"></progress>
      <p class="profile-library-summary" role="status"></p>
      <p class="profile-missing" role="status"></p>
      <p class="profile-progress-hint" hidden></p>
      ${btn('补齐缺项', 'complete-profile', 'spark', 'profile-complete-button')}
    </section>
    <div id="match-editor"></div></details>
  </section>`;
}
function profileSelector(profile) {
  return `<div class="actions setup-switch">${state.profiles.length > 1 ? dropdown('profile-id',
    Object.fromEntries(state.profiles.map((item) => [item.id, item.name])), state.profile.id,
    'id="profile-switch" aria-label="切换求职意向"') : ''}
    ${profile.id === '' ? btn('取消新建', 'cancel-profile', '', 'text') :
      profileReady(state.profile) ? btn('新建求职意向', 'new-profile', 'plus', 'text') : ''}</div>`;
}

function formatDutyItem(text) {
  const cleaned = String(text ?? '').trim();
  const topic = cleaned.match(/^([^：:\n]{2,14})([：:])\s*(.+)$/s);
  return topic ? `<strong>${escape(topic[1] + topic[2])}</strong>${escape(topic[3])}` : escape(cleaned);
}

function dutyList(duties) {
  return duties.length ? '<ul class="duty-list">' + duties.map((duty) => '<li>' + formatDutyItem(duty) + '</li>').join('') + '</ul>' :
    '<p class="muted">暂未填写职责内容。</p>';
}

function workMeta(entry) {
  const role = entry.company ? entry.title : '';
  const items = [];
  if (role) items.push(`<span class="work-role-badge">${escape(role)}</span>`);
  if (entry.department) items.push(`<span class="work-dept-chip">${escape(entry.department)}</span>`);
  if (entry.period) items.push(`<span class="work-period-chip">${escape(entry.period)}</span>`);
  if (entry.industry) items.push(`<span class="work-industry-chip">${escape(entry.industry)}</span>`);
  return items.join('');
}

function workCard(entry, index) {
  const prefix = 'work-' + index + '-';
  const meta = workMeta(entry);
  const headingTitle = (entry.company || entry.title || '工作经历').replace(/\s{2,}/g, ' ');
  const hasAch = Boolean(entry.achievements?.length);
  return `<li class="work-card" data-work-index="${index}">
    <div class="work-header"><span class="work-number">${index + 1}</span><div class="work-heading">
      <div class="work-title-row"><h3 class="work-title">${escape(headingTitle)}</h3></div>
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
      </div><div class="actions">${btn('移除这段经历', 'remove-work', '', 'text resume-remove', 'data-index="' + index + '"')}</div>
    </div>
    <details class="work-entry" open><summary>工作内容与业绩</summary>
      <div class="work-evidence"><h4 class="work-subhead ${hasAch ? '' : 'is-compact'}">工作职责 <span class="work-duty-count">${entry.duties.length} 条</span></h4>
        <div class="work-duty-content">${dutyList(entry.duties)}</div>
        <div class="work-achievements" ${hasAch ? '' : 'hidden'}><h4 class="work-subhead is-achievement">工作业绩 <span class="work-achievement-count">${entry.achievements?.length ?? 0} 条</span></h4>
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
    achievements: resumeLines($(prefix + 'achievements"]', card).value),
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
    return `<details class="district-city" data-city="${escape(city)}"${chosen.length ? ' open' : ''}>
      <summary>${escape(city)} · ${chosen.length ? '已选 ' + chosen.length + ' 个区县' : '不限区县（点击可按区筛选）'}</summary>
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
    draft.set(section.dataset.city, districts.filter(item => item.city === section.dataset.city));
  }
  districtDrafts.set(form, draft);
  const entered = targetLocation(form.elements.cities.value);
  $('#district-options', form).innerHTML = renderDistricts(entered.cities, [...draft.values()].flat().concat(entered.districts));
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
  return {
    minSalary: min.amount, maxSalary: max.amount, period,
    invalid: min.invalid || max.invalid || Boolean(min.period && max.period && min.period !== max.period)
  };
}

function skillList(skills) {
  const numbered = skills.some(line => /^(?:\d{1,3}[.、)）]|[一二三四五六七八九十]+[、.]|[（(]\d{1,3}[）)]|[•●▪◦*–—-])/u.test(line));
  const list = numbered ? 'ul' : 'ol';
  return skills.length ? '<' + list + ' class="resume-lines' + (numbered ? ' has-numbers' : '') + '">' + skills.map((skill) => '<li>' + formatDutyItem(skill) + '</li>').join('') + '</' + list + '>' :
    '<p class="muted">暂未填写技能关键词。</p>';
}

function renderResumeSkills(skillLines = [], skills = []) {
  const lines = (skillLines ?? []).map((item) => String(item ?? '').trim()).filter(Boolean);
  const tags = (skills ?? []).map((item) => String(item ?? '').trim()).filter(Boolean);
  const shortOnly = lines.every((line) => line.length <= 16 && !/^(?:\d{1,3}[.、)）]|[一二三四五六七八九十]+[、.]|[（(]\d{1,3}[）)]|[•●▪◦*–—-])/u.test(line));
  if (shortOnly) {
    const merged = [...new Map([...lines, ...tags].map((item) => [item.toLowerCase(), item])).values()];
    return merged.length
      ? '<div class="resume-skill-pills">' + merged.slice(0, 28).map((item) => `<span class="resume-skill-pill">${escape(item)}</span>`).join('') + '</div>'
      : '<p class="muted">暂未识别到技能词，可展开下方补充。</p>';
  }
  const pills = tags.length
    ? '<div class="resume-skill-pills">' + tags.slice(0, 20).map((item) => `<span class="resume-skill-pill">${escape(item)}</span>`).join('') + '</div>'
    : '';
  return pills + skillList(lines);
}

function formatEduSummary(details = '') {
  return String(details ?? '')
    .split(/\r?\n+/)
    .flatMap((line) => line.split(/\s*\t+\s*|[ \u3000]{2,}|[｜|]/))
    .map((item) => item.replace(/^(?:学校|毕业院校|院校|专业|学历|时间|任期)\s*[:：]\s*/u, '').trim())
    .filter(Boolean)
    .join(' · ');
}

function renderSummaryPreview(summary = '') {
  const lines = String(summary ?? '').split(/\r?\n+/).map((line) => line.trim()).filter(Boolean);
  if (!lines.length) return '';
  if (lines.length === 1 && lines[0].length < 90) return `<p class="resume-summary-single">${escape(lines[0])}</p>`;
  return '<ul class="resume-lines has-numbers resume-strengths-list">' + lines.map((line) => {
    const stripped = line.replace(/^\d{1,2}[.、)）]\s*/, '');
    return '<li>' + formatDutyItem(stripped) + '</li>';
  }).join('') + '</ul>';
}

function renderCandidateHero(profile) {
  const name = (profile.personName || '').trim();
  const role = (profile.currentRole || '').trim();
  const avatar = (name || role || '简').charAt(0).toUpperCase();
  const yearsText = profile.years != null && String(profile.years).trim() !== ''
    ? (Number(profile.years) === 0 ? '应届 / 1年以内' : profile.years + ' 年经验') : '';
  const degreeText = profile.education && degreeOptions[profile.education] ? degreeOptions[profile.education] : '';
  const ageText = profile.personalAge ? profile.personalAge + ' 岁' : profile.birthDate ? profile.birthDate : '';
  const facts = [yearsText, degreeText, ageText, profile.residence ? '现居 ' + profile.residence : ''].filter(Boolean);
  const contacts = [
    profile.phone && `<span class="hero-contact-item">${icon('phone')}${escape(profile.phone)}</span>`,
    profile.email && `<span class="hero-contact-item">${icon('mail')}${escape(profile.email)}</span>`,
    ...(profile.socialAccounts ?? []).slice(0, 2).map((item) => `<span class="hero-contact-item">${icon('link')}${escape(item)}</span>`),
  ].filter(Boolean);
  const edu = formatEduSummary(profile.educationDetails);
  return `<div class="resume-hero">
    <div class="resume-avatar" aria-hidden="true">${escape(avatar)}</div>
    <div class="resume-hero-body">
      <div class="resume-hero-title">
        <strong>${escape(name || role || '在线简历档案')}</strong>
        ${profile.gender ? `<span class="tag neutral">${escape(profile.gender)}</span>` : ''}
        ${role && name ? `<span class="tag">${escape(role)}</span>` : ''}
      </div>
      ${facts.length ? `<div class="resume-hero-facts">${facts.map((item) => `<span>${escape(item)}</span>`).join('')}</div>` : '<p class="muted">展开下方可补充姓名、学历与联系方式</p>'}
      ${edu ? `<div class="resume-hero-edu">${icon('graduation')}<span>${escape(edu)}</span></div>` : ''}
      ${contacts.length ? `<div class="resume-hero-contacts">${contacts.join('')}</div>` : ''}
    </div>
  </div>`;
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

function profileMissing(profile = {}) {
  const hasArea = profile?.cities?.length || profile?.regions?.length || profile?.remote === 'only';
  const hasYears = profile?.years != null && String(profile.years).trim() !== '' &&
    Number.isFinite(Number(profile.years)) && Number(profile.years) >= 0 && Number(profile.years) <= 80;
  const hasExperience = String(profile?.projectExperience ?? '').trim() ||
    profile?.workHistory?.some(entry => entry?.title || entry?.company || entry?.duties?.length || entry?.achievements?.length);
  return [
    ['目标岗位', 'titles', profile?.titles?.length],
    ['工作地点', 'cities', hasArea],
    ['工作年限', 'years', hasYears],
    ['最高学历', 'education', profile?.education],
    ['职业技能', 'skills', profile?.skills?.length || profile?.skillLines?.length],
    ['工作或项目经历', 'projectExperience', hasExperience],
  ].filter(([, , complete]) => !complete);
}

function blankProfile() {
  return {
    id: '', name: '', personName: '', currentRole: '', gender: '', personalAge: '', phone: '', email: '',
    socialAccounts: [], birthDate: '', residence: '', education: '', educationDetails: '', years: null,
    yearsSource: '', skills: [], skillLines: [], workHistory: [], careerSummary: '', projectExperience: '',
    capabilities: [], resumeAchievements: [], resumeIntent: [], resumeSections: [], resumeSource: '',
    titles: [], cities: [], districts: [], regions: [], remote: 'any', type: '', maxDegree: '', minMatch: 0,
    minSalary: 0, maxSalary: 0, currency: 'CNY', period: 'month', excluded: [], blockedTerms: [],
    showUncertain: true, industry: '', availability: '', jobStatus: '', matchBasis: 'manual', source: 'manual',
  };
}
const linkedResumeIds = () => pendingResumeIds ?? state.profile.resumeIds ?? [];
const isManualResumeRecord = (record) => record?.source === 'manual' || record?.parsed?.source === 'manual';
const currentLibrarySource = () => jobTab === 'manual' ? 'manual' : 'upload';
function resumeCompletion(record) {
  const parsed = record?.parsed ?? {};
  const missing = profileMissing(parsed);
  return { percent: Math.round((6 - missing.length) * 100 / 6), missing };
}
const activeResumeRecord = () => resumeLibrary.find((item) => item.id === activeResumeId) ?? null;
function visibleResumeRecords(source = 'all') {
  const query = resumeLibraryQuery.trim().toLowerCase();
  const linked = linkedResumeIds();
  return resumeLibrary.filter((record) => {
    if (source === 'manual' && !isManualResumeRecord(record)) return false;
    if (source === 'upload' && isManualResumeRecord(record)) return false;
    if (resumeLibraryFilter === 'linked' && !linked.includes(record.id)) return false;
    if (resumeLibraryFilter === 'unlinked' && linked.includes(record.id)) return false;
    if (!query) return true;
    const titles = (record.parsed?.titles ?? []).join(' ');
    return (record.name + ' ' + titles).toLowerCase().includes(query);
  });
}
function resumeFormatLabel(record) {
  if (record?.source === 'manual' || record?.parsed?.source === 'manual') return '在线表单';
  const name = String(record?.name ?? '');
  const ext = name.includes('.') ? name.split('.').pop() : '';
  return ext ? ext.toUpperCase().slice(0, 8) : '文件';
}
function renderResumeLibrary(source = 'all') {
  const linked = linkedResumeIds();
  const formalCount = resumeLibrary.filter((item) => item.source !== 'manual' || item.status !== 'draft').length;
  const drafts = resumeLibrary.filter((item) => item.source === 'manual' && item.status === 'draft');
  const title = source === 'manual' ? '在线简历' : source === 'upload' ? '上传的简历' : '简历资料库';
  const allRecords = visibleResumeRecords(source);
  const draftView = source === 'manual' && drafts.length > 0;
  const pageCount = Math.max(1, Math.ceil(allRecords.length / resumeLibraryPageSize));
  resumeLibraryPage = Math.min(resumeLibraryPage, pageCount);
  const records = draftView ? allRecords.slice((resumeLibraryPage - 1) * resumeLibraryPageSize, resumeLibraryPage * resumeLibraryPageSize) : allRecords;
  const pagination = draftView && pageCount > 1 ? `<div class="resume-library-pagination">${btn('上一页', 'resume-lib-page-prev', '', 'text', resumeLibraryPage <= 1 ? 'disabled' : '')}
    <span>${resumeLibraryPage} / ${pageCount}</span>${btn('下一页', 'resume-lib-page-next', '', 'text', resumeLibraryPage >= pageCount ? 'disabled' : '')}
    <label>每页 <select data-resume-page-size>${options({ 10: '10', 15: '15', 20: '20', 25: '25' }, resumeLibraryPageSize)}</select> 条</label></div>` : '';
  const header = `<div class="section-top resume-library-top">
    <div class="resume-library-heading"><h3>${title}</h3><span class="resume-library-count">正式 ${formalCount} / 5</span>${drafts.length ? `<span class="resume-library-count">草稿 ${drafts.length}</span>` : ''}</div>
    <div class="actions resume-library-toolbar">
      <input id="resume-library-search" type="search" value="${escape(resumeLibraryQuery)}" placeholder="搜索简历或目标岗位" aria-label="搜索简历资料库">
      <select id="resume-library-filter" aria-label="筛选简历资料库">
        <option value="all" ${resumeLibraryFilter === 'all' ? 'selected' : ''}>全部简历</option>
        <option value="linked" ${resumeLibraryFilter === 'linked' ? 'selected' : ''}>用于匹配</option>
        <option value="unlinked" ${resumeLibraryFilter === 'unlinked' ? 'selected' : ''}>未选用</option>
      </select>
      ${resumeLibrary.length > 1 ? btn('清空全部', 'clear-all-resumes', '', 'text resume-remove') : ''}
      ${source === 'manual' ? btn('新建在线简历', 'new-manual-resume', 'plus', 'secondary') : ''}
    </div></div>`;
  const columns = '<div class="resume-library-columns" aria-hidden="true"><span>简历信息</span><span>完成度</span><span>操作</span></div>';
  if (!resumeLibrary.length) {
    const legacyText = source !== 'manual' ? parsedResumeText() : '';
    if (!legacyText) return '<div id="resume-library" hidden></div>';
    const { percent, missing } = resumeCompletion({ parsed: state.profile });
    const missingNames = missing.map(([label]) => label).join('、');
    return `<section class="resume-library" id="resume-library">
      <div class="section-top"><div><h3>${title}</h3><p>当前保存了纯文字简历记录，可预览或移除后重新上传原件。</p></div></div>
      ${columns}<div class="resume-library-list">
        <article class="resume-library-item is-selected" data-resume-id="__legacy_text__">
          <div class="resume-library-select">
            <span class="resume-library-name"><strong>我的简历</strong>${tag('文字记录', 'neutral')}${tag('用于匹配')}</span>
            <span class="resume-library-meta">仅保留了已录入的简历正文</span>
          </div>
          <div class="resume-library-progress" title="${escape(missingNames || '资料齐全')}">
            <div class="resume-progress-track"><i style="width:${percent}%"></i></div>
            <span><b>${percent}%</b> · ${missing.length ? `还差 ${missing.length} 项：${escape(missingNames)}` : '资料齐全'}</span>
          </div>
          <div class="actions resume-library-actions">
            ${btn('预览', 'preview-resume-lib', '', 'text', 'data-id="__legacy_text__"')}
            ${btn('移除', 'remove-resume-lib', '', 'text resume-remove', 'data-id="__legacy_text__"')}
          </div>
        </article>
      </div></section>`;
  }
  if (!records.length && !resumeLibraryQuery && resumeLibraryFilter === 'all') {
    if (source === 'manual' && !activeResumeId) return '<div id="resume-library" hidden></div>';
    return `<section class="resume-library is-compact-empty" id="resume-library"><div class="section-top resume-library-top">
      <div class="resume-library-heading"><h3>${title}</h3><span class="muted">${source === 'manual' ? '暂无其他已存记录' : '暂无上传记录'}</span></div>
      ${source === 'manual' && activeResumeId ? `<div class="actions">${btn('新建在线简历', 'new-manual-resume', 'plus', 'secondary')}</div>` : ''}
    </div></section>`;
  }
  if (!records.length) return `<section class="resume-library" id="resume-library">${header}${columns}<p class="muted">未找到匹配的简历记录，请调整关键词或筛选条件。</p></section>`;
  return `<section class="resume-library" id="resume-library">${header}${columns}<div class="resume-library-list">${records.map((record, index) => {
    const { percent, missing } = resumeCompletion(record);
    const selected = linked.includes(record.id);
    const manual = isManualResumeRecord(record);
    const format = resumeFormatLabel(record);
    const updated = record.updatedAt ? formatDate(record.updatedAt, true) : '';
    const intent = (record.parsed?.titles ?? []).slice(0, 2).join('、') || '未填写目标岗位';
    const missingNames = missing.map(([label]) => label).join('、');
    const canUp = index > 0;
    const canDown = index < records.length - 1;
    return `<article class="resume-library-item ${selected ? 'is-selected' : ''} ${record.pinned ? 'is-pinned' : ''}" data-resume-id="${escape(record.id)}">
      <button type="button" class="resume-library-select" role="radio" aria-checked="${selected}" data-action="select-resume-lib" data-id="${escape(record.id)}" aria-label="${selected ? '当前用于岗位匹配的简历' : '选择这份简历用于岗位匹配'}">
        <span class="resume-library-name"><span class="resume-radio" aria-hidden="true"></span><strong>${escape(record.name)}</strong>${tag(manual ? '在线填写' : '上传简历', 'neutral')}${tag(format, 'neutral')}${selected ? tag('用于匹配') : ''}${manual && record.status === 'draft' ? tag('草稿', 'warning') : ''}${record.pinned ? tag('已置顶') : ''}</span>
        <span class="resume-library-meta">${updated ? '更新 ' + escape(updated) + ' · ' : ''}${escape(intent)}</span>
      </button>
      <div class="resume-library-progress" title="${escape(missingNames || '资料齐全')}">
        <div class="resume-progress-track"><i style="width:${percent}%"></i></div>
        <span><b>${percent}%</b> · ${missing.length ? `还差 ${missing.length} 项：${escape(missingNames)}` : '资料齐全'}</span>
      </div>
      <div class="actions resume-library-actions">
        ${manual ? btn('继续填写', 'select-resume-lib', '', 'secondary', `data-id="${escape(record.id)}"`) : ''}
        ${btn('预览', 'preview-resume-lib', '', 'text', `data-id="${escape(record.id)}"`)}
        ${btn('创建定时任务', 'create-schedule-from-resume', 'clock', 'text', `data-id="${escape(record.id)}"`)}
        ${btn(record.pinned ? '取消置顶' : '置顶', 'pin-resume', 'pin', 'text', `data-id="${escape(record.id)}"`)}
        ${btn('上移', 'move-resume-up', 'up', 'text', `data-id="${escape(record.id)}" ${canUp ? '' : 'disabled'}`)}
        ${btn('下移', 'move-resume-down', 'down', 'text', `data-id="${escape(record.id)}" ${canDown ? '' : 'disabled'}`)}
        ${btn('移除', 'remove-resume-lib', '', 'text resume-remove', `data-id="${escape(record.id)}"`)}
      </div></article>`;
  }).join('')}</div>${pagination}</section>`;
}
function refreshResumeLibrary() {
  const area = $('#resume-library');
  if (!area) return;
  const focused = document.activeElement;
  const focusedId = focused?.id;
  const selection = focused?.selectionStart ?? null;
  area.outerHTML = renderResumeLibrary(currentLibrarySource());
  if (focusedId) {
    const next = document.getElementById(focusedId);
    if (next) {
      next.focus();
      if (selection !== null && next.setSelectionRange) next.setSelectionRange(selection, selection);
    }
  }
}
function clearAllResumes() {
  if (busy || !resumeLibrary.length) return;
  const count = resumeLibrary.length;
  confirmJobAction('清空全部简历？', `将删除资料库中的 ${count} 份简历及其解析内容、资料完成度和求职意向选用关系，操作不可撤销。`, '清空全部', async () => {
    await api('resume/clear', 'POST', {});
    for (const record of resumeLibrary) await desktop.saveResumeLink(record.id, null).catch(() => null);
    setSavedResume(null);
    resumeLibrary = [];
    portalSearchDraft = null;
    state = await api('state');
    resetProfileDrafts();
    renderJobPage();
    notify('已清空全部简历与解析内容。');
  }, true);
}
function syncResumeLibrary() {
  resumeLibrary = Array.isArray(state.resumes) ? state.resumes : [];
  if (activeResumeId && !resumeLibrary.some((item) => item.id === activeResumeId)) activeResumeId = null;
  refreshResumeLibrary();
}
function latestResume() {
  return [...resumeLibrary].sort((left, right) => {
    const leftTime = Date.parse(left.createdAt || left.updatedAt || 0) || 0;
    const rightTime = Date.parse(right.createdAt || right.updatedAt || 0) || 0;
    return rightTime - leftTime;
  })[0] ?? null;
}
function ensureActiveResumeSelection() {
  if (resumeSelectionInitialized) return;
  resumeSelectionInitialized = true;
  if (!resumeLibrary.length) return;
  const linked = linkedResumeIds();
  if (linked.some((id) => resumeLibrary.some((item) => item.id === id))) return;
  if (profileHasEdits()) return;
  if (state.profile?.matchBasis === 'manual' && profileReady(state.profile)) return;
  const latest = latestResume();
  if (!latest) return;
  const manual = latest.source === 'manual' || latest.parsed?.source === 'manual';
  activeResumeId = latest.id;
  pendingResumeIds = [latest.id];
  pendingProfile = { ...(latest.parsed ?? {}), id: state.profile.id, source: manual ? 'manual' : 'upload', status: latest.status };
  editorDrafts[manual ? 'manual' : 'resume'] = pendingProfile;
  editorMode = manual ? 'manual' : 'resume';
  showResumeIntake = false;
  dirtyProfileModes.clear();
  void api('profile', 'POST', {
    ...(latest.parsed ?? {}), id: state.profile.id, source: manual ? 'manual' : 'upload',
    status: latest.status, resumeIds: [latest.id],
  }).then(async (saved) => {
    state = await api('state');
    if (saved?.profile) state.profile = saved.profile;
    pendingResumeIds = null;
    await restoreSavedResume(latest.id);
    renderJobPage();
  }).catch(() => null);
}
function showSaveBeforeSwitchDialog(proceed, label = '切换') {
  currentDialogJob = null;
  showDialog('这份简历有未保存的修改', `<p>请先把当前修改保存到这份简历，再${escape(label)}。也可以放弃本次修改。</p>
    <div class="actions spaced">${btn('返回编辑', 'keep-profile-draft', '', 'secondary')}
      ${btn('放弃修改并' + label, 'discard-and-switch', '', 'text')}
      ${btn('保存并' + label, 'save-and-switch', '', 'primary', 'autofocus')}</div>`);
  $('[data-action="keep-profile-draft"]', dialog).onclick = () => {
    dialog.close();
    const panel = $('#profile-panel');
    if (panel) panel.open = true;
    jumpTo($('#match-editor-title'));
  };
  $('[data-action="discard-and-switch"]', dialog).onclick = () => {
    dialog.close();
    resetProfileDrafts();
    proceed();
  };
  $('[data-action="save-and-switch"]', dialog).onclick = () => {
    dialog.close();
    afterProfileSaved = proceed;
    $('#profile-form')?.requestSubmit();
  };
}
async function switchToResume(id, force = false) {
  const record = resumeLibrary.find((item) => item.id === id);
  if (!record) return;
  if (!force && id === activeResumeId && linkedResumeIds().includes(id)) { jumpTo($('#match-editor-title')); return; }
  const manual = record.source === 'manual' || record.parsed?.source === 'manual';
  const apply = async () => {
    const saved = await api('profile', 'POST', {
      ...(record.parsed ?? {}), id: state.profile.id, source: manual ? 'manual' : 'upload',
      status: record.status, resumeIds: [id],
    });
    state = await api('state');
    if (saved?.profile) state.profile = saved.profile;
    pendingResumeIds = null;
    activeResumeId = id;
    pendingProfile = { ...state.profile };
    editorDrafts[manual ? 'manual' : 'resume'] = pendingProfile;
    editorMode = manual ? 'manual' : 'resume';
    showResumeIntake = false;
    dirtyProfileModes.clear();
    await restoreSavedResume(id);
    selectedResume = null;
    resumeReplacement = false;
    renderJobPage();
    jumpTo($('#match-editor-title'));
  };
  if (profileHasEdits()) showSaveBeforeSwitchDialog(() => void apply(), manual ? '继续填写' : '切换简历');
  else await apply();
}
function startBlankManualResume() {
  activeResumeId = null;
  pendingProfile = editorDrafts.manual = blankProfile();
  jobTab = 'manual';
  editorMode = 'manual';
  showResumeIntake = false;
  dirtyProfileModes.clear();
  setupError = '';
  const panel = $('#profile-panel');
  if (panel) panel.open = true;
  renderJobPage();
  jumpTo($('#match-editor-title'));
}
function requestBlankManualResume() {
  if (profileHasEdits()) showSaveBeforeSwitchDialog(startBlankManualResume, '新建在线简历');
  else startBlankManualResume();
}
async function saveManualDraft() {
  const form = $('#profile-form');
  if (!form) return;
  if (resumeReading || busy) return;
  const profile = { ...readProfile(form), id: state.profile.id, source: 'manual', status: 'draft' };
  const record = activeResumeRecord();
  const id = record?.source === 'manual' ? record.id : 'manual-' + (globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2));
  const name = profile.name || '未命名在线简历';
  await api('resume/save', 'POST', { id, name, size: 0, sourceText: '', source: 'manual', status: 'draft', parsed: profile });
  const ids = [...new Set([...linkedResumeIds(), id])].slice(0, 5);
  if (!pendingResumeIds?.includes(id)) {
    await api('profile', 'POST', { ...state.profile, resumeIds: ids });
    state = await api('state');
    pendingResumeIds = null;
  }
  resumeLibrary = Array.isArray(state.resumes) ? state.resumes : await api('resumes');
  state = { ...state, resumes: resumeLibrary };
  activeResumeId = id;
  pendingProfile = editorDrafts.manual = profile;
  dirtyProfileModes.delete('manual');
  renderJobPage();
  notify('草稿已保存，可在简历资料库继续填写。');
}
async function reorderResume(ids) {
  resumeLibrary = await api('resume/reorder', 'POST', { ids });
  state = { ...state, resumes: resumeLibrary };
  refreshResumeLibrary();
}
async function pinResume(id) {
  resumeLibrary = await api('resume/pin', 'POST', { id });
  state = { ...state, resumes: resumeLibrary };
  refreshResumeLibrary();
  notify('置顶状态已更新。');
}
async function createScheduleFromResume(id) {
  const apply = async () => {
    if (id) await switchToResume(id, true);
    pendingTaskProfileIds = id ? [id, state.profile.id].filter(Boolean) : null;
    pendingTaskProfileId = id ?? null;
    taskPlanId = '';
    taskDraft = null;
    location.hash = 'tasks';
    changePage();
    jumpTo($('#schedule-editor'));
    requestAnimationFrame(() => {
      if (document.activeElement instanceof HTMLElement && document.activeElement.tagName === 'SELECT') document.activeElement.blur();
    });
    notify('已新建定时任务，并带入当前求职意向。');
  };
  if (profileHasEdits()) showSaveBeforeSwitchDialog(() => void apply(), '创建定时任务');
  else await apply();
}
function flashField(element) {
  if (!element) return;
  const field = element.closest('.field, .work-card, details') ?? element;
  field.classList.remove('field-highlight');
  void field.offsetWidth;
  field.classList.add('field-highlight');
  setTimeout(() => field.classList.remove('field-highlight'), 2400);
}
function focusFirstUnsavedField() {
  if (page !== 'jobs') { focusProfileOnJobs = true; location.hash = 'jobs'; return; }
  const panel = $('#profile-panel');
  if (panel && !panel.open) panel.open = true;
  if (!$('#profile-form')) {
    const mode = activeResumeId ? 'resume' : dirtyProfileModes.has('manual') ? 'manual' : savedEditorMode();
    chooseMatchMode(mode, false);
    rerenderModePage();
  }
  const form = $('#profile-form');
  if (!form) return;
  const missing = profileMissing(readProfile(form))[0]?.[1];
  const target = (missing && form.elements.namedItem(missing)) || $('.profile-save-status') || $('#match-editor-title');
  for (let section = target?.closest('details'); section; section = section.parentElement.closest('details')) section.open = true;
  jumpTo(target);
  flashField(target);
}
function resumeFingerprint(name, bytes) {
  const prefix = new TextEncoder().encode(String(name ?? '').toLowerCase().trim());
  const data = new Uint8Array(prefix.length + bytes.byteLength);
  data.set(prefix);
  data.set(new Uint8Array(bytes), prefix.length);
  let first = 0x811c9dc5, second = 0x01000193;
  for (const byte of data) {
    first = Math.imul(first ^ byte, 0x01000193);
    second = Math.imul(second ^ byte, 0x01000193) ^ (second >>> 13);
  }
  return (first >>> 0).toString(16).padStart(8, '0') + (second >>> 0).toString(16).padStart(8, '0');
}
async function parseResumeToLibrary(file, replaceId = '', prepared = null) {
  const bytes = prepared?.bytes ?? await file.arrayBuffer();
  const fingerprint = prepared?.fingerprint ?? resumeFingerprint(file.name, bytes);
  const result = await api('resume?' + new URLSearchParams({ filename: file.name }), 'POST', bytes);
  const draft = {
    id: state.profile.id, name: state.profile.name, personName: result.personName ?? '', currentRole: result.currentRole ?? '',
    gender: result.gender ?? '', personalAge: result.personalAge ?? '', phone: result.phone ?? '', email: result.email ?? '',
    socialAccounts: result.socialAccounts ?? [], birthDate: result.birthDate ?? '', residence: result.residence ?? '',
    education: result.education ?? '', educationDetails: result.educationDetails ?? '', years: result.years ?? null,
    yearsSource: result.yearsSource ?? '', skills: result.skills ?? [], skillLines: result.skillLines ?? [],
    workHistory: result.workHistory ?? [], careerSummary: result.careerSummary ?? '', projectExperience: result.projectExperience ?? '',
    capabilities: result.capabilities ?? [], resumeAchievements: result.resumeAchievements ?? [], resumeIntent: result.resumeIntent ?? [],
    resumeSections: result.resumeSections ?? [], resumeSource: result.text ?? '', titles: result.titles ?? [], cities: result.cities ?? [],
    districts: result.districts ?? [], regions: result.regions ?? [], minSalary: result.minSalary ?? 0, maxSalary: result.maxSalary ?? 0,
    currency: result.currency ?? 'CNY', period: result.period ?? 'month', matchBasis: 'resume',
  };
  const id = replaceId || 'resume-' + (globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2));
  await desktop.saveResumeLink(id, { name: file.name, bytes });
  await api('resume/save', 'POST', { id, name: file.name, size: bytes.byteLength, sourceText: result.text ?? '', fingerprint, parsed: draft });
  return id;
}
function showResumeInEditor(record) {
  if (!record) return;
  const manual = record.source === 'manual' || record.parsed?.source === 'manual';
  activeResumeId = record.id;
  pendingProfile = { ...(record.parsed ?? {}), id: state.profile.id, source: manual ? 'manual' : 'upload', status: record.status };
  editorDrafts[manual ? 'manual' : 'resume'] = pendingProfile;
  editorMode = manual ? 'manual' : 'resume';
  showResumeIntake = false;
  dirtyProfileModes.clear();
}
function validateResumeFile(file) {
  const extension = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
  if (!/^(\.[\w]+)$/i.test(extension)) return '文件缺少格式后缀。';
  if (!resumeFormats.split(',').includes(extension)) return '暂不支持此格式。';
  if (/\.(?:doc|xls|ppt)$/i.test(file.name)) return '请用 Office 另存为 DOCX、XLSX 或 PPTX。';
  if (file.size > 8 * 1024 * 1024) return '超过 8 MB。';
  if (!file.size) return '这个文件是空的。';
  return '';
}

function openUploadBatchDialog(files) {
  if (uploadBatch) return;
  const capacity = Math.max(0, 5 - resumeLibrary.filter((item) => item.source !== 'manual' || item.status !== 'draft').length);
  uploadBatch = [...files].slice(0, 5).map((file) => {
    const error = validateResumeFile(file);
    return { file, status: error ? 'invalid' : 'ready', message: error || '校验通过，可以解析入库。' };
  });
  if (!capacity) for (const entry of uploadBatch) {
    if (entry.status === 'ready') entry.previewOnly = true;
  }
  const overflowNote = files.length > 5 ? `一次最多上传 5 份，已自动保留前 5 份，其余 ${files.length - 5} 份已忽略。` : '';
  renderUploadBatchDialog(overflowNote, Boolean(overflowNote));
}

function renderUploadBatchDialog(message = '', warning = false) {
  if (!uploadBatch) return;
  currentDialogJob = null;
  const stateMeta = {
    ready: { label: '待解析', tag: 'neutral', icon: 'upload' },
    parsing: { label: '解析中…', tag: 'info', icon: 'refresh' },
    parsed: { label: '解析成功 · 已入库', tag: 'success', icon: 'check' },
    invalid: { label: '不符合规则', tag: 'danger', icon: 'info' },
    failed: { label: '解析失败', tag: 'danger', icon: 'info' },
    duplicate: { label: '重复简历', tag: 'warning', icon: 'info' },
  };
  const parsingCount = uploadBatch.filter((entry) => entry.status === 'parsing').length;
  const rows = uploadBatch.map((entry, index) => {
    const meta = entry.status === 'parsed' && entry.previewOnly
      ? { label: '解析成功 · 仅预览', tag: 'success', icon: 'check' }
      : (stateMeta[entry.status] ?? stateMeta.ready);
    const failed = entry.status === 'failed' || entry.status === 'invalid';
    const removable = failed || entry.status === 'duplicate';
    const action = entry.status === 'parsed'
      ? `<span class="upload-batch-done">${icon('check')} ${entry.previewOnly ? '已解析' : '已入库'}</span>`
      : entry.status === 'parsing'
        ? `<span class="muted">正在解析…</span>`
        : removable
          ? btn('移除', 'remove-upload-batch', '', 'text danger', `data-index="${index}" ${parsingCount ? 'disabled' : ''}`)
          : btn('解析入库', 'parse-upload-batch', '', 'secondary', `data-index="${index}" ${parsingCount ? 'disabled' : ''}`);
    const hint = entry.status === 'parsed' && !entry.previewOnly ? '已解析并加入简历资料库，可在列表中查看。' : entry.message;
    return `<li class="upload-batch-item is-${entry.status}" data-index="${index}">
      <div class="upload-batch-icon">${icon(meta.icon)}</div>
      <div class="upload-batch-body">
        <div class="upload-batch-title"><strong>${escape(entry.file.name)}</strong><span class="tag ${meta.tag}">${meta.label}</span></div>
        <p class="upload-batch-message ${failed ? 'is-error' : ''}">${escape(hint)}</p>
      </div>
      <div class="upload-batch-action">${action}</div>
    </li>`;
  }).join('');
  const ready = uploadBatch.filter((entry) => entry.status === 'ready').length;
  const done = uploadBatch.filter((entry) => entry.status === 'parsed').length;
  const duplicateCount = uploadBatch.filter((entry) => entry.status === 'duplicate').length;
  const failedCount = uploadBatch.filter((entry) => entry.status === 'failed' || entry.status === 'invalid').length;
  showDialog('上传简历', `<div class="upload-batch">
    <p class="upload-batch-lead">请核对文件并点击「解析入库」，完成后自动加入简历资料库；异常文件可移除后重新上传。</p>
    <div class="upload-batch-summary">
      <span><b>${uploadBatch.length}</b> 份文件</span>
      <span class="is-ready"><b>${ready}</b> 待解析</span>
      ${parsingCount ? `<span class="is-ready"><b>${parsingCount}</b> 解析中</span>` : ''}
      <span class="is-done"><b>${done}</b> 已完成</span>
      ${duplicateCount ? `<span class="is-ready"><b>${duplicateCount}</b> 重复</span>` : ''}
      ${failedCount ? `<span class="is-failed"><b>${failedCount}</b> 需处理</span>` : ''}
    </div>
    ${message ? `<p class="notice ${warning ? 'warning' : ''} flush">${escape(message)}</p>` : ''}
    <ul class="upload-batch-list">${rows}</ul>
    <div class="upload-batch-footer">
      <p>移除只影响本次上传，不会删除资料库中已有简历。</p>
      <div class="actions">
        ${ready > 1 ? btn('一键全部解析', 'parse-all-upload-batch', 'spark', 'secondary', parsingCount ? 'disabled' : '') : ''}
        ${btn('确定', 'confirm-upload-batch', '', 'primary', parsingCount ? 'disabled' : 'autofocus')}
      </div>
    </div>
  </div>`, 'batch');
  const parseEntry = async (entry) => {
    if (!entry || entry.status !== 'ready') return '';
    entry.status = 'parsing';
    entry.message = '正在提取简历结构化信息…';
    renderUploadBatchDialog();
    try {
      await parseUploadBatchEntry(entry);
      return entry.file.name + ' ' + (entry.status === 'duplicate' ? '为重复简历，已自动跳过。' :
        '解析成功' + (entry.previewOnly ? '，已解析预览，正式简历已满未入库。' : '，已解析入库。'));
    } catch (error) {
      entry.status = 'failed';
      entry.message = '解析失败：' + (error?.message || '未知错误，请重新上传或改用粘贴文字。');
      return entry.file.name + ' 上传失败，可移除后重新上传。';
    }
  };
  document.querySelectorAll('[data-action="remove-upload-batch"]', dialog).forEach((button) => {
    button.onclick = () => {
      if (uploadBatch?.some((item) => item.status === 'parsing')) return;
      uploadBatch.splice(Number(button.dataset.index), 1);
      if (!uploadBatch.length) { uploadBatch = null; dialog.close(); return; }
      renderUploadBatchDialog();
    };
  });
  document.querySelectorAll('[data-action="parse-upload-batch"]', dialog).forEach((button) => {
    button.onclick = () => void withButton(button, async () => {
      const entry = uploadBatch?.[Number(button.dataset.index)];
      const feedback = await parseEntry(entry);
      if (uploadBatch) renderUploadBatchDialog(feedback);
    });
  });
  const parseAll = $('[data-action="parse-all-upload-batch"]', dialog);
  if (parseAll) parseAll.onclick = () => void withButton(parseAll, async () => {
    let lastFeedback = '';
    for (const entry of [...(uploadBatch ?? [])]) {
      if (entry.status === 'ready') lastFeedback = await parseEntry(entry);
    }
    if (uploadBatch) renderUploadBatchDialog(lastFeedback || '全部待解析简历已处理完成。');
  });
  $('[data-action="confirm-upload-batch"]', dialog).onclick = async () => {
    if (uploadBatch?.some((entry) => entry.status === 'parsing')) return;
    const latestParsed = uploadBatch?.slice().reverse().find((entry) => entry.status === 'parsed') ?? null;
    uploadBatch = null;
    dialog.close();
    if (!latestParsed) return;
    state = await api('state');
    resumeLibrary = await api('resumes');
    state = { ...state, resumes: resumeLibrary };
    if (latestParsed.previewOnly) {
      resumeSelectionInitialized = true;
      syncResumeLibrary();
      rerenderModePage();
      updateProfileProgress(null);
      return;
    }
    const active = resumeLibrary.find((item) => item.id === latestParsed.id) ?? resumeLibrary[0] ?? null;
    activeResumeId = active?.id ?? null;
    pendingResumeIds = active ? [active.id] : null;
    if (active) {
      showResumeInEditor(active);
      await restoreSavedResume(active.id);
      if (latestParsed.bytes) {
        selectedResume = { name: latestParsed.file.name, size: latestParsed.file.size, bytes: latestParsed.bytes };
        resumeReplacement = true;
      } else {
        selectedResume = null;
        resumeReplacement = false;
      }
    }
    resumeSelectionInitialized = true;
    repaintResumeFile();
    syncResumeLibrary();
    rerenderModePage();
    updateProfileProgress(null);
  };
}

async function parseUploadBatchEntry(entry) {
  const bytes = await entry.file.arrayBuffer();
  const fingerprint = resumeFingerprint(entry.file.name, bytes);
  const duplicate = resumeLibrary.find((item) => item.fingerprint === fingerprint);
  if (duplicate) {
    entry.status = 'duplicate';
    entry.message = `与资料库中的《${duplicate.name}》内容相同，已跳过，不会重复入库。`;
    return;
  }
  if (entry.previewOnly) {
    resumeReading = false;
    await parseAndFill($('#resume-form'), { resumeFile: entry.file });
    if (resumeFeedback?.error) throw new Error(resumeFeedback.text.replace(/^.*? · /, ''));
    entry.bytes = bytes;
    entry.status = 'parsed';
    entry.message = '已解析预览；正式简历已满 5 份，未加入资料库。';
    resumeReading = false;
    return;
  }
  const id = await parseResumeToLibrary(entry.file, '', { bytes, fingerprint });
  entry.id = id;
  entry.bytes = bytes;
  entry.status = 'parsed';
  entry.message = '已解析并加入资料库。';
  pendingResumeIds = [id];
  resumeLibrary = await api('resumes');
  state = { ...state, resumes: resumeLibrary };
  showResumeInEditor(resumeLibrary.find((item) => item.id === id));
  if (selectedResume?.url) URL.revokeObjectURL(selectedResume.url);
  selectedResume = { name: entry.file.name, size: entry.file.size, bytes };
  resumeReplacement = true;
  resumeFeedback = null;
  syncResumeLibrary();
  repaintResumeFile();
  renderMatchEditor();
  updateProfileProgress(null);
}

async function importResumeFiles(form, files) {
  if (resumeReading || busy) return;
  const incoming = [...(files ?? [])];
  if (!incoming.length) return;
  if (!editorMode || editorMode === 'manual') chooseMatchMode('resume', false);
  form.elements.resumeFile.value = '';
  openUploadBatchDialog(incoming);
}
function editResumeRecord(id) {
  const record = resumeLibrary.find((item) => item.id === id);
  if (!record) return;
  const proceed = () => {
    activeResumeId = id;
    pendingProfile = { ...(record.parsed ?? {}), id: state.profile.id };
    editorDrafts.resume = pendingProfile;
    editorMode = 'resume';
    showResumeIntake = false;
    dirtyProfileModes.add('resume');
    const panel = $('#profile-panel');
    if (panel) panel.open = true;
    renderMatchEditor();
    jumpTo($('#match-editor-title'));
  };
  if (profileHasEdits()) confirmDiscardProfile(proceed, '放弃修改并编辑这份简历');
  else proceed();
}
function previewResumeTextFrom(record) {
  currentDialogJob = null;
  const parsed = record?.parsed ?? {};
  const text = record?.sourceText || parsed.resumeSource || [
    ['姓名', parsed.personName], ['最近岗位', parsed.currentRole], ['教育经历', parsed.education || parsed.educationDetails],
    ['工作年限', parsed.years], ['目标岗位', (parsed.titles ?? []).join('、')], ['目标城市', (parsed.cities ?? []).join('、')],
    ['职业技能', (parsed.skills ?? parsed.skillLines ?? []).join('、')], ['职业概况', parsed.careerSummary],
    ['项目经验', parsed.projectExperience],
  ].filter(([, value]) => value).map(([label, value]) => label + '：' + value).join('\n');
  showDialog(record?.name || '简历文字', '<pre class="resume-text-preview">' + escape(text || '这份简历还没有填写内容。') + '</pre>', 'document');
}
async function previewResumeRecord(id) {
  if (id === '__legacy_text__') return previewResumeText();
  const record = resumeLibrary.find((item) => item.id === id);
  if (!record) return;
  const link = await desktop.resumeLinkInfo(id).catch(() => null);
  if (!link?.available) return previewResumeTextFrom(record);
  if (!pdfResume.test(record.name) && !imageResume.test(record.name)) return desktop.openResumeLink(id);
  if (/\.pdf$/i.test(record.name)) {
    const bytes = await desktop.readResumeLink(id);
    return openPdfPreview(new File([bytes], record.name, { type: 'application/pdf' }));
  }
  if (/\.(?:png|jpe?g|webp|bmp)$/i.test(record.name)) {
    const bytes = await desktop.readResumeLink(id);
    const extension = record.name.split('.').at(-1).toLowerCase();
    record.url = URL.createObjectURL(new Blob([bytes], { type: 'image/' + (extension === 'jpg' ? 'jpeg' : extension) }));
    return showDialog(record.name, '<img class="resume-preview-image" alt="简历原图" src="' + record.url + '">', 'document');
  }
  return previewResumeTextFrom(record);
}
function reuploadResumeRecord(id) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = resumeFormats;
  input.hidden = true;
  input.onchange = async () => {
    const file = input.files?.[0];
    input.remove();
    if (!file || resumeReading) return;
    resumeReading = true;
    resumeFeedback = { text: '正在重新解析 ' + file.name + '…' };
    refreshResumeLibrary();
    try {
      const record = await parseResumeToLibrary(file, id);
      const saved = await api('resumes');
      resumeLibrary = saved;
      state = await api('state');
      syncResumeLibrary();
      if (activeResumeId === record) {
        pendingProfile = { ...(resumeLibrary.find((item) => item.id === id)?.parsed ?? {}), id: state.profile.id };
        renderMatchEditor();
      }
      notify('简历已重新上传并解析。');
    } catch (error) { notify(error.message, true); }
    finally { resumeReading = false; resumeFeedback = null; refreshResumeLibrary(); }
  };
  document.body.append(input);
  input.click();
}
function removeResumeRecord(id) {
  if (id === '__legacy_text__') return removeResumeDialog();
  const record = resumeLibrary.find((item) => item.id === id);
  if (!record) return;
  currentDialogJob = null;
  showDialog('移除简历？', '<p>将移除「' + escape(record.name) + '」及其原件关联，并从所有求职意向中取消选用。</p>' +
    '<div class="actions spaced">' + btn('取消', 'cancel-resume-removal', '', 'secondary', 'autofocus') +
    btn('确认移除', 'confirm-resume-removal', 'trash', 'danger', `data-id="${escape(id)}"`) + '</div>');
  $('[data-action="cancel-resume-removal"]', dialog).onclick = () => dialog.close();
  const confirm = $('[data-action="confirm-resume-removal"]', dialog);
  confirm.onclick = () => void withButton(confirm, async () => {
    const remaining = await api('resume/remove', 'POST', { id });
    await desktop.saveResumeLink(id, null).catch(() => null);
    if (!remaining.length) await desktop.saveResumeLink(state.profile.id, null).catch(() => null);
    setSavedResume(null);
    portalSearchDraft = null;
    state = await api('state');
    if (activeResumeId === id) showResumeIntake = true;
    resetProfileDrafts();
    editorMode = null;
    if (jobTab !== 'manual') jobTab = 'upload';
    syncResumeLibrary();
    dialog.close();
    renderJobPage();
    notify('简历已移除。');
  });
}
async function toggleResumeLink(id) {
  const ids = new Set(linkedResumeIds());
  if (ids.has(id)) ids.delete(id); else ids.add(id);
  const linked = [...ids].slice(0, 5);
  await api('profile', 'POST', { ...state.profile, resumeIds: linked });
  state = await api('state');
  pendingResumeIds = null;
  syncResumeLibrary();
  updateProfileProgress(null);
  notify(ids.has(id) ? '已加入当前求职意向。' : '已从当前求职意向移除。');
  renderMatchEditor();
}
const savedEditorMode = () => hasResume(state.profile) && state.profile.matchBasis !== 'manual' ? 'resume' : 'manual';
const profileHasEdits = () => dirtyProfileModes.size > 0 || Boolean(resumePaste.trim()) || resumeReading;

function updateProfileProgress(form = $('#profile-form')) {
  const panel = $('#profile-progress');
  if (!panel) return;
  const profile = form ? readProfile(form) : pendingProfile ?? state.profile;
  const dirty = profileHasEdits();
  const hasAnyResume = jobTab === 'manual'
    ? Boolean(dirty && hasResume(profile))
    : resumeLibrary.some((item) => !isManualResumeRecord(item) || item.status === 'complete' || hasResume(item.parsed ?? {}));
  panel.hidden = !hasAnyResume;
  if (!hasAnyResume) return;
  const editingMissing = profileMissing(profile);
  const linked = resumeLibrary.filter((item) => linkedResumeIds().includes(item.id));
  const average = resumeLibrary.length ?
    Math.round(resumeLibrary.reduce((sum, item) => sum + resumeCompletion(item).percent, 0) / resumeLibrary.length) : 0;
  const manual = editorMode === 'manual' || profile.source === 'manual' || activeResumeRecord()?.source === 'manual';
  const missing = editingMissing;
  const complete = 6 - missing.length;
  const percent = Math.round(complete * 100 / 6);
  $('#profile-unsaved').hidden = !dirty;
  const saveStatus = $('.profile-save-status');
  if (saveStatus) saveStatus.hidden = !dirty;
  const progressLabel = jobTab === 'manual' ? '在线简历完成度' : '求职简历完成度';
  const label = $('#profile-progress-label', panel);
  if (label) label.textContent = progressLabel;
  panel.setAttribute('aria-label', progressLabel);
  $('progress', panel).value = percent;
  $('.profile-percent', panel).textContent = percent + '%';
  $('.profile-progress-count', panel).textContent = complete + '/6 项';
  const library = $('.profile-library-summary', panel);
  if (library) library.textContent = `已存 ${resumeLibrary.length} 份 · 当前选用 ${linked.length} 份`;
  const summary = $('.profile-missing', panel);
  const message = missing.length ? `待补齐：${missing.map(([label]) => label).join('、')}` : '匹配核心资料已齐全';
  if (summary.textContent !== message) summary.textContent = message;
  const hint = $('.profile-progress-hint', panel);
  if (hint) hint.hidden = true;
  $('[data-action="complete-profile"]', panel).hidden = !missing.length;
}

function resetProfileDrafts() {
  activeResumeId = null;
  pendingResumeIds = null;
  pendingProfile = resumePreview = null;
  editorDrafts.resume = editorDrafts.manual = null;
  dirtyProfileModes.clear();
  resumeRequest++;
  resumeReading = false;
  releaseResumeFile();
  resumeFeedback = null;
  resumePaste = setupError = '';
  updateProfileProgress(null);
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
  if (form && editorMode) editorDrafts[editorMode] = readProfile(form);
  if (mode === 'manual') {
    jobTab = 'manual';
    const savedManual = hasSystemResume() && state.profile?.matchBasis === 'manual' ? state.profile : null;
    pendingProfile = editorDrafts.manual ?? (savedManual ? { ...savedManual } : blankProfile());
    activeResumeId = null;
  } else {
    jobTab = 'upload';
    if (isManualResumeRecord(activeResumeRecord())) activeResumeId = null;
    pendingProfile = editorDrafts.resume ?? (mode === 'resume' && pendingProfile?.id === '' ? pendingProfile : (hasSystemResume() ? state.profile : blankProfile()));
  }
  editorMode = mode;
  showResumeIntake = showUpload && mode === 'resume';
  if ($('#profile-panel')) $('#profile-panel').open = true;
  setupError = '';
  renderMatchEditor();
}
function rerenderModePage() {
  skipRenderDraftCapture = true;
  try { renderJobPage(); } finally { skipRenderDraftCapture = false; }
}
function setJobTab(tab) {
  if (busy) return;
  const form = $('#profile-form');
  if (form && editorMode) editorDrafts[editorMode] = readProfile(form);
  jobTab = tab;
  if (tab === 'upload') {
    editorMode = 'resume';
    showResumeIntake = true;
    if (isManualResumeRecord(activeResumeRecord())) activeResumeId = null;
    pendingProfile = editorDrafts.resume ?? (activeResumeId ? { ...(activeResumeRecord()?.parsed ?? {}), id: state.profile.id } : (hasSystemResume() ? state.profile : blankProfile()));
  } else if (tab === 'manual') {
    editorMode = 'manual';
    showResumeIntake = false;
    const manuals = resumeLibrary.filter(isManualResumeRecord);
    if (!manuals.some((item) => item.id === activeResumeId)) activeResumeId = manuals[0]?.id ?? null;
    pendingProfile = editorDrafts.manual ?? (activeResumeId ? { ...(activeResumeRecord()?.parsed ?? {}), id: state.profile.id } :
      hasSystemResume() && state.profile?.matchBasis === 'manual' ? { ...state.profile } : blankProfile());
  }
  setupError = '';
  rerenderModePage();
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
    rerenderModePage();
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

function intentReview(profile = {}) {
  const missing = [];
  if (!profile?.titles?.length) missing.push('目标岗位');
  if (!profile?.cities?.length && !profile?.regions?.length) missing.push('工作地点');
  const salary = Number(profile?.minSalary) || Number(profile?.maxSalary);
  const city = residenceCity(profile?.residence);
  const salaryNote = salary ? '' : resumePreview?.salaryText ? `简历标注「${escape(resumePreview.salaryText)}」，留空默认不限薪资` : '薪资留空默认不限';
  return `<div class="intent-review ${missing.length ? 'needs-review' : ''}">
    <p>${missing.length ? '待确认：' + missing.join('、') : '岗位与城市已就绪'}${salaryNote ? ' · ' + salaryNote : ''}</p>
    ${city && !profile?.cities?.length ? btn('填入现居城市', 'residence-city', '', 'text') : ''}</div>`;
}

function renderMatchEditor() {
  const container = $('#match-editor');
  if (!container) return;
  const profile = editorMode === 'manual' ? (pendingProfile ?? editorDrafts.manual ?? blankProfile()) : (pendingProfile ?? state.profile);
  for (const [action, tab] of [['resume-profile', 'upload'], ['manual-profile', 'manual'], ['skip-setup', 'jobs']]) {
    $(`[data-action="${action}"]`, main)?.setAttribute('aria-pressed', String(jobTab === tab));
  }
  const intake = $('#resume-intake');
  if (intake) intake.hidden = jobTab !== 'upload';
  repaintResumeFile();
  if (!editorMode || editorMode === 'resume' && !resumePreview && !hasResume(profile)) {
    container.innerHTML = '';
    updateProfileProgress(null);
    return;
  }
  const fromResume = editorMode === 'resume';
  const manualProfileCard = fromResume ? '' : `<details class="panel pad module-section" open><summary><h2>基本信息</h2></summary>
    <div class="form-grid">
      ${field('姓名', input('personName', profile.personName, 'maxlength="80" placeholder="选填"'))}
      ${field('最近岗位', input('currentRole', profile.currentRole, 'maxlength="150" placeholder="例如 产品经理、数据分析师"'))}
      ${field('教育经历与专业', textArea('educationDetails', profile.educationDetails, 'rows="2" maxlength="12000" data-autogrow placeholder="例如 西安科技大学 · 计算机科学与技术 · 本科"'), '', true)}
      ${field('居住地', input('residence', profile.residence, 'maxlength="200" placeholder="选填"'))}
      ${field('手机或电话', input('phone', profile.phone, 'type="tel" maxlength="40" placeholder="选填"'))}
      ${field('邮箱', input('email', profile.email, 'inputmode="email" maxlength="200" placeholder="选填"'))}
    </div></details>`;

  const work = profile.workHistory ?? [];
  const enabled = state.sources.filter((item) => item.enabled).length;
  const intentLine = label => (profile.resumeIntent ?? []).find(line => line.startsWith(label + '：'))?.slice(label.length + 1).trim() ?? '';
  const workSection = `<details class="panel pad module-section work-section-card" open><summary><h2 id="resume-work-title" tabindex="-1">工作经历${work.length ? ` <span class="section-count-badge">${work.length}</span>` : ''}</h2></summary>
    <div class="section-top work-toolbar"><div class="actions">${work.length > 1 ? btn('展开全部', 'expand-work', '', 'text') + btn('折叠全部', 'collapse-work', '', 'text') : ''}${btn('添加经历', 'add-work', 'plus', 'text')}</div></div>
    ${work.length ? '<ol class="work-list">' + work.map(workCard).join('') + '</ol>' :
      `<p class="muted">${fromResume ? '暂未识别到工作经历，可手动添加。' : '添加工作经历后，匹配将结合经验年限与职责内容。'}</p>`}
  </details>`;
  const aiSummaryBtn = fromResume && desktop && state.funnel?.configured ? btn('AI 提炼概况', 'desktop-profile-summary', 'spark', 'secondary') : '';
  const hasCareerExtra = Boolean(profile.projectExperience || profile.capabilities?.length || profile.resumeAchievements?.length || (!fromResume && profile.careerSummary));
  const careerSection = `<details class="panel pad source-resume module-section" ${hasCareerExtra ? 'open' : ''}>
    <summary><h2>项目经验与补充概况</h2></summary>
    ${aiSummaryBtn ? `<div class="actions career-ai-bar">${aiSummaryBtn}</div>` : ''}
    <div class="form-grid">
      ${field('个人优势 / 职业概况', textArea('careerSummary', profile.careerSummary, 'rows="2" maxlength="12000" data-autogrow placeholder="提炼核心背景、行业经验与方法论"'), '', true)}
      ${field('项目或实践经验', textArea('projectExperience', profile.projectExperience, 'rows="3" maxlength="24000" data-autogrow placeholder="项目名称、担任角色、核心方案与交付成果"'), '', true)}
      ${field('专业能力（每行一条）', textArea('capabilities', (profile.capabilities ?? []).join('\n'), 'rows="2" maxlength="24000"'), '', true)}
      ${field('代表成果（每行一条）', textArea('resumeAchievements', (profile.resumeAchievements ?? []).join('\n'), 'rows="2" maxlength="24000"'), '', true)}
    </div></details>`;
  const manualRecord = activeResumeRecord();
  const isManualResume = !fromResume && (editorMode === 'manual' || manualRecord?.source === 'manual' || profile.source === 'manual');
  const leadNote = manualRecord?.source === 'manual'
    ? '正在编辑「' + escape(manualRecord.name) + '」，可随时保存草稿。'
    : '';
  const showPayAdvanced = (profile.currency && profile.currency !== 'CNY') || profile.period === 'year' || Boolean(profile.regions?.length);
  container.innerHTML = `<section class="match-editor" aria-labelledby="match-editor-title">
    <div class="section-top match-editor-head">
      <div>
        <h2 id="match-editor-title" tabindex="-1">${fromResume ? '在线简历与匹配条件' : isManualResume ? '在线填写简历' : '求职匹配条件'}</h2>
        ${leadNote ? `<p class="review-next">${leadNote}</p>` : ''}
      </div>
      <div class="actions match-editor-tools setup-review-nav">
        ${fromResume ? btn('定位工作经历', 'jump-work', '', 'text') + btn('去核对求职条件', 'jump-conditions', 'chevron', 'text') +
      (currentResumeFile() && (pdfResume.test(currentResumeFile().name) || imageResume.test(currentResumeFile().name) || !resumeLibrary.some((item) => item.id === activeResumeId))
        ? btn('预览原件', 'preview-resume', 'file', 'text') : '') +
      (profile.resumeSource ? btn('重新解析原文', 'reparse-resume', 'refresh', 'text') : '') : ''}
        ${profileSelector(profile)}
      </div>
    </div>
    ${fromResume && resumePreview ? '<p class="notice setup-notice">' + escape(resumePreview.message) + '</p>' : ''}
    ${setupError ? '<p id="setup-error" class="notice warning setup-notice" tabindex="-1" role="alert">' + escape(setupError) + '</p>' : ''}
    <form data-form="profile" id="profile-form">
      <div class="setup-review">
        <div class="stack resume-main-column">
          ${fromResume ? `<details class="panel pad setup-profile-card module-section" open><summary>
              <h2>候选人档案</h2>
            </summary>
            <div class="resume-card-stack">
              <div id="resume-hero-card">${renderCandidateHero(profile)}</div>
              <details class="setup-disclosure resume-private"><summary>编辑基本资料、学历与联系方式</summary>
                <div class="form-grid">
                  ${field('姓名', input('personName', profile.personName, 'maxlength="80"'), reviewHint('personName', profile.personName))}
                  ${field('当前或最近岗位', input('currentRole', profile.currentRole, 'maxlength="150"'), reviewHint('currentRole', profile.currentRole))}
                  ${field('性别', input('gender', profile.gender, 'maxlength="30"'))}
                  ${field('年龄', input('personalAge', profile.personalAge, 'maxlength="8" inputmode="numeric"'))}
                  ${field('出生日期', input('birthDate', profile.birthDate, 'maxlength="20" placeholder="YYYY-MM-DD"'), reviewHint('birthDate', profile.birthDate))}
                  ${field('居住地', input('residence', profile.residence, 'maxlength="200"'), reviewHint('residence', profile.residence))}
                  ${field('手机或电话', input('phone', profile.phone, 'type="tel" maxlength="40"'))}
                  ${field('邮箱', input('email', profile.email, 'inputmode="email" maxlength="200"'))}
                  ${field('教育经历与专业', textArea('educationDetails', profile.educationDetails, 'rows="2" maxlength="12000" data-autogrow'), reviewHint('educationDetails', profile.educationDetails), true)}
                  ${field('社交账号与个人链接（每行一项）', textArea('socialAccounts', (profile.socialAccounts ?? []).join('\n'), 'rows="2" maxlength="15000"'), '', true)}
                </div></details>
              <div class="resume-section-block">
                <div class="resume-block-head"><h3>专业技能</h3></div>
                <div id="resume-skills">${renderResumeSkills(profile.skillLines, profile.skills)}</div>
                <details class="setup-disclosure"><summary>编辑技能词</summary>
                  <div class="form-grid">
                    ${field('技能描述原文（每行一项）', textArea('skillLines', (profile.skillLines ?? []).join('\n'), 'rows="3" maxlength="24000"'), '', true)}
                    ${field('匹配关键词', textArea('skills', (profile.skills ?? []).join('、'), 'rows="2" maxlength="12000" placeholder="例如 Axure、SQL、项目管理"'), reviewHint('skills', (profile.skills ?? []).length, '顿号、逗号或换行分隔'), true)}
                  </div></details>
              </div>
              ${profile.careerSummary ? `<div class="resume-section-block resume-strengths-block">
                <div class="resume-block-head"><h3>个人优势</h3></div>
                ${renderSummaryPreview(profile.careerSummary)}
              </div>` : ''}
            </div>
          </details>` : `
          ${manualProfileCard}
          <section class="panel pad resume-skills-panel">
            <div class="resume-block-head"><h2>职业技能</h2></div>
            <div id="resume-skills">${renderResumeSkills(profile.skillLines, profile.skills)}</div>
            <details class="setup-disclosure" ${!(profile.skills?.length || profile.skillLines?.length) ? 'open' : ''}><summary>编辑技能词</summary>
              <div class="form-grid">
                ${field('技能关键词', textArea('skills', (profile.skills ?? []).join('、'), 'rows="2" maxlength="12000" placeholder="例如 SQL、Python、产品设计"'), '用于与岗位描述比对', true)}
                ${field('技能补充说明（选填）', textArea('skillLines', (profile.skillLines ?? []).join('\n'), 'rows="2" maxlength="24000"'), '', true)}
              </div></details>
          </section>`}
          ${workSection}
          ${careerSection}
          ${fromResume && profile.resumeSections?.length ? `<section class="panel pad resume-supplements"><h2 class="span2">其他简历章节</h2>
            ${profile.resumeSections.map(section => `<details class="setup-disclosure source-resume"><summary>${escape(section.title)}</summary><pre class="resume-text-preview">${escape(section.lines.join('\n'))}</pre></details>`).join('')}</section>` : ''}
        </div>

        <aside class="setup-intent-rail">
          <section class="panel pad setup-intent-card">
            <div class="section-top"><h2>求职意向与匹配条件</h2></div>
            ${fromResume ? '<div id="intent-review" aria-live="polite">' + intentReview(profile) + '</div>' : ''}
            ${fromResume && profile.resumeIntent?.length ? '<details class="setup-disclosure source-resume intent-raw-box"><summary>简历原文意向</summary><pre class="resume-text-preview">' + escape(profile.resumeIntent.join('\n')) + '</pre></details>' : ''}
            <div class="form-grid">
              ${field('方案名称', input('name', profile.name, 'maxlength="50" placeholder="例如 西安产品经理"'), '', true)}
              ${field('目标岗位', input('titles', (profile.titles ?? []).join('，'), 'placeholder="多个岗位用逗号分隔"'), fromResume ? reviewHint('titles', (profile.titles ?? []).length) : '', true)}
              ${field('目标城市', input('cities', (profile.cities ?? []).join('，'), 'placeholder="例如 西安、上海"'), fromResume ? reviewHint('cities', (profile.cities ?? []).length) : '')}
              ${field('快速选城', dropdown('cityChoice', { '': '从列表选择', ...Object.fromEntries(cityChoices.map((city) => [city, city])) }, '', 'id="city-choice"'))}
              <section class="span2 location-districts"><h3>区县范围</h3><div id="district-options">${renderDistricts(cityTerms(profile.cities), profile.districts ?? [])}</div></section>
              ${field('工作年限（年）', input('years', profile.years ?? '', 'type="number" min="0" max="80" step="0.1" placeholder="例如 5"'), fromResume ? yearsHint(profile) : '')}
              ${field('最高学历', dropdown('education', degreeOptions, profile.education), fromResume ? reviewHint('education', profile.education) : '')}
              ${field('期望薪资区间', dropdown('payPreset', payPresets(profile.period), ''), '', true)}
              ${field('薪资下限', input('minSalary', profile.invalidSalary ? profile.rawMinSalary : profile.minSalary || '', 'placeholder="如 15K，留空不限"'))}
              ${field('薪资上限', input('maxSalary', profile.invalidSalary ? profile.rawMaxSalary : profile.maxSalary || '', 'placeholder="如 25K，可留空"'))}
            </div>
            <details class="setup-disclosure" ${showPayAdvanced ? 'open' : ''}><summary>币种、周期与地区扩展</summary>
              <div class="form-grid">
                ${field('币种', dropdown('currency', currencies, profile.currency))}
                ${field('计薪周期', dropdown('period', { month: '月薪', year: '年薪' }, profile.period))}
                ${field('输入单位', '<select name="payUnit" data-previous="1"><option value="1">元（¥）</option><option value="1000">K（千）</option><option value="10000">万</option></select>', '', true)}
                ${field('跨城地区（选填）', input('regions', (profile.regions ?? []).join('，'), 'placeholder="例如 长三角、珠三角"'), '', true)}
              </div></details>
            <details class="setup-disclosure"><summary>行业与到岗偏好（选填）</summary><div class="form-grid">
              ${field('期望行业', input('industry', intentLine('期望行业'), 'maxlength="80" placeholder="例如 互联网、信息化"'))}
              ${field('到岗时间', input('availability', intentLine('到岗时间'), 'maxlength="60" placeholder="例如 随时到岗"'))}
              ${field('求职状态', dropdown('jobStatus', { '': '不限', '在职看机会': '在职看机会', '离职随时到岗': '离职随时到岗', '在校生': '在校生' }, intentLine('求职状态')), '', true)}
            </div></details>
            <details class="setup-disclosure"><summary>排除词与高级过滤</summary><div class="form-grid">
              ${field('工作方式', dropdown('remote', { any: '不限', allow: '可接受远程', only: '仅远程', no: '排除全远程' }, profile.remote))}
              ${field('用工类型', dropdown('type', types, profile.type))}
              ${field('学历要求上限', dropdown('maxDegree', { ...degreeOptions, '': '不限' }, profile.maxDegree))}
              ${field('最低匹配分（%）', input('minMatch', profile.minMatch, 'type="number" min="0" max="100"'))}
              ${field('排除公司', input('excluded', (profile.excluded ?? []).join('，'), 'placeholder="逗号分隔"'), '', true)}
              ${field('排除关键词', input('blockedTerms', (profile.blockedTerms ?? []).join('，'), 'placeholder="例如 外包、驻场、大小周"'), '', true)}
              <label class="check span2"><input type="checkbox" name="showUncertain" ${profile.showUncertain ? 'checked' : ''}>保留信息待确认的岗位</label>
            </div></details>
            ${desktop ? '' : `<p class="form-note setup-source">${enabled ? enabled + ' 个来源已启用自动同步。' : '当前没有启用自动同步的来源。'} <a href="#sources">查看来源</a></p>`}
          </section>
        </aside>
      </div>
      <div class="setup-footer actions">
        ${btn('收起表单', 'close-editor', '', 'text')}
        ${isManualResume ? btn('保存草稿', 'save-manual-draft', 'bookmark', 'secondary') : ''}
        <button type="button" class="profile-unsaved profile-save-status" data-action="locate-unsaved" hidden>有未保存的修改</button>
        <button class="button primary" type="submit" value="${desktop ? 'save' : 'search'}">${desktop ? '保存求职条件' : '保存并查找岗位'} ${icon('chevron')}</button>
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
  if (!resumeLibrary.length && !resumeReplacement) return null;
  if (resumeReplacement) return selectedResume;
  if (!savedResume?.linked || pendingProfile?.id === '') return null;
  const linkedIds = linkedResumeIds();
  return savedResume.profileId === state.profile.id || linkedIds.includes(savedResume.profileId) ? savedResume : null;
}

function parsedResumeText() {
  if (resumeReplacement) return editorDrafts.resume?.resumeSource ?? '';
  return pendingProfile?.id === '' ? '' : state.profile.resumeSource ?? '';
}

function selectedResumeCard() {
  if (editorMode === 'manual') return '';
  const resume = currentResumeFile();
  const text = parsedResumeText();
  if (!resume && !text) return '';
  const name = resume?.name ?? '我的简历';
  const format = name.includes('.') ? name.split('.').at(-1).toUpperCase() : '';
  const available = Boolean(resume && resume.available !== false);
  const detail = available ? (resumeReplacement ? '已解析' : '已保存到简历资料库') + ' · ' + Math.max(1, Math.round(resume.size / 1024)) + ' KB' :
    resume ? '简历文件暂时无法读取，请从上方列表重新选择。' : '当前仅录入文字内容。';
  return `<article class="resume-library-item is-current" aria-label="当前编辑的简历">
    <div class="resume-library-select">
      <span class="resume-library-name"><strong>${escape(name)}</strong>${tag('当前编辑', 'neutral')}${format ? tag(format, 'neutral resume-file-format') : ''}</span>
      <span class="resume-library-meta">${escape(detail)}</span>
    </div>
    <div class="resume-library-progress" aria-hidden="true"></div>
    <div class="actions resume-library-actions"></div></article>`;
}

function repaintResumeFile() {
  const panel = $('#selected-resume');
  if (panel) {
    panel.innerHTML = selectedResumeCard();
    panel.hidden = !panel.firstElementChild;
  }
  const form = $('#resume-form');
  if (!form) return;
  $('#resume-drop', form).hidden = jobTab !== 'upload';
  if (form.elements.resumeFile) form.elements.resumeFile.disabled = resumeReading;
  document.querySelectorAll('form[data-form="resume"], form[data-form="resume-paste"]').forEach((item) => {
    const submit = $('button[type="submit"]', item);
    if (submit) submit.disabled = resumeReading;
  });
  const reparse = $('[data-action="reparse-resume"]', main);
  if (reparse) reparse.hidden = !parsedResumeText();
  const status = $('#import-status');
  status.textContent = resumeFeedback?.text ?? '';
  status.hidden = !status.textContent;
  for (const name of ['failed', 'resume-file-error']) status.classList.toggle(name, Boolean(resumeFeedback?.error));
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
  showDialog('移除简历？', `<p>将移除工作台中的简历文件和预览文字。如果这是最后一份简历，相关解析内容也会一并清除。</p>
    <div class="actions spaced">${btn('取消', 'cancel-resume-removal', '', 'secondary', 'autofocus')}
    ${btn('移除简历', 'confirm-resume-removal', '', 'danger')}</div>`);
  $('[data-action="cancel-resume-removal"]', dialog).onclick = () => dialog.close();
  const confirm = $('[data-action="confirm-resume-removal"]', dialog);
  confirm.onclick = () => void withButton(confirm, async () => {
    if (currentResumeFile() !== resume) return;
    if (resumeReplacement) {
      releaseResumeFile();
      setSavedResume(null);
      resumeReplacement = true;
    } else {
      const { id } = state.profile;
      await desktop.saveResumeLink(id, null);
      setSavedResume(null);
      try {
        if (!resumeLibrary.length) {
          await api('resume/clear', 'POST', {});
          state = await api('state');
        } else {
          const { profile } = await api('profile', 'POST', { id, resumeSource: '' });
          state.profile = profile;
        }
      } finally { repaintResumeFile(); }
    }
    resumePreview = null;
    portalSearchDraft = null;
    for (const draft of [pendingProfile, editorDrafts.resume, editorDrafts.manual]) {
      if (draft) draft.resumeSource = '';
    }
    dialog.close();
    if (editorMode === 'resume') {
      showResumeIntake = true;
      $('#resume-intake').hidden = false;
    }
    repaintResumeFile();
    refreshResumeLibrary();
    refreshBoardOverview();
    updateProfileProgress(null);
    const source = $('#resume-intake').hidden ? $('[data-action="resume-profile"]') : $('#resume-form').elements.resumeFile;
    source?.focus({ preventScroll: true });
    notify('简历已移除，相关解析内容已清除。');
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
    <canvas aria-label="PDF 原版式预览"></canvas></div>`, 'document');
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
    if (task && pdfPreview?.task !== task) await task.destroy().catch(() => { });
  }
}

function releasePdfPreview() {
  const preview = pdfPreview;
  pdfPreview = null;
  if (preview) void preview.task.destroy().catch(() => { });
}

async function parseAndFill(form, values, { reparse = false } = {}) {
  const file = values.resumeFile;
  if (resumeReading || busy) return;
  const request = ++resumeRequest;
  if (!reparse) resumePaste = values.resumeText ?? '';
  const hasFile = Boolean(file?.name);
  resumeReading = true;
  resumeFeedback = { text: hasFile ? '正在读取 ' + file.name + '…' : '正在读取简历…' };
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
    resumeFeedback = hasFile ? null : { text: reparse ? '已按简历原文重新解析。' : '已解析简历文字。' };
    if (busy) return;
    const profileForm = $('#profile-form');
    const draft = { ...(profileForm && editorMode === 'resume' ? readProfile(profileForm) : editorDrafts.resume ?? (pendingProfile?.id === '' ? pendingProfile : state.profile)) };
    for (const key of ['personName', 'birthDate', 'residence', 'gender', 'personalAge', 'phone', 'email', 'socialAccounts', 'currentRole', 'education', 'years', 'yearsSource',
      'educationDetails', 'skills', 'workHistory', 'careerSummary', 'projectExperience', 'skillLines', 'capabilities', 'resumeAchievements', 'resumeIntent', 'resumeSections']) {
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
        (result.ocrPages ? '有 ' + result.ocrPages + ' 页通过本机文字识别，请对照原件核对姓名、日期和数字。' : '') + suggestions + salary,
    };
    if (editorMode === 'manual') return;
    pendingProfile = draft;
    editorMode = 'resume';
    setupError = '';
    if ($('#match-editor')) {
      renderMatchEditor();
    }
  } catch (error) {
    if (request !== resumeRequest) return;
    resumeFeedback = { text: hasFile ? file.name + ' · ' + error.message : error.message, error: true };
  } finally {
    if (request === resumeRequest) {
      resumeReading = false;
      if (form.elements.resumeFile) form.elements.resumeFile.value = '';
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
const taskStates = { queued: '排队中', running: '同步中', waiting: '等待原站验证', suspended: '已暂停', done: '已完成', cancelled: '已取消' };

function smartConnectIntent() {
  const intent = boardIntent() || {};
  const title = [...(intent.titles ?? [])].find((item) => String(item).trim());
  const city = [...(intent.cities ?? [])].find((item) => String(item).trim());
  if (!title) throw new Error('请先保存求职岗位，再智能接入来源。');
  return { title: String(title).slice(0, 120), city: city ? String(city).slice(0, 120) : '' };
}

function confirmAdapterInstall(rule, proceed) {
  const name = rule?.name || '该来源';
  const detail = [['许可说明', rule?.permissionUrl || '未填写'], ['岗位列表', rule?.startUrl || rule?.url || '来源首页']]
    .map(([label, value]) => `<div><span>${label}</span><br>${escape(value)}</div>`).join('');
  confirmJobAction('确认接入授权来源',
    `<p>确认「${escape(name)}」允许本工作台按以下地址自动读取岗位？</p><div class="auth-confirm">${detail}</div>
     <p class="form-note">接入后可在「定时任务」选择这个来源。</p>`,
    '确认接入', async () => {
      await api('adapter/install', 'POST', { ...rule, confirmed: true });
      await proceed();
    });
}

async function afterAdapterInstall(message) {
  state = await api('state');
  if (page === 'sources') renderSources();
  if (page === 'tasks') void refreshTasks();
  notify(message);
}

async function smartConnectSource(id) {
  const intent = hasSystemResume() ? (boardIntent() || {}) : {};
  const title = [...(intent.titles ?? [])].find((item) => String(item).trim());
  const city = [...(intent.cities ?? [])].find((item) => String(item).trim());
  if (!title) {
    await openAdapterHub('smart', { presetSourceId: id });
    return;
  }
  const cleanIntent = { title: String(title).slice(0, 120), city: city ? String(city).slice(0, 120) : '' };
  const rule = await api('adapter/smart', 'POST', { id, ...cleanIntent });
  confirmAdapterInstall(rule, () => afterAdapterInstall(`已按「${cleanIntent.title}${cleanIntent.city ? ' · ' + cleanIntent.city : ''}」生成岗位列表并接入。`));
}

function sourceRow(item) {
  const attrs = 'data-id="' + escape(item.id) + '"';
  const authAttrs = 'data-id="' + escape(item.authorizationId || item.id) + '"';
  const jobAttrs = 'data-id="' + escape(item.authorizationId || item.id) + '"';
  const pending = item.loginPending && !item.authenticated;
  const loginLabels = {
    '待原站确认': '登录未确认', '未检测到登录凭据': '未登录', '已检测到登录凭据': '已登录',
    '本次登录已确认': '已登录', '登录已手动确认': '已手动确认', '暂时无法读取登录状态': '暂无法读取'
  };
  const login = pending ? '待确认登录' : loginLabels[item.state] || item.state;
  const openLabel = item.windowOpen ? '返回原站' : item.authenticated ? '继续找岗位' : '打开原站';
  return `<article class="source-card source-row${item.windowOpen ? ' is-open' : ''}" data-source-key="${escape(item.id)}">
    <div class="source-identity"><span class="source-mark">${icon('layers')}</span><div class="source-card-title"><h3>${escape(item.name)}${item.authorized ? tag('已授权同步', 'source-signed-in') : ''}${item.removeId ? tag('自定义网站', 'neutral') : ''}</h3>
      <small>${item.windowOpen ? '原站窗口已打开' : item.authorized ? '手动提取与授权同步' : '浏览与手动导入'}</small></div></div>
    <div class="source-account"><span class="source-cell-label">账号</span>
      ${item.canLogin ? tag(login, pending ? 'warning' : item.authenticated ? 'source-signed-in' : 'neutral', item.state) : '<small class="muted">无需登录操作</small>'}
      ${item.canLogin && !item.authenticated ? btn(pending ? '确认登录' : '登录账号', pending ? 'account-confirm' : 'account-login', '', 'text', attrs) : ''}</div>
    <div class="source-library"><span class="source-cell-label">已导入</span>
      ${item.jobCount ? btn(`<strong>${item.jobCount}</strong><span> 条岗位</span>${icon('chevron')}`, 'account-jobs', '', 'text', jobAttrs + ' aria-label="查看已导入的 ' + escape(item.name) + ' 岗位"') : '<span class="muted">0 条岗位</span>'}</div>
    <div class="source-row-actions"><div class="actions">
      ${item.windowOpen ? btn('提取当前页', 'account-capture', 'file', 'primary', attrs) : ''}
      ${btn(openLabel, 'account-browse', 'external', item.windowOpen ? 'secondary' : 'primary', attrs)}
      ${item.canPasteLink ? btn('粘贴岗位链接', 'account-paste', 'link', 'text', attrs) : ''}
      ${item.canSmartConnect && !item.authorized ? btn('导入授权', 'source-smart-connect', 'spark', 'text', attrs + ' title="按当前求职意向生成筛选后的岗位列表并导入授权"') : ''}
      ${item.exportId && item.removeId ? btn('导出规则', 'adapter-export', 'download', 'text', 'data-id="' + escape(item.exportId) + '"') : ''}
      ${item.revokeId ? btn('撤销授权', 'adapter-revoke', '', 'text', authAttrs) : ''}
      ${item.removeId ? btn('移除', 'adapter-remove', '', 'text resume-remove', 'data-id="' + escape(item.removeId) + '" data-name="' + escape(item.name) + '"') : ''}</div></div></article>`;
}

function sourceImportCard(item) {
  const attrs = 'data-id="' + escape(item.id) + '"';
  const articleReady = state.funnel.configured;
  const help = item.article
    ? (articleReady ? '粘贴推文正文或上传招聘长图，提取职位并核对入库。' : '配置 AI 模型后可解析公众号推文与招聘长图。')
    : '粘贴小程序职位分享链接，自动识别并带入岗位信息。';
  return `<article class="source-import-card" data-source-key="${escape(item.id)}">
    <div class="source-import-head"><span class="source-mark">${icon(item.article ? 'file' : 'link')}</span><h3>${escape(item.name)}</h3></div>
    <p class="source-import-desc">${help}</p>
    <div class="actions source-import-actions">${item.article ? articleReady ? btn('导入文章', 'source-article', '', 'secondary', attrs) : '<a class="button secondary" href="#models">配置 AI 模型</a>' : ''}
      ${item.mini ? btn('导入分享链接', 'source-mini', '', 'secondary', attrs) : ''}
      ${item.jobCount ? btn(`查看已导入 ${item.jobCount} 条`, 'account-jobs', '', 'text', attrs) : ''}</div></article>`;
}

async function refreshSources() {
  const token = ++sourcesVersion;
  try {
    const [{ accounts }, latestState] = await Promise.all([api('accounts'), api('state')]);
    state = latestState;
    if (page !== 'sources' || token !== sourcesVersion || !$('#account-list')) return;
    const sourceFocus = document.activeElement.closest('[data-source-key]');
    const action = document.activeElement.dataset.action;
    const visibleIds = new Set(accounts.map(item => item.id));
    const sites = accounts.filter(item => !item.importOnly && (!item.baseId || !visibleIds.has(item.baseId)));
    const imports = accounts.filter(item => item.article || item.mini);
    const signedInCount = sites.filter(item => item.authenticated).length;
    const authorizedCount = sites.filter(item => item.authorized).length;
    const importedCount = accounts.reduce((sum, item) => sum + (item.baseId && visibleIds.has(item.baseId) ? 0 : (item.jobCount || 0)), 0);
    const summary = $('#sources-summary');
    if (summary) {
      summary.innerHTML = `<span class="source-kpi-pill">招聘渠道 <b>${sites.length}</b></span>` +
        `<span class="source-kpi-pill${signedInCount ? ' is-ready' : ''}">已确认登录 <b>${signedInCount}</b></span>` +
        `<span class="source-kpi-pill${authorizedCount ? ' is-ready' : ''}">已授权同步 <b>${authorizedCount}</b></span>` +
        `<span class="source-kpi-pill">累计导入 <b>${importedCount}</b> 条</span>` +
        (authorizedCount ? `<a class="button text" href="#tasks">${icon('clock')}配置定时同步</a>` : '');
    }
    $('#account-list').innerHTML = sites.length ? '<div class="source-directory-head" aria-hidden="true"><span>网站</span><span>账号</span><span>已导入</span><span>岗位操作</span></div>' + sites.map(sourceRow).join('') :
      '<p class="muted">导入来源配置后即可打开原站。</p>';
    $('#import-list').innerHTML = imports.map(sourceImportCard).join('');
    $('#import-channels').hidden = !imports.length;
    const onlineNode = $('#website-results');
    if (onlineNode && !onlineNode.contains(document.activeElement)) onlineNode.innerHTML = renderWebsiteResults();
    if (sourceFocus && action) $(`[data-source-key="${CSS.escape(sourceFocus.dataset.sourceKey)}"] [data-action="${CSS.escape(action)}"]`, main)?.focus({ preventScroll: true });
  } catch (error) {
    if (page === 'sources' && token === sourcesVersion && $('#account-list')) {
      $('#account-list').textContent = '读取来源失败。' + error.message;
    }
  }
}

function renderSources() {
  main.innerHTML = header('来源与账号', '连接招聘网站、确认登录状态，管理多渠道职位导入。',
    btn('智能接入网站', 'smart-adapter', 'plus', 'secondary') + btn('导入规则', 'adapter-install', 'upload', 'text'), true) +
    `<div class="stack sources-workspace spaced">
      <section class="panel pad source-directory-panel"><div class="section-top source-directory-top">
          <div><h2>招聘网站</h2><p>打开原站浏览提取、粘贴职位链接，或授权后交给定时任务自动同步。</p></div>
          <div id="sources-summary" class="sources-summary-strip"></div>
        </div>
        <div id="account-list" class="source-cards source-directory"><p class="muted">正在读取来源…</p></div></section>
      <div class="source-support-layout">
        <section id="import-channels" class="source-channels-group" hidden>
          <div id="import-list" class="source-import-list"></div>
        </section>
        <section class="panel pad source-batch-panel">
          <div class="source-import-head"><span class="source-mark">${icon('upload')}</span><h2>批量导入岗位</h2></div>
          <p class="source-import-desc">上传 Excel / CSV 表格、直接粘贴职位列表，或借助 AI 批量整理后一键核对入库。</p>
          <div class="actions source-import-actions">${btn('批量导入岗位', 'batch-import', 'upload', 'primary')}${btn('下载 Excel 模板', 'download-job-template', 'download', 'text')}</div>
        </section>
      </div>
      <section class="panel pad source-online-panel"><details class="setup-disclosure" open>
        <summary><span>按求职意向跨站搜岗</span><small class="muted">按目标岗位与城市一键在内置窗口直达各招聘网站搜索页，点开职位即可提取入库</small></summary>
        <div id="website-results" aria-label="招聘网站线索">${renderWebsiteResults()}</div></details></section>
    </div>`;
  void refreshSources();
}

let taskWorkspace, taskPlanId, taskDraft, taskFormBaseline, taskRefreshVersion = 0, taskRecordScope = 'all', taskStatusScope = 'all', taskEditorNeedsRefresh = false;
const scheduleModes = { off: '仅手动运行', fixed: '每天固定时间', window: '每天在时段内运行一次' };
const scheduleRules = { off: '保存后可随时手动运行。', fixed: '每天此时运行一次，错过顺延到次日。', window: '每天在时段内运行一次，错过顺延到次日。' };
const taskIdAttrs = id => 'data-id="' + escape(id) + '"';
const liveTask = task => !['done', 'cancelled'].includes(task.status);
const taskPlan = () => taskWorkspace?.schedules.find(plan => plan.id === taskPlanId);

function directionDetails(direction) {
  if (!direction?.eligible) return '请先在「岗位匹配」填写并保存求职条件。';
  const locations = direction.cities.map(city => {
    const districts = direction.districts.filter(item => item.city === city).map(item => item.district);
    return districts.length ? `${city}（${districts.join('、')}）` : city;
  });
  const { minSalary, maxSalary, currency, period } = direction;
  const pay = minSalary && maxSalary ? `${minSalary}–${maxSalary}` : minSalary ? `${minSalary} 起` : maxSalary ? `最高 ${maxSalary}` : '';
  return [direction.titles.join('、'), (locations.length ? locations : direction.regions).join('、'),
  pay && `${pay} ${currency}／${period === 'year' ? '年' : '月'}`].filter(Boolean).join(' · ') || '使用已保存的筛选和匹配条件';
}

function scheduleSummary(plan) {
  if (!plan) return '保存计划后可运行。';
  const direction = taskWorkspace.directions.find(item => item.id === plan.profileId);
  const allowed = taskWorkspace.syncSources.filter(item => plan.sourceIds.includes(item.id));
  if (!direction?.eligible || !allowed.length) return '<strong>计划待修正</strong><p>请核对求职意向和来源授权。</p>';
  return `<strong>${plan.paused ? '自动触发已暂停' : plan.nextAt ? '下次触发 · ' + escape(formatDate(plan.nextAt, true)) : '等待手动运行'}</strong>
    <p>${escape(direction.name)} · ${escape(allowed.map(item => item.name).join('、'))}</p>`;
}

function taskRow(task) {
  const title = task.sourceName || state.sourceNames[task.platformId] || task.platformId;
  const options = taskIdAttrs(task.id);
  const criteria = [task.criteria?.title, task.criteria?.city].filter(Boolean);
  return `<div class="schedule-task-row"><div><strong>${escape(title)}</strong> ${tag(taskStates[task.status] || task.status)}
    ${criteria.length ? '<small>' + escape(criteria.join(' · ')) + '</small>' : ''}
    <small>${task.pages} 页 · 新增 ${task.added} · 更新 ${task.updated} · 忽略 ${task.rejected}</small>
    ${task.message ? '<small>' + escape(task.message) + '</small>' : ''}
    ${task.deadline ? '<small>请在 ' + escape(formatDate(task.deadline, true)) + ' 前处理</small>' : ''}
    ${task.retryAt ? '<small>可继续时间 ' + escape(formatDate(task.retryAt, true)) + '</small>' : ''}</div>
    <div class="actions">${['waiting', 'suspended'].includes(task.status) ? btn(task.status === 'waiting' ? '验证后继续' : '继续', 'task-resume', '', 'secondary', options) : ''}
    ${['queued', 'running', 'waiting'].includes(task.status) ? btn('暂停', 'task-pause', '', 'text', options) : ''}
    ${liveTask(task) ? btn('取消本项', 'task-cancel', '', 'text', options) : ''}
    ${task.added || task.updated ? btn('查看来源岗位', 'schedule-jobs', '', 'text', taskIdAttrs(task.platformId) + ' data-profile="' + escape(task.profileId) + '"') : ''}</div></div>`;
}

function renderTaskRecords() {
  const target = $('#task-list');
  const expanded = new Set([...target.querySelectorAll('.schedule-run[open]')].map(item => item.dataset.run));
  const known = new Set([...target.querySelectorAll('.schedule-run')].map(item => item.dataset.run));
  const { scheduleRuns, tasks } = taskWorkspace;
  const terminalTask = status => status === 'done' || status === 'cancelled';
  const runs = scheduleRuns.filter(run => taskRecordScope === 'all' || !taskPlanId || run.planId === taskPlanId)
    .filter(run => {
      if (taskStatusScope === 'all') return true;
      const live = run.tasks.some(task => !terminalTask(task.status));
      return taskStatusScope === 'active' ? live : !live;
    });
  target.innerHTML = '<p class="form-note flush">' + runs.length + ' 条运行记录</p>' + (runs.map((run, index) => {
    const waiting = run.tasks.some(task => task.status === 'waiting');
    const status = run.reason || (!run.tasks.length ? '未加入队列' : waiting ? '等待原站验证' : run.tasks.some(task => task.status === 'running') ? '同步中' :
      run.tasks.some(task => task.status === 'queued') ? '排队中' : run.tasks.some(liveTask) ? '有待继续的来源' :
        run.tasks.every(task => task.status === 'cancelled') ? '已取消' : run.tasks.some(task => task.status === 'cancelled') || run.skipped.length ? '部分完成' : '已完成');
    const open = expanded.has(run.id) || (!known.has(run.id) && (index === 0 || run.tasks.some(liveTask)));
    const imported = run.tasks.reduce((sum, task) => sum + task.added, 0);
    const runClass = waiting ? ' is-waiting' : run.tasks.some(task => task.status === 'running') ? ' is-running' : '';
    return `<details class="schedule-run${runClass}" data-run="${escape(run.id)}" ${open ? 'open' : ''}><summary>
      <span><strong>${escape(run.name)}</strong><small>${escape(run.direction)} · ${run.trigger === 'automatic' ? '自动' : '手动'} · ${escape(formatDate(run.at, true))}</small></span>${tag(status)}</summary>
      ${run.tasks.map(taskRow).join('')}${run.skipped.map(item => `<div class="schedule-task-row"><div><strong>${escape(item.name)}</strong><small>${escape(item.reason)}</small></div>${tag('已跳过')}</div>`).join('')}
      ${imported ? '<p class="form-note spaced">本次新增 ' + imported + ' 个岗位。</p>' : ''}
    </details>`;
  }).join('') || `<div class="schedule-records-empty"><div class="empty-icon">${icon('clock')}</div><strong>当前筛选下暂无运行记录</strong><p class="muted">保存计划后点击「立即运行」或等待定时触发，每次同步的页数、新增岗位与验证状态都会记录在这里。</p></div>`);
  $('#task-record-filter').disabled = !taskPlanId;
  $('#task-record-filter').value = taskPlanId ? taskRecordScope : 'all';
  const statusFilter = $('#task-status-filter');
  if (statusFilter) { statusFilter.disabled = !scheduleRuns.length; statusFilter.value = taskStatusScope; }
  const other = tasks.filter(task => !task.runId);
  $('#other-source-tasks').hidden = !other.length;
  $('#other-source-tasks-list').innerHTML = [...other.filter(liveTask), ...other.filter(task => !liveTask(task)).slice(-8).reverse()].map(taskRow).join('');
}

function scheduleValues(form) {
  const profileIds = [...new Set([...new FormData(form).getAll('profileIds')].filter(Boolean))];
  return {
    id: form.elements.id.value, name: form.elements.name.value.trim(), profileIds, profileId: profileIds[0] ?? '',
    mode: form.elements.mode.value, start: form.elements.start.value, end: form.elements.end.value, sourceIds: [...new FormData(form).getAll('sourceIds')],
    paused: form.elements.planPaused?.checked === true
  };
}

function updateScheduleForm() {
  const form = $('form[data-form=schedule]');
  if (!form) return;
  const values = scheduleValues(form);
  const mode = values.mode, plan = taskPlan();
  const dirty = JSON.stringify(values) !== taskFormBaseline;
  taskDraft = dirty ? values : null;
  $('#schedule-times').hidden = mode === 'off';
  $('#schedule-end').hidden = mode !== 'window';
  const pauseRow = $('#schedule-pause-row'); if (pauseRow) pauseRow.hidden = mode === 'off';
  form.elements.start.disabled = mode === 'off';
  form.elements.end.disabled = mode !== 'window';
  $('#schedule-start-label').textContent = mode === 'window' ? '时段开始' : '每天运行时间';
  $('#schedule-rule-note').textContent = scheduleRules[mode];
  const selectedDirections = values.profileIds
    .map(id => taskWorkspace.directions.find(item => item.id === id))
    .filter(Boolean);
  $('#schedule-direction-note').textContent = selectedDirections.length > 1
    ? '已选 ' + selectedDirections.length + ' 个求职意向：' + selectedDirections.map(item => item.name).join('、') + ' ·'
    : '';
  const hasSource = values.sourceIds.some(id => taskWorkspace.syncSources.some(item => item.id === id));
  const currentSources = plan?.sourceIds.some(id => taskWorkspace.syncSources.some(item => item.id === id));
  const validDirection = values.profileIds.length > 0 && values.profileIds.every(id =>
    taskWorkspace.directions.some(item => item.id === id && item.eligible));
  $('button[type=submit]', form).disabled = !validDirection || !hasSource;
  $('[data-action=schedule-run]', form).disabled = dirty || !plan || !currentSources || !validDirection;
  $('[data-action=schedule-reset]', form).hidden = !dirty;
  const pause = $('[data-action=schedule-pause]');
  if (pause) pause.disabled = dirty;
  $('#schedule-edit-status').textContent = dirty ? '有尚未保存的修改。' : plan ? '运行使用这份已保存的计划。' : '';
}

function renderTaskEditor() {
  const plan = taskPlan();
  const { directions, syncSources } = taskWorkspace;
  const eligible = [...new Map(directions.filter(item => item.eligible).map(item => [item.id, item])).values()];
  const defaults = { name: '', mode: 'off', start: '09:00', end: '11:00', sourceIds: [] };
  const value = { ...defaults, ...plan, ...taskDraft };
  if (!taskDraft) value.profileIds = pendingTaskProfileIds ?? (pendingTaskProfileId ? [pendingTaskProfileId] : plan?.profileIds ?? (plan?.profileId ? [plan.profileId] : eligible.length === 1 ? [eligible[0].id] : []));
  if (!Array.isArray(value.profileIds)) value.profileIds = [];
  const authorized = new Set(syncSources.map(item => item.id));
  const revoked = plan?.sourceIds.filter(id => !authorized.has(id)) ?? [];
  const profileChoices = eligible.map(item => `<label class="check profile-choice"><input type="checkbox" name="profileIds" value="${escape(item.id)}" ${value.profileIds.includes(item.id) ? 'checked' : ''}><span>${escape(item.name)} · ${escape(directionDetails(item))}</span></label>`).join('') || '<p class="form-note">暂未从简历解析出可用的求职意向。</p>';
  $('#schedule-editor').innerHTML = `<div class="section-top"><h2>${plan ? '编辑计划' : '新建计划'}</h2><div class="actions">
    ${plan && plan.mode !== 'off' ? btn(plan.paused ? '恢复自动触发' : '暂停自动触发', 'schedule-pause', '', 'text', taskIdAttrs(plan.id)) : ''}
    ${plan ? btn('删除计划', 'schedule-remove', '', 'text resume-remove', taskIdAttrs(plan.id)) : ''}</div></div>
    <div class="notice schedule-status" id="schedule-summary" role="status">${scheduleSummary(plan)}</div>
    <form data-form="schedule" class="stack schedule-form">${input('id', plan?.id || '', 'type="hidden"')}
      <div class="form-grid">
        ${field('任务名称', input('name', value.name, 'maxlength="80" required placeholder="例如 工作日上午查看上海数据岗"'))}
        ${field('运行规则', dropdown('mode', scheduleModes, value.mode, 'id="schedule-mode"'))}
      </div>
      <p id="schedule-rule-note" class="form-note flush"></p>
      <div class="form-grid" id="schedule-times">
        ${field('<span id="schedule-start-label">每天运行时间</span>', input('start', value.start, 'type="time" required'))}
        <div id="schedule-end">${field('时段结束', input('end', value.end, 'type="time" required'))}</div></div>
      ${field('', '<label class="check" id="schedule-pause-row"><input type="checkbox" name="planPaused" ' + (plan?.paused ? 'checked' : '') + '>保存后暂不启用</label>')}
      <div>${field('使用哪些求职意向（可多选）', `<div class="profile-choice-list" id="schedule-profile">${profileChoices}</div>`)}
        <p class="form-note schedule-linked"><span id="schedule-direction-note"></span> <a href="#profile">${eligible.length ? '管理或新建求职意向' : '去保存求职意向'}</a></p></div>
      <fieldset class="schedule-sources"><legend>同步来源</legend>
        <div class="schedule-source-list">${syncSources.length ? syncSources.map(item => `<label class="check"><input type="checkbox" name="sourceIds" value="${escape(item.id)}" ${value.sourceIds.includes(item.id) ? 'checked' : ''}>${escape(item.name)}</label>`).join('')
      : '<p class="form-note flush">还没有授权来源，可从下方入口快速接入。</p>'}</div>
        <div class="schedule-source-actions"><a class="button text" href="#sources">${icon('layers')}从来源与账号接入</a>
          ${btn('智能接入授权来源', 'smart-adapter', 'plus', 'text')}</div>
        ${revoked.length ? '<p class="form-note">已失去同步授权 · ' + escape(revoked.map(id => plan.sourceNames?.[id] || state.sourceNames[id] || id).join('、')) + '</p>' : ''}
      </fieldset>
      <div class="schedule-form-footer">
        <div class="actions"><button class="button primary" type="submit">保存计划</button>${btn('立即运行', 'schedule-run', 'refresh', 'secondary')}${btn('撤销修改', 'schedule-reset', '', 'text')}</div>
        <p class="form-note flush schedule-linked">北京时间 · 自动触发需工作台保持开启</p>
      </div>
      <p class="form-note flush" id="schedule-edit-status" role="status"></p>
    </form>`;
  const rendered = scheduleValues($('form[data-form=schedule]'));
  if (!taskDraft) taskFormBaseline = JSON.stringify(rendered);
  updateScheduleForm();
  pendingTaskProfileId = null;
  pendingTaskProfileIds = null;
}

function renderTaskPlans() {
  const countBadge = $('#schedule-plan-count');
  if (countBadge) countBadge.textContent = taskWorkspace.schedules.length + ' 份';
  $('#schedule-plans').innerHTML = taskWorkspace.schedules.map(plan => {
    const attrs = taskIdAttrs(plan.id);
    const next = plan.paused ? ' · 已停用' : plan.nextAt ? ' · 下次 ' + escape(formatDate(plan.nextAt, true)) : '';
    return `<div class="schedule-plan${plan.id === taskPlanId ? ' current' : ''}" data-action="schedule-select" ${attrs} role="button" tabindex="0" aria-pressed="${plan.id === taskPlanId}">
      <div class="schedule-plan-top"><strong>${escape(plan.name)}</strong>${plan.paused ? tag('已停用', 'neutral') : plan.mode !== 'off' ? tag('自动', 'success') : tag('手动', 'neutral')}</div>
      <small>${escape(scheduleModes[plan.mode])}${plan.mode === 'fixed' ? ' · ' + escape(plan.start) : plan.mode === 'window' ? ' · ' + escape(plan.start + '–' + plan.end) : ''}${next}</small>
      <div class="schedule-plan-actions">
        ${plan.mode !== 'off' ? btn(plan.paused ? '启用' : '停用', 'schedule-toggle', '', 'text', attrs) : ''}
        ${btn('删除', 'schedule-remove', '', 'text resume-remove', attrs)}</div></div>`;
  }).join('') || '<div class="schedule-empty-hint"><p class="muted">暂未创建计划，可在右侧填写规则并保存，支持手动一键同步或每日定时拉取。</p></div>';
}

async function refreshTasks(forceEditor = false) {
  const workspace = $('#schedule-workspace');
  if (!workspace) return;
  taskEditorNeedsRefresh ||= forceEditor;
  const version = ++taskRefreshVersion;
  try {
    const data = await api('tasks');
    if (version !== taskRefreshVersion || !workspace.isConnected) return;
    if (taskPlanId === undefined) taskPlanId = data.schedules[0]?.id || '';
    const changed = !taskWorkspace || JSON.stringify(taskWorkspace.directions) !== JSON.stringify(data.directions) ||
      JSON.stringify(taskWorkspace.syncSources) !== JSON.stringify(data.syncSources);
    taskWorkspace = data;
    const parallelLimit = $('#task-parallel-limit');
    if (parallelLimit && data.parallel) parallelLimit.textContent = data.parallel.limit;
    renderTaskPlans();
    if (taskEditorNeedsRefresh || changed || !$('#schedule-mode')) { renderTaskEditor(); taskEditorNeedsRefresh = false; }
    else $('#schedule-summary').innerHTML = scheduleSummary(taskPlan());
    renderTaskRecords();
  } catch (error) { if (workspace.isConnected) notify(error.message, true); }
}

function renderTasks() {
  if (!taskPlanId && !taskDraft && !pendingTaskProfileId && !pendingTaskProfileIds) taskPlanId = undefined;
  main.innerHTML = header('定时任务', '按计划同步授权来源岗位，处理验证接管并查看运行记录。', btn('新建计划', 'schedule-new', 'plus', 'primary'), true) +
    `<div id="schedule-workspace" class="schedule-workspace spaced"><div class="schedule-layout">
      <div class="stack schedule-side-column">
        <section class="panel pad schedule-plans-panel"><div class="section-top"><h2>我的计划</h2><span id="schedule-plan-count" class="resume-library-count">0 份</span></div>
          <div id="schedule-plans" class="schedule-plans"></div></section>
        <section class="panel pad schedule-records"><div class="section-top"><h2>运行记录</h2>
          <div class="actions schedule-record-filters">${dropdown('taskRecordScope', { all: '全部计划', current: '当前计划' }, taskRecordScope, 'id="task-record-filter" aria-label="按计划筛选运行记录"')}
          ${dropdown('taskStatusScope', { all: '全部状态', active: '进行中或待继续', done: '已完成或已取消' }, taskStatusScope, 'id="task-status-filter" aria-label="按状态筛选运行记录"')}</div></div>
          <p class="form-note flush">同一来源串行，最多 <span id="task-parallel-limit">2</span> 个并行；遇原站验证时弹窗接管。</p><div id="task-list"></div>
          <details class="setup-disclosure" id="other-source-tasks" hidden><summary>其他来源同步</summary><div id="other-source-tasks-list"></div></details></section>
      </div>
      <section class="panel pad" id="schedule-editor"><p class="muted" role="status">正在读取计划…</p></section>
    </div></div>`;
  void refreshTasks();
}

const adapterSampleJson = JSON.stringify({
  name: '示例科技官方社招网',
  mode: 'authorized',
  url: 'https://careers.company-demo.cn/',
  startUrl: 'https://careers.company-demo.cn/jobs',
  permissionUrl: 'https://careers.company-demo.cn/terms',
  domains: ['careers.company-demo.cn'],
  search: { title: 'keyword', city: 'city' },
  maxPages: 4,
}, null, 2);

function adapterAiPrompt() {
  return [
    '请帮我为「职途职达」桌面工作台生成一份招聘网站来源规则 JSON（只输出一个 ```json 代码块）。',
    '我会紧接着把目标招聘网站的「职位列表页网址」（以及可选的页面结构或公开接口信息）发给你。',
    '请按以下简洁结构生成（所有网址必须为真实 https:// 地址且属于同一域名体系，不要使用 example.org）：',
    JSON.stringify({
      name: '网站中文名称',
      mode: 'authorized',
      url: 'https://网站首页地址/',
      startUrl: 'https://职位列表页地址/',
      permissionUrl: 'https://网站服务条款或首页地址/',
      domains: ['允许的主域名，不含 https://'],
      search: { title: '列表页搜索岗位参数名，如 keyword 或 q', city: '城市参数名，无则省略' },
      detailPattern: '匹配职位详情页路径的正则，如 /(?:job|position|detail)/[^/?#]+',
      maxPages: 4,
    }, null, 2),
  ].join('\n');
}

function inspectSmartUrl(rawValue, mode = 'authorized') {
  const raw = String(rawValue ?? '').trim();
  if (!raw) return '';
  const withProto = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : 'https://' + raw;
  let parsed;
  try { parsed = new URL(withProto); } catch { parsed = null; }
  if (!parsed || parsed.protocol !== 'https:' || !/^(?:[a-z0-9-]+\.)+[a-z]{2,}$/i.test(parsed.hostname)) {
    return `<div class="smart-url-badge is-warn">${icon('info')}<span>请输入完整的 https:// 招聘网址或网站域名（如 careers.company.cn/jobs）</span></div>`;
  }
  if (parsed.port) {
    return `<div class="smart-url-badge is-warn">${icon('info')}<span>暂不支持带自定义端口号的网址，请使用标准 HTTPS 域名</span></div>`;
  }
  const domain = parsed.hostname.toLowerCase().replace(/^www\./, '');
  const params = [...parsed.searchParams.keys()];
  const titleParam = ['keyword', 'kw', 'q', 'query', 'key', 'positionName', 'title', 'search', 'wd', 'job'].find((k) =>
    params.some((p) => p.toLowerCase() === k.toLowerCase()));
  const cityParam = ['city', 'location', 'area', 'cityName', 'workPlace'].find((k) =>
    params.some((p) => p.toLowerCase() === k.toLowerCase()));
  const detected = [titleParam && `岗位参数(${titleParam})`, cityParam && `城市参数(${cityParam})`].filter(Boolean).join(' + ');
  const modeNote = mode === 'browse' ? '仅加入来源列表手动浏览提取' : '可加入定时任务自动同步 + 手动提取';
  return `<div class="smart-url-badge is-valid">${icon('check')}<span>已识别站点域名 <strong>${escape(domain)}</strong> · ${detected ? '自动捕获搜索参数 <strong>' + escape(detected) + '</strong>' : '自动启用通用职位卡片识别'} · ${escape(modeNote)}</span></div>`;
}

function switchAdapterHubTab(tab) {
  const activeTab = tab === 'import' ? 'import' : 'smart';
  const heading = $('#dialog-title');
  if (heading) heading.textContent = activeTab === 'import' ? '导入与管理来源规则' : '智能接入招聘网站';
  for (const button of dialogBody.querySelectorAll('[data-action="adapter-hub-tab"]')) {
    button.setAttribute('aria-pressed', String(button.dataset.tab === activeTab));
  }
  for (const pane of dialogBody.querySelectorAll('[data-adapter-pane]')) {
    pane.hidden = pane.dataset.adapterPane !== activeTab;
  }
}

function repaintAdapterFileDrop(form) {
  const title = $('[data-adapter-file-title]', form);
  const sub = $('[data-adapter-file-sub]', form);
  const drop = $('.adapter-file-drop', form);
  if (!title || !sub || !drop) return;
  const hasFile = Boolean(adapterImportState?.fileName);
  drop.classList.toggle('has-file', hasFile);
  title.textContent = hasFile ? `已载入规则包：${adapterImportState.fileName}` : '点击选择或拖入 .json 规则文件';
  sub.textContent = hasFile ? '已自动校验并生成下方预览卡片，点击可更换文件' : '支持同事分享或导出的 .json 规则包（≤ 200 KB）';
}

function renderAdapterPreview(form, previewData) {
  const box = $('[data-adapter-preview]', form);
  if (!box) return;
  const items = previewData?.items ?? [];
  if (!items.length) { box.innerHTML = ''; return; }
  const validCount = items.filter((item) => item.valid).length;
  const invalidCount = items.length - validCount;
  box.innerHTML = `<div class="adapter-preview-box">
    ${previewData.autoGeneratedFromUrl ? '<p class="notice adapter-url-notice">检测到您粘贴的是招聘网址，已自动为您转换为标准接入规则。</p>' : ''}
    <div class="batch-preview-bar">
      <div class="batch-preview-kpis">
        <span class="source-kpi-pill is-ready">可导入 <b>${validCount}</b> 项</span>
        ${invalidCount ? `<span class="source-kpi-pill is-error">待修正 <b>${invalidCount}</b> 项</span>` : ''}
      </div>
    </div>
    <div class="adapter-preview-list">${items.map((item) => {
    const s = item.summary || {};
    if (!item.valid) {
      return `<article class="adapter-preview-item is-error">
          <div class="adapter-preview-head"><strong>${escape(s.name || '规则待修正')}</strong>${tag('校验未通过', 'warning')}</div>
          <p class="batch-error-reason">${escape(item.error)}</p>
        </article>`;
    }
    return `<article class="adapter-preview-item">
        <div class="adapter-preview-head">
          <strong>${escape(s.name)}</strong>
          <div class="chips">
            ${tag(s.mode === 'authorized' ? '授权自动同步' : '仅浏览提取', s.mode === 'authorized' ? 'source-signed-in' : 'neutral')}
            ${tag(s.extractionKind || '页面智能识别', 'neutral')}
            ${item.updatingExisting ? tag('覆盖更新同标识规则', 'warning') : ''}
          </div>
        </div>
        <div class="adapter-preview-facts">
          <span>允许域名：<b>${escape((s.domains || []).join('、'))}</b></span>
          <span>起始列表页：<b>${escape(s.startUrl || s.url)}</b></span>
        </div>
      </article>`;
  }).join('')}</div>
  </div>`;
  const saveBtn = $('[value="save"]', form);
  if (saveBtn) {
    saveBtn.disabled = validCount === 0;
    saveBtn.textContent = validCount > 1 ? `确认导入 ${validCount} 个来源` : '确认导入来源';
  }
}

async function refreshAdapterHubLists(presetSourceId = '') {
  const builtinStrip = $('[data-adapter-builtin-strip]', dialogBody);
  const customContainer = $('[data-adapter-custom-list]', dialogBody);
  try {
    const [{ accounts }, customRules] = await Promise.all([api('accounts'), api('adapter/custom-list', 'POST', {})]);
    if (!dialog.open) return;
    if (builtinStrip?.isConnected) {
      const candidates = accounts.filter((item) => !item.importOnly && !item.custom && item.canSmartConnect && !item.authorized);
      const intent = hasSystemResume() ? (boardIntent() || {}) : {};
      const defaultTitle = String(intent.titles?.[0] ?? '').trim();
      const defaultCity = String(intent.cities?.[0] ?? '').trim();
      if (!candidates.length) {
        builtinStrip.innerHTML = `<div class="adapter-builtin-done">${icon('check')}<span>系统内置招聘网站均已开启授权同步，可直接在「定时任务」勾选使用。</span></div>`;
      } else {
        builtinStrip.innerHTML = `<div class="adapter-builtin-card">
          <div class="adapter-builtin-head">
            <div><h3>快速开启内置招聘网定时同步</h3><p>无需填网址，输入目标岗位词后点击任一渠道即可生成授权同步列表</p></div>
            ${tag(`待授权 ${candidates.length} 个`, 'neutral')}
          </div>
          <div class="adapter-quick-intent">
            <label class="field"><span>同步岗位关键词</span><input type="text" data-quick-auth-title value="${escape(defaultTitle)}" maxlength="80" placeholder="必填，如：产品经理、Java开发"></label>
            <label class="field"><span>目标城市（选填）</span><input type="text" data-quick-auth-city value="${escape(defaultCity)}" maxlength="40" placeholder="如：西安、上海"></label>
          </div>
          <div class="adapter-builtin-pills">${candidates.map((item) =>
          `<button type="button" class="button ${item.id === presetSourceId ? 'primary' : 'secondary'} adapter-site-pill" data-action="quick-authorize-builtin" data-id="${escape(item.id)}">${icon('spark')}${escape(item.name)}${item.id === presetSourceId ? ' · 点击接入' : ''}</button>`
        ).join('')}</div>
        </div>`;
        if (presetSourceId && !defaultTitle) {
          $('[data-quick-auth-title]', builtinStrip)?.focus();
        }
      }
    }
    if (customContainer?.isConnected) {
      if (!customRules.length) {
        customContainer.innerHTML = '<p class="form-note flush muted">当前尚未安装自定义规则；通过「智能接入网站」或上方导入后，可在此一键导出备份分享给同伴。</p>';
      } else {
        customContainer.innerHTML = `<div class="adapter-custom-head">
            <strong>本机已接入规则（${customRules.length} 项）</strong>
            ${customRules.length > 1 ? btn('全部导出备份', 'adapter-export-all', 'download', 'text') : ''}
          </div>
          <div class="adapter-custom-rows">${customRules.map((item) => `<div class="adapter-custom-row">
            <div class="adapter-custom-meta">
              <strong>${escape(item.name)}</strong>
              ${tag(item.mode === 'authorized' ? '已授权同步' : '仅浏览提取', item.mode === 'authorized' ? 'source-signed-in' : 'neutral')}
              <small>${escape((item.domains || []).join('、'))}</small>
            </div>
            <div class="actions">
              ${btn('导出规则', 'adapter-export', 'download', 'secondary', `data-id="${escape(item.id)}"`)}
              ${item.isBuiltInAuth
            ? btn('撤销授权', 'adapter-revoke', '', 'text', `data-id="${escape(item.id)}"`)
            : btn('移除', 'adapter-remove', '', 'text resume-remove', `data-id="${escape(item.id)}" data-name="${escape(item.name)}"`)}
            </div>
          </div>`).join('')}</div>`;
      }
    }
  } catch { /* Non-blocking enhancement */ }
}

async function loadAdapterImportFile(form, file) {
  if (!form || !file) return;
  if (file.size > 200 * 1024) {
    notify('规则文件请控制在 200 KB 以内。', true);
    return;
  }
  const text = await file.text();
  adapterImportState = { fileName: file.name, fileText: text, preview: null };
  repaintAdapterFileDrop(form);
  await submitAdapterImport(form, true);
}

async function submitAdapterImport(form, previewOnly) {
  const text = (adapterImportState?.fileText || form.elements.json.value || '').trim();
  if (!text) throw new Error('请先选择 .json 规则文件，或在输入框中粘贴规则内容。');
  const preview = await api('adapter/preview', 'POST', { text });
  if (!form.isConnected) return;
  if (adapterImportState) adapterImportState.preview = preview;
  renderAdapterPreview(form, preview);
  const validRules = (preview.items ?? []).filter((item) => item.valid && item.rule).map((item) => item.rule);
  if (previewOnly) return;
  if (!validRules.length) {
    const firstError = preview.items?.[0]?.error || '规则未通过校验，请核对上方提示。';
    throw new Error(firstError);
  }
  const authorizedRules = validRules.filter((rule) => rule.mode === 'authorized');
  const installAll = async () => {
    for (const rule of validRules) {
      await api('adapter/install', 'POST', { ...rule, confirmed: true });
    }
    await afterAdapterInstall(validRules.length > 1 ? `已成功导入 ${validRules.length} 个招聘来源。` : `来源「${validRules[0].name}」已成功导入。`);
  };
  if (!authorizedRules.length) {
    dialog.close();
    await installAll();
    return;
  }
  if (validRules.length === 1) {
    confirmAdapterInstall(validRules[0], () => afterAdapterInstall(`来源「${validRules[0].name}」已导入并启用同步授权。`));
    return;
  }
  const summaryLines = authorizedRules.map((rule) => `<div><span>${escape(rule.name)}</span><br>${escape(rule.startUrl || rule.url)}</div>`).join('');
  confirmJobAction('确认批量导入授权来源',
    `<p>即将导入 ${validRules.length} 个来源（其中 ${authorizedRules.length} 个开启自动同步），请确认目标站点允许按以下地址读取公开岗位：</p><div class="auth-confirm">${summaryLines}</div>`,
    `确认导入 ${validRules.length} 个来源`, installAll);
}

async function openAdapterHub(initialTab = 'smart', options = {}) {
  currentDialogJob = null;
  const activeTab = initialTab === 'import' ? 'import' : 'smart';
  adapterImportState = { fileName: '', fileText: '', preview: null };
  showDialog(activeTab === 'import' ? '导入与管理来源规则' : '智能接入招聘网站', `<div class="adapter-hub">
    <div class="adapter-hub-tabs" role="tablist" aria-label="来源接入方式">
      <button type="button" class="adapter-tab-btn" role="tab" data-action="adapter-hub-tab" data-tab="smart" aria-pressed="${activeTab === 'smart'}">${icon('spark')}<span>智能接入网站<small>零代码 · 粘贴网址或一键选渠道</small></span></button>
      <button type="button" class="adapter-tab-btn" role="tab" data-action="adapter-hub-tab" data-tab="import" aria-pressed="${activeTab === 'import'}">${icon('upload')}<span>规则包导入与备份<small>导入 .json / AI 配规则 / 导出分享</small></span></button>
    </div>

    <div data-adapter-pane="smart" ${activeTab === 'smart' ? '' : 'hidden'}>
      <div class="stack adapter-pane-stack">
        <section data-adapter-builtin-strip></section>
        <form data-form="smart-adapter" class="adapter-smart-card">
          <div class="adapter-section-head">
            <span class="source-mark">${icon('plus')}</span>
            <div><h3>粘贴网址接入外部招聘网站</h3><p>打开企业招聘官网或行业人才网的「职位列表页」，复制浏览器地址栏链接粘贴即可自动生成规则</p></div>
          </div>
          <div class="form-grid">
            ${field('职位列表页或网站首页网址', input('url', '', 'required maxlength="2000" inputmode="url" placeholder="例如 https://careers.company.cn/jobs 或直接粘贴带搜索词的网址"'), '', true)}
            <div class="span2" data-smart-url-preview aria-live="polite"></div>
            ${field('网站显示名称（选填）', input('name', '', 'maxlength="80" placeholder="留空自动使用站点域名命名"'))}
            ${field('接入用途', dropdown('mode', {
    authorized: '开启定时自动同步 + 内置窗口提取（推荐）',
    browse: '仅加入来源列表手动浏览与提取',
  }, 'authorized'))}
          </div>
          <details class="setup-disclosure adapter-more-options">
            <summary>更多可选设置（单独指定起始列表页、许可说明链接、翻页上限）</summary>
            <div class="form-grid">
              ${field('单独指定岗位列表地址（选填）', input('startUrl', '', 'maxlength="2000" inputmode="url" placeholder="留空默认使用上方填写的网址"'))}
              ${field('数据许可说明链接（选填）', input('permissionUrl', '', 'maxlength="2000" inputmode="url" placeholder="留空默认使用该网站首页"'))}
              ${field('单次同步最多翻页数', dropdown('maxPages', { 2: '最多 2 页', 4: '最多 4 页（推荐）', 6: '最多 6 页', 10: '最多 10 页' }, '4'))}
            </div>
          </details>
          <div class="batch-footer">
            <span class="form-note">支持企业官网社招站、公开职位板与行业招聘网；无需编写任何代码或选择器。</span>
            <div class="actions">
              <button type="submit" class="button primary">一键生成并接入</button>
            </div>
          </div>
        </form>
      </div>
    </div>

    <div data-adapter-pane="import" ${activeTab === 'import' ? '' : 'hidden'}>
      <form data-form="desktop-adapter" class="stack adapter-pane-stack">
        <div class="batch-method-grid">
          <section class="batch-method-card">
            <div class="batch-method-head">
              <span class="source-mark">${icon('file')}</span>
              <div><h3>上传 .json 规则文件</h3><p>导入同伴分享、管理员分发或本机备份的规则包</p></div>
            </div>
            <label class="file-picker batch-file-drop adapter-file-drop">
              <input name="file" type="file" accept=".json,application/json">
              <span class="batch-drop-icon">${icon('upload')}</span>
              <span class="batch-drop-copy">
                <strong data-adapter-file-title>点击选择或拖入 .json 规则文件</strong>
                <small data-adapter-file-sub>支持同事分享或导出的 .json 规则包（≤ 200 KB）</small>
              </span>
            </label>
          </section>
          <section class="batch-method-card batch-ai-card">
            <div class="batch-method-head">
              <span class="source-mark">${icon('spark')}</span>
              <div><h3>不会写规则？让 AI 帮你配</h3><p>无需懂技术字段，复制指令发给任意 AI 助手即可</p></div>
              ${btn('下载模板', 'adapter-template', 'download', 'text')}
            </div>
            <ol class="batch-ai-steps">
              <li>点击下方按钮复制指令，连同目标招聘网链接发给 AI 助手；</li>
              <li>将 AI 回复的内容整段粘贴到下方输入框，自动核对并导入。</li>
            </ol>
            <div class="actions batch-ai-actions">${btn('复制 AI 配规则指令', 'copy-adapter-ai-prompt', 'copy', 'secondary')}</div>
          </section>
        </div>
        <section class="batch-paste-section">
          <div class="batch-paste-head">
            <div class="batch-paste-title">
              <strong>或直接粘贴规则内容</strong>
              <div class="chips batch-format-chips">
                ${tag('JSON 规则包', 'neutral')}${tag('AI 代码块自动提取', 'neutral')}${tag('粘贴网址自动转规则', 'neutral')}
              </div>
            </div>
            <div class="actions">
              ${btn('填入可用示例', 'adapter-example', '', 'text')}
              ${btn('清空', 'adapter-clear', '', 'text')}
            </div>
          </div>
          ${textArea('json', '', 'rows="4" maxlength="200000" placeholder="粘贴规则 JSON、AI 生成的规则代码块，或直接粘贴招聘网站链接均可自动识别校验…"')}
        </section>
        <div data-adapter-preview aria-live="polite"></div>
        <section class="adapter-custom-section" data-adapter-custom-list></section>
        <div class="batch-footer">
          <span class="form-note">系统会自动补全缺省标识与域名并校验安全性，确认无误后再写入本机。</span>
          <div class="actions">
            <button type="submit" class="button secondary" value="preview">识别并核对</button>
            <button type="submit" class="button primary" value="save">确认导入来源</button>
          </div>
        </div>
      </form>
    </div>
  </div>`, 'adapter');

  const smartForm = $('[data-form="smart-adapter"]', dialogBody);
  if (smartForm) {
    const refreshSmartHint = () => {
      const box = $('[data-smart-url-preview]', smartForm);
      if (box) box.innerHTML = inspectSmartUrl(smartForm.elements.url.value, smartForm.elements.mode?.value);
    };
    smartForm.elements.url.addEventListener('input', refreshSmartHint);
    smartForm.elements.mode?.addEventListener('change', refreshSmartHint);
  }
  const importForm = $('[data-form="desktop-adapter"]', dialogBody);
  if (importForm) {
    importForm.elements.json.addEventListener('input', () => {
      if (adapterImportState) {
        adapterImportState.fileName = '';
        adapterImportState.fileText = '';
        adapterImportState.preview = null;
      }
      repaintAdapterFileDrop(importForm);
      const saveBtn = $('[value="save"]', importForm);
      if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.textContent = '确认导入来源';
      }
      $('[data-adapter-preview]', importForm)?.replaceChildren();
    });
  }
  await refreshAdapterHubLists(options.presetSourceId || '');
}

function smartAdapterDialog(options = {}) {
  void openAdapterHub('smart', options);
}

function importAdapterDialog() {
  void openAdapterHub('import');
}

function profileCard(profile, activeProfileId) {
  const attrs = 'data-id="' + escape(profile.id) + '"';
  const isActive = profile.id === activeProfileId;
  const stateText = isActive ? '使用中' : profile.enabled ? '已就绪' : '已停用';
  return `<article class="job model-profile${isActive ? ' is-active' : ''}" data-profile-id="${escape(profile.id)}">
    <div class="job-heading">
      <div>
        <div class="model-card-title-row">
          <strong class="job-title-text">${escape(profile.name || profile.model)}</strong>
          ${isActive ? tag('使用中', 'match-score') : tag(stateText, 'neutral')}
        </div>
        <p class="metadata">${escape([profile.provider === 'custom' ? '自定义服务' : profile.provider, profile.model].join(' · '))}${profile.hasKey ? ' · 密钥已保存' : ' · 未保存密钥'} · ${escape(formatDate(profile.savedAt, true))}</p>
      </div>
    </div>
    <p class="form-note model-card-role">${isActive ? '当前用于岗位 AI 精排与招聘文章解析。' : '备用预设，可随时一键启用切换或单独测试连接。'}</p>
    <div class="model-foot">
      <div class="actions">
        ${isActive ? btn('停用', 'model-profile-disable', '', 'secondary', attrs) + btn('测试连接', 'model-profile-test', '', 'secondary', attrs) + btn('编辑', 'model-profile-edit', '', 'text', attrs)
      : btn('启用使用', 'model-profile-activate', '', 'primary', attrs) + btn('测试连接', 'model-profile-test', '', 'secondary', attrs)
      + btn('编辑', 'model-profile-edit', '', 'secondary', attrs) + btn('删除', 'model-profile-remove', '', 'danger', attrs)}
      </div>
      <span class="model-test-state" data-test-id="${escape(profile.id)}">${escape(modelTestState[profile.id] || '')}</span>
    </div></article>`;
}

function renderModelCurrentStatus() {
  const configured = Boolean(state.funnel?.configured);
  return `<div class="section-top model-card-head">
      <div><h2>当前连接与额度</h2></div>
      ${configured ? tag('已连接', 'success') : tag('条件匹配模式', 'neutral')}
    </div>
    <p class="model-connection-name">${configured ? escape(state.funnel.provider + ' · ' + state.funnel.model) : '尚未配置模型，岗位看板继续使用本地条件匹配。'}</p>`;
}

function renderModelConsentBody() {
  const configured = Boolean(state.funnel?.configured);
  const consented = Boolean(state.funnel?.consent);
  return `<div class="section-top model-card-head">
      <div><h2>隐私边界与评估授权</h2></div>
      ${consented ? tag('已授权评估', 'success') : tag('本机脱敏保护', 'neutral')}
    </div>
    <p class="form-note flush">${consented
      ? '已授权发送脱敏求职意向与经历摘要用于评估岗位；姓名、电话、邮箱及简历原件始终留在本机。'
      : configured
        ? '启用 AI 精排前需确认资料授权；姓名、联络方式与简历原件不会外发。'
        : '配置模型并确认授权后，可对初筛岗位逐条打分并提炼匹配亮点与风险。'}</p>
    <div class="actions model-consent-actions">${consented ? btn('撤销 AI 评估授权', 'revoke-ranking', '', 'secondary') :
      (configured ? btn('授权资料评估', 'ranking-consent-dialog', '', 'secondary') : '<a class="button secondary" href="#jobs">前往岗位匹配</a>')}</div>`;
}

function renderModels() {
  main.innerHTML = header('AI 模型', '配置用于岗位精排打分、简历提炼与文章解析的大模型连接。', btn('添加模型', 'model-config', 'spark', 'primary'), true) +
    `<div class="stack source-workspace models-workspace spaced">
      <div class="model-overview-grid">
        <section class="panel pad model-status-panel">
          <div id="model-current-status">${renderModelCurrentStatus()}</div>
          <p id="model-usage" class="form-note model-usage-note" role="status"></p>
        </section>
        <section class="panel pad model-status-panel" id="model-consent-card">${renderModelConsentBody()}</section>
      </div>
      <section class="panel pad model-library-panel"><div class="section-top">
          <div><h2>已保存的模型</h2><p>支持保存多份服务商预设，按额度或场景随时一键切换。</p></div>
          <span id="model-profile-count" class="resume-library-count">0 份</span>
        </div>
        <div id="model-profile-list"><p class="muted">正在读取…</p></div>
        <div id="model-save-current" class="actions spaced" hidden><button class="button secondary" type="button" data-action="model-profile-save-current">保存当前连接为预设</button>
          <span class="form-note">把当前使用的模型配置也存进列表，便于随时切换。</span></div></section>
    </div>`;
  const usage = $('#model-usage');
  let activeProfileId = '';
  void api('state').then(fresh => {
    state = fresh;
    const statusNode = $('#model-current-status');
    const consentNode = $('#model-consent-card');
    if (statusNode?.isConnected) statusNode.innerHTML = renderModelCurrentStatus();
    if (consentNode?.isConnected) consentNode.innerHTML = renderModelConsentBody();
    const saveCurrent = $('#model-save-current');
    if (saveCurrent) saveCurrent.hidden = Boolean(activeProfileId) || !state.funnel.configured;
  }).catch(() => null);
  void api('model/profiles').then(data => {
    const list = $('#model-profile-list'); if (!list?.isConnected) return;
    activeProfileId = data.activeProfileId || '';
    const countNode = $('#model-profile-count');
    if (countNode) countNode.textContent = data.profiles.length + ' 份';
    list.innerHTML = data.profiles.length
      ? `<div class="model-cards-grid${data.profiles.length > 1 ? ' is-multi' : ''}">${data.profiles.map(profile => profileCard(profile, data.activeProfileId)).join('')}</div>`
      : `<div class="empty model-empty-state">
          <div class="empty-icon">${icon('spark')}</div>
          <h3>还没有保存的 AI 模型</h3>
          <p>接入主流模型服务或本机网关后，可自动对候选岗位逐条精排评分、拆解优势与差距，并提取招聘推文。</p>
          <div class="chips model-provider-chips">
            ${tag('OpenAI / Responses', 'neutral')}${tag('DeepSeek', 'neutral')}${tag('Anthropic Claude', 'neutral')}${tag('Google Gemini', 'neutral')}${tag('兼容网关 / 本地模型', 'neutral')}
          </div>
          ${btn('添加首个 AI 模型', 'model-config', 'spark', 'primary')}
        </div>`;
    const saveCurrent = $('#model-save-current');
    if (saveCurrent) saveCurrent.hidden = Boolean(data.activeProfileId) || !state.funnel.configured;
  }).catch(error => { const list = $('#model-profile-list'); if (list) list.textContent = error.message; });
  void api('model/config').then(data => {
    if (!usage?.isConnected) return;
    if (data.cap > 0) {
      const pct = Math.min(100, Math.round(data.usage * 100 / data.cap));
      const level = data.usage >= data.cap ? 'is-exhausted' : pct >= 80 ? 'is-warn' : '';
      const hint = data.usage >= data.cap ? ' · 已达今日限额，精排已回落为条件匹配或备用预设' : pct >= 80 ? ' · 已临近今日上限，可按需切换备用模型' : '';
      usage.innerHTML = `今日已用 <strong>${data.usage.toLocaleString()}</strong> / ${data.cap.toLocaleString()} token（${pct}%）${escape(hint)}<span class="model-quota-track ${level}"><i style="width:${pct}%"></i></span>`;
    } else {
      usage.textContent = '今日已记录 ' + data.usage.toLocaleString() + ' token，仅作本机统计，不设应用内上限。';
    }
  }).catch(error => { if (usage?.isConnected) usage.textContent = error.message; });
}

function modelFormValues(form) {
  const { protocol, compatibleApi, modelChoice, ...values } = formValues(form);
  return { ...values, api: protocol === 'custom' ? compatibleApi : protocol };
}

async function modelConfigDialog(profileId = '') {
  currentDialogJob = null;
  const config = await api('model/config');
  let profile = null, connection = null, savedCustom = false;
  let model = '';
  if (profileId) {
    profile = await api('model/profile-detail', 'POST', { id: profileId });
    connection = profile.connection; savedCustom = connection?.id === 'custom';
    model = profile.model;
  }
  const hasSavedKey = profile ? profile.hasKey : false;
  const chosenProtocol = connection?.protocolName ? 'custom' : connection?.api || '';
  showDialog(profileId ? '编辑模型' : '添加模型', `${profileId ? `<div class="model-connection-current">
    <strong>${escape(profile?.name || model || '模型配置')}</strong><small>本机配置 · 保存修改后立即生效</small></div>` : ''}
    ${config.canSave ? `<form data-form="desktop-model" class="stack">
      ${profileId ? input('profileId', profileId, 'type="hidden"') : ''}
      <div class="form-grid">
        ${field('接口协议', dropdown('protocol', { '': '请选择接口协议', ...config.protocols, custom: '手动输入协议名称' }, chosenProtocol, 'required'))}
        ${field('服务商', dropdown('provider', { '': '请先选择协议' }, '', 'required'))}
      </div>
      <fieldset class="model-custom form-grid" id="custom-protocol" aria-label="自定义协议" hidden disabled>
        ${field('协议名称', input('protocolName', connection?.protocolName || '', 'required maxlength="80" placeholder="填写服务商文档中的协议名称"'))}
        ${field('兼容的请求格式', dropdown('compatibleApi', config.protocols, connection?.api || 'chat'))}
      </fieldset>
      <fieldset class="model-custom form-grid" id="custom-model-service" aria-label="自定义服务商" hidden disabled>
        ${field('服务商名称', input('label', connection?.label || '', 'maxlength="80" placeholder="例如公司网关"'))}
        ${field('API 地址', input('endpoint', savedCustom ? connection.endpoint : '', 'type="url" required maxlength="1000" placeholder="https://服务商域名/v1" spellcheck="false"'))}
        <label class="check span2"><input type="checkbox" name="exactEndpoint" ${connection?.exactEndpoint ? 'checked' : ''}>使用填写的完整接口地址</label>
        ${field('模型列表地址（选填）', input('catalog', savedCustom ? connection.catalog : '', 'type="url" maxlength="1000" placeholder="https://服务商域名/v1/models" spellcheck="false"'), '须与 API 地址同源。', true)}
        ${field('输出长度参数', dropdown('tokenLimit', { max_tokens: 'max_tokens', max_completion_tokens: 'max_completion_tokens' }, connection?.tokenLimit || 'max_tokens'))}
      </fieldset>
      <div class="model-fields">
        ${field('模型名称', input('model', model, 'required maxlength="180" autocomplete="off" spellcheck="false"'))}
        <div class="form-grid">
          ${field('JSON 输出', dropdown('outputFormat', { json: '接口 JSON 模式', prompt: '提示词要求 JSON' }, connection?.outputFormat || 'json'))}
        </div>
        <div class="model-list-controls"><button id="fetch-models" class="button secondary" type="button">获取可用模型</button>
          <label id="model-options" class="field" hidden><span>选择可用模型</span><select name="modelChoice"></select></label></div>
        <p id="model-catalog-status" class="form-note" role="status"></p>
        ${field('API 密钥', '<input name="key" type="password" maxlength="512" autocomplete="new-password" spellcheck="false">', '<span id="model-key-note"></span>')}
      </div>
      <div class="actions"><button class="button primary" type="submit">${profileId ? '保存修改' : '保存配置'}</button>
        <button class="button secondary" type="submit" value="test">保存并测试连接</button></div>
      </form>`: '<p class="form-note">系统密钥存储不可用。可通过环境变量配置服务商、模型名称和 API 密钥。</p>'}
    <p class="form-note">连接测试只发送固定的测试岗位与条件。</p>
    ${profileId ? '<p id="model-test-result" class="model-test-result" role="status"></p>' : ''}`);

  const form = $('[data-form="desktop-model"]', dialogBody);
  if (!form) return;
  const elements = form.elements;
  const listButton = $('#fetch-models', form), dropdownField = $('#model-options', form), status = $('#model-catalog-status', form);
  let listVersion = 0;
  function updateFields(preferred = elements.provider.value) {
    const manualProtocol = elements.protocol.value === 'custom';
    const api = manualProtocol ? elements.compatibleApi.value : elements.protocol.value;
    const providerItems = manualProtocol ? [] : config.presets.filter(item => item.apis.includes(api));
    const choices = api ? Object.fromEntries([['', '请选择服务商'], ...providerItems.map(item => [item.id, item.name]), ['custom', '手动添加其他服务商']]) : { '': '请先选择协议' };
    elements.provider.innerHTML = options(choices, manualProtocol ? 'custom' : preferred);
    const provider = elements.provider.value, custom = provider === 'custom';
    for (const [selector, enabled] of [['#custom-protocol', manualProtocol], ['#custom-model-service', custom]]) {
      const fields = $(selector, form);
      fields.hidden = fields.disabled = !enabled;
    }
    elements.provider.disabled = !api;
    elements.tokenLimit.closest('label').hidden = api !== 'chat';
    elements.tokenLimit.disabled = api !== 'chat';
    elements.exactEndpoint.closest('label').hidden = api === 'gemini';
    elements.exactEndpoint.disabled = api === 'gemini';
    elements.model.placeholder = config.presets.find(item => item.id === provider)?.example || '填写模型名称，或从服务商列表选择';
    const same = connection?.id === provider && connection.api === api && (!custom || connection.endpoint === elements.endpoint.value.trim());
    const local = custom && /^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?=[:/]|$)/i.test(elements.endpoint.value);
    const saved = same && hasSavedKey;
    elements.key.placeholder = saved ? (profileId ? '留空沿用此模型已保存的密钥。输入新密钥即可更换。' : config.keyHint) : '';
    elements.key.required = Boolean(provider) && !saved && !local;
    const selectedPreset = config.presets.find(item => item.id === provider);
    const providerLabel = selectedPreset?.name || (custom ? elements.label.value.trim() : '');
    const canList = custom ? Boolean(elements.catalog?.value.trim()) || !elements.exactEndpoint?.checked : Boolean(selectedPreset?.catalog);
    $('#model-key-note', form).textContent = saved ? '留空沿用已保存的密钥。输入新密钥即可更换。' :
      local ? '本机服务需要密钥时再填写。' :
        '「' + (providerLabel || '该服务商') + '」需要它签发的 API 密钥：填写后才能调用。' +
        (canList ? '填写后可获取模型列表。' : '该服务商不支持自动获取模型列表，请手动填写模型名称。');
    listButton.disabled = !provider;
  }
  function invalidateModelList() {
    listVersion++;
    dropdownField.hidden = true;
    status.textContent = '';
    listButton.textContent = '获取可用模型';
  }
  elements.protocol.addEventListener('change', () => {
    if (elements.protocol.value !== chosenProtocol) elements.model.value = '';
    elements.key.value = '';
    invalidateModelList(); updateFields();
  });
  elements.provider.addEventListener('change', () => {
    elements.model.value = elements.key.value = '';
    invalidateModelList(); updateFields();
  });
  for (const name of ['compatibleApi', 'endpoint', 'catalog', 'exactEndpoint', 'key']) {
    elements[name].addEventListener('input', () => { invalidateModelList(); updateFields(); });
  }
  elements.modelChoice.addEventListener('change', () => {
    if (elements.modelChoice.value) elements.model.value = elements.modelChoice.value;
  });
  const catalogStatus = (text, kind = '') => {
    status.textContent = text;
    status.className = 'form-note' + (kind === 'error' ? ' catalog-error' : kind === 'ok' ? ' catalog-ok' : '');
    if (kind === 'error' && /密钥/.test(text)) { elements.key.focus(); elements.key.closest('label')?.scrollIntoView({ block: 'center' }); }
  };
  listButton.addEventListener('click', async () => {
    const version = ++listVersion;
    if (!elements.protocol.value || (!elements.provider.value && elements.protocol.value !== 'custom')) {
      catalogStatus('请先选择接口协议和服务商，再获取模型列表。', 'error'); return;
    }
    const providerName = config.presets.find(item => item.id === elements.provider.value)?.name
      || (elements.protocol.value === 'custom' ? (elements.label?.value || '自定义服务') : '所选服务商');
    if (!elements.key.value.trim() && !profile?.hasKey && !/^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?=[:/]|$)/i.test(elements.endpoint.value.trim())) {
      catalogStatus('「' + providerName + '」需要 API 密钥才能获取模型列表。请在下方「API 密钥」填写后重试；也可直接手动填写模型名称。', 'error');
      return;
    }
    listButton.disabled = true;
    listButton.textContent = '正在获取…';
    dropdownField.hidden = true;
    catalogStatus('正在从 ' + providerName + ' 获取可用模型…');
    try {
      const { models } = await api('model/list', 'POST', modelFormValues(form));
      if (!form.isConnected || version !== listVersion) return;
      elements.modelChoice.innerHTML = options(Object.fromEntries([['', '请选择模型'], ...models.map(({ name, label }) => [name, name === label ? name : label + ' · ' + name])]), elements.model.value);
      dropdownField.hidden = !models.length;
      catalogStatus(models.length ? '已找到 ' + models.length + ' 个模型，请从上方列表选择，或直接手动填写。' : '该服务商未返回可选模型，请直接手动填写模型名称。', models.length ? 'ok' : 'error');
    } catch (error) {
      if (form.isConnected && version === listVersion) catalogStatus('获取失败：' + error.message, 'error');
    } finally {
      if (form.isConnected && version === listVersion) {
        listButton.textContent = '获取可用模型';
        listButton.disabled = false;
      }
    }
  });
  updateFields(connection?.id || '');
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
    const probe = await api('model/profile-test', 'POST', { id });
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
    void modelConfigDialog().catch(error => notify(error.message, true));
    return;
  }
  showDialog(article ? '导入招聘文章' : '导入小程序分享', `<form data-form="${article ? 'desktop-article' : 'desktop-mini'}" class="stack">
    ${input('id', id, 'type="hidden"')}
    ${field(article ? '文章原址' : 'HTTPS 分享链接', input('url', '', 'type="url" required maxlength="2000"'))}
    ${article ? input('modelTarget', state.funnel.target, 'type="hidden"') + field('招聘正文', textArea('text', '', 'rows="8" maxlength="24000"')) +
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

const batchSampleText = [
  '岗位名称 | 公司名称 | 工作地点 | 薪资待遇 | 职位链接 | 职位描述',
  '高级产品经理 | 示例数字科技有限公司 | 西安高新区 | 18-25K·14薪 | https://careers.company-example.cn/jobs/1001 | 负责B端产品规划、需求调研、原型设计与跨团队研发协同交付',
  '数据分析师 | 示例信息技术有限公司 | 上海浦东新区 | 15-22K | https://careers.company-example.cn/jobs/1002 | 负责核心业务指标监控、SQL数据建模与经营分析看板建设',
].join('\n');

function repaintBatchFileDrop(form) {
  const label = $('[data-batch-file-title]', form);
  const sub = $('[data-batch-file-sub]', form);
  const drop = $('.batch-file-drop', form);
  if (!label || !sub || !drop) return;
  const activeFile = batchImportState?.mode === 'file' && batchImportState.fileName;
  drop.classList.toggle('has-file', Boolean(activeFile));
  label.textContent = activeFile ? `已载入表格：${batchImportState.fileName}` : '点击选择或拖入 Excel / CSV 表格';
  sub.textContent = activeFile ? '已自动识别预览，点击可重新选择文件（≤ 8 MB）' : '支持 .xlsx、.csv、.tsv 格式 · 表头顺序不限，自动识别列名';
}

function updateBatchSelection(form, changed) {
  if (!form) return;
  const all = $('[data-batch-all]', form);
  const boxes = [...form.querySelectorAll('[data-batch-row]')];
  if (all && changed === all) {
    for (const box of boxes) box.checked = all.checked;
  }
  const selected = boxes.filter((box) => box.checked).length;
  if (all) {
    all.checked = boxes.length > 0 && selected === boxes.length;
    all.indeterminate = selected > 0 && selected < boxes.length;
  }
  const note = $('[data-batch-selected-note]', form);
  if (note) note.textContent = `已勾选 ${selected} / ${boxes.length} 条可导入项`;
  const saveBtn = $('[value="save"]', form);
  if (saveBtn && batchImportState?.previewResult) {
    saveBtn.disabled = boxes.length === 0 || selected === 0;
    saveBtn.textContent = selected > 0 ? `导入所选岗位（${selected} 条）` : '请勾选要导入的岗位';
  }
}

function renderBatchPreview(form, result) {
  const container = $('[data-batch-preview]', form);
  if (!container) return;
  const items = result.items ?? [];
  const errors = result.rows ?? [];
  const newCount = items.filter((item) => !item.exists).length;
  const dupCount = items.filter((item) => item.exists).length;
  if (!items.length && !errors.length) {
    container.innerHTML = '<p class="notice warning">未识别到可读取的岗位行，请检查表格或粘贴文本。</p>';
    return;
  }
  const itemRows = items.map((item) => {
    const checked = !item.exists || newCount === 0;
    const statusBadge = item.exists
      ? tag('库中已存在', 'neutral')
      : item.outsideTarget
        ? tag('地点待核对', 'warning')
        : Number.isFinite(item.score)
          ? tag(`${item.score}% 匹配`, item.candidate ? 'source-signed-in' : 'neutral')
          : tag('可导入', 'source-signed-in');
    return `<tr class="${item.exists ? 'is-duplicate' : ''}">
      <td class="batch-col-check"><input type="checkbox" data-batch-row="${item.row}" ${checked ? 'checked' : ''} aria-label="选择 ${escape(item.title)}"></td>
      <td><div class="batch-cell-primary"><strong>${escape(item.title)}</strong>${item.salary ? `<span class="batch-cell-salary">${escape(item.salary)}</span>` : ''}</div></td>
      <td><div class="batch-cell-meta"><span>${escape(item.company)}</span><small>${escape(item.location)}</small></div></td>
      <td><span class="batch-cell-source">${escape(item.sourceName || '外部官网')}</span></td>
      <td>${statusBadge}</td>
    </tr>`;
  }).join('');
  const errorRows = errors.map((err) => `<tr class="is-error">
      <td class="batch-col-check"><span class="batch-row-num">#${err.row}</span></td>
      <td><strong>${escape(err.title || '待补充岗位')}</strong></td>
      <td><span class="muted">${escape(err.company || '—')}</span></td>
      <td><span class="muted">待修正</span></td>
      <td><span class="batch-error-reason">${escape(err.error)}</span></td>
    </tr>`).join('');
  container.innerHTML = `<div class="batch-preview-card">
    <div class="batch-preview-bar">
      <div class="batch-preview-kpis">
        <span class="source-kpi-pill is-ready">可新增 <b>${newCount}</b> 条</span>
        ${dupCount ? `<span class="source-kpi-pill">已存在 <b>${dupCount}</b> 条</span>` : ''}
        ${errors.length ? `<span class="source-kpi-pill is-error">待修正 <b>${errors.length}</b> 条</span>` : ''}
      </div>
      ${items.length ? `<div class="batch-preview-select"><label class="check"><input type="checkbox" data-batch-all> 全选</label><span class="form-note" data-batch-selected-note></span></div>` : ''}
    </div>
    <div class="batch-table-wrap">
      <table class="batch-preview-table">
        <thead><tr><th class="batch-col-check"></th><th>岗位 / 薪资</th><th>公司 / 地点</th><th>来源</th><th>校验与匹配</th></tr></thead>
        <tbody>${itemRows}${errorRows}</tbody>
      </table>
    </div>
  </div>`;
  updateBatchSelection(form);
}

async function loadBatchImportFile(form, file) {
  if (!form || !file) return;
  if (file.size > 8 * 1024 * 1024) {
    notify('请选择 8 MB 以内的 Excel 或 CSV 文件。', true);
    return;
  }
  const bytes = await file.arrayBuffer();
  batchImportState = { mode: 'file', fileName: file.name, fileBytes: bytes, previewResult: null };
  repaintBatchFileDrop(form);
  await submitJobBatch(form, true);
}

function openBatchImport() {
  currentDialogJob = null;
  if (!state.jobImport) {
    showDialog('批量导入岗位', '<p>当前后台服务是旧版。请重启职途职达后再使用批量导入。</p>');
    return;
  }
  batchImportState = { mode: 'text', fileName: '', fileBytes: null, previewResult: null };
  showDialog('批量导入岗位', `<form data-form="batch-import" class="batch-import-workbench">
      <div class="batch-method-grid">
        <section class="batch-method-card">
          <div class="batch-method-head">
            <span class="source-mark">${icon('file')}</span>
            <div><h3>上传 Excel / CSV 表格</h3><p>直接导入整理好的职位表，无需转换格式</p></div>
            ${btn('下载模板', 'download-job-template', 'download', 'secondary')}
          </div>
          <label class="file-picker batch-file-drop">
            <input type="file" name="batchFile" accept=".xlsx,.csv,.tsv,.txt">
            <span class="batch-drop-icon">${icon('upload')}</span>
            <span class="batch-drop-copy">
              <strong data-batch-file-title>点击选择或拖入 Excel / CSV 表格</strong>
              <small data-batch-file-sub>支持 .xlsx、.csv、.tsv 格式 · 表头顺序不限，自动识别列名</small>
            </span>
          </label>
        </section>
        <section class="batch-method-card batch-ai-card">
          <div class="batch-method-head">
            <span class="source-mark">${icon('spark')}</span>
            <div><h3>让 AI 联网搜集岗位</h3><p>无需手写代码，复制指令发给任意联网 AI 助手</p></div>
          </div>
          <ol class="batch-ai-steps">
            <li>点击下方按钮复制按求职意向生成的找岗指令，发给联网 AI 助手。</li>
            <li>将 AI 返回的表格或内容整段复制粘贴到下方输入框，自动提取职位。</li>
          </ol>
          <div class="actions batch-ai-actions">${btn('复制 AI 找岗指令', 'copy-job-search', 'copy', 'secondary')}</div>
        </section>
      </div>
      <section class="batch-paste-section">
        <div class="batch-paste-head">
          <div class="batch-paste-title">
            <strong>或直接粘贴岗位内容</strong>
            <div class="chips batch-format-chips">
              ${tag('Excel / WPS 直接复制', 'neutral')}${tag('岗位：/ 公司：文本块', 'neutral')}${tag('AI 表格 / JSON', 'neutral')}
            </div>
          </div>
          <div class="actions">
            ${btn('填入示例', 'batch-example', '', 'text')}
            ${btn('清空', 'batch-clear', '', 'text')}
          </div>
        </div>
        ${textArea('text', '', `rows="5" maxlength="250000" data-example="${escape(batchSampleText)}" placeholder="支持三种零门槛粘贴方式：\n1. 从 Excel / WPS / 在线表格直接框选多行复制粘贴；\n2. 粘贴「岗位：xxx / 公司：xxx / 地点：xxx / 链接：https://...」文本；\n3. 直接粘贴 AI 助手返回的职位表格或代码块（单次最多 50 条）。"`)}
      </section>
      <div data-batch-preview aria-live="polite"></div>
      <div class="batch-footer">
        <span class="form-note">支持招聘平台职位详情链接与企业官方招聘链接，自动过滤重复项并计算匹配分。</span>
        <div class="actions">
          <button class="button secondary" type="submit" value="preview">识别并预览</button>
          <button class="button primary" type="submit" value="save">导入到岗位看板</button>
        </div>
      </div>
    </form>`, 'batch');
  const form = $('[data-form="batch-import"]');
  form.elements.text.addEventListener('input', () => {
    if (batchImportState) {
      batchImportState.mode = 'text';
      batchImportState.fileName = '';
      batchImportState.fileBytes = null;
      batchImportState.previewResult = null;
    }
    repaintBatchFileDrop(form);
    const saveBtn = $('[value="save"]', form);
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.textContent = '导入到岗位看板';
    }
    $('[data-batch-preview]', form)?.replaceChildren();
  });
}

function batchSearchInstruction() {
  const profile = boardIntent();
  const hasIntent = hasSystemResume() && ((profile.titles?.length ?? 0) > 0 || (profile.cities?.length ?? 0) > 0 || (profile.regions?.length ?? 0) > 0);
  const areas = hasIntent ? ([...(profile.cities ?? []), ...(profile.regions ?? [])].join('、') || '全国不限') : '请先结合我接下来补充的目标城市（若未补充请先询问我）';
  const titles = hasIntent ? ((state.jobImport?.titles?.length ? state.jobImport.titles : profile.titles ?? []).join('、') || '不限岗位') : '请先结合我接下来补充的目标岗位（若未补充请先询问我）';
  const salary = hasIntent && (profile.minSalary || profile.maxSalary) ?
    [profile.minSalary ? '至少 ' + profile.minSalary : '', profile.maxSalary ? '至多 ' + profile.maxSalary : ''].filter(Boolean).join('，') +
    ' ' + profile.currency + (profile.period === 'year' ? '／年' : '／月') : '不限，优先标注清晰薪资的在招岗位';
  return [
    '请联网查找中国国内主流招聘网站或企业官方招聘站上的真实在招岗位（必须为具体职位详情页 HTTPS 链接，不要网站首页或搜索列表页）。',
    `目标岗位：${titles}；工作地点：${areas}；期望薪资：${salary}。`,
    '请优先筛选近期发布岗位，核实公司名称、工作城市、原页薪资（未披露留空）与核心职责摘要。',
    '请直接输出 Markdown 表格（列顺序：岗位名称 | 公司名称 | 工作地点 | 薪资待遇 | 职位链接 | 职位描述），或输出包含相同中文字段的 JSON 代码块，方便我一键粘贴导入职途职达。',
  ].join('\n');
}

async function submitJobBatch(form, preview) {
  const isFileMode = batchImportState?.mode === 'file' && batchImportState.fileBytes;
  const text = form.elements.text.value;
  if (!isFileMode && !text.trim()) {
    throw new Error('请先上传 Excel / CSV 表格，或在输入框中粘贴岗位内容。');
  }
  const hasPreview = Boolean(batchImportState?.previewResult);
  let selectedRows;
  if (!preview && hasPreview) {
    selectedRows = [...form.querySelectorAll('[data-batch-row]:checked')].map((box) => Number(box.dataset.batchRow));
    if (!selectedRows.length) throw new Error('请至少勾选一条要导入的岗位。');
  }
  const result = isFileMode
    ? await api('jobs/import-file', 'POST', { filename: batchImportState.fileName, bytes: batchImportState.fileBytes, preview, selectedRows })
    : await api('jobs/import', 'POST', { text, preview, selectedRows });
  if (!form.isConnected) return;
  if (!isFileMode && form.elements.text.value !== text) return;
  if (preview || (!result.added && !result.duplicates)) {
    if (batchImportState) batchImportState.previewResult = result;
    renderBatchPreview(form, result);
    if (!preview && !result.added && !result.duplicates) {
      notify(result.rows?.[0]?.error ? `有 ${result.rows.length} 条记录格式待修正，请核对下方提示。` : '未识别到可导入的新岗位。', true);
    }
    return;
  }
  batchImportState = null;
  dialog.close();
  state = await api('state');
  showImportedJobs();
  notify(`已导入 ${result.added} 条岗位到看板` +
    (result.duplicates ? `，更新已有岗位 ${result.duplicates} 条` : '') +
    (result.rows.length ? `，忽略 ${result.rows.length} 条待修正项` : '') + '。');
}

function openClipReview(result) {
  if (!result) return;
  clipReview = result;
  currentDialogJob = null;
  showDialog('核对剪藏岗位', `<p class="form-note">${escape(result.source)} · 找到 ${result.rows.length} 条原站岗位链接。${result.kind === 'web' ? '缺少的字段可以留空，稍后在岗位详情补充。' : '勾选并核对要保存的岗位。'}</p>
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
  updateClipSelection($('[data-form="desktop-clip"]', dialogBody));
}

function updateClipSelection(form, changed) {
  const all = $('[data-clip-all]', form);
  const rows = [...form.querySelectorAll('[data-clip-field="keep"]')];
  if (changed === all) for (const row of rows) row.checked = all.checked;
  const selected = rows.filter(row => row.checked).length;
  all.checked = selected === rows.length;
  all.indeterminate = selected > 0 && selected < rows.length;
  $('[data-clip-count]', form).textContent = '已选 ' + selected + ' / ' + rows.length + ' 条';
  $('button[type="submit"]', form).disabled = selected === 0;
}

function sourceLinkDialog(id) {
  currentDialogJob = null;
  showDialog('粘贴岗位链接', `<form data-form="source-link" class="stack">
    ${input('id', id, 'type="hidden"')}
    ${field('职位详情链接', input('url', '', 'type="url" required maxlength="2000"'), '从这条岗位的原站详情页复制链接。')}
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
    rows.push({
      index: Number(item.dataset.clipIndex), url: clipReview.rows[Number(item.dataset.clipIndex)].url, title: value('title'), company: value('company'),
      location: value('location'), salary: value('salary'), experience: value('experience'), education: value('education'), description: value('description'),
      benefits: clipReview.rows[Number(item.dataset.clipIndex)].benefits
    });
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
  showDialog(draft ? '核对浏览器带回的岗位' : '录入岗位',
    `<p class="form-note flush">${draft ? '核对自动填入的内容并保存，岗位会进入当前看板。' :
      '粘贴岗位详情链接并填写岗位、公司；保存后进入当前岗位看板并按求职意向匹配。'}</p>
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
    </div></details><div class="actions">${draft ? '' : '<a class="button secondary" href="#sources">从招聘网站提取</a>'}
      <button class="button primary" type="submit">${draft ? '保存并匹配岗位' : '保存到岗位看板'}</button></div></form>`);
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
  if (!description?.trim()) return '<p class="muted">原站未提供职位描述。可在下方「补充岗位资料」粘贴公开描述，补齐后重新参与技能匹配与 AI 评估。</p>';
  const blocks = [];
  for (const line of description.split(/\r?\n/)) {
    const item = line.match(jdListItem);
    const kind = item ? (item[2] ? 'ol' : 'ul') : 'p';
    if (blocks.at(-1)?.kind !== kind) blocks.push({ kind, lines: [] });
    const { lines } = blocks.at(-1);
    lines.push(item ? `<li${item[2] ? ` value="${Number(item[2])}"` : ''}>${escape(item[1] + item[3])}</li>` : escape(line));
  }
  return blocks.map(({ kind, lines }) => kind === 'p' ? `<p>${lines.join('\n')}</p>` : `<${kind} class="job-jd-list">${lines.join('')}</${kind}>`).join('');
}

function jobDecisionSummary(job, match) {
  const item = rankingRun?.items[job.id];
  const [conclusion, style] = jobMatchConclusion(job, item);
  const done = item?.status === 'done';
  const positives = done ? rankingLines(item.highlights ?? item.strengths).slice(0, 4) : (match.reasons ?? []).slice(0, 4);
  const checks = done ? rankingLines(item.risks ?? item.checks).slice(0, 4) :
    [...(match.uncertain ?? []), ...(match.mismatch ?? [])].slice(0, 4);
  const list = (lines, empty) => lines.length ? '<ul>' + lines.map((line) => '<li>' + escape(line) + '</li>').join('') + '</ul>' :
    `<p class="muted">${empty}</p>`;
  const score = item?.status === 'done' ? item.score : job.match?.score;
  const advice = !Number.isFinite(score) ? '先补充求职条件，再看是否投递。' :
    score >= 75 ? '条件相近，建议优先核对薪资和工作方式后投递。' :
      score >= 55 ? '有部分匹配，建议先确认差异项再决定。' : '条件差异较大，建议先比较其他岗位。';
  return `<section class="detail-section job-detail-block job-detail-decision" aria-label="匹配结论">
    <div class="job-detail-decision-top"><h3>匹配结论</h3>${tag(conclusion, style)}</div>
    <div class="job-decision-grid">
      <section><h4>已匹配</h4>${list(positives, '原站资料未给出可比信息。')}</section>
      <section><h4>待确认</h4>${list(checks, '没有明显冲突项。')}</section>
    </div>
    <p class="form-note">建议：${escape(advice)}</p>
    ${job.description ? '' : '<p class="form-note">原站未提供职位描述，本次条件匹配只覆盖岗位名称、地点、经验和学历等已披露字段。</p>'}
  </section>`;
}

function jobDetailEvidence(job, summary) {
  const source = job.sourceName || job.acquisition?.name || '来源未注明';
  const channel = job.batchImport ? '批量回传' : job.browserCapture ? '浏览器提取' : job.manual ? '手动录入' :
    job.acquisition?.name && job.acquisition.name !== source ? job.acquisition.name : '来源同步';
  const links = job.links?.length > 1 ? job.links.length + ' 个入口已合并为一条岗位' : '当前只有 1 个入口';
  const aiItem = rankingRun?.items[job.id];
  const requirements = job.match?.requirements ?? {};
  const checks = [['岗位名称', job.title], ['公司名称', job.company], ['工作地点', job.location],
  ['薪资', job.salary?.label || job.match?.salary], ['职位描述', job.description],
  ['经验学历', requirements.experience || jobEducation(requirements)]];
  const known = checks.filter(([, value]) => Boolean(value)).length;
  const missing = checks.filter(([, value]) => !value).map(([label]) => label);
  const rows = [
    ['来源', source],
    ['进入方式', channel],
    ['岗位资料', known + ' / 6 项已明确' + (missing.length ? '（缺' + missing.join('、') + '）' : '')],
    ['薪资', job.salary?.label || job.match?.salary || '原站未披露'],
    ['首次记录', formatDate(job.firstSeen, true)],
    ['来源核验', job.lastVerified ? formatDate(job.lastVerified, true) : '尚未核验'],
    ['AI 评估', aiItem?.status === 'done' && aiItem.evaluatedAt ? formatDate(aiItem.evaluatedAt, true) :
      aiItem?.status === 'local' ? '使用条件匹配' : '尚未评估'],
    ['是否在招聘', job.active ? '当前可用' : job.closedAt ? '来源已确认关闭' : '岗位暂不可用'],
    ['来源入口', links],
  ].filter(([, value]) => value);
  return `<section class="detail-section job-detail-block job-detail-evidence" aria-label="数据可信度">
    <h3>数据与核验</h3>
    <dl>${rows.map(([label, value]) => `<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>
  </section>`;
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
  const hasSalary = Boolean(job.salary?.label || job.match?.salary);
  const salary = hasSalary ? escape(jobSalaryText(job)) : '';
  const skills = jobSkillKeywords(job.description);
  const userSkillPool = [...(state.profile?.skills ?? []), ...(state.profile?.skillLines ?? [])];
  const hasUserSkills = userSkillPool.length > 0;
  const normSkill = value => String(value ?? '').toLowerCase().replace(/\s+/g, ' ').trim();
  const userSkillText = normSkill(userSkillPool.join('\n'));
  const isSkillMatched = term => {
    const needle = normSkill(term);
    if (!needle || !userSkillText) return false;
    if (/^[a-z0-9.+#/-]+$/i.test(needle)) {
      const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`(?<![a-z0-9_+#])${escaped}(?![a-z0-9_+#])`, 'i').test(userSkillText);
    }
    return userSkillText.includes(needle);
  };
  const classifiedSkills = skills.map(skill => ({ skill, matched: hasUserSkills && isSkillMatched(skill) }));
  const matchedSkillCount = classifiedSkills.filter(item => item.matched).length;
  const missingSkillCount = classifiedSkills.length - matchedSkillCount;
  const skillSummaryNote = !hasUserSkills ? '来自职位描述 · 补充求职技能后可自动标红缺失项' :
    missingSkillCount ? `来自职位描述 · 已匹配 ${matchedSkillCount} 项，缺失待补充 ${missingSkillCount} 项（红色标出）` :
      `来自职位描述 · 全部 ${skills.length} 项核心技能均已具备`;
  const facts = [['工作地点', job.location], ['工作经验', requirements.experience], ['学历', jobEducation(requirements)],
  ['用工类型', job.type && types[job.type]], ['工作方式', workModes[job.workMode]],
  ['年龄', [requirements.ageText, requirements.ageHint].filter(Boolean).join(' · ')]];
  const factRows = facts.filter(([, value]) => value).map(([label, value]) => `<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`).join('');
  const headline = job.company ? job.company + ' · ' + (job.title || '岗位名称待补充') : (job.title || '岗位名称待补充');
  const sourceLabel = job.sourceName || job.acquisition?.name || '来源未注明';
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: state.zone }).format(new Date());
  const nowLocal = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  const inside = active && job.applyUrl && job.canApplyInApp;
  const primary = active && job.applyUrl ? (inside ? action('用内置窗口投递', job.applyUrl, 'primary', 'apply') :
    anchor('用系统浏览器投递', job.applyUrl, 'primary', 'data-open="apply" data-external="true" data-id="' + escape(id) + '"')) : action('查看原站', job.url, 'primary', 'view');
  showDialog(headline, `<div class="job-detail">
    <section class="job-detail-hero" aria-label="岗位概览">
    <div class="job-detail-hero-main"><span class="job-source-tag">来源 · ${escape(sourceLabel)}</span>
      ${salary ? `<span class="job-salary">${salary}</span>` : ''}</div>
    <div class="chips job-tags">${tag(job.batchImport ? job.reference ? '批量回传 · 公开页已核对' : '批量回传 · 待核对' :
    job.browserCapture ? '浏览器导入' : job.manual ? '手动录入' : '来源同步', 'neutral')}${!active ? tag(job.closedAt ? '来源已确认关闭' : '岗位暂不可用', 'warning') : ''}
    ${job.stale ? tag('来源同步失败，待重新核验', 'warning') : ''}</div>
    <p class="form-note">${job.postedAt ? '原站发布时间 ' + escape(formatDate(job.postedAt, true)) + ' · ' : ''}${job.lastVerified ? '来源核验 ' + escape(formatDate(job.lastVerified, true)) : '来源记录 ' + escape(formatDate(job.firstSeen, true))}${rankingRun?.items[id]?.evaluatedAt ? ' · AI 评估 ' + escape(formatDate(rankingRun.items[id].evaluatedAt, true)) : ''}</p>
    <div class="actions job-detail-links">${primary}${btn('记录跟进', 'scroll-tracking', 'flag', 'secondary')}${active && job.applyUrl ? action('查看原站', job.url, 'secondary', 'view') : ''}
      ${active && job.contactUrl && job.contactUrl !== job.applyUrl ? action('原站沟通', job.contactUrl, 'secondary', 'contact') : ''}</div>
    </section>
    ${jobDecisionSummary(job, match)}
    ${jobDetailEvidence(job, summary)}
    ${skills.length ? `<section class="detail-section job-detail-block job-detail-skills"><h3>核心技能</h3><p class="form-note">${escape(skillSummaryNote)}</p>
      <div class="chips job-skill-tags">${classifiedSkills.map(({ skill, matched }) => hasUserSkills
      ? (matched ? tag('✓ ' + skill, 'job-skill-pill job-skill-matched', '简历已具备该技能') : tag('缺 · ' + skill, 'job-skill-pill job-skill-missing', '当前求职资料未提及，建议重点核对或补充'))
      : tag(skill, 'neutral job-skill-pill')).join('')}</div></section>` : ''}
    ${factRows ? `<section class="detail-section job-detail-block job-detail-facts"><h3>职位信息</h3><dl>${factRows}</dl></section>` : ''}
    <section class="detail-section job-detail-block"><h3>职位描述</h3><div class="detail-copy job-detail-jd">${jobDescriptionMarkup(job.description)}</div></section>
    <section class="detail-section job-detail-block"><h3>AI 深度分析</h3><div data-ranking-detail="${escape(id)}">${rankingDetail(id, match)}</div></section>
    <section class="detail-section job-detail-block job-detail-local"><h3>条件匹配依据</h3>
      ${match.dimensions.length ? '<div class="match-dimensions">' + match.dimensions.map((item) =>
        '<div><strong>' + escape(item.label) + '</strong>' + tag(item.status === 'match' ? item.score + '% 命中' : item.status === 'check' ? '待确认' : '不符',
          item.status === 'check' ? 'warning' : 'neutral') + '</div>').join('') + '</div>' : ''}
      ${reasons.length ? '<ul>' + reasons.map((reason) => '<li>' + escape(reason) + '</li>').join('') + '</ul>' : '<p class="muted">设置求职关键词和技能后可查看匹配说明。</p>'}
      </section>
    ${job.benefits ? '<section class="detail-section job-detail-block"><h3>福利待遇</h3><div class="chips">' + job.benefits.split(' · ').filter(Boolean).map(item => tag(item, 'neutral')).join('') + '</div></section>' : ''}
    ${summary?.links.length > 1 ? `<details class="detail-section job-detail-block"><summary>其他来源入口</summary><div class="actions">${summary.links.filter(link => link.url !== job.url)
      .map(link => anchor(escape(link.sourceName), link.url, 'secondary', 'data-open="view" data-id="' + escape(link.id) + '"')).join('')}</div></details>` : ''}
    <section class="detail-section job-detail-block job-detail-tracking"><h3>跟进记录</h3>
      <form data-form="tracking" data-job-id="${escape(id)}"><div class="form-grid">
        ${field('当前状态', dropdown('status', stages, trackJob.track.status))}
        ${field('下次跟进日期', input('nextFollowUp', trackJob.track.nextFollowUp, `type="date" min="${today}"`))}
        ${field('备注', textArea('note', trackJob.track.note, 'maxlength="4000"'), '', true)}
      </div><div class="actions"><button class="button primary" type="submit">保存跟进</button></div></form>
      <div class="job-followup-event spaced"><h4>新增沟通、投递或面试记录</h4>
        <form data-form="tracking-event" data-job-id="${escape(id)}"><div class="form-grid">
          ${field('记录类别', dropdown('kind', { communication: '沟通', application: '投递', interview: '面试', other: '其他' }, 'communication'))}
          ${field('沟通方式', input('channel', '', 'maxlength="120" placeholder="招聘网站、邮箱、电话或微信"'))}
          ${field('沟通时间', input('at', nowLocal, `type="datetime-local" max="${nowLocal}"`))}
          ${field('记录内容', textArea('detail', '', 'required maxlength="4000" placeholder="记录实际沟通内容、投递结果或下一步"'), '', true)}
        </div><div class="actions"><button type="submit" class="button secondary">添加记录</button></div></form>
      </div>
      ${history.length ? '<ul class="timeline">' + history.map((entry) =>
        '<li><strong>' + escape(entry.action) + '</strong> · ' + escape(formatDate(entry.at, true)) +
        (entry.channel ? ' · ' + escape(entry.channel) : '') +
        (entry.detail ? '<p class="detail-copy">' + escape(entry.detail) + '</p>' : '') + '</li>').join('') + '</ul>' : ''}
    </section>
    <section class="detail-section job-detail-block job-detail-management"><h3>岗位管理</h3>
      ${job.acquisition?.id === 'web' ? `<details class="setup-disclosure spaced"><summary>补充岗位资料</summary>
        <p class="form-note">岗位名称为必填；其余按原站实际披露填写，留空会在「数据与核验」标出。保存后重新参与匹配。</p>
        <form data-form="job-details"><div class="form-grid">${input('id', job.id, 'type="hidden"')}
          ${field('岗位名称', input('title', job.title, 'maxlength="300" required'), '必填 · 参与岗位名称匹配')}
          ${field('公司名称', input('company', job.company, 'maxlength="300"'), '来源必填 · 用于展示与企业排除')}
          ${field('工作地点', input('location', job.location, 'maxlength="300"'), '参与城市与区县匹配')}
          ${field('原站薪资', input('salary', job.salary?.label, 'maxlength="300" placeholder="原站未披露可留空"'), '选填 · 参与薪资比对')}
          ${field('工作经验', input('experience', job.experience, 'maxlength="300" placeholder="例如 3–5 年"'), '选填 · 参与工作年限核对')}
          ${field('学历要求', input('education', job.education, 'maxlength="300" placeholder="例如 本科"'), '选填 · 参与学历核对')}
          ${field('用工类型', dropdown('type', types, job.type || ''), '选填')}
          ${field('工作方式', dropdown('workMode', workModes, job.workMode || ''), '选填 · 仅远程筛选时生效')}
          ${field('原站发布时间', input('postedAt', job.postedAt || '', 'type="date"'), '选填')}
          ${field('福利待遇（用 · 分隔）', input('benefits', job.benefits, 'maxlength="600" placeholder="例如 五险一金 · 年终奖"'), '选填')}
          ${field('岗位描述', textArea('description', job.description, 'maxlength="8000" rows="5" placeholder="粘贴原站公开描述，便于匹配技能与职责"'), '选填 · 影响技能匹配与 AI 评估', true)}
        </div><div class="actions"><button type="submit" class="button primary">保存岗位资料</button></div></form></details>` : ''}
      <div class="actions job-detail-management-actions">${btn('永久删除岗位', 'delete-job', '', 'danger', 'data-id="' + escape(job.id) + '"')}</div></section></div>`, 'job',
    jobMatchBadge(rankingRun?.items[id], match.score, match));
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
  if (page === 'jobs') void saveBoardPreferences({ view: value });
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
    const labels = { apply: '打开原站投递入口', view: '打开原站岗位页', contact: '打开原站联系方式' };
    const label = link.dataset.confirm || labels[link.dataset.open] || '打开原站';
    const open = async () => {
      await api('open', 'POST', { id: link.dataset.id, action: link.dataset.open, url: link.href, external: link.dataset.external === 'true' });
      if ($('#job-results')) void loadJobs();
    };
    if (link.dataset.confirm) confirmJobAction('确认' + label + '？', '将打开原站链接，投递信息请以招聘方页面为准。', '确认' + label, open);
    else void open().catch((error) => notify(error.message, true));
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
      location.hash = 'sources';
      notify('已切换到来源与账号，请选择招聘网站并确认登录状态。');
    }
    if (action === 'smart-adapter') smartAdapterDialog();
    if (action === 'source-smart-connect') await smartConnectSource(id);
    if (action === 'adapter-install') importAdapterDialog();
    if (action === 'adapter-hub-tab') switchAdapterHubTab(button.dataset.tab);
    if (action === 'quick-authorize-builtin') {
      const strip = $('[data-adapter-builtin-strip]', dialogBody);
      const title = $('[data-quick-auth-title]', strip)?.value.trim() || '';
      const city = $('[data-quick-auth-city]', strip)?.value.trim() || '';
      if (!title) {
        $('[data-quick-auth-title]', strip)?.focus();
        throw new Error('请先在上方填写要同步的岗位关键词（如：产品经理），再点击渠道开启自动同步。');
      }
      const rule = await api('adapter/smart', 'POST', { id, title, city });
      confirmAdapterInstall(rule, () => afterAdapterInstall(`已按「${title}${city ? ' · ' + city : ''}」开启授权同步，可在定时任务中勾选运行。`));
    }
    if (action === 'copy-adapter-ai-prompt') {
      await navigator.clipboard.writeText(adapterAiPrompt());
      notify('AI 配规则指令已复制！连同目标招聘网站链接发给 AI 助手，将返回结果粘贴到下方即可识别。');
    }
    if (action === 'adapter-example') {
      const form = $('[data-form="desktop-adapter"]', dialogBody);
      const field = form?.elements?.json;
      if (field) {
        field.value = adapterSampleJson;
        field.dispatchEvent(new Event('input', { bubbles: true }));
        await submitAdapterImport(form, true);
      }
    }
    if (action === 'adapter-clear') {
      const form = $('[data-form="desktop-adapter"]', dialogBody);
      if (form) {
        form.elements.json.value = '';
        if (form.elements.file) form.elements.file.value = '';
        form.elements.json.dispatchEvent(new Event('input', { bubbles: true }));
        form.elements.json.focus();
      }
    }
    if (action === 'adapter-export' || action === 'adapter-export-all') {
      const exported = await api('adapter/export', 'POST', action === 'adapter-export-all' ? { all: true } : { id });
      if (exported) notify('来源规则包已导出保存，可用于备份或分享导入。');
    }
    if (action === 'adapter-remove') {
      const name = button.dataset.name || state.sourceNames[id] || '此自定义网站';
      confirmJobAction('移除自定义招聘来源？',
        `<p>将从工作台移除自定义来源「${escape(name)}」（已导入到看板的岗位与投递跟进记录仍会保留）。</p>`,
        '确认移除', async () => {
          await api('adapter/remove', 'POST', { id });
          await afterAdapterInstall(`已移除自定义来源「${name}」。`);
        }, true);
    }
    if (action === 'adapter-template' && await api('adapter/template', 'POST')) notify('已下载来源规则模板。');
    if (action === 'adapter-preset') {
      const name = state.sourcePresets?.find(item => item.id === id)?.name || '该来源';
      confirmJobAction('确认接入授权来源', `<p>确认接入「${escape(name)}」并允许本工作台自动读取岗位？</p>
        <p class="form-note">接入后可在「定时任务」选择这个来源。</p>`, '确认接入', async () => {
        await api('adapter/preset', 'POST', { id, confirmed: true });
        await afterAdapterInstall('来源已接入，可在列表中开始同步。');
      });
    }
    if (action === 'model-config') await modelConfigDialog();
    if (action === 'model-profile-activate') {
      await api('model/profile-activate', 'POST', { id });
      state = await api('state');
      notify('已启用该模型，精排与文章解析将使用它。');
      if (page === 'models') renderModels();
    }
    if (action === 'model-profile-disable') {
      await api('model/profile-disable', 'POST', { id, enabled: false });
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
        <div class="actions spaced">${btn('确认删除', 'model-profile-remove-confirm', '', 'danger', removeAttrs)}
        ${btn('取消', 'model-profile-remove-cancel', '', 'secondary')}</div>`);
    }
    if (action === 'model-profile-remove-confirm') {
      await api('model/profile-remove', 'POST', { id });
      state = await api('state');
      dialog.close();
      notify('已删除该模型配置。');
      if (page === 'models') renderModels();
    }
    if (action === 'model-profile-remove-cancel') dialog.close();
    if (action === 'model-profile-save-current') {
      await api('model/profile-save-current', 'POST');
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
      if (action !== 'schedule-reset' && taskDraft) throw new Error('请先保存当前计划或点「撤销修改」。');
      if (action !== 'schedule-reset') taskPlanId = id || '';
      taskDraft = null;
      renderTaskPlans();
      renderTaskEditor();
      renderTaskRecords();
      if (action === 'schedule-new') $('#schedule-editor [name=name]').focus({ preventScroll: true });
    }
    if (action === 'schedule-remove') {
      showDialog('删除计划', `<p>删除「${escape(taskPlan().name)}」的后续计划。已排队或暂停的任务可在运行记录里单独处理。</p>
        <form data-form="schedule-remove">${input('id', id, 'type="hidden"')}<div class="actions spaced"><button type="submit" class="button primary">确认删除计划</button></div></form>`);
    }
    if (action === 'schedule-run') {
      const result = await api('schedule/run', 'POST', { id: taskPlanId });
      await refreshTasks();
      notify(result.started.length ? '已排队 ' + result.started.length + ' 个来源。' : '本次未加入队列，请查看运行记录中的原因。');
    }
    if (action === 'schedule-pause') {
      const paused = !taskPlan().paused;
      await api('schedule/pause', 'POST', { id, paused });
      await refreshTasks(true);
      notify(paused ? '已暂停后续自动触发。' : '已恢复自动触发。');
    }
    if (action === 'schedule-toggle') {
      const plan = taskWorkspace.schedules.find(item => item.id === id);
      const paused = plan?.paused !== true;
      await api('schedule/pause', 'POST', { id, paused });
      await refreshTasks(true);
      notify(paused ? '计划已停用，不再自动运行；需要时可一键启用。' : '计划已启用，将按规则自动运行。');
    }
    if (action === 'schedule-jobs') {
      const profileId = button.dataset.profile;
      if (profileId && profileId !== state.profile.id && state.profiles.some(item => item.id === profileId)) {
        state = await api('profile/select', 'POST', { id: profileId });
        pendingProfile = resumePreview = searchOutcome = null;
        editorMode = null;
        editorDrafts.resume = editorDrafts.manual = null;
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
    if (action === 'account-confirm') await api('login/confirm', 'POST', { id });
    if (action === 'account-capture') openClipReview(await api('clip/source', 'POST', { id }));
    if (action === 'account-paste') sourceLinkDialog(id);
    if (action === 'account-jobs') {
      if (dialog.open) dialog.close();
      showImportedJobs(id);
    }
    if (action === 'adapter-revoke') {
      const name = state.sourceNames[id] || '此来源';
      showDialog('撤销同步授权', `<p>撤销「${escape(name)}」的授权后，该来源将停止自动同步。正在排队或运行的任务也会取消。</p>
        <div class="actions spaced">${btn('确认撤销', 'adapter-revoke-confirm', '', 'danger', 'data-id="' + escape(id) + '"')}</div>`);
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
    if (action === 'export-xlsx') await api('export', 'POST');
    if (action === 'desktop-profile-summary') {
      currentDialogJob = null;
      showDialog('确认发送 AI 画像资料', `<p>本次会发送岗位意向、学历、工作年限、技能及职责摘录。请先移除职责中的敏感内容。简历原件、姓名字段、出生日期和联络方式留在本机。</p>
        <form data-form="desktop-profile-summary">
          ${input('modelTarget', state.funnel.target, 'type="hidden"')}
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
    if (action === 'retry-ranking') await api('ranking/start', 'POST', { id, modelTarget: state.funnel.target });
    if (action === 'pause-ranking') await api('ranking/pause', 'POST');
    if (action === 'revoke-ranking') {
      await api('ranking/consent', 'POST', { allowed: false, modelTarget: state.funnel.target });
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
      notify('AI 找岗指令已复制！发给联网 AI 助手后，把返回内容直接粘贴到下方即可识别。');
    }
    if (action === 'download-job-template') {
      const saved = await api('jobs/import-template', 'POST');
      if (saved) notify('Excel 批量导入模板已保存，填写后可直接拖入或选择导入。');
    }
    if (action === 'batch-example') {
      const form = $('[data-form="batch-import"]');
      const field = form?.elements?.text;
      if (field) {
        field.value = field.dataset.example ?? batchSampleText;
        field.dispatchEvent(new Event('input', { bubbles: true }));
        await submitJobBatch(form, true);
      }
    }
    if (action === 'batch-clear') {
      const form = $('[data-form="batch-import"]');
      if (form) {
        form.elements.text.value = '';
        if (form.elements.batchFile) form.elements.batchFile.value = '';
        form.elements.text.dispatchEvent(new Event('input', { bubbles: true }));
        form.elements.text.focus();
      }
    }
    if (action === 'portal-direct-search') {
      const root = $('#website-results');
      const keyword = $('[data-portal-input="keyword"]', root)?.value.trim() ?? currentPortalSearchTerms().keyword;
      const city = $('[data-portal-input="city"]', root)?.value.trim() ?? currentPortalSearchTerms().city;
      portalSearchDraft = { keyword, city };
      const links = await api('portal-links', 'POST', { keyword, city });
      const target = links.find((entry) => entry.id === id);
      await api('browse', 'POST', { id, url: target?.directUrl || undefined });
      state.lastBrowse = id;
      if (page === 'sources') void refreshSources();
      notify(`已在内置窗口打开「${target?.name || '原站'}」搜索页，点开具体职位后可点窗口顶部「提取当前页岗位」保存。`);
    }
    if (action === 'portal-sync-intent') {
      portalSearchDraft = null;
      const root = $('#website-results');
      if (root) root.innerHTML = renderWebsiteResults();
    }
    if (action === 'portal-clear-terms') {
      portalSearchDraft = { keyword: '', city: '' };
      const root = $('#website-results');
      if (root) {
        root.innerHTML = renderWebsiteResults();
        $('[data-portal-input="keyword"]', root)?.focus();
      }
    }
    if (action === 'edit-employer') employerDialog((state.employers ?? []).find((item) => item.id === id));
    if (action === 'account-browse') { await api('browse', 'POST', { id }); state.lastBrowse = id; }
    if (action === 'detail') await openDetail(id);
    if (action === 'edit-tracking') {
      await openDetail(id);
      $('[data-form="tracking"] [name="status"]', dialogBody)?.focus();
    }
    if (action === 'refresh') await refresh();
    if (action === 'go-board') location.hash = 'jobs';
    if (action === 'go-tracker') { pendingTrackerFocus = button.dataset.id || null; location.hash = 'tracker'; }
    if (action === 'scroll-tracking') {
      const section = $('.job-detail-tracking', dialogBody);
      section?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      $('[data-form="tracking"] [name="status"]', dialogBody)?.focus({ preventScroll: true });
    }
    if (action === 'detail-top' || action === 'detail-bottom') {
      dialog.scrollTo({ top: action === 'detail-top' ? 0 : dialog.scrollHeight, behavior: 'smooth' });
    }
    if (action === 'locate-unsaved') focusFirstUnsavedField();
    if (action === 'select-resume-lib') await switchToResume(id);
    if (action === 'clear-all-resumes') clearAllResumes();
    if (action === 'resume-lib-page-prev') { resumeLibraryPage = Math.max(1, resumeLibraryPage - 1); refreshResumeLibrary(); }
    if (action === 'resume-lib-page-next') { resumeLibraryPage++; refreshResumeLibrary(); }
    if (action === 'new-manual-resume') requestBlankManualResume();
    if (action === 'save-manual-draft') await saveManualDraft();
    if (action === 'toggle-resume-link') await toggleResumeLink(id);
    if (action === 'preview-resume-lib') await previewResumeRecord(id);
    if (action === 'create-schedule-from-resume') await createScheduleFromResume(id);
    if (action === 'pin-resume') await pinResume(id);
    if (action === 'move-resume-up') {
      const ids = resumeLibrary.map((item) => item.id);
      const index = ids.indexOf(id);
      if (index > 0) { [ids[index - 1], ids[index]] = [ids[index], ids[index - 1]]; await reorderResume(ids); }
    }
    if (action === 'move-resume-down') {
      const ids = resumeLibrary.map((item) => item.id);
      const index = ids.indexOf(id);
      if (index >= 0 && index < ids.length - 1) { [ids[index], ids[index + 1]] = [ids[index + 1], ids[index]]; await reorderResume(ids); }
    }
    if (action === 'remove-resume-lib') removeResumeRecord(id);
    if (action === 'set-view') setView(button.dataset.view);
    if (action === 'skip-setup') {
      const proceed = () => {
        jobTab = 'jobs';
        boardSetupDismissed = true;
        void saveBoardPreferences({ setupDismissed: true });
        renderJobPage();
        jumpTo($('#match-results'));
      };
      if (profileHasEdits()) confirmDiscardProfile(proceed, '放弃修改并浏览岗位');
      else proceed();
    }
    if (action === 'quick-filter') {
      const key = button.dataset.filter;
      if (key === 'high-match') minimumScore = minimumScore === '75' ? '' : '75';
      if (key === 'salary-fit') salaryFilter = salaryFilter === 'fit' ? '' : 'fit';
      if (key === 'known-salary') salaryFilter = salaryFilter === 'known' ? '' : 'known';
      if (key === 'recent') sort = sort === 'recent' ? 'match' : 'recent';
      pageIndex = 1;
      syncJobFilterControls();
      if (key === 'recent') void saveBoardPreferences({ sort });
      await loadJobs();
    }
    if (action === 'tracker-stage') {
      const picked = button.dataset.stage || '';
      stage = picked && stage === picked ? '' : picked;
      pageIndex = 1;
      syncJobFilterControls();
      await loadJobs();
    }
    if (action === 'remove-filter') {
      const key = button.dataset.filter;
      if (key === 'query') query = '';
      if (key === 'source') source = '';
      if (key === 'stage') stage = '';
      if (key === 'salary') salaryFilter = '';
      if (key === 'minimum') minimumScore = '';
      pageIndex = 1;
      syncJobFilterControls();
      await loadJobs();
    }
    if (action === 'toggle-job-filters') {
      const filters = $('#job-extra-filters');
      if (filters) {
        jobFiltersOpen = filters.hidden;
        filters.hidden = !jobFiltersOpen;
        button.setAttribute('aria-expanded', String(jobFiltersOpen));
        void saveBoardPreferences({ filtersOpen: jobFiltersOpen });
      }
    }
    if (action === 'clear-filters') {
      query = source = stage = salaryFilter = minimumScore = '';
      pageIndex = 1;
      syncJobFilterControls();
      $('#job-search')?.focus();
      await loadJobs();
    }
    if (action === 'search-websites') await searchWebsites();
    if (action === 'next' || action === 'prev') {
      pageIndex += action === 'next' ? 1 : -1;
      await loadJobs();
      if (page === 'jobs') jumpTo($('[data-job-pagination="top"]:not([hidden])') || $('#job-viewport'));
    }
    if (action === 'delete-job') {
      confirmJobAction('删除岗位？', '将删除本机岗位、收藏、投递记录和跟进历史；招聘网站上的原职位不受影响。', '删除岗位', async () => {
        if (await api('jobs/delete', 'POST', { id })) {
          if (dialog.open) dialog.close();
          await loadJobs();
          notify('岗位已删除。');
        }
      }, true);
    }
    if (action === 'save-job' || action === 'mark-applied') {
      const applied = action === 'mark-applied';
      confirmJobAction(applied ? '标记为已投递？' : '收藏岗位？',
        applied ? '岗位会进入投递跟进并标记为已投递，可在岗位详情继续补充沟通记录。' : '岗位会进入投递跟进，方便稍后记录沟通和投递结果。',
        applied ? '标记已投递' : '收藏', async () => {
          const { track } = await api('detail?' + new URLSearchParams({ id }));
          await api('tracking', 'POST', { ...track, id, status: applied ? 'applied' : 'saved' });
          await loadJobs();
          const message = applied ? '已标记为已投递。' : '已收藏岗位。';
          showBoardNext(message + ' 下一步可记录沟通或面试安排。');
          notify(message);
        });
    }
    if (action === 'manual-profile' || action === 'resume-profile') setJobTab(action === 'manual-profile' ? 'manual' : 'upload');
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
      const resumeSource = (pendingProfile ?? state.profile).resumeSource;
      if (resumeSource) await parseAndFill($('#resume-form'), { resumeText: resumeSource }, { reparse: true });
    }

    if (action === 'remove-resume') removeResumeDialog();
    if (action === 'residence-city') {
      const form = $('#profile-form');
      const city = residenceCity(form?.elements.residence?.value);
      if (city && form) {
        form.elements.cities.value = city;
        updateCities(form);
        updateFieldReview(form.elements.cities);
        dirtyProfileModes.add(editorMode || savedEditorMode());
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
      if (action === 'close-editor' && form && editorMode) editorDrafts[editorMode] = pendingProfile = readProfile(form);
      const changeProfile = () => {
        if (action === 'new-profile') pendingProfile = {
          id: '', name: '我的求职意向', titles: [], cities: [], regions: [], excluded: [], skills: [],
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
      dirtyProfileModes.add(editorMode || savedEditorMode());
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
  if (select.matches('[data-page-size]')) {
    pageSize = Math.min(20, Math.max(5, Number(select.value) || 10));
    pageIndex = 1;
    void loadJobs();
    return;
  }
  if (select.matches('[data-resume-page-size]')) {
    resumeLibraryPageSize = [10, 15, 20, 25].includes(Number(select.value)) ? Number(select.value) : 10;
    resumeLibraryPage = 1;
    refreshResumeLibrary();
    return;
  }
  if (select.matches('[data-clip-all],[data-clip-field="keep"]')) updateClipSelection(select.form, select);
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
    void importResumeFiles(select.form, select.files);
  }
  if (select.name === 'batchFile' && select.files.length) {
    void loadBatchImportFile(select.form, select.files[0]);
  }
  if (select.name === 'file' && select.form?.dataset.form === 'desktop-adapter' && select.files.length) {
    void loadAdapterImportFile(select.form, select.files[0]);
  }
  if (select.matches('[data-batch-all], [data-batch-row]')) {
    updateBatchSelection(select.form, select);
  }
  if (select.closest('form[data-form=schedule]')) updateScheduleForm();
  if (select.id === 'task-record-filter') { taskRecordScope = select.value; renderTaskRecords(); }
  if (select.id === 'task-status-filter') { taskStatusScope = select.value; renderTaskRecords(); }
  if (select.name === 'planPaused') updateScheduleForm();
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
    if (select.id === 'job-sort' && page === 'jobs') void saveBoardPreferences({ sort });
    void loadJobs();
  }
  if (select.id === 'resume-library-filter') {
    resumeLibraryFilter = select.value;
    refreshResumeLibrary();
  }
  if (select.form?.id === 'profile-form') {
    dirtyProfileModes.add(editorMode || savedEditorMode());
    updateProfileProgress(select.form);
    if (select.name === 'education') {
      const hero = $('#resume-hero-card', select.form);
      if (hero) hero.innerHTML = renderCandidateHero(readProfile(select.form));
    }
  }
});
addEventListener('input', event => {
  const input = event.target;
  if (input?.id === 'resume-library-search') {
    resumeLibraryQuery = input.value;
    refreshResumeLibrary();
  }
  if (input?.matches?.('[data-portal-input]')) {
    const root = $('#website-results');
    portalSearchDraft = {
      keyword: $('[data-portal-input="keyword"]', root)?.value.trim() ?? '',
      city: $('[data-portal-input="city"]', root)?.value.trim() ?? '',
    };
    updatePortalLauncherDom();
  }
});

document.addEventListener('dragover', (event) => {
  const batchArea = event.target.closest('.batch-file-drop');
  if (batchArea && event.dataTransfer.types.includes('Files')) {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
    batchArea.classList.add('dragging');
    return;
  }
  const area = event.target.closest('#resume-drop, .resume-file');
  if (!area || !event.dataTransfer.types.includes('Files')) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = busy || resumeReading ? 'none' : 'copy';
  if (!busy && !resumeReading) area.classList.add('dragging');
});
document.addEventListener('dragleave', event => {
  const area = event.target.closest('#resume-drop, .resume-file, .batch-file-drop');
  if (area && !area.contains(event.relatedTarget)) area.classList.remove('dragging');
});
document.addEventListener('drop', (event) => {
  const batchArea = event.target.closest('.batch-file-drop');
  if (batchArea) {
    batchArea.classList.remove('dragging');
    const files = event.dataTransfer.files;
    if (!files.length) return;
    event.preventDefault();
    if (batchArea.classList.contains('adapter-file-drop')) {
      void loadAdapterImportFile(batchArea.closest('form'), files[0]);
    } else {
      void loadBatchImportFile(batchArea.closest('form'), files[0]);
    }
    return;
  }
  const area = event.target.closest('#resume-drop, .resume-file');
  if (!area) return;
  area.classList.remove('dragging');
  const files = event.dataTransfer.files;
  if (!files.length) return;
  event.preventDefault();
  if (busy || resumeReading) return;
  void importResumeFiles($('#resume-form'), files);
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
    if (['skills', 'skillLines'].includes(target.name)) {
      const originals = resumeLines(target.form.elements.skillLines.value);
      $('#resume-skills').innerHTML = renderResumeSkills(originals, cleanTerms(target.form.elements.skills.value));
    }
    if (['personName', 'currentRole', 'gender', 'personalAge', 'birthDate', 'residence', 'phone', 'email', 'education', 'educationDetails', 'years', 'socialAccounts'].includes(target.name)) {
      const hero = $('#resume-hero-card', target.form);
      if (hero) hero.innerHTML = renderCandidateHero(readProfile(target.form));
    }
    if (target.name) updateFieldReview(target);
    dirtyProfileModes.add(editorMode || savedEditorMode());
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
      await api('jobs/details', 'POST', values);
      if (form.isConnected && dialog.open) await openDetail(values.id);
      notify('岗位资料已更新。');
    }
    if (form.dataset.form === 'source-link') {
      form.inert = true;
      try {
        const review = await api('clip/link', 'POST', { ...values, capture: event.submitter?.value === 'capture' }, 60000);
        if (form.isConnected && dialog.open) openClipReview(review);
      } finally { form.inert = false; }
    }
    if (form.dataset.form === 'desktop-model') {
      form.inert = true;
      try {
        const saved = await api('model/profile-save', 'POST', { ...modelFormValues(form), profileId: values.profileId || '' });
        state = await api('state');
        form.elements.key.value = '';
        if (event.submitter?.value === 'test') {
          const dialogResult = await modelConfigDialog(saved.id);
          await modelProfileTest(saved.id, dialogResult);
        } else {
          dialog.close();
          notify(saved.activated ? '模型已保存并启用。' : '模型已保存。');
        }
      } finally { form.inert = false; }
      if (page === 'models') renderModels();
    }
    if (form.dataset.form === 'smart-adapter') {
      const rule = await api('adapter/smart', 'POST', values);
      if (rule.mode === 'browse') {
        await api('adapter/install', 'POST', { ...rule, confirmed: true });
        dialog.close();
        await afterAdapterInstall(`已将「${rule.name}」加入来源列表，可打开内置窗口浏览和提取岗位。`);
      } else {
        confirmAdapterInstall(rule, () => afterAdapterInstall(`授权来源「${rule.name}」已智能接入，可在定时任务中勾选自动同步。`));
      }
    }
    if (form.dataset.form === 'desktop-adapter') {
      await submitAdapterImport(form, event.submitter?.value === 'preview');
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
      const result = await api('profile/summary', 'POST', { allowed: values.allowed === 'on', profile, modelTarget: values.modelTarget });
      if (!form.isConnected || !dialog.open || !profileForm.isConnected) return;
      pendingProfile = { ...profile, careerSummary: result.summary, skills: [...new Set([...profile.skills, ...result.skills])] };
      dirtyProfileModes.add(editorMode || savedEditorMode());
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
      const savedMode = editorMode;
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
        const manualResume = savedMode === 'manual' || activeResumeRecord()?.source === 'manual' || profile.source === 'manual';
        let editingResumeId = activeResumeId;
        if (manualResume && !editingResumeId) {
          editingResumeId = 'manual-' + (globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2));
          pendingResumeIds = [...new Set([...linkedResumeIds(), editingResumeId])].slice(0, 5);
        }
        if (editingResumeId) {
          const record = resumeLibrary.find((item) => item.id === editingResumeId);
          await api('resume/save', 'POST', {
            id: editingResumeId,
            name: manualResume ? profile.name || record?.name || '未命名在线简历' : record?.name || '简历',
            size: manualResume ? 0 : record?.size || 0,
            sourceText: manualResume ? '' : profile.resumeSource ?? record?.sourceText ?? '',
            source: manualResume ? 'manual' : 'upload', status: 'complete', parsed: { ...profile, source: manualResume ? 'manual' : 'upload', status: 'complete' }
          });
        }
        const response = await api(synchronize ? 'profile/search' : 'profile', 'POST', { ...profile, resumeIds: linkedResumeIds(), background, domestic: state.websiteSearch?.domestic === true }, background ? 10000 : undefined);
        pendingProfile = { ...profile, id: response.profile.id };
        state = await api('state', 'GET', undefined, 10000);
        pendingResumeIds = null;
        syncResumeLibrary();
        if (savedMode === 'resume' && !manualResume && (resumeReplacement || selectedResume)) {
          editorDrafts.resume = pendingProfile;
          try { await saveResumeAttachment(editingResumeId || response.profile.id); }
          catch (error) { throw new Error('求职条件已保存，简历文件保存失败。请重试。' + error.message); }
        } else if (editingResumeId && !manualResume) {
          const record = resumeLibrary.find((item) => item.id === editingResumeId);
          const bytes = await desktop.readResumeLink(editingResumeId).catch(() => null);
          const upload = record && bytes ? { name: record.name, bytes } :
            selectedResume ? { name: selectedResume.name, bytes: selectedResume.bytes } : null;
          if (upload) {
            const link = await desktop.saveResumeLink(editingResumeId, upload);
            setSavedResume(link ? { ...link, profileId: editingResumeId, linked: true } : null);
          }
        }
        if (editingResumeId) {
          activeResumeId = editingResumeId;
          editorMode = manualResume ? 'manual' : 'resume';
          showResumeIntake = false;
        }
        connectRanking();
        pendingProfile = null;
        editorDrafts[savedMode] = null;
        dirtyProfileModes.delete(savedMode);
        setupError = '';
        searching = false;
        busy = false;
        searchOutcome = state.websiteSearch?.domestic || response.syncProgress ? null : { result: response.result };
        websiteSearchVersion++;
        websiteResults = null;
        websitePending = false;
        editorMode = editingResumeId ? (manualResume ? 'manual' : 'resume') : null;
        if (savedMode === 'resume') {
          resumePreview = null;
          resumePaste = '';
        }
        watchSync();
        const savedCallback = afterProfileSaved;
        afterProfileSaved = null;
        if (page === 'jobs') {
          view = matchView();
          query = source = stage = '';
          sort = desktop && state.funnel?.configured ? 'ai' : 'match';
          pageIndex = 1;
          renderJobPage();
          jumpTo($('#match-results'));
        }
        if (savedCallback) savedCallback();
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

    if (form.dataset.form === 'resume' || form.dataset.form === 'resume-paste') await parseAndFill(form, values);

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
      await api('ranking/consent', 'POST', { allowed: true, modelTarget: values.modelTarget });
      state.funnel.consent = true;
      dialog.close();
      await api('ranking/start', 'POST', { modelTarget: values.modelTarget });
      if (page === 'sources') showImportedJobs();
    }
    if (form.dataset.form === 'tracking-event') {
      const selected = currentDialogJob;
      const targetId = selected?.trackId || form.dataset.jobId;
      if (!targetId) return;
      await api('tracking/event', 'POST', { ...values, id: targetId });
      if ($('#job-results')) await loadJobs();
      if (dialog.open && selected && currentDialogJob === selected) await openDetail(selected.id);
      notify('记录已添加。');
    }
    if (form.dataset.form === 'tracking') {
      const selected = currentDialogJob;
      const targetId = selected?.trackId || form.dataset.jobId;
      if (!targetId) return;
      const scroll = dialog.scrollTop;
      await api('tracking', 'POST', { ...values, id: targetId });
      if ($('#job-results')) await loadJobs();
      if (dialog.open && selected && currentDialogJob === selected) { await openDetail(selected.id); dialog.scrollTop = scroll; }
      notify('跟进已保存。');
    }
    if (form.dataset.form === 'schedule') {
      const saved = await api('schedule', 'POST', scheduleValues(form));
      state = await api('state');
      taskPlanId = saved.id;
      taskDraft = null;
      if (page === 'tasks') await refreshTasks(true);
      notify('定时计划已保存。' + (saved.loginHint ? ' ' + saved.loginHint : ''));
    }
    if (form.dataset.form === 'schedule-remove') {
      await api('schedule/remove', 'POST', values);
      dialog.close();
      taskPlanId = undefined;
      taskDraft = null;
      if (page === 'tasks') await refreshTasks(true);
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
  batchImportState = null;
  adapterImportState = null;
  if (uploadBatch && !uploadBatch.some((item) => item.status === 'parsing')) uploadBatch = null;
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
  sort = page === 'tracker' ? 'followup' : state?.funnel?.configured ? 'ai' : 'match';
  query = source = stage = '';
  pageIndex = 1;
  const openBoard = pendingBoard && page === 'jobs';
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

function openLegacyProfileLink() {
  if (location.hash !== '#profile') return;
  const useResume = hasResume(state.profile) && state.profile.matchBasis !== 'manual';
  editorMode = useResume ? 'resume' : 'manual';
  jobTab = useResume ? 'upload' : 'manual';
  boardSetupDismissed = false;
  showResumeIntake = false;
  history.replaceState(null, '', '#jobs');
}

try {
  if (!desktop) throw new Error('请双击 start-desktop.cmd 启动桌面版。');
  state = await api('state');
  if (state.workflowVersion !== 3) throw new Error('请退出工作台后重新启动桌面版。');
  const dedupe = await api('resume/dedupe', 'POST', {});
  if (dedupe.removedIds?.length) {
    resumeLibrary = dedupe.resumes;
    for (const id of dedupe.removedIds) await desktop.saveResumeLink(id, null).catch(() => null);
    state = await api('state');
    notify(`已清理 ${dedupe.removedIds.length} 份重复简历。`);
  }
  await restoreSavedResume(state.profile.resumeIds?.[0] ?? state.profile.id);
  openLegacyProfileLink();
  syncResumeLibrary();
  applyBoardPreferences(state.boardPreferences);
  if (page === 'tracker') { view = 'tracked'; sort = 'followup'; }
  const clock = $('#local-date');
  const clockFormat = new Intl.DateTimeFormat('zh-CN', {
    timeZone: state.zone, month: 'long', day: 'numeric', weekday: 'short',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
  });
  const tick = () => { const now = new Date(); clock.textContent = clockFormat.format(now); clock.dateTime = now.toISOString(); };
  tick();
  const clockTimer = setInterval(tick, 1000);
  addEventListener('pagehide', () => clearInterval(clockTimer), { once: true });
  render();
  connectRanking();
  desktop?.onClip(openClipReview);
  desktop?.onNotice((message) => notify(message, true));
  desktop.onAccounts(event => {
    if (page === 'sources') void refreshSources();
    if (event?.confirmed || event?.state === '已检测到登录凭据' || event?.state === '本次登录已确认') {
      notify((state.sourceNames?.[event.id] || '原站') + '登录已确认。继续找岗位，再提取并保存。');
    }
  });
  desktop.onTaskAttention(event => notify(event.name + ' 等待原站验证。完成后点「继续」，五分钟后将保存进度。'));
  desktop.onTasks(() => {
    if (page === 'sources') void refreshSources();
    if (page === 'tasks') void refreshTasks();
    void api('collection').then(result => { state.collection = result; updateCollection(); }).catch(() => { });
  });
  desktop.onJobs(() => { if ($('#job-results')) void loadJobs(); if (page === 'sources') void refreshSources(); });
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
      if (changed && !['tasks', 'models'].includes(page)) render();
      else if (page === 'tracker') void loadJobs();
    } catch { /* The next poll can recover after a local restart. */ }
  }, 15000);
} catch (error) {
  main.textContent = '无法打开工作台。' + error.message;
}

