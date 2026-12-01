import { setTimeout as delay } from 'node:timers/promises';
import { jobDetailUrl } from './adapter.mjs';
import { assess, matchingTitles } from './match.mjs';
import { portals } from './sources.mjs';
import { clean, htmlText, includesTerm, terms, urlKey, webUrl } from './text.mjs';

export function portalDetailUrl(id, value) {
  const rule = portals.find(item => item.id === id);
  return rule ? jobDetailUrl(rule,value) : '';
}

const expand = {
  方案经理: ['解决方案经理', '售前解决方案', '售前经理', '售前顾问', '售前工程师'],
  产品经理: ['产品负责人', '产品顾问'],
  客户经理: ['大客户经理', '客户代表'],
};

export function buildDirectSearchUrl(rule, keyword = '', city = '') {
  const base = webUrl(rule?.search?.url || rule?.startUrl || rule?.url);
  if (!base) return '';
  const target = new URL(base);
  const titleTerm = clean(keyword, 80);
  const cityTerm = clean(city, 40);
  if (rule?.search?.title && titleTerm) {
    const combined = !rule.search.city && cityTerm && !titleTerm.includes(cityTerm) ? `${cityTerm} ${titleTerm}` : titleTerm;
    target.searchParams.set(rule.search.title, combined);
  } else if (rule?.search?.title && cityTerm && !rule?.search?.city) {
    target.searchParams.set(rule.search.title, cityTerm);
  }
  if (rule?.search?.city && cityTerm) target.searchParams.set(rule.search.city, cityTerm);
  return target.href;
}

export function portalQueries(profile, sources = portals.filter(item => !item.importOnly)) {
  const safeText = (value) => clean(value, 40).replace(/[^\p{L}\p{N} +'’-]/gu, ' ').replace(/\s+/g, ' ').trim();
  const unique = (list) => terms(list.map(safeText).filter(Boolean));
  const cities = unique([...profile.cities, ...(profile.regions ?? [])]).slice(0, 6);
  const titles = unique(matchingTitles(profile)).slice(0, 6);
  if (!cities.length || !titles.length) return [];
  const alternates = unique(titles.flatMap((title) => Object.hasOwn(expand, title) ? expand[title] : [])).filter((title) => !titles.includes(title));
  const group = (values) => {
    const clause = values.map((value) => '"' + value + '"').join(' OR ');
    return values.length > 1 ? '(' + clause + ')' : clause;
  };
  return sources.filter(item => !item.importOnly).map((source) => {
    const { id, name, url, domains } = source;
    const domain = domains[0];
    const query = 'site:' + domain + ' ' + group(cities) + ' ' + group([...titles, ...alternates].slice(0, 12));
    return {
      id, name, url, query,
      directUrl: buildDirectSearchUrl(source, titles[0], cities[0]),
      searchUrl: 'https://cn.bing.com/search?' + new URLSearchParams({ q: query }),
    };
  });
}

export function portalLinks(id, data, profile) {
  const name = portals.find(item => item.id === id)?.name ?? String(id);
  const links = new Map();
  for (const item of data.web?.results ?? []) {
    const href = portalDetailUrl(id, item?.url);
    const label = clean(htmlText(item?.title), 260);
    const title = label.split(name)[0].replace(/[-｜| ]+$/, '').trim();
    if (!href || !title) continue;
    const key = urlKey(href);
    if (links.has(key)) continue;
    const summary = clean(htmlText(item.description), 220);
    const parts = title.match(/^(.+?)招聘_(.+?)招聘$/);
    const jobTitle = parts?.[1] ?? title;
    const company = clean(parts?.[2]);
    const location = profile.cities.find((city) => includesTerm(title, city) || includesTerm(summary, city)) ?? '';
    const salary = summary.match(/\d+(?:\.\d+)?\s*[-–至]\s*\d+(?:\.\d+)?\s*(?:万|[kK]|元\/月)/)?.[0] ?? '';
    const match = assess({ title: jobTitle, company, location, description: summary, salary: { label: salary } }, profile);
    if (!match.recommended && !match.related) continue;
    links.set(key, { url: href, title: jobTitle, company, location, salary, score: match.score, reasons: match.reasons.slice(0, 2) });
  }
  return [...links.values()].sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
}

export async function searchPortals(queries, apiKey, profile) {
  const results = [];
  for (const [index, portal] of queries.entries()) {
    if (index) await delay(1100);
    try {
      const params = new URLSearchParams({
        q: portal.query, count: '20', result_filter: 'web', text_decorations: 'false', spellcheck: 'false',
      });
      const response = await fetch('https://api.search.brave.com/res/v1/web/search?' + params, {
        headers: { Accept: 'application/json', 'X-Subscription-Token': apiKey },
        redirect: 'error', signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) {
        await response.body?.cancel();
        const error = response.status === 401 || response.status === 403 ? '搜索服务拒绝授权，请检查本机密钥。' :
          response.status === 429 ? '搜索服务达到频率或额度限制。' : '搜索服务返回 HTTP ' + response.status + '。';
        results.push({ id: portal.id, error, links: [] });
        if ([401, 403, 429].includes(response.status)) {
          for (const skipped of queries.slice(index + 1)) results.push({ id: skipped.id, error, links: [] });
          break;
        }
        continue;
      }
      const body = await response.json();
      if (body.web && !Array.isArray(body.web.results)) throw new Error('搜索结果格式异常。');
      results.push({ id: portal.id, links: portalLinks(portal.id, body, profile) });
    } catch (error) {
      results.push({ id: portal.id, error: error.name === 'TimeoutError' ? '搜索服务响应超时。' : '无法读取搜索结果。', links: [] });
    }
  }
  return results;
}
