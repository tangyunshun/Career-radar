import { portalDetailUrl } from './portal-search.mjs';
import { delimitedRows } from './resume-grid.mjs';
import { portalFor } from './sources.mjs';
import { clean, urlKey, webUrl } from './text.mjs';

const headerAliases = {
  title: /^(?:岗位|岗位名称|职位|职位名称|目标岗位|招聘岗位|招聘职位|title|job\s*title|role|position)$/i,
  company: /^(?:公司|公司名称|企业|企业名称|招聘单位|用人单位|单位|雇主|company|employer)$/i,
  location: /^(?:地点|工作地点|城市|工作城市|所在城市|地区|区域|办公地点|location|city|area)$/i,
  salary: /^(?:薪资|薪资待遇|月薪|年薪|待遇|薪酬|原站薪资|薪水|salary|pay|compensation)$/i,
  url: /^(?:链接|职位链接|岗位链接|原站链接|详情链接|投递链接|网址|地址|原文链接|url|link|href)$/i,
  description: /^(?:描述|职位描述|岗位描述|职责|岗位职责|工作内容|要求|任职要求|备注|说明|description|jd|summary|duties)$/i,
};

function extractHref(raw) {
  const value = String(raw ?? '').trim();
  const direct = webUrl(value);
  if (direct) return direct;
  const embedded = value.match(/https?:\/\/[^\s<>)"'\]】）]+/i)?.[0];
  return embedded ? webUrl(embedded) : '';
}

function normalizeEntryObject(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const mapped = {};
  for (const [key, value] of Object.entries(raw)) {
    const trimmedKey = String(key ?? '').trim();
    const match = Object.entries(headerAliases).find(([, pattern]) => pattern.test(trimmedKey));
    if (match) mapped[match[0]] = value;
  }
  return {
    title: mapped.title ?? raw.title,
    company: mapped.company ?? raw.company,
    location: mapped.location ?? raw.location,
    salary: mapped.salary ?? raw.salary,
    url: extractHref(mapped.url ?? raw.url ?? raw.link),
    description: mapped.description ?? raw.description,
  };
}

function mapTableRows(table) {
  const nonEmpty = table
    .map((row) => (Array.isArray(row) ? row : [row]).map((cell) => String(cell ?? '').trim()))
    .filter((row) => row.some(Boolean) && !row.every((cell) => /^[-:|\s]+$/.test(cell)));
  if (!nonEmpty.length) return [];
  const first = nonEmpty[0];
  const columnMap = new Map();
  first.forEach((cell, index) => {
    const cleaned = cell.replace(/^[*#\s]+|[*:\s]+$/g, '');
    const hit = Object.entries(headerAliases).find(([field, pattern]) => !columnMap.has(field) && pattern.test(cleaned));
    if (hit) columnMap.set(hit[0], index);
  });
  const hasHeader = columnMap.has('title') || (columnMap.size >= 2);
  const dataRows = hasHeader ? nonEmpty.slice(1) : nonEmpty;
  return dataRows.map((cells) => {
    if (hasHeader) {
      const pick = (field) => (columnMap.has(field) ? cells[columnMap.get(field)] ?? '' : '');
      const autoUrl = extractHref(pick('url')) || cells.map(extractHref).find(Boolean) || '';
      return {
        title: pick('title'),
        company: pick('company'),
        location: pick('location'),
        salary: pick('salary'),
        url: autoUrl,
        description: pick('description'),
      };
    }
    const [title = '', company = '', location = '', fourth = '', fifth = '', sixth = ''] = cells;
    const fourthIsUrl = Boolean(extractHref(fourth)) && !extractHref(fifth);
    return fourthIsUrl
      ? { title, company, location, salary: '', url: extractHref(fourth), description: [fifth, sixth].filter(Boolean).join(' ') }
      : { title, company, location, salary: fourth, url: extractHref(fifth) || cells.map(extractHref).find(Boolean) || fifth, description: sixth };
  });
}

function parseLabeledBlocks(text) {
  const lines = text.split(/\r?\n/);
  const labelLine = /^\s*(?:\d{1,2}[.、)）]\s*|[•●▪*-]\s*)?(岗位名称|职位名称|招聘岗位|目标岗位|岗位|职位|公司名称|企业名称|招聘单位|公司|企业|单位|工作地点|工作城市|所在城市|地点|城市|薪资待遇|原站薪资|薪资|月薪|待遇|薪酬|职位链接|岗位链接|详情链接|原站链接|投递链接|链接|网址|地址|职位描述|岗位描述|岗位职责|工作内容|任职要求|描述|职责|要求)\s*[:：]\s*(.*)$/iu;
  const labelCount = lines.filter((line) => labelLine.test(line)).length;
  if (labelCount < 2) return null;
  const entries = [];
  let current = null;
  let lastField = '';
  const commit = () => {
    if (current && Object.values(current).some(Boolean)) entries.push(current);
    current = null;
    lastField = '';
  };
  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed || /^[-=—_]{3,}$/.test(trimmed)) {
      if (current && (current.title || current.url)) commit();
      continue;
    }
    const match = trimmed.match(labelLine);
    if (match) {
      const [, rawKey, rawVal] = match;
      const field = Object.entries(headerAliases).find(([, pattern]) => pattern.test(rawKey))?.[0] || '';
      if (!field) continue;
      if (!current || (field === 'title' && current.title)) {
        if (current) commit();
        current = { title: '', company: '', location: '', salary: '', url: '', description: '' };
      }
      current[field] = field === 'url' ? (extractHref(rawVal) || rawVal.trim()) : rawVal.trim();
      lastField = field;
    } else if (current && lastField === 'description') {
      current.description = [current.description, trimmed].filter(Boolean).join('\n');
    } else if (current && !current.url && extractHref(trimmed)) {
      current.url = extractHref(trimmed);
    }
  }
  commit();
  return entries.length ? entries : null;
}

function tryExtractJsonEntries(text) {
  const candidates = [];
  for (const match of text.matchAll(/```(?:json)?\s*([\s\S]*?)```/gi)) {
    if (match[1]?.trim()) candidates.push(match[1].trim());
  }
  const trimmed = text.trim();
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) candidates.unshift(trimmed);
  else {
    const firstBracket = trimmed.indexOf('[');
    const lastBracket = trimmed.lastIndexOf(']');
    if (firstBracket >= 0 && lastBracket > firstBracket) candidates.push(trimmed.slice(firstBracket, lastBracket + 1));
  }
  for (const snippet of candidates) {
    try {
      const parsed = JSON.parse(snippet);
      const list = Array.isArray(parsed) ? parsed : parsed?.jobs;
      if (Array.isArray(list)) return list.map(normalizeEntryObject);
    } catch { /* Fall through to other formats */ }
  }
  return null;
}

function parseRawEntries(value) {
  if (Array.isArray(value)) return mapTableRows(value);
  if (typeof value === 'string' && value.length > 250000) throw new Error('导入内容过长，请拆成几批导入。');
  const rawText = clean(value, 250000).replace(/^\uFEFF/, '').trim();
  if (!rawText) throw new Error('请先选择表格文件，或粘贴要导入的岗位内容。');
  const unwrapped = rawText.replace(/^```(?:json|tsv|csv|markdown|md|text)?\s*\r?\n([\s\S]*?)\r?\n```$/i, '$1').trim();
  const jsonEntries = tryExtractJsonEntries(rawText);
  if (jsonEntries) return jsonEntries;
  if ((unwrapped.startsWith('[') || unwrapped.startsWith('{')) && !unwrapped.includes('\t')) {
    throw new Error('JSON 格式有误，您可以直接粘贴表格文本或使用 Excel 模板导入。');
  }
  const labeled = parseLabeledBlocks(unwrapped);
  if (labeled) return labeled;
  if (unwrapped.includes('\t')) {
    return mapTableRows(delimitedRows(unwrapped, '\t'));
  }
  const lines = unwrapped.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (lines.some((line) => line.includes('|') || line.includes('｜'))) {
    const pipeRows = lines.map((line) => line.replace(/^[|｜]\s*|\s*[|｜]$/g, '').split(/\s*[|｜]\s*/));
    return mapTableRows(pipeRows);
  }
  if (lines.some((line) => line.includes(',') && /https?:\/\//i.test(line)) || (lines.length > 1 && lines[0].includes(','))) {
    return mapTableRows(delimitedRows(unwrapped, ','));
  }
  return mapTableRows(lines.map((line) => line.split(/\s{2,}/)));
}

export function readJobBatch(value, allowEmpty = false) {
  const entries = parseRawEntries(value);
  if ((!entries.length && !allowEmpty) || entries.length > 50) throw new Error('每批请提供 1 至 50 条岗位。');
  const jobs = [];
  const rows = [];
  const seen = new Set();
  for (const [index, entry] of entries.entries()) {
    const row = index + 1;
    const title = clean(entry?.title, 300);
    const company = clean(entry?.company, 300);
    const location = clean(entry?.location, 500);
    const url = extractHref(entry?.url);
    if (!title || !company || !location || !url) {
      const missing = [
        !title && '岗位名称',
        !company && '公司名称',
        !location && '工作地点',
        !url && '有效的 https:// 职位链接',
      ].filter(Boolean);
      rows.push({ row, title: title || '未填岗位名', company, error: '缺少' + missing.join('、') + '。' });
      continue;
    }
    const portal = portalFor(url);
    if (portal && !portalDetailUrl(portal.id, url)) {
      rows.push({ row, title, company, error: `链接是「${portal.name}」首页或列表页，请粘贴具体职位详情页链接。` });
      continue;
    }
    const parsedUrl = new URL(url);
    if (!portal && parsedUrl.pathname.replace(/\/+$/g, '') === '' && !parsedUrl.search) {
      rows.push({ row, title, company, error: '链接是网站首页，请粘贴具体职位详情页链接。' });
      continue;
    }
    const key = urlKey(url);
    if (seen.has(key)) {
      rows.push({ row, title, company, error: '与本批次前面的职位链接重复。' });
      continue;
    }
    seen.add(key);
    const sourceName = portal?.name ?? parsedUrl.hostname.replace(/^www\./i, '');
    jobs.push({
      row, title, company, location, url, sourceName,
      salary: clean(entry.salary, 500), description: clean(entry.description, 2000),
    });
  }
  return { jobs, rows };
}
