import { createCanvas } from '@napi-rs/canvas';
import { crc32 } from 'node:zlib';
import { xlsx } from '../lib/xlsx.mjs';

export function officeArchive(parts) {
  const files=[], directory=[];
  let offset=0;
  for (const [path,xml] of Object.entries(parts)) {
    const name=Buffer.from(path), body=Buffer.from(xml);
    const local=Buffer.alloc(30), central=Buffer.alloc(46), checksum=crc32(body);
    local.writeUInt32LE(0x04034b50);
    central.writeUInt32LE(0x02014b50);
    local.writeUInt32LE(checksum,14);
    central.writeUInt32LE(checksum,16);
    for (const position of [18,22]) local.writeUInt32LE(body.length,position);
    for (const position of [20,24]) central.writeUInt32LE(body.length,position);
    local.writeUInt16LE(name.length,26);
    central.writeUInt16LE(name.length,28);
    central.writeUInt32LE(offset,42);
    files.push(local,name,body);
    directory.push(central,name);
    offset+=local.length+name.length+body.length;
  }
  const end=Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(directory.length/2,10);
  end.writeUInt32LE(directory.reduce((size,entry)=>size+entry.length,0),12);
  end.writeUInt32LE(offset,16);
  return Buffer.concat([...files,...directory,end]);
}

export function wordResumeFixture() {
  const lines = ['个人简历', '姓名：测试候选人', '职业技能', 'SQL 数据分析', '工作经历',
    '2021.01–2024.12：示例科技有限公司', '研发部 数据分析师', '工作职责：编制经营报表',
    '工作成果：将报表耗时降低 30%', '求职意向', '目标岗位：数据分析师', '工作地点：上海市浦东新区'];
  const body = lines.map(text => `<w:p><w:r><w:t>${text}</w:t></w:r></w:p>`).join('');
  return officeArchive({
    '[Content_Types].xml': '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    '_rels/.rels': '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    'word/document.xml': `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}</w:body></w:document>`,
  });
}

export function slidesResumeFixture() {
  const p=text=>`<a:p><a:r><a:t>${text}</a:t></a:r></a:p>`;
  const row=(...cells)=>`<a:tr>${cells.map(text=>`<a:tc><a:txBody>${p(text)}</a:txBody></a:tc>`).join('')}</a:tr>`;
  const link='<a:p><a:r><a:rPr><a:hlinkClick r:id="rIdLink"/></a:rPr><a:t>GitHub</a:t></a:r></a:p>';
  const intro=`<p:sld>${p('个人简历')}${p('姓名：王样例')}${link}${p('职业技能')}${p('SQL')}</p:sld>`;
  const experience=`<p:sld><a:tbl>${row('公司','任期','岗位','工作职责','工作成果')}${row('合成企业','2020–2024','工程师','维护指标','更新报表')}</a:tbl></p:sld>`;
  return officeArchive({
    'ppt/presentation.xml':'<p:presentation><p:sldIdLst><p:sldId r:id="rId2"/><p:sldId r:id="rId1"/></p:sldIdLst></p:presentation>',
    'ppt/_rels/presentation.xml.rels':'<Relationships><Relationship Id="rId1" Target="slides/slide1.xml"/><Relationship Id="rId2" Target="slides/slide2.xml"/></Relationships>',
    'ppt/slides/slide1.xml':experience,'ppt/slides/slide2.xml':intro,
    'ppt/slides/_rels/slide2.xml.rels':'<Relationships><Relationship Id="rIdLink" TargetMode="External" Target="https://github.com/slide-example"/></Relationships>',
  });
}

export function spreadsheetResumeFixture() {
  const sheets=[
    {name:'基本信息',rows:[['姓名','陈示例'],['性别','女'],['年龄','32岁'],['手机号','+86 138 1234 5678'],['邮箱','sample@example.org'],['GitHub','https://github.com/sample-resume']]},
    {name:'工作经历',rows:[['公司','岗位','入职时间','离职时间','工作职责','工作成果'],
      ['示例科技','分析师','2021-01','2024-12','撰写报表\n设计指标','缩短统计时间'],
      ['示范数据','产品经理','2019-02','2020-12','核对需求','完成产品上线']]},
    {name:'教育经历',rows:[['学校','专业','学历'],['示例大学','信息管理','本科']]},
    {name:'项目经历',rows:[['项目名称','项目角色','项目描述'],['指标平台','分析师','完成数据迁移']]},
    {name:'职业技能',rows:[['技能','熟练程度'],['SQL','熟练']]},
    {name:'求职意向',rows:[['目标岗位','数据分析师'],['目标城市','上海市浦东新区']]},
  ];
  return xlsx(sheets.map(sheet=>({...sheet,widths:sheet.rows[0].map(()=>20)})));
}

function pdf(objects) {
  const body=[Buffer.from('%PDF-1.4\n')], offsets=[0];
  let length=body[0].length;
  for (const [index,object] of objects.entries()) {
    offsets.push(length);
    const pieces=[Buffer.from((index+1)+' 0 obj\n'),Buffer.from(object),Buffer.from('\nendobj\n')];
    body.push(...pieces);
    length+=pieces.reduce((sum,piece)=>sum+piece.length,0);
  }
  const table=offsets.map((offset,index)=>String(offset).padStart(10,'0')+(index?' 00000 n \n':' 65535 f \n')).join('');
  body.push(Buffer.from(`xref\n0 ${offsets.length}\n${table}trailer\n<< /Root 1 0 R /Size ${offsets.length} >>\nstartxref\n${length}\n%%EOF\n`));
  return Buffer.concat(body);
}

function stream(data, dictionary='') {
  const bytes=Buffer.from(data);
  return Buffer.concat([Buffer.from(`<< /Length ${bytes.length} ${dictionary} >>\nstream\n`),bytes,Buffer.from('\nendstream')]);
}

export function textPdfResumeFixture() {
  const lines=[
    [40,760,'Resume'],[40,736,'GitHub'],[325,710,'Work Experience'],[40,710,'Skills'],
    [325,685,'2020-2024: Example Systems Inc.'],[40,685,'Python'],[325,660,'Position: Data Analyst'],[40,660,'SQL'],
    [325,635,'Responsibilities: Write reports.'],[325,610,'Achievements: Reduced downtime.'],
  ];
  return pdf(['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 800] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R /Annots [6 0 R] >>',
    stream(lines.map(([x,y,text])=>`BT /F1 14 Tf ${x} ${y} Td (${text}) Tj ET`).join('\n')),
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Type /Annot /Subtype /Link /Rect [39 733 88 750] /A << /S /URI /URI (https://github.com/pdf-example) >> >>']);
}

export function imageResumeFixture(mime='image/png') {
  const canvas=createCanvas(1100,460), ctx=canvas.getContext('2d');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle='#111';ctx.font='36px "Microsoft YaHei"';
  ['个人简历','姓名：测试同学','性别：女','职业技能','熟悉 SQL 数据分析','求职意向','目标岗位：数据分析师']
    .forEach((line,index)=>ctx.fillText(line,48,55+index*54));
  return canvas.toBuffer(mime);
}

export function scannedPdfResumeFixture() {
  return pdf(['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 1100 460] /Resources << /XObject << /Im0 5 0 R >> >> /Contents 4 0 R >>',
    stream('q 1100 0 0 460 0 0 cm /Im0 Do Q'),
    stream(imageResumeFixture('image/jpeg'),'/Type /XObject /Subtype /Image /Width 1100 /Height 460 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode')]);
}
