import assert from 'node:assert/strict';
import test from 'node:test';
import { assess, normalizeProfile } from '../lib/match.mjs';
import { openStore } from '../lib/store.mjs';
import { xlsx } from '../lib/xlsx.mjs';
import { extractResume } from '../lib/resume.mjs';

test('跟进提醒保留有效日期，状态更新保留备注与提醒，变更进入历史和导出', ()=>{
  const store=openStore(':memory:');
  try {
    const {id}=store.manualJob({title:'分析师',company:'示例公司',url:'https://example.org/jobs/1'});
    assert.throws(()=>store.changeTracking(id,{status:'applied',nextFollowUp:'2026-02-30'}),/跟进日期/);
    store.changeTracking(id,{status:'applied',nextFollowUp:'2024-02-29',note:'核对岗位'});
    const job=store.changeTracking(id,{status:'interview'});
    assert.equal(job.track.nextFollowUp,'2024-02-29');
    assert.equal(job.track.note,'核对岗位');
    assert.equal(store.list({view:'due'}).items[0].id,id);
    store.changeTracking(id,{status:'interview',nextFollowUp:''});
    assert.equal(store.list({view:'due'}).count,0);
    const {rows,events}=store.trackingRows();
    const workbook=extractResume(xlsx([{name:'投递跟进',rows,widths:rows[0].map(()=>24)},
      {name:'跟进明细',rows:events,widths:events[0].map(()=>24)}]),'.xlsx');
    assert.match(workbook.text,/核对岗位/);
    assert.match(workbook.text,/安排下次跟进[^\n]*2024-02-29/);
    assert.match(workbook.text,/取消跟进提醒[^\n]*2024-02-29/);
  } finally { store.close(); }
});

test('手动匹配只使用求职意向，已导入的简历信息仍可保存', () => {
  const profile = normalizeProfile({
    titles: ['Data Analyst'], cities: ['台北'], education: 'associate', skills: ['SQL'], years: 1,
    workHistory: [{ title: '数据分析师', duties: ['整理月报'] }], matchBasis: 'manual',
  });
  const job = { title: 'Data Analyst', location: 'Taipei', company: 'Company',
    degree: 'bachelor', description: 'Five projects. SQL and 3 years of experience.' };
  assert.equal(assess(job, profile).recommended, true);
  assert.deepEqual(assess(job, profile).dimensions.map((item) => item.label), ['岗位', '地区与城市']);
  assert.equal(profile.education, 'associate');
  assert.deepEqual(profile.workHistory[0].duties, ['整理月报']);
  assert.equal(assess(job, { ...profile, matchBasis: 'resume' }).recommended, false);
  assert.equal(assess(job, { ...profile, maxDegree: 'associate' }).recommended, false);
});

test('简历公司名不参与匹配，售前相关岗位即使薪资或区县待确认也保留', () => {
  const profile = normalizeProfile({
    titles: ['深圳测试电气有限公司(西安办事处) （100人以上）'],
    cities: ['西安'], districts: [{ city: '西安', district: '雁塔区' }],
    minSalary: 15000, minMatch: 95,
    workHistory: [{ title: '研发部     方案经理、客户经理' }],
  });
  assert.deepEqual(profile.titles, []);
  const job = { title: '售前咨询顾问', location: '西安、银川', company: '目标企业' };
  const nearby = assess(job, profile);
  assert.equal(nearby.recommended, false);
  assert.equal(nearby.related, true);
  assert.ok(nearby.uncertain.includes('城市匹配，岗位具体区县待核对'));
  assert.equal(assess({ ...job, location: '上海' }, profile).related, false);
  assert.equal(assess(job, { ...profile, excluded: ['目标企业'] }).related, false);
});

test('条件匹配分数由真实岗位字段和求职条件复现，不凭空生成', () => {
  const profile = normalizeProfile({
    matchBasis: 'resume', titles: ['方案经理', '产品经理'], cities: ['西安'],
    education: 'bachelor', years: 10, skills: ['能源', '项目管理', '需求分析', 'Java', '招投标'],
  });
  const job = { title: '产品经理 （新能源/风电/光伏）', company: '鑫达软件',
    location: '西安·雁塔区·鱼化寨', experience: '3-5年', education: '大专', description: '' };
  const result = assess(job, profile);
  assert.equal(result.score, 89);
  assert.deepEqual(result.dimensions.map((item) => item.label), ['岗位', '地区与城市', '简历技能', '学历', '工作年限']);
  assert.ok(result.reasons.includes('职位原文与简历技能重合：能源'));
});

test('移除和恢复岗位保留投递进度，刷新不重置移除状态', () => {
  const store = openStore(':memory:');
  const source = store.addSource({ name: '示例企业', board: 'https://jobs.ashbyhq.com/example' });
  const job = { id: 'test-job', sourceId: source.id, sourceName: source.name,
    title: '产品经理', company: source.name, location: '西安', description: '',
    url: 'https://jobs.ashbyhq.com/example/posting', manual: false };
  store.updateProfile({ id: store.activeProfile().id, matchBasis: 'manual', titles: ['产品经理'], cities: ['西安'] });
  store.saveSync(source.id, [job], '2026-11-25T08:00:00Z');
  store.changeTracking(job.id, { status: 'applied', note: '已投递' });
  store.setJobHidden(job.id, true);
  store.saveSync(source.id, [job], '2026-11-25T09:00:00Z');
  assert.equal(store.list({ view: 'candidates' }).count, 0);
  assert.equal(store.list({ view: 'hidden' }).count, 1);
  store.setJobHidden(job.id, false);
  assert.equal(store.list({ view: 'candidates' }).items[0].status, 'applied');
  assert.equal(store.detail(job.id).track.note, '已投递');
});

test('保存目标企业时识别支持的招聘官网，单独保存微信和其他官网入口', () => {
  const store = openStore(':memory:');
  const employer = store.saveEmployer({ name: '博世', website: 'https://careers.smartrecruiters.com/BoschGroup' });
  assert.equal(store.getSources()[0].id, employer.sourceId);
  assert.equal(store.getSources()[0].enabled, true);
  const company = store.saveEmployer({ name: '华为', website: 'https://career.huawei.com/cn/social-recruitment-job-list' });
  assert.equal(company.sourceId, '');
  assert.equal(store.getSources().length, 1);
});
