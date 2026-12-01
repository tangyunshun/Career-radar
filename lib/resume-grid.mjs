const columns = {
  '姓名': '名字|name|full name', '性别': '性別|sex|gender', '年龄': '年齡|age',
  '出生日期': '出生年月|生日|dob|date of birth', '居住地': '现居住地|现居地|现居|所在地|residence|address',
  '电话': '手[机機](?:[号號](?:[码碼])?)?|联系电话|电话号码|mobile|phone|telephone', '邮箱': '电子邮件|郵箱|电子邮箱|email|e-mail',
  '微信': '微信号|微信號|wechat', 'QQ': 'QQ号|QQ號', 'LinkedIn': '领英|領英', 'GitHub': '',
  'Gitee': '码云', '个人网站': '主页|个人主页|博客|个人博客|website|blog', '作品集': '作品链接|portfolio',
  '社交账号': '社交帐号|社交帳號|social accounts|social profiles',
  '微博': 'weibo', '小红书': '', 'Telegram': '', 'WhatsApp': '',
  '目标岗位': '求职岗位|意向岗位|目标职能|目标职位|期望职位|desired role|target role|target position',
  '目标城市': '目标地点|意向城市|工作城市|desired city|target location', '期望薪资': '薪资|expected salary',
  '期望月薪': 'expected monthly salary', '期望年薪': 'expected annual salary',
  '工作年限': '工作经验年限|years of experience', '求职状态': 'job search status', '到岗时间': '可到岗时间|availability|start availability',
  '希望行业': '意向行业|target industry', '工作方式': '办公方式|work mode|work arrangement', '用工类型': '工作类型|employment type',
  '公司': '公司名称|企业|企业名称|任职单位|单位|雇主|company|employer|organization',
  '岗位': '职位|职务|职位名称|岗位名称|role|title|position|job title', '部门': '团队|部门团队|department|team',
  '任期': '任职时间|工作时间|在职时间|时间|时间段|任职期间|日期|period|dates|duration',
  '开始时间': '入职时间|开始日期|起始时间|start|start date|from',
  '结束时间': '离职时间|结束日期|截止时间|end|end date|to',
  '所属行业': '行业|industry', '工作职责': '职责|职责能力|主要职责|工作内容|duties|responsibilities',
  '工作成果': '成果|业绩|工作业绩|achievements|accomplishments|results',
  '学校': '毕业院校|院校|学校名称|school|university|institution', '专业': '科系|研究方向|major|specialization',
  '学历': '最高学历|學歷|degree|qualification', '项目名称': '项目|專案|project|project name', '项目角色': '项目岗位|project role',
  '项目描述': '项目内容|项目简介|描述|description|project description', '职业技能': '技能|技能名称|skill|skills',
  '熟练程度': '熟练度|proficiency|level', '语言': '語言|language', '证书': '证书名称|证书奖项|certification|certificate',
  '获奖': '奖项|荣誉|获奖名称|award|honor',
};

const key = value => String(value ?? '').normalize('NFKC').trim().replace(/[：:]$/, '').toLowerCase().replace(/[\s_-]+/g,'');
const columnNames = new Map(Object.entries(columns).flatMap(([name,aliases])=>[name,...aliases.split('|')]
  .filter(Boolean).map(alias=>[key(alias),name])));
const sectionNames = new Map(Object.entries({个人信息:'个人资料|基本信息|基本资料|联系方式|personal information|contact',
  工作经历:'工作经验|任职经历|从业经历|工作履历|经历|employment|work history|work experience|experience', 教育经历:'教育背景|教育|学历|education',
  项目经历:'项目经验|项目|projects|project experience', 职业技能:'技能|专业技能|工作技能|个人技能|技能特长|skills', 求职意向:'求职条件|目标职位|期望工作|objective',
  个人简介:'自我评价|个人优势|核心优势|职业概述|summary|profile',
  证书:'资格证书|certificates|certifications', 语言能力:'语言|languages', 荣誉奖项:'奖项|awards|honors',
}).flatMap(([name,aliases])=>[name,...aliases.split('|')].map(alias=>[key(alias),name])));

function rowSectionName(cell) {
  const normalized = key(cell);
  if (sectionNames.has(normalized)) return sectionNames.get(normalized);
  if (/^(?:工作|任职|实习)?经历\d+$/.test(normalized)) return '工作经历';
  if (/^项目(?:经历|经验)?\d+$/.test(normalized)) return '项目经历';
  if (/^教育(?:经历|背景)?\d+$/.test(normalized)) return '教育经历';
  return '';
}

function tableSection(labels) {
  const has = (...names) => names.some(name=>labels.includes(name));
  if (has('公司') && has('任期','开始时间','结束时间','工作职责','工作成果','部门','所属行业')) return '工作经历';
  if (has('学校') && has('学历','专业','任期','开始时间','结束时间')) return '教育经历';
  if (has('项目名称')) return '项目经历';
  if (has('职业技能')) return '职业技能';
  if (has('语言')) return '语言能力';
  if (has('证书')) return '证书';
  if (has('获奖')) return '荣誉奖项';
  if (has('姓名','电话','邮箱','性别') && labels.filter(Boolean).length>=2) return '个人信息';
  if (has('目标岗位','目标城市','期望薪资','期望月薪','期望年薪') && labels.filter(Boolean).length>=2) return '求职意向';
  return '';
}

function fieldText(label,value) {
  return value.includes('\n') ? `${label}：\n${value}` : `${label}：${value}`;
}

function tableRecord(section, header, cells) {
  if (section==='职业技能' || section==='语言能力') return cells.filter(Boolean).join(' · ');
  const fields = new Map(header.map(([label,raw],i)=>[label || raw,cells[i] ?? '']).filter(([label,value])=>label && value));
  const start=fields.get('开始时间'), end=fields.get('结束时间');
  if (!fields.has('任期') && start && end) {
    fields.set('任期',start+'–'+end);
    fields.delete('开始时间');
    fields.delete('结束时间');
  }
  if (section==='工作经历') {
    const order=['公司','岗位','部门','任期','所属行业'];
    const evidence=['工作职责','工作成果'];
    return [...order,...[...fields.keys()].filter(name=>!order.includes(name)&&!evidence.includes(name)),...evidence]
      .filter(name=>fields.has(name)).map(name=>fieldText(name,fields.get(name))).join('\n');
  }
  return [...fields].map(([label,value])=>fieldText(label,value)).join('\n');
}

export function resumeGridText(rows,title='') {
  const lines=[];
  let section=sectionNames.get(key(title)) ?? '', header;
  if (section) lines.push(section);
  for (const row of rows) {
    const cells=Array.from(row,cell=>String(cell ?? '').trim());
    const filled=cells.filter(Boolean);
    if (!filled.length) { header=undefined; continue; }
    const heading=filled.length===1 && rowSectionName(filled[0]);
    if (heading) {
      if (lines.at(-1)!==heading) lines.push(heading);
      section=heading;
      header=undefined;
      continue;
    }
    if (!header && filled.length===2 && /^(?:信息)?(?:类别|分类|项目|模块|字段|栏目)$/.test(key(filled[0])) &&
        /^(?:详细)?(?:内容|信息|说明|描述|值)$/.test(key(filled[1]))) {
      continue;
    }
    const labels=cells.map(cell=>columnNames.get(key(cell)) ?? '');
    const inferred=tableSection(labels);
    if (filled.length>=2 && labels.filter(Boolean).length>=2 && (inferred || section) &&
        (labels.filter(Boolean).length===filled.length || labels.filter(Boolean).length>=filled.length*.65)) {
      section=inferred || section;
      if (lines.at(-1)!==section) lines.push(section);
      header=labels.map((label,index)=>[label,cells[index]]);
      continue;
    }
    if (header) {
      const text=tableRecord(section,header,cells);
      if (text) lines.push(text);
      continue;
    }
    const leadingSection = filled.length>=2 ? rowSectionName(filled[0]) : '';
    if (leadingSection && !columnNames.has(key(filled[1]))) {
      section=leadingSection;
      if (lines.at(-1)!==section) lines.push(section);
      lines.push(filled.slice(1).join(' | '));
      continue;
    }
    if (filled.length>=2 && filled.length%2===0 && filled.every((cell,index)=>index%2===1 || columnNames.has(key(cell))) &&
        !columnNames.has(key(filled[1]))) {
      for (let i=0;i<filled.length;i+=2) lines.push(fieldText(columnNames.get(key(filled[i])),filled[i+1]));
      continue;
    }
    lines.push(filled.join('\t'));
  }
  return lines.join('\n');
}

export function delimitedRows(text, separator) {
  const rows=[];
  let row=[], field='', quoted=false;
  for (let i=0;i<text.length;i++) {
    const char=text[i];
    if (char==='"' && (quoted || !field)) {
      if (quoted && text[i+1]==='"') { field+='"';i++; }
      else quoted=!quoted;
    } else if (!quoted && (char===separator || char==='\n' || char==='\r')) {
      row.push(field);field='';
      if (char!==separator) {
        if (char==='\r' && text[i+1]==='\n') i++;
        rows.push(row);row=[];
      }
    } else field+=char;
  }
  if (quoted) throw new Error('表格中的引号未闭合，请重新导出 CSV 或 TSV。');
  if (row.length || field) rows.push([...row,field]);
  return rows;
}
