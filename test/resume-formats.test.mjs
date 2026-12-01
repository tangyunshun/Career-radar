import assert from 'node:assert/strict';
import test from 'node:test';
import { extractResume, requireResume } from '../lib/resume.mjs';
import { extractPdfResume } from '../lib/resume-pdf.mjs';
import { normalizeProfile } from '../lib/match.mjs';
import { rankingProfile } from '../lib/ranking.mjs';
import { officeArchive, slidesResumeFixture, spreadsheetResumeFixture, textPdfResumeFixture } from '../qa/resume-fixtures.mjs';

test('Excel 多工作表按表头解析个人资料、工作、教育、项目和求职方向',()=>{
  const parsed=requireResume(extractResume(spreadsheetResumeFixture(),'.xlsx'));
  assert.deepEqual([parsed.personName,parsed.gender,parsed.personalAge,parsed.phone,parsed.email],
    ['陈示例','女','32','+86 138 1234 5678','sample@example.org']);
  assert.deepEqual(parsed.socialAccounts,['GitHub：https://github.com/sample-resume']);
  assert.deepEqual(parsed.workHistory.map(e=>[e.company,e.title,e.period,e.duties,e.achievements]),[
    ['示例科技','分析师','2021-01–2024-12',['撰写报表','设计指标'],['缩短统计时间']],
    ['示范数据','产品经理','2019-02–2020-12',['核对需求'],['完成产品上线']],
  ]);
  assert.equal(parsed.education,'bachelor');
  assert.match(parsed.educationDetails,/示例大学.*信息管理/s);
  assert.match(parsed.projectExperience,/指标平台.*完成数据迁移/s);
  assert.deepEqual(parsed.titles,['数据分析师']);
  assert.deepEqual(parsed.districts,[{city:'上海',district:'浦东新区'}]);
  assert.equal(parsed.preview.entries[1].rows[1][4],'撰写报表\n设计指标');
  const profile=normalizeProfile(parsed);
  assert.equal(profile.gender,'女');
  const withPrivateEvidence={...profile,workHistory:[{...profile.workHistory[0],duties:['联系 sample@example.org 或 https://github.com/sample-resume']}]};
  assert.doesNotMatch(JSON.stringify(rankingProfile(withPrivateEvidence)),/陈示例|gender|sample@example|sample-resume|138 1234/);
  const linkedWorkbook=officeArchive({
    'xl/workbook.xml':'<workbook><sheet name="个人信息" r:id="sheet"/></workbook>',
    'xl/_rels/workbook.xml.rels':'<Relationships><Relationship Id="sheet" Target="worksheets/sheet1.xml"/></Relationships>',
    'xl/worksheets/sheet1.xml':'<worksheet><sheetData><row><c r="A1" t="inlineStr"><is><t>LinkedIn</t></is></c></row></sheetData><hyperlinks><hyperlink ref="A1" r:id="profile"/></hyperlinks></worksheet>',
    'xl/worksheets/_rels/sheet1.xml.rels':'<Relationships><Relationship Id="profile" TargetMode="External" Target="https://www.linkedin.com/in/sample-xlsx"/></Relationships>',
  });
  assert.deepEqual(extractResume(linkedWorkbook,'.xlsx').socialAccounts,['LinkedIn：https://www.linkedin.com/in/sample-xlsx']);
});

test('CSV 和 TSV 按列导入且保留加引号的换行、逗号与空白列',()=>{
  const csv='公司,岗位,任期,工作职责,工作成果\r\nOcean Labs,Data Analyst,2020–2024,"Build metrics, then review\nCheck results","Released ""Dashboards"""';
  const text='公司\t岗位\t任期\t工作职责\t工作成果\nOcean Labs\tData Analyst\t2020–2024\tCheck results\tReleased dashboards';
  const sheet=requireResume(extractResume(Buffer.from(csv),'.csv'));
  assert.deepEqual(sheet.workHistory[0].duties,['Build metrics, then review','Check results']);
  assert.deepEqual(sheet.workHistory[0].achievements,['Released "Dashboards"']);
  assert.equal(sheet.preview.entries[0].rows[1][0],'Ocean Labs');
  assert.equal(requireResume(extractResume(Buffer.from(text),'.tsv')).workHistory[0].title,'Data Analyst');
  const intent=requireResume(extractResume(Buffer.from('目标岗位,目标城市,期望年薪,工作类型,工作方式,到岗时间\n数据分析师,上海市浦东新区,20–30万,全职,混合办公,两周内'),'.csv'));
  assert.deepEqual([intent.period,intent.minSalary,intent.maxSalary],['year',200000,300000]);
  assert.deepEqual(intent.resumeIntent.slice(-3),['用工类型：全职','工作方式：混合办公','到岗时间：两周内']);
  assert.throws(()=>requireResume(extractResume(Buffer.from('商品,单价,数量\n铅笔,4,2'),'.csv')),/简历信息/);

  const categoryCsv = [
    '信息类别,详细内容',
    '基本信息,王示例,23岁,大专学历',
    '求职意向,短视频剪辑,兼职/全职,期望薪资5K-7K',
    '工作技能,熟练使用剪映、PR，会写短视频脚本，网感好',
    '经历1,2022年-2023年 某MCN机构 实习剪辑师，负责美妆账号视频剪辑，单条视频最高播放量20W',
    '经历2,2021年 某婚庆公司 兼职摄影助理',
    '自我评价,学习能力强',
  ].join('\r\n');
  const parsedCsv = requireResume(extractResume(Buffer.from(categoryCsv), '.csv'));
  assert.deepEqual([parsedCsv.personName, parsedCsv.personalAge, parsedCsv.education], ['王示例', '23', 'associate']);
  assert.deepEqual(parsedCsv.titles, ['短视频剪辑']);
  assert.deepEqual([parsedCsv.minSalary, parsedCsv.maxSalary], [5000, 7000]);
  assert.equal(parsedCsv.workHistory.length, 2);
  assert.deepEqual([parsedCsv.workHistory[0].company, parsedCsv.workHistory[0].title], ['某MCN机构', '实习剪辑师']);
});

test('Markdown 和 HTML 表格保留同一经历内的职责成果及带链接的个人资料',()=>{
  const markdown=['# 个人简历','## 联系方式','性别：女','[GitHub](https://github.com/resume-test)','',
    '| 公司 | 岗位 | 任期 | 工作职责 | 工作成果 |','| --- | --- | --- | --- | --- |',
    '| 演示科技 | 产品经理 | 2019–2024 | 整理需求 | 项目交付 |'].join('\n');
  const html='<h1>个人简历</h1><h2>个人信息</h2><table><tr><td>性别</td><td>女</td></tr>'+
    '<tr><td>LinkedIn</td><td><a href="https://www.linkedin.com/in/resume-test">查看主页</a></td></tr></table>'+
    '<table><thead><tr><th>公司</th><th>任期</th><th>岗位</th><th>工作职责</th><th>工作成果</th></tr></thead><tbody>'+
    '<tr><td>演示科技</td><td>2019–2024</td><td>产品经理</td><td>整理需求</td><td>项目交付</td></tr></tbody></table>';
  const [md,page]=[[markdown,'.md'],[html,'.html']].map(([text,ext])=>requireResume(extractResume(Buffer.from(text),ext)));
  assert.equal(md.gender,'女');
  assert.equal(page.gender,'女');
  assert.deepEqual(md.socialAccounts,['GitHub：https://github.com/resume-test']);
  assert.match(page.socialAccounts.join(' '),/LinkedIn.*https:\/\/www.linkedin.com\/in\/resume-test/);
  assert.deepEqual(md.workHistory,page.workHistory);
  assert.deepEqual(md.workHistory[0].achievements,['项目交付']);
  const text=requireResume(extractResume(Buffer.from('简历\n姓名：林示例\n性别：女\n到岗时间：两周内\n职业技能\nSQL'),'.txt'));
  assert.equal(text.gender,'女');
  assert.deepEqual(text.resumeIntent,['到岗时间：两周内']);
});

test('PPTX 使用演示文稿中的顺序读取各页，并识别幻灯片中的经历表格',()=>{
  const parsed=requireResume(extractResume(slidesResumeFixture(),'.pptx'));
  assert.match(parsed.preview.entries[0],/个人简历/);
  assert.match(parsed.preview.entries[1],/合成企业/);
  assert.deepEqual(parsed.workHistory[0].achievements,['更新报表']);
  assert.equal(parsed.workHistory[0].title,'工程师');
  assert.deepEqual(parsed.socialAccounts,['GitHub：https://github.com/slide-example']);
});

test('双栏文字 PDF 按列阅读，侧栏技能不会落到工作经历里',async()=>{
  const parsed=requireResume(await extractPdfResume(textPdfResumeFixture()));
  assert.deepEqual(parsed.skillLines,['Python','SQL']);
  assert.equal(parsed.workHistory[0].company,'Example Systems Inc.');
  assert.deepEqual(parsed.workHistory[0].duties,['Write reports.']);
  assert.deepEqual(parsed.workHistory[0].achievements,['Reduced downtime.']);
  assert.deepEqual(parsed.socialAccounts,['GitHub：https://github.com/pdf-example']);
  assert.equal(parsed.ocrPages,0);
});
