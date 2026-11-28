import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeProfile, resumeFields } from '../lib/match.mjs';
import { parseWorkHistory } from '../lib/work-history.mjs';

test('保留四段经历与每条职责，并在进入下一章节时停止', () => {
  const text = [
    '姓名：测试',
    '【工作經歷】',
    '1. 工程师 | 甲公司 | 2021.04–至今',
    '主要职责：',
    '1. 第一项职责',
    '2. 第二项职责',
    '3. 第三项职责',
    '2. 乙公司',
    '岗位：数据分析师',
    '任期：2018.02–2021.03',
    '工作职责：负责数据校验',
    '• 编写每月报告',
    '工作經歷',
    '3. Specialist | Example Inc. | May 2015 – Jan 2018',
    'Responsibilities:',
    '• Review the weekly accounts',
    '• Share results with the team',
    '4. 初级工程师 | 丙公司 | 2013.01 至 2015.04',
    '职责：维护设备清单',
    '• ' + '保留完整说明。'.repeat(90),
    '教育背景',
    '这一行不属于工作职责',
  ].join('\n');

  const entries = resumeFields(text).workHistory;
  assert.equal(entries.length, 4);
  assert.deepEqual(entries.map((item) => item.title), ['工程师', '数据分析师', 'Specialist', '初级工程师']);
  assert.deepEqual(entries.map((item) => item.company), ['甲公司', '乙公司', 'Example Inc.', '丙公司']);
  assert.deepEqual(entries[0].duties, ['第一项职责', '第二项职责', '第三项职责']);
  assert.equal(entries[2].period, 'May 2015 – Jan 2018');
  assert.equal(entries[3].duties.at(-1), '保留完整说明。'.repeat(90));
});

test('旧版简历资料可转换成独立工作经历，保存后按结构读取', () => {
  const legacy = '公司：某公司\n岗位：分析师\n负责分析\n输出报告';
  const migrated = normalizeProfile({ experienceDetails: legacy }).workHistory;
  assert.deepEqual(migrated, [{ title: '分析师', company: '某公司', period: '', duties: ['负责分析', '输出报告'] }]);
  assert.deepEqual(normalizeProfile({ workHistory: migrated, experienceDetails: '旧文本' }).workHistory, migrated);
  assert.deepEqual(normalizeProfile({ workHistory: [], experienceDetails: legacy }).workHistory, []);
});

test('职责后另起岗位标题时，可从后续日期与雇主识别下一段经历', () => {
  const entries = parseWorkHistory(['Lead Engineer', 'Example Inc.', 'Jan 2022 – Present', 'Responsibilities:',
    '• Review vendor plans', 'Junior Engineer', 'Sample Corp.', 'Jan 2020 – Jan 2022', '• Prepare support reports']);
  assert.deepEqual(entries.map(({ title, duties }) => ({ title, duties })), [
    { title: 'Lead Engineer', duties: ['Review vendor plans'] },
    { title: 'Junior Engineer', duties: ['Prepare support reports'] },
  ]);
});

test('未知格式的工作职责按照原有顺序保留', () => {
  assert.deepEqual(parseWorkHistory(['跟进交付事项', '准备进度说明']).at(0).duties, ['跟进交付事项', '准备进度说明']);
});

test('按任期和公司分组，将研发部、职责能力和工作成果放回各自经历', () => {
  const text = [
    '求职意向','希望行业：设备制造          目标职能:方案经理、产品经理',
    '职业技能','熟悉产品规划','工作经验',
    '2023/5—2025.11：海湾设备有限公司(南区办事处) （100人以上）',
    '所属行业：','设备信息化','研发部          方案经理、客户经理',
    '职责能力：','1) 梳理现场需求；2) 编写设备方案；3）组织培训。',
    '工作成果：','完成试点验收。','组织两次交付培训。',
    '2021 /1--2023 /4：云杉软件有限 （50-100人）','所属行业：企业服务',
    '职责能力：负责上线；2) 回访客户。','2. 示例客户有限公司',
    '工作成果：一次通过验收。',
    '2018/7--2020 /12：主要从事后端开发，负责数据校验和交付。',
    '项目经验','示例公共平台','项目描述：构建项目平台。',
  ].join('\n');
  const parsed = resumeFields(text);
  assert.deepEqual(parsed.workHistory,[
    {company:'海湾设备有限公司(南区办事处) （100人以上）',title:'方案经理、客户经理',period:'2023/5—2025.11',
      department:'研发部',industry:'设备信息化',duties:['梳理现场需求；','编写设备方案；','组织培训。'],achievements:['完成试点验收。','组织两次交付培训。']},
    {company:'云杉软件有限 （50-100人）',title:'',period:'2021 /1--2023 /4',industry:'企业服务',
      duties:['负责上线；','回访客户。','示例客户有限公司'],achievements:['一次通过验收。']},
    {company:'',title:'',period:'2018/7--2020 /12',duties:['主要从事后端开发，负责数据校验和交付。']},
  ]);
  assert.deepEqual(parsed.capabilities,[]);
  assert.deepEqual(parsed.resumeAchievements,[]);
  assert.match(parsed.projectExperience,/构建项目平台/);
  assert.equal(parsed.currentRole,'方案经理、客户经理');
  assert.deepEqual(parsed.titles,['方案经理','产品经理']);
  assert.deepEqual(normalizeProfile(parsed).workHistory,parsed.workHistory);
});

test('无工作经历标题的简历识别同一行表格字段与分行标注', () => {
  const parsed=resumeFields(['个人简历','2022–2025\tOcean Systems Ltd.\tTechnical Lead',
    'Responsibilities: Led migration planning.','Achievements: Reduced processing time.',
    'Company: Example Inc.','Position: QA Engineer','Dates: 2018 to 2021','Duties: Review releases.',
    'Education','Example University'].join('\n'));
  assert.deepEqual(parsed.workHistory.map(({company,title,period,duties})=>({company,title,period,duties})),[
    {company:'Ocean Systems Ltd.',title:'Technical Lead',period:'2022–2025',duties:['Led migration planning.']},
    {company:'Example Inc.',title:'QA Engineer',period:'2018 to 2021',duties:['Review releases.']},
  ]);
  assert.deepEqual(parsed.workHistory[0].achievements,['Reduced processing time.']);
  assert.match(parsed.educationDetails,/Example University/);
});
