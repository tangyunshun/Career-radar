import { createHash } from 'node:crypto';
import { matchingTitles } from './match.mjs';
import { profileSummaryInput } from './profile-summary.mjs';
import { clean } from './text.mjs';

const digest = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const concurrency = 3;
const jobLimit = Number.MAX_SAFE_INTEGER;
const runLimit = 5 * 60 * 1000;

export function rankingProfile(profile) {
  const { education, years, matchBasis, cities, districts, regions, minSalary, maxSalary, currency, period, blockedTerms,
    minMatch, showUncertain, excluded, remote, type, maxDegree } = profile;
  const evidence = matchBasis==='manual'?null:profileSummaryInput(profile);
  return { titles: evidence?.titles.length?evidence.titles:matchingTitles(profile), cities, districts, regions, minSalary, maxSalary, currency, period, blockedTerms,
    minMatch, showUncertain, excluded, remote, type, maxDegree,
    ...(evidence ? { education, years, skills:evidence.skills.slice(0,20),
      ...(evidence.capabilities && {capabilities:evidence.capabilities}),
      ...(evidence.achievements && {achievements:evidence.achievements}),
      ...(evidence.experience.length && {experience:evidence.experience.slice(0,4)}) } : {}) };
}

function validate(result) {
  const bullets = values => Array.isArray(values) && values.length <= 3 &&
    values.every(value => typeof value === 'string' && value.trim());
  const highlights = result?.highlights ?? result?.strengths;
  const risks = result?.risks ?? result?.checks;
  if (!Number.isInteger(result?.score) || result.score < 0 || result.score > 100 || !bullets(highlights) || !bullets(risks)) {
    throw new Error('评估服务返回的字段不完整。');
  }
  return { score:result.score, highlights:highlights.map(value => clean(value,180)),
    risks:risks.map(value => clean(value,180)) };
}

export function createRanking(store, evaluate, model, { timeout = 20000, collectedOnly = false, consentKey = 'rankingConsent' } = {}) {
  const listeners = new Set();
  let active;
  const queued = new Map();
  const key = (id) => 'ranking:' + id;
  const get = (profile) => {
    const saved = store.getSetting(key(profile.id));
    if (!saved || saved.signature !== digest([model, rankingProfile(profile)])) return null;
    const run = active?.profileId !== profile.id && saved.status === 'running' ? { ...saved, status: 'paused' } : saved;
    const stale = Object.entries(run.items ?? {}).filter(([, item]) =>
      item?.status === 'failed' && !item.code && item.error === '评估服务暂不可用');
    if (!stale.length) return run;
    const items = { ...run.items };
    for (const [id, item] of stale) items[id] = { fingerprint: item.fingerprint, status: 'pending' };
    return { ...run, items };
  };
  const publish = (run, id) => {
    store.putSetting(key(run.profileId), run);
    for (const subscriber of listeners) subscriber(run, id);
  };
  const pause = (profileId) => {
    queued.delete(profileId);
    if (active?.profileId !== profileId) return false;
    active.controller.abort();
    return true;
  };
  function start(profile, retryId) {
    if (!evaluate) throw new Error('请先配置精排服务密钥和模型。');
    if (!store.getSetting(consentKey, false)) throw new Error('请先确认允许发送脱敏匹配字段。');
    if (active) throw new Error('已有一批岗位在评估中，请等待或暂停。');
    const criteria = rankingProfile(profile);
    const jobs = store.rankingCandidates(profile, jobLimit, collectedOnly);
    if (retryId && !jobs.some((job) => job.id === retryId)) throw new Error('该岗位不在本次初筛范围。');
    const previous = get(profile)?.items ?? {};
    const run = { profileId: profile.id, signature: digest([model, criteria]), status: 'running', items: {} };
    const work = [];
    for (const { id, localScore, ...job } of jobs) {
      const fingerprint = digest(job);
      const cached = previous[id];
      if (cached?.fingerprint === fingerprint && (id !== retryId && cached.status === 'done' || retryId && id !== retryId)) {
        run.items[id] = cached;
      } else if (!retryId || id === retryId) {
        run.items[id] = { fingerprint, status: 'pending' };
        work.push({ id, job, localScore });
      }
    }
    const controller = new AbortController();
    const watchdog = setTimeout(() => controller.abort(), runLimit);
    watchdog.unref();
    active = { profileId: profile.id, controller, promise: null };
    publish(run);

    async function worker() {
      while (work.length && !controller.signal.aborted) {
        const { id, job, localScore } = work.shift();
        let failure;
        for (let attempt = 0; attempt < 2 && !controller.signal.aborted; attempt++) {
          try {
            const deadline = AbortSignal.timeout(timeout);
            const signal = AbortSignal.any([controller.signal, deadline]);
            const result = validate(await evaluate(criteria, job, signal));
            if (!controller.signal.aborted) Object.assign(run.items[id], { status: 'done', evaluatedAt: new Date().toISOString(), ...result });
            break;
          } catch (error) {
            failure = error;
            if (error.code === 'quota') {
              Object.assign(run.items[id], { status:'local', score:localScore, reason:error.message }); break;
            }
            if (error.retryable === false) break;
          }
        }
        if (!controller.signal.aborted && run.items[id].status === 'pending') {
          const detail = failure?.name === 'TimeoutError' ? '模型响应超时' : failure?.message || '评估服务暂不可用';
          Object.assign(run.items[id], { status: 'failed', error: String(detail).slice(0, 300),
            code: failure?.code || (failure?.retryable === false ? 'config' : 'service') });
        }
        if (!controller.signal.aborted) publish(run, id);
      }
    }
    active.promise = Promise.all(Array.from({ length: Math.min(work.length, concurrency) }, worker)).then(() => {
      run.status = controller.signal.aborted || Object.values(run.items).some((item) => item.status === 'pending') ? 'paused' : 'completed';
      publish(run);
    }).catch(() => {
      run.status = 'paused';
      controller.abort();
      publish(run);
    }).finally(() => {
      clearTimeout(watchdog);
      active = null;
      const next = queued.values().next().value;
      if (next) { queued.delete(next.id); schedule(next); }
    });
    return run;
  }

  function schedule(profile) {
    if (!evaluate || !store.getSetting(consentKey, false)) return;
    if (active) queued.set(profile.id,profile);
    else start(profile);
  }

  return { configured: Boolean(evaluate), get, start, schedule, pause,
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    async stop() { queued.clear(); active?.controller.abort(); await active?.promise; } };
}
