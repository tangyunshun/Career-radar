import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeProfile } from '../lib/match.mjs';
import { portalDetailUrl, portalLinks, portalQueries } from '../lib/portal-search.mjs';
import { openStore } from '../lib/store.mjs';
import { browserDraft } from '../lib/browser-draft.mjs';

test('支持原站公开详情链接的区县路径和简短职位编号', ()=>{
  const job51='https://jobs.51job.com/xian-ytq/172074018.html';
  const jobZhaopin='https://jobs.zhaopin.com/CC601841930J40414580301.htm';
  assert.equal(portalDetailUrl('51job',job51),job51);
  assert.equal(portalDetailUrl('zhaopin',jobZhaopin),jobZhaopin);
  assert.equal(portalDetailUrl('zhaopin','https://www.zhaopin.com/about.htm'),'');
});

test('多个自选城市用于各站查询，仅发送目标地点、岗位和同义词', () => {
  const profile = normalizeProfile({
    cities: ['西安', '洛阳'], titles: ['方案经理', '产品经理'],
    personName: '私人姓名', residence: '私人地址', skills: ['内部技能'],
  });
  const results = portalQueries(profile);
  assert.equal(results.length, 7);
  for (const item of results) {
    assert.match(item.query, /"西安" OR "洛阳"/);
    assert.match(item.query, /"产品经理"/);
    assert.match(item.query, /"解决方案经理"/);
    assert.doesNotMatch(item.query, /私人|内部技能/);
    assert.equal(new URL(item.searchUrl).searchParams.get('q'), item.query);
  }
});

test('浏览器带回原站信息，确认后保存并参与国内岗位匹配', () => {
  const store = openStore(':memory:');
  const profile = store.activeProfile();
  store.updateProfile({ id: profile.id, matchBasis: 'manual', cities: ['西安'], titles: ['解决方案工程师'] });
  const url = 'https://www.zhaopin.com/jobdetail/CC660309720J40884481705.htm';
  const draft = browserDraft('#capture=' + encodeURIComponent(JSON.stringify({
    url, title: '售前解决方案工程师(J10049)招聘_西安羚控电子科技有限公司招聘 - 智联招聘',
    selected: '工作地点：西安长安区',
  })));
  assert.equal(draft.title, '售前解决方案工程师(J10049)');
  assert.equal(draft.company, '西安羚控电子科技有限公司');
  assert.equal(draft.location, '西安长安区');
  assert.throws(() => store.manualJob({ ...draft, url: 'https://www.zhaopin.com/', browserCapture: true }), /详情链接/);
  const { id } = store.manualJob({ ...draft, browserCapture: true });
  assert.equal(store.list({ view: 'domestic' }).items[0].id, id);
  assert.equal(store.detail(id).browserCapture, true);
  assert.equal(store.manualJob({ ...draft, browserCapture: true }).existed, true);
  assert.equal(store.list({ view: 'tracked' }).count, 1);
  store.close();
});

test('网站线索只返回该站的原始详情链接并去重', () => {
  const job = 'https://www.zhaopin.com/jobdetail/CC660309720J40884481705.htm';
  const results = portalLinks('zhaopin', { web: { results: [
    { url: job, title: '<strong>售前解决方案工程师</strong>招聘_西安某企业招聘 - 智联招聘', description: '西安 长安区' },
    { url: job + '?utm_source=test', title: '重复' },
    { url: 'https://www.zhaopin.com/', title: '首页' },
    { url: 'https://zhaopin.com.example.org/jobdetail/CC1.htm', title: '外部同名站' },
  ] } }, normalizeProfile({ cities: ['西安'], titles: ['售前解决方案工程师'] }));
  assert.equal(results.length, 1);
  assert.equal(results[0].url, job);
  assert.equal(results[0].title, '售前解决方案工程师');
  assert.equal(results[0].company, '西安某企业');
  assert.equal(results[0].location, '西安');
});

test('整批预览不写入，确认后按原站链接保存且重复导入保留跟进', () => {
  const store = openStore(':memory:');
  store.updateProfile({ id: store.activeProfile().id, titles: ['方案经理'], cities: ['西安'], matchBasis: 'manual' });
  const url = 'https://www.zhaopin.com/jobdetail/CC660309720J40884481705.htm';
  const fields = ['售前解决方案工程师', '西安羚控电子科技有限公司', '西安长安区', '', url];
  const valid = fields.join('\t');
  const batch = [valid, [...fields.slice(0, 4), url + '?utm_source=duplicate'].join('\t'),
    [...fields.slice(0, 4), 'https://www.zhaopin.com/'].join('\t')].join('\n');
  const preview = store.importJobBatch(batch, { preview: true });
  assert.equal(preview.items.length, 1);
  assert.equal(preview.items[0].candidate, true);
  assert.equal(preview.rows.length, 2);
  assert.equal(store.list({ view: 'domestic' }).count, 0);
  assert.equal(store.importJobBatch(batch).added, 1);
  const item = store.list({ view: 'domestic' }).items[0];
  assert.equal(item.batchImport, true);
  store.changeTracking(item.id, { status: 'applied', note: '已有跟进' });
  assert.equal(store.importJobBatch(batch).duplicates, 1);
  assert.equal(store.detail(item.id).track.status, 'applied');
  store.close();
});
