import test from 'node:test';
import assert from 'node:assert/strict';
import { clipLinks, structureClip } from '../lib/page-clip.mjs';
import { profileSummaryInput } from '../lib/profile-summary.mjs';
import { openStore } from '../lib/store.mjs';

test('剪藏只保留当前招聘站的详情链接，合并重复链接并清理会话参数', async () => {
  const first = 'https://www.zhipin.com/job_detail/unit-test.html';
  const snapshot = {
    url: 'https://www.zhipin.com/web/geek/job',
    links: [
      { url: first + '?session=secret#tracking', title: '售前工程师', context: '公司：测试公司\n工作城市：西安\n20-25K' },
      { url: first + '?ref=again', title: '同一岗位' },
      { url: 'https://www.lagou.com/jobs/999.html', title: '另一网站的岗位' },
      { url: 'https://www.zhipin.com/web/geek/chat', title: '聊天' },
    ],
  };
  const { rows } = await structureClip(snapshot);
  assert.equal(rows.length, 1);
  assert.deepEqual(rows[0], { url: first, title: '售前工程师', company: '测试公司', location: '西安', salary: '20-25K', description: '' });
  assert.deepEqual(clipLinks({ url: 'https://we.51job.com/pc/search/jobdetail?jobId=123&token=secret' }).links.map((row) => row.url),
    ['https://we.51job.com/pc/search/jobdetail?jobId=123']);
});

test('剪藏数据进入岗位库，更新保留岗位细节和跟进，工作地点不符仍可从全部岗位查看', async () => {
  const store = openStore(':memory:');
  try {
    const profile = store.updateProfile({ titles: ['售前工程师'], cities: ['西安'], minSalary: 14000 });
    const first = 'https://www.zhipin.com/job_detail/unit-test-a.html';
    const second = 'https://www.zhipin.com/job_detail/unit-test-b.html';
    const { rows } = await structureClip({ url: first, title: '售前工程师_BOSS直聘',
      text: '公司：测试公司\n地点：西安\n薪资：20-25K/月\n岗位职责\n负责根据客户面临的业务问题设计解决方案和演示。' });
    const acquisition = { id: 'desktop-clip', name: '网页剪藏', at: new Date().toISOString() };
    const save = (jobs) => store.importJobBatch(JSON.stringify(jobs), { acquisition });
    assert.equal(save([...rows, { ...rows[0], url: second, location: '成都' }]).added, 2);
    const [job] = store.list({ view: 'collected' }, profile).items;
    assert.equal(job.url, first);
    store.recordOpen(job.id, 'apply');
    store.changeTracking(job.id, { status: 'applied' });
    assert.equal(save([{ ...rows[0], description: '', salary: '' }]).duplicates, 1);
    assert.equal(store.detail(job.id).track.status, 'applied');
    assert.equal(store.detail(job.id).salary.label, '20-25K/月');
    assert.match(store.detail(job.id).description, /业务问题/);
    assert.equal(store.list({ view: 'collected-all', salary: 'known' }, profile).count, 2);
    assert.equal(store.list({ view: 'collected-all', minimum: '99' }, profile, 20, { [job.id]: { score: 100 } }).count, 1);
  } finally { store.close(); }
});

test('AI 画像输入限定为专业技能与意向，遮盖职责中出现的联系方式和姓名', () => {
  const data = profileSummaryInput({
    personName: '王测试', birthDate: '1990-01-01', residence: '详细地址',
    titles: ['销售经理'], cities: ['西安'],
    workHistory: [{ title: '销售专员', company: '雇主全名', duties: ['王测试负责签约，邮箱 clip@example.com，电话 13812341234'] }],
  });
  assert.match(JSON.stringify(data), /负责签约/);
  assert.doesNotMatch(JSON.stringify(data), /王测试|1990|详细地址|雇主全名|clip@example|13812341234/);
});
