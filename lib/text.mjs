const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', bull: '•', middot: '·' };

export function decodeEntities(value) {
  return value.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (entity, code) => {
    if (!code.startsWith('#')) return entities[code.toLowerCase()] ?? entity;
    const number = code[1].toLowerCase() === 'x' ? Number.parseInt(code.slice(2), 16) : Number(code.slice(1));
    return number > 0 && number <= 0x10ffff ? String.fromCodePoint(number) : entity;
  });
}

export function htmlText(value) {
  const html = decodeEntities(String(value ?? ''));
  return decodeEntities(html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<li\b[^>]*>/gi, '\n• ').replace(/<br\b[^>]*>|<\/(p|div|li|h[1-6]|tr)\s*>/gi, '\n')
    .replace(/<[^>]*>/g, ''))
    .replace(/[^\S\n]+/g, ' ').replace(/\n[ \n]+/g, '\n\n').trim();
}

export function clean(value, limit = 300) {
  return typeof value === 'string' ? value.trim().slice(0, limit) : '';
}

export function jobText(value, limit = 300, { numeric = false } = {}) {
  if (typeof value !== 'string') return '';
  const unreadable = /[\p{Co}\uFFFD\u25A0\u25A1\u25AF\u2610]/u;
  if (numeric && unreadable.test(value)) return '';
  return value.replace(/\r\n?/g,'\n').replace(/[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u200B\u200E\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/gu,'')
    .replace(/[\p{Co}\uFFFD\u25A0\u25A1\u25AF\u2610]/gu,'').normalize(numeric?'NFKC':'NFC').trim().slice(0,limit);
}

export const jobTitle = value => jobText(value).replace(/\s*[-–—|｜]\s*k\s*$/i,'').trim();
export function salaryLabel(value) {
  const text=jobText(value,300,{numeric:true});
  if (/^(?:面议|薪资待定|未披露|保密|negotiable)$/i.test(text))return text;
  return /\d/.test(text.replace(/\d+\s*薪\s*$/u,'')) ? text : '';
}

export function terms(value, limit = 30) {
  const items = Array.isArray(value) ? value : clean(value, 5000).split(/[\n,，、;；]+/);
  const unique = new Map();
  for (const item of items) {
    const term = clean(item, 80);
    if (term && !unique.has(fold(term))) unique.set(fold(term), term);
    if (unique.size === limit) break;
  }
  return [...unique.values()];
}

export const fold = (value) => value.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();

export function includesTerm(value, term) {
  const normalized = fold(term);
  if (!/[a-z0-9]/.test(normalized) || /[^\x00-\x7f]/.test(normalized)) return fold(value).includes(normalized);
  const escaped = normalized.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^a-z0-9])${escaped}(?![a-z0-9])`, 'i').test(fold(value));
}

export function webUrl(value) {
  try {
    const url = new URL(clean(value, 2000));
    if (url.protocol !== 'https:' || url.username || url.password) return '';
    return url.href;
  } catch { return ''; }
}

export function urlKey(value) {
  const url = new URL(value);
  for (const key of [...url.searchParams.keys()]) {
    if (/^(utm_.*|gh_src|source|ref|tracking|spm)$/i.test(key)) url.searchParams.delete(key);
  }
  url.searchParams.sort();
  const jobFragment = /^#\/[\w/-]*detail(?:\?(?:jobId|positionId|id)=[\w-]+)?$/i.test(url.hash) ? url.hash : '';
  return `${url.hostname.replace(/^www\./, '')}${url.pathname.replace(/\/$/, '')}${url.search}${jobFragment}`;
}

export function isoDate(value) {
  if (typeof value !== 'string' || !value || !Number.isFinite(Date.parse(value))) return null;
  return new Date(value).toISOString();
}
