import { createHash } from 'node:crypto';
import { fold, urlKey } from './text.mjs';

const digest = parts => createHash('sha256').update(JSON.stringify(parts)).digest('hex');
const canonical = value => fold(String(value ?? '').normalize('NFKC')).replace(/\s+/g, ' ').trim();
export function fingerprint(job) {
  return digest([job.company, job.title, job.location].map(canonical));
}
export function sourceIdentity(job) {
  const item = job.externalId || (job.kind === 'article' ? fingerprint(job) : '');
  return digest([job.sourceId, item && job.kind !== 'article' ? '' : urlKey(job.url), item]);
}
