import { open } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { matchingTitles } from './match.mjs';

const maximumBytes = 768000;

async function readLocalFile(path) {
  const file = await open(path);
  try {
    if (!(await file.stat()).isFile()) throw new Error('须提供 UTF-8 岗位数据文件。');
    const chunks = [];
    let size = 0;
    for await (const chunk of file.createReadStream({ autoClose: false })) {
      size += chunk.length;
      if (size > maximumBytes) throw new Error('岗位文件超过读取上限。');
      chunks.push(chunk);
    }
    return Buffer.concat(chunks).toString('utf8');
  } finally { await file.close(); }
}

export function jobProviders({ filePath, endpoint, token }) {
  const adapters = [];
  if (filePath) adapters.push({ id: 'authorized-file', name: '授权岗位文件', async read() { return readLocalFile(filePath); } });
  if (endpoint) {
    const url = new URL(endpoint);
    if (url.protocol !== 'https:' || url.username || url.password || url.hash) throw new Error('授权岗位 API 必须使用 HTTPS，密钥通过环境变量传递。');
    adapters.push({
      id: 'authorized-api', name: '授权岗位 API', remote: true, host: url.host,
      permission: createHash('sha256').update(url.href).digest('hex'),
      async read(profile) {
        const request = new URL(url);
        for (const city of [...profile.cities, ...profile.regions]) request.searchParams.append('city', city);
        for (const title of matchingTitles(profile)) request.searchParams.append('title', title);
        for (const field of ['minSalary', 'maxSalary', 'currency', 'period']) {
          if (profile[field]) request.searchParams.set(field, profile[field]);
        }
        request.searchParams.set('limit', '50');
        const headers = { Accept: 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) };
        const response = await fetch(request, { headers, redirect: 'error', signal: AbortSignal.timeout(20000) });
        if (!response.ok) {
          await response.body?.cancel();
          throw new Error('授权岗位 API 返回 HTTP ' + response.status + '。');
        }
        const chunks = [];
        let size = 0;
        for await (const chunk of response.body) {
          size += chunk.length;
          if (size > maximumBytes) throw new Error('岗位 API 响应超过读取上限。');
          chunks.push(chunk);
        }
        return Buffer.concat(chunks).toString('utf8');
      },
    });
  }
  return adapters;
}

export function createJobCollector(store, adapters, onComplete) {
  let active, queued;
  let last = store.getSetting('lastDomesticCollection');
  if (last?.status === 'running') {
    last = { ...last, status: 'interrupted', finishedAt: new Date().toISOString() };
    store.putSetting('lastDomesticCollection', last);
  }
  const remote = adapters.find((adapter) => adapter.remote);
  const allowed = () => Boolean(remote && store.getSetting('jobSourceConsent') === remote.permission);
  const sources = () => adapters.map(({ id, name, remote, host }) => ({ id, name, host, ready: !remote || allowed() }));
  const snapshot = () => ({ sources: sources(), allowed: allowed(), active: Boolean(active), last });
  const persist = (run) => { last = run; store.putSetting('lastDomesticCollection', run); };

  function start(profile) {
    if (active) {
      queued = profile;
      return active;
    }
    if (!sources().some((item) => item.ready)) return null;
    const run = { status: 'running', profileId: profile.id, startedAt: new Date().toISOString(), results: [] };
    persist(run);
    active = Promise.all(adapters.map(async (adapter) => {
      try {
        if (adapter.remote && !allowed()) return;
        const text = await adapter.read(profile);
        if (adapter.remote && !allowed()) return;
        const result = store.importJobBatch(text, { acquisition: { id: adapter.id, name: adapter.name, at: new Date().toISOString() } });
        if (!result.items.length && result.rows.length) throw new Error('数据源未返回有效的国内职位详情。');
        run.results.push({ id: adapter.id, name: adapter.name, received: result.items.length, added: result.added, rejected: result.rows.length });
      } catch (error) {
        const message = error.name === 'TimeoutError' ? '读取超时。' :
          /^授权岗位 API 返回 HTTP \d+。$|^数据源未返回有效的国内职位详情。$/.test(error.message) ? error.message : '无法读取岗位数据，请核对来源可达性及响应格式。';
        run.results.push({ id: adapter.id, name: adapter.name, error: message });
      }
      persist(run);
    })).then(() => {
      run.status = run.results.some((item) => !item.error) ? 'completed' : 'failed';
      run.finishedAt = new Date().toISOString();
      persist(run);
      if (run.status === 'completed') onComplete(profile);
      return run;
    }).finally(() => {
      active = null;
      const next = queued;
      queued = null;
      if (next) void start(next)?.catch(() => {});
    });
    return active;
  }
  return { snapshot, start, consent(value) {
    store.putSetting('jobSourceConsent', value && remote ? remote.permission : null);
    return snapshot();
  }, async stop() { queued = null; await active; } };
}
