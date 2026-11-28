import { portalDetailUrl } from './portal-search.mjs';
import { portalFor } from './sources.mjs';
import { clean, urlKey, webUrl } from './text.mjs';

export function readJobBatch(value, allowEmpty = false) {
  if (typeof value === 'string' && value.length > 250000) throw new Error('导入内容过长，请拆成几批。');
  const text = clean(value, 250000).replace(/^\uFEFF/, '').replace(/^```(?:json|tsv)?\s*\r?\n([\s\S]*?)\r?\n```$/i, '$1').trim();
  if (!text) throw new Error('请粘贴要导入的岗位。');
  let entries;
  if (text.startsWith('[') || text.startsWith('{')) {
    const json = JSON.parse(text);
    entries = Array.isArray(json) ? json : json.jobs;
    if (!Array.isArray(entries)) throw new Error('请粘贴岗位 JSON 数组或制表符分隔的表格。');
  } else {
    entries = text.split(/\r?\n/).filter((row) => row.trim()).map((row) => row.split('\t'));
    if (/^(?:岗位|岗位名称|职位|职位名称|title)$/i.test(entries[0]?.[0].trim())) entries.shift();
    entries = entries.map(([title, company, location, salary, url, description]) => ({ title, company, location, salary, url, description }));
  }
  if ((!entries.length && !allowEmpty) || entries.length > 50) throw new Error('每批请提供 1 至 50 条岗位。');
  const jobs = [];
  const rows = [];
  const seen = new Set();
  for (const [index, entry] of entries.entries()) {
    const row = index + 1;
    const title = clean(entry?.title, 300), company = clean(entry?.company, 300), location = clean(entry?.location, 500);
    const url = webUrl(entry?.url);
    const portal = url && portalFor(url);
    if (!title || !company || !location || !portal || !portalDetailUrl(portal.id, url)) {
      rows.push({ row, error: '需要岗位名、公司、工作地点和国内招聘网站的职位详情链接。' });
      continue;
    }
    const key = urlKey(url);
    if (seen.has(key)) {
      rows.push({ row, error: '与本批次已有的链接重复。' });
      continue;
    }
    seen.add(key);
    jobs.push({ row, title, company, location, url, sourceName: portal.name,
      salary: clean(entry.salary, 500), description: clean(entry.description, 1000) });
  }
  return { jobs, rows };
}
