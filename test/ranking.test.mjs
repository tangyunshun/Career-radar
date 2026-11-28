import assert from 'node:assert/strict';
import test from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { createRanking } from '../lib/ranking.mjs';
import { openStore } from '../lib/store.mjs';
import { groupJobs } from '../lib/match.mjs';

test('跨平台相同公司、岗位和城市可以保留两条来源链接，区别不同城市的岗位', () => {
  const base = { company: '测试企业', title: '产品经理', location: '西安' };
  const first = { ...base, sourceId: 'zhaopin', url: 'https://www.zhaopin.com/jobdetail/CC0J1.htm' };
  const duplicate = { ...base, sourceId: 'boss', url: 'https://www.zhipin.com/job_detail/abc.html' };
  const otherCity = { ...duplicate, location: '上海', url: 'https://www.zhipin.com/job_detail/def.html' };
  assert.deepEqual(groupJobs([first, duplicate, otherCity]), [[first, duplicate], [otherCity]]);
});

test('精排先应用硬性条件、脱敏，单条失败重试且全局并发不超过三条', async () => {
  const store = openStore(':memory:');
  const profile = store.updateProfile({ id: store.activeProfile().id, personName: '姓名勿外传', residence: '地址勿外传',
    titles: ['产品经理'], cities: ['西安'], blockedTerms: ['驻场'], minSalary: 20000 });
  const items = [
    ['产品经理甲', '西安', '人民币 25-30K/月'],
    ['产品经理乙', '西安', '人民币 25-30K/月'],
    ['产品经理丙', '西安', '人民币 25-30K/月'],
    ['产品经理丁', '西安', '人民币 25-30K/月'],
    ['产品经理戊', '上海', '人民币 25-30K/月'],
    ['产品经理己', '西安', '人民币 10-15K/月'],
    ['驻场产品经理庚', '西安', '人民币 25-30K/月'],
  ];
  for (const [index, [title, location, salary]] of items.entries()) {
    store.manualJob({ title, company: '测试企业', location, salary, url: 'https://www.zhaopin.com/jobdetail/CC0J' + index + '.htm' });
  }
  let active = 0, maxActive = 0;
  const attempts = new Map();
  const ranking = createRanking(store, async (profileSummary, job, signal) => {
    assert.equal(profileSummary.personName, undefined);
    assert.equal(profileSummary.residence, undefined);
    active++;
    maxActive = Math.max(active, maxActive);
    attempts.set(job.title, (attempts.get(job.title) ?? 0) + 1);
    try {
      await delay(15, undefined, { signal });
      if (job.title === '产品经理乙' && attempts.get(job.title) === 1) throw new Error('临时失败');
      if (job.title === '产品经理丙') return { score: 999 };
      return { score: 80, strengths: ['岗位符合'], checks: [] };
    } finally { active--; }
  }, 'test-model');
  assert.throws(() => ranking.start(profile), /确认/);
  store.putSetting('rankingConsent', true);
  const finished = new Promise((resolve) => ranking.subscribe((run) => { if (run.status === 'completed') resolve(run); }));
  ranking.start(profile);
  const run = await finished;
  assert.equal(maxActive, 3);
  assert.equal(attempts.size, 4);
  assert.equal(attempts.get('产品经理乙'), 2);
  assert.equal(attempts.get('产品经理丙'), 2);
  assert.equal(Object.values(run.items).filter((item) => item.status === 'done').length, 3);
  assert.equal(Object.values(run.items).filter((item) => item.status === 'failed').length, 1);
  await ranking.stop();
  store.close();
});

test('暂停保存未完成断点，重建管理器后恢复', async () => {
  const store = openStore(':memory:');
  const profile = store.updateProfile({ id: store.activeProfile().id, titles: ['方案经理'], cities: ['西安'] });
  store.manualJob({ title: '方案经理', company: '测试企业', location: '西安', url: 'https://www.zhaopin.com/jobdetail/CC0J77.htm' });
  store.putSetting('rankingConsent', true);
  const ranking = createRanking(store, async (_profile, _job, signal) => delay(1000, undefined, { signal }), 'test-model');
  ranking.start(profile);
  assert.equal(ranking.pause(profile.id), true);
  await ranking.stop();
  assert.equal(ranking.get(profile).status, 'paused');
  const restored = createRanking(store, async () => ({ score: 92, strengths: [], checks: [] }), 'test-model');
  const done = new Promise((resolve) => restored.subscribe((run) => { if (run.status === 'completed') resolve(run); }));
  restored.start(profile);
  assert.equal(Object.values((await done).items)[0].score, 92);
  await restored.stop();
  store.close();
});
