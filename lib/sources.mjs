import { webUrl } from './text.mjs';
import defaults from '../config/platforms.json' with { type:'json' };
import boardRules from '../config/board-rules.json' with { type:'json' };

export const portals = structuredClone(defaults);
export function portalFor(url) {
  const host = URL.parse(url)?.hostname;
  return host && portals.find(item => item.domains.some(domain => host === domain || host.endsWith('.' + domain)));
}

// Existing saved employer records can still resolve their original board identifier.
export function parseBoard(value) {
  const link = webUrl(value);
  if (!link) throw new Error('请输入企业公开职位板的 HTTPS 地址。');
  const url = new URL(link);
  const [slug, extra] = url.pathname.split('/').filter(Boolean);
  if (!slug || extra || !/^[a-z0-9_-]{1,100}$/i.test(slug) || url.port) throw new Error('请填写企业职位板的首页链接。');
  const mapping = boardRules.find(rule => rule.hosts.includes(url.hostname));
  if (!mapping) throw new Error('这个地址暂未支持同步。可以将其保存为目标企业的原站入口。');
  return { id:mapping.idPrefix + slug.toLowerCase(), type:mapping.type, board:mapping.board.replace('{slug}',slug),
    endpoint:mapping.endpoint.replace('{slug}',slug) };
}

