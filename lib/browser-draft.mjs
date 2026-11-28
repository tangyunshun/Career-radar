import { portalFor } from './sources.mjs';
import { fold } from './text.mjs';

export function browserDraft(fragment) {
  if (!fragment.startsWith('#capture=')) return null;
  if (fragment === '#capture=unsupported') throw new Error('请先在浏览器打开国内招聘网站的岗位详情页。');
  if (fragment.length > 14000) throw new Error('职位信息过长。请从原站重新导入。');
  let data;
  let source;
  try {
    data = JSON.parse(decodeURIComponent(fragment.slice('#capture='.length)));
    source = new URL(data.url);
    if (source.protocol !== 'https:' || source.username || source.password || source.href.length > 2000) throw new Error();
  } catch {
    throw new Error('未读到有效的职位链接。请从原站重新导入。');
  }

  const selected = typeof data.selected === 'string' ? data.selected.trim().slice(0, 180) : '';
  const tabTitle = typeof data.title === 'string' ? data.title.trim().slice(0, 300) : '';
  const field = (name) => selected.match(new RegExp('(?:^|\\n)\\s*(?:' + name + ')\\s*[:：]\\s*([^\\n]+)'))?.[1].trim() ?? '';
  const portal = portalFor(source.href);
  const names = [portal?.name, ...(portal?.titleAliases ?? [])].filter(Boolean).map(value => fold(value).replace(/\s/g, ''));
  const siteName = value => names.includes(fold(value).replace(/\s/g, ''));
  const label = tabTitle.replace(/\s*[-–—｜|_]\s*([^-–—｜|_]+)$/, (suffix, ending) => siteName(ending) ? '' : suffix).trim();
  const structured = label.match(/^「?(.+?)招聘」?\s*_\s*「?(.+?)招聘」?$/);
  const titleFromPage = (structured?.[1] ?? label).replace(/^「|」$/g, '').trim();
  return {
    url: source.href,
    title: field('职位|岗位|职位名称|岗位名称') || (!/^(?:找工作|招聘职位|职位详情)/.test(titleFromPage) && !siteName(titleFromPage) ? titleFromPage : ''),
    company: field('公司|企业|公司名称|企业名称|招聘单位') || structured?.[2] || '',
    location: field('城市|地点|工作地点'),
    salary: field('薪资|薪酬|月薪'),
  };
}
