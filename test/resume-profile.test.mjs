import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeProfile, resumeFields } from '../lib/match.mjs';
import { extractResume, requireResume } from '../lib/resume.mjs';
import { officeArchive } from '../qa/resume-fixtures.mjs';

const now = new Date('2025-01-10T00:00:00Z');

test('提取同一行的基本资料、多段任职教育记录、全部技能和薪资意向', () => {
  const resume = resumeFields([
    '姓名：測試人員  出生日期：1993年2月28日  現居住地：新北市板橋區',
    '一、教育背景', '某大學｜資訊工程｜學士｜2011–2015', '另一所大學｜管理資訊｜碩士｜2015–2017',
    '二、工作經歷', '資料分析師 | 甲公司 | 2018年1月 – 2022年12月', '主要職責：建立指標',
    '技术主管 | 乙公司 | 2021.01 – 至今', '職責：推進報表',
    '職業技能', '程式語言：SQL、Python', 'Vue，Jira', '資料溝通', '商務統籌', '進度追蹤', '需求蒐集',
    '三、求職意向', '希望職稱：數據產品經理', '工作地點：臺北市、新北市', '期望月薪：新臺幣 8–12 萬元',
    '專案經歷', '資料遷移',
  ].join('\n'), now);
  assert.equal(resume.birthDate, '1993-02-28');
  assert.equal(resume.residence, '新北市板橋區');
  assert.equal(resume.education, 'master');
  assert.match(resume.educationDetails, /資訊工程/);
  assert.match(resume.educationDetails, /管理資訊/);
  assert.deepEqual(resume.workHistory.map((entry) => entry.duties), [['建立指標'], ['推進報表']]);
  assert.equal(resume.years, 7.1);
  assert.equal(resume.yearsSource, 'estimated');
  assert.ok(resume.skills.includes('需求蒐集'));
  assert.deepEqual(resume.titles, ['數據產品經理']);
  assert.deepEqual(resume.cities, ['臺北市', '新北市']);
  assert.deepEqual([resume.minSalary, resume.maxSalary, resume.currency, resume.period], [80000, 120000, 'TWD', 'month']);
  assert.equal(resume.projectExperience, '資料遷移');
});

test('保留简历自述年限、面议薪资，并支持修改后的字段保存', () => {
  const resume = resumeFields('工作年資：5年6個月\n居住地\n台北市\n求职意向：产品经理\n期望薪资：面议', now);
  assert.deepEqual([resume.years, resume.yearsSource, resume.salaryText, resume.minSalary], [5.5, 'stated', '面议', 0]);
  assert.deepEqual(resume.titles, ['产品经理']);
  assert.equal(resume.residence, '台北市');
  const saved = normalizeProfile({ ...resume, birthDate: '1992年11月3日', residence: '新竹市', years: 6,
    yearsSource: 'edited', minSalary: 60000, currency: 'TWD' });
  assert.deepEqual([saved.birthDate, saved.residence, saved.years, saved.yearsSource, saved.minSalary], ['1992-11-03','新竹市',6,'edited',60000]);
});

test('Markdown 与 HTML 保留编号、职责、成果和原文，识别上海区县', () => {
  const markdown = '# 个人简历\n## 职业技能\n3. SQL\n7. Python\n## 工作经历\n分析师 | 示例公司 | 2020.01–2024.12\n职责：整理指标\n成果：缩短出报时间\n## 求职意向\n工作地点：上海市浦东新区';
  const parsed = requireResume(extractResume(Buffer.from(markdown),'.md'));
  assert.deepEqual(parsed.skillLines,['3. SQL','7. Python']);
  assert.deepEqual(parsed.workHistory[0].duties,['整理指标']);
  assert.deepEqual(parsed.workHistory[0].achievements,['缩短出报时间']);
  assert.deepEqual(parsed.districts,[{city:'上海',district:'浦东新区'}]);
  assert.equal(parsed.originalText,markdown);

  const html = '<h1>个人简历</h1><h2>职业技能</h2><ol start="3"><li><p>SQL</p></li><li value="7">Python</li></ol><ol reversed><li>统计</li><li>项目管理</li></ol><p hidden>隐藏字段</p>';
  const uploaded = requireResume(extractResume(Buffer.from(html),'.html'));
  assert.deepEqual(uploaded.skillLines,['3. SQL','7. Python','2. 统计','1. 项目管理']);
  assert.equal(uploaded.originalText,html);
  assert.doesNotMatch(uploaded.text,/隐藏字段/);
});

test('普通账单提示重传，可继续识别有效简历', () => {
  const invoice = Buffer.from('月度水费账单\n本期用量：12 吨\n应缴金额：60 元\n请于下月缴费。');
  assert.throws(()=>requireResume(extractResume(invoice,'.txt')),/未检测到足够的简历信息.*重新上传/);
  assert.equal(requireResume(extractResume(Buffer.from('个人简历\n职业技能：SQL'),'.txt')).skills[0],'SQL');
});

test('Word 表格中的编号、分列岗位和每家公司的成果保持原顺序', () => {
  const paragraph=(text,num)=>`<w:p>${num ? `<w:pPr><w:numPr><w:numId w:val="${num}"/></w:numPr></w:pPr>`:''}<w:r><w:t>${text}</w:t></w:r></w:p>`;
  const body=[paragraph('个人简历'),paragraph('职业技能'),paragraph('SQL',7),paragraph('数据建模',7),
    paragraph('工作经验'),paragraph('2020/1—2025/2：示例有限公司 （100人以上）'),
    '<w:p><w:r><w:t>研发部</w:t><w:tab/><w:t>产品经理</w:t></w:r></w:p>',
    paragraph('职责能力：'),paragraph('协调项目；2) 审查文档。',9),paragraph('工作成果：'),paragraph('完成两次上线。'),
    paragraph('求职意向'),paragraph('希望行业'),paragraph('企业服务'),paragraph('求职状态：可到岗')].join('');
  const numbering='<w:numbering><w:abstractNum w:abstractNumId="0"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="decimal"/><w:lvlText w:val="%1)"/></w:lvl></w:abstractNum>' +
    '<w:num w:numId="7"><w:abstractNumId w:val="0"/><w:lvlOverride w:ilvl="0"><w:startOverride w:val="5"/></w:lvlOverride></w:num>' +
    '<w:num w:numId="9"><w:abstractNumId w:val="0"/></w:num></w:numbering>';
  const word=officeArchive({'word/document.xml':`<w:document><w:body><w:tbl><w:tr><w:tc>${body}</w:tc></w:tr></w:tbl></w:body></w:document>`,
    'word/numbering.xml':numbering});
  const parsed=requireResume(extractResume(word,'.docx'));
  assert.deepEqual(parsed.skillLines,['5) SQL','6) 数据建模']);
  assert.equal(parsed.workHistory[0].company,'示例有限公司 （100人以上）');
  assert.equal(parsed.workHistory[0].title,'产品经理');
  assert.equal(parsed.workHistory[0].department,'研发部');
  assert.deepEqual(parsed.workHistory[0].duties,['协调项目；','审查文档。']);
  assert.deepEqual(parsed.workHistory[0].achievements,['完成两次上线。']);
  assert.deepEqual(normalizeProfile(parsed).resumeIntent,['希望行业','企业服务','求职状态：可到岗']);
});

test('支持含空格中文字段标签、括号兼任岗位、核心优势与 PDF 断行职责合并', () => {
  const resume = resumeFields([
    '求 职 简 历',
    '个人信息',
    '姓\u00a0名：\n高示例',
    '性\u00a0别：\n男',
    '手\u00a0机：\n18200001234',
    '居住地：西安雁塔区',
    '核心优势',
    '1. 复合型产品经理：具备多年信息化平台规划经验，熟练使用 Axure、墨刀、Visio 等工具，能独',
    '立完成客户调研与需求转化；',
    '工作经验',
    '2024/6—2026/11：示例电气有限公司(西安办事处) （100人以上）',
    '所属行业：电气信息化',
    '研发部     产品经理（兼方案经理）',
    '职责能力：',
    '1. 产品规划：负责电站信息化平台建设；主导并参与 20+ 场客户调研，将复杂的能源业务场景转化为系统数',
    '据流，独立输出 PRD 及产品原型；',
  ].join('\n'), now);
  assert.equal(resume.personName, '高示例');
  assert.equal(resume.gender, '男');
  assert.equal(resume.phone, '18200001234');
  assert.equal(resume.workHistory[0].title, '产品经理（兼方案经理）');
  assert.equal(resume.workHistory[0].department, '研发部');
  assert.match(resume.workHistory[0].duties[0], /转化为系统数据流，独立输出 PRD 及产品原型/);
  assert.match(resume.careerSummary, /能独立完成客户调研与需求转化/);
  assert.ok(resume.skills.includes('Axure') && resume.skills.includes('Visio'));
  assert.equal(resume.resumeSections.length, 0);
});
