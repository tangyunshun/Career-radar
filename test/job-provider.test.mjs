import assert from 'node:assert/strict';
import test from 'node:test';
import { createJobCollector, jobProviders } from '../lib/job-provider.mjs';
import { openStore } from '../lib/store.mjs';

test('授权同步记录来源，未授权或手动入库的岗位不会进入平台同步页', async (t) => {
  const store = openStore(':memory:');
  t.after(() => store.close());
  const profile = store.updateProfile({ id: store.activeProfile().id, titles: ['产品经理'], cities: ['西安'], minSalary: 15000,
    personName: '隐私测试', residence: '不得外发' });
  const job = { title: '产品经理', company: '验证用企业', location: '西安', url: 'https://www.zhaopin.com/jobdetail/CC1J2.htm' };
  store.manualJob({ ...job, url: 'https://www.zhaopin.com/jobdetail/CC1J3.htm' });
  let requests = 0;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url.searchParams.get('city'), '西安');
    assert.equal(url.searchParams.get('title'), '产品经理');
    assert.equal(url.searchParams.get('minSalary'), '15000');
    assert.doesNotMatch(String(url), /隐私测试|不得外发/);
    assert.equal(options.headers.Authorization, 'Bearer test-token');
    requests++;
    return Response.json({ jobs: [job] });
  });
  const adapters = jobProviders({ endpoint: 'https://example.org/jobs', token: 'test-token' });
  const collection = createJobCollector(store, [...adapters, { id: 'failed-source', name: '故障测试源', async read() { throw new Error('failure'); } }], () => {});
  await collection.start(profile);
  assert.equal(requests, 0);
  assert.equal(store.list({ view: 'collected' }).count, 0);
  collection.consent(true);
  const run = await collection.start(profile);
  assert.equal(run.status, 'completed');
  assert.equal(run.results.filter((item) => item.error).length, 1);
  assert.equal(run.results.find((item) => item.id === 'authorized-api').added, 1);
  assert.equal(store.list({ view: 'collected' }).count, 1);
  assert.equal(store.list({ view: 'collected' }).items[0].acquisition.id, 'authorized-api');
  assert.equal(store.list({ view: 'tracked' }).count, 1);
  assert.equal((await collection.start(profile)).results.find((item) => item.id === 'authorized-api').added, 0);
  const other = createJobCollector(store, jobProviders({ endpoint: 'https://other.example.org/jobs' }), () => {});
  assert.equal(other.snapshot().allowed, false);
});
