import { clean, terms } from './text.mjs';
import { isEmploymentHeader, parseWorkHistory, workEvidenceHeading, workYears } from './work-history.mjs';
import { cityChoices, cityName, targetLocation } from '../public/location-data.js';

export const degrees = { secondary: '高中／职高', associate: '大专／专科', bachelor: '本科／学士', master: '硕士', doctorate: '博士' };
const degreePatterns = {
  secondary: /高中|職高|职高|high school/i,
  associate: /大专|大專|专科|專科|associate(?:'s)? degree/i,
  bachelor: /本科|学士|學士|bachelor(?:'s)?(?: degree)?|\bB\.(?:Sc|Eng|A)\b/i,
  master: /硕士|碩士|研究生|master(?:'s)? degree|\b(?:MBA|M\.Sc|M\.Eng)\b/i,
  doctorate: /博士|doctorate|\bPh\.?D\b/i,
};
export const degreeLevel = (degree) => Object.keys(degrees).indexOf(degree);
const degreeHits = (text) => Object.keys(degrees).filter((key) => degreePatterns[key].test(text));

export function jobDegree(description) {
  const lines = description.split(/\n|[。；;]/).map((line) => line.trim());
  for (const line of lines) {
    if (/preferred|nice.to.have|优先|優先|加分|或同等|or equivalent|or comparable/i.test(line)) continue;
    const hits = degreeHits(line);
    if (hits.length && (hits.length === 1 || /\bor\b|或/.test(line)) &&
        (/学历|學歷|学位|學位|degree|本科|专科|以上|minimum|require/i.test(line) || line.length < 45)) return hits[0];
  }
  return '';
}

export function salaryFromText(value) {
  const text = clean(value, 350).normalize('NFKC');
  const currency = /\b(?:CNY|RMB)\b|人民币|人民幣/i.test(text) ? 'CNY' :
    /\bTWD\b|新台币|新臺幣|新台幣|NT\$/i.test(text) ? 'TWD' :
    /\bUSD\b|美元|US\$/i.test(text) ? 'USD' :
    /\bHKD\b|港币|港幣|HK\$/i.test(text) ? 'HKD' :
    /\bSGD\b|新币|新幣|S\$/i.test(text) ? 'SGD' :
    /\bJPY\b|日元|日圓/i.test(text) ? 'JPY' :
    /\bEUR\b|欧元|歐元|€/i.test(text) ? 'EUR' : '';
  const period = /年[薪俸]|\/\s*年|每年|annual|\/\s*(?:yr|year)|per\s+(?:annum|year)|\/\s*y\b/i.test(text) ? 'year' :
    /月[薪俸]|\/\s*月|每月|monthly|\/\s*(?:mo|month)|per month|\/\s*m\b/i.test(text) ? 'month' : '';
  const match = text.match(/(\d[\d,]*(?:\.\d+)?)\s*([kKwW万萬千])?\s*(?:[-–—~～至到]\s*(?:NT\$|US\$|[$¥])?\s*(\d[\d,]*(?:\.\d+)?)\s*([kKwW万萬千])?)?/);
  if (!match) return { label: text };
  const number = (digits, unit) => Number(digits.replaceAll(',', '')) *
    (/^[k千]$/i.test(unit) ? 1000 : /^[w万萬]$/i.test(unit) ? 10000 : 1);
  const min = number(match[1], match[2] || match[4]);
  const max = match[3] ? number(match[3], match[4] || match[2]) : min;
  if (!Number.isFinite(min) || min <= 0 || max < min || max > 1000000000) return { label: text };
  return { label: text, currency, period, min, max, range: Boolean(match[3]) };
}

const fields = {
  name: '姓\\s*名|名\\s*字|full name|name',
  gender: '性\\s*[别別]|gender|sex', age: '年\\s*[龄齡]|age',
  phone: '手\\s*[机機](?:[号號](?:[码碼])?)?|联\\s*[系繫]\\s*电\\s*话|[电電]\\s*[话話](?:号码|號碼)?|mobile(?: number)?|phone(?: number)?|telephone',
  email: '[邮郵]\\s*箱|[电電]\\s*子\\s*[邮郵]\\s*件|电\\s*子\\s*邮\\s*箱|e-?mail(?: address)?',
  birthDate: '出\\s*生\\s*日\\s*期|出\\s*生\\s*年\\s*月(?:日)?|出生時間|出生时间|生\\s*日|date of birth|birth date|dob',
  residence: '现\\s*居\\s*住\\s*地|[现現]\\s*居(?:住地|城市|地址|地)?|[居現现]\\s*住\\s*地(?:址)?|居住城市|地\\s*址|目前居住地|所\\s*在\\s*地|current (?:city|location|residence|address)|residence|address',
  years: '工作年限|工作年[资資]|工作[经經][验驗]|[经經][验驗]年限|[总總]年[资資]|年[资資]|从业年限|從業年限|years of (?:work )?experience|total experience',
  degree: '最高[学學][历歷]|[学學]\\s*[历歷]|degree',
  school: '毕\\s*业\\s*院\\s*校|畢業(?:院校|學校)|学\\s*校|學\\s*校|school|university',
  major: '专\\s*业|專\\s*業|科\\s*系|major',
  title: '目[标標](?:岗位|[职職]位|[职職][务務]|[职職][称稱]|[职職]能|[职職][类類])|求职(?:岗位|职位|方向)|求職(?:職位|方向)|[应應][征徵](?:職稱|職務|职位|岗位)|(?:期望|希望)(?:岗位|职位|工作|職務|職稱|職類|職位|[职職]能)|意向(?:岗位|职位|[职職]能)|(?:desired|target|preferred) (?:position|role|title)|position sought',
  city: '目标城市|目標城市|求职城市|求職城市|工作城市|目标(?:地点|地點)|目標地點|期望(?:工作)?城市|意向城市|意向(?:地点|地點)|希望(?:工作)?城市|工作地点(?:意向)?|工作地點|(?:期望|意向|希望)(?:工作)?(?:地点|地點)|(?:desired|preferred) (?:city|location|work location)',
  region: '期望(?:地区|地區|區域|区域)|意向(?:地区|區域)|目标地区|(?:desired|target|preferred) region',
  salary: '(?:期望|希望|要求|目[标標])\\s*(?:月薪|年薪|薪[资資](?:[范範][围圍])?|薪酬|薪水|待遇)|意向薪资|薪资期望|expected (?:monthly |annual )?(?:sal(?:ary)|compensation)|salary expectation|desired salary',
  availability: '到[岗崗]时间|可到[岗崗]时间|入职时间偏好|availability|start availability',
  jobStatus: '求[职職]状态|job search status', industry: '希望行业|意向行业|期望行业|target industry',
  workMode: '工作方式|办公方式|work mode|work arrangement', employmentType: '用工类型|工作类型|工作性质|employment type',
  current: '当前岗位|目前職務|现任岗位|现任职位|最近职位|最近職位|current (?:role|title|position)',
};
const socialLabels = '微信(?:号|號)?|wechat|QQ(?:号|號)?|linkedin|[领領]英|github|gitee|码云|个人(?:主页|网站|博客)|個人(?:主頁|網站|部落格)|website|blog|portfolio|作品集|[作]品链接|社交[账帳]号|社交帐号|社交帳號|social (?:accounts?|profiles?)|telegram|whatsapp|微博|小红书';
const personalHeading = '个人信息|基本信息|个人资料|個人資料|基本资料|[联聯][系繫]方式|personal information|contact(?: information| details)?';
const headingGroups = {
  intent: '求[职職]意向|求[职職]条件|求[职職]目[标標]|[职職]业目[标標]|期望工作|希望[职職][务務]|job objective|career objective|job preferences|employment preferences|objective',
  skills: '技能(?:专长|專長)?|[专專][业業]技能|[职職][业業]技能|工作技能|个人技能|技[术術]技能|技[术術]栈|技術專長|技能特长|skills(?: summary)?|technical skills|core competencies|professional skills',
  capabilities: '[职職][责責]能力|核心能力|[专專][业業]能力|[职職][业業]能力|能力[优優][势勢]|综合能力|professional strengths|competencies',
  achievements: '(?:主要|[职職][业業]|工作)?(?:成果|[业業][绩績]|成就)|(?:key |career )?achievements|accomplishments',
  education: '教育(?:[经經][历歷]|背景|程度)|[学學][历歷](?:背景)?|education(?: background| history)?|academic background',
  work: '工作(?:[经經][历歷]|[经經][验驗]|履[历歷]|[资資][历歷])|[职職][业業][经經][历歷]|任[职職][经經][历歷]|[职職][务務][经經][历歷]|[从從][业業][经經][历歷]|[实實][习習][经經][历歷]|(?:work|professional|employment|relevant|internship) experience|(?:employment|work|career) history|internships|experience',
  projects: '[项項]目(?:[经經][历歷]|[经經][验驗])|[专專]案(?:[经經][历歷]|[经經][验驗])|[实實][践踐](?:[经經][历歷]|[经經][验驗])|(?:selected )?projects|project experience',
  summary: '个人简介|個人簡介|核心[优優][势勢]|个人[优優][势勢]|个人亮点|核心竞争力|自我[评評]价|[职職][业業]概述|[经經][历歷]概述|professional summary|career summary|summary|profile',
  other: personalHeading+'|(?:[资資]格|[专專][业業]|技能|职业)?[证證][书書]|简历|簡歷|[语語]言(?:能力|水平)?|[荣榮]誉(?:[奖獎][项項])?|[奖獎][项項]|获奖(?:经历|情况)?|培[训訓][经經][历歷]|社[团團][经經][历歷]|志[愿願]服[务務]|作品[集展]|公开作品|论文与专利|论文|专利|科研(?:经历|成果)|比赛经历|竞赛(?:经历|获奖)|certifications|licenses|languages|awards|publications|patents|research|references|training|volunteering|portfolio',
};
const prefix = String.raw`^(?:[#*■◆●【\[\s-]*)(?:\d{1,2}[.、)）]\s*|[一二三四五六七八九十]+[、.]\s*)?`;
const inlineLabels = [...Object.values(fields), ...Object.values(headingGroups), socialLabels];
const columnBreak = new RegExp(String.raw`(?:[|｜\t]+|[ ]{2,}|\s+[；;，,、]?|\s*[；;]\s*)(?=(?:` +
  inlineLabels.join('|') + String.raw`)[】\]]?\s*[:：])`, 'gi');
const sectionsPatterns = Object.entries(headingGroups).map(([name, patterns]) => [name,
  new RegExp(prefix + '(' + patterns + String.raw`)[】\]]?\s*(?:[:：]\s*(.*))?$`, 'i')]);

function labeled(lines, labels) {
  const re = new RegExp(prefix + '(' + labels + String.raw`)[】\]]?(?:\s*[:：]\s*|\s+|(?=\d))(.+)$`, 'i');
  const standalone = new RegExp(prefix + '(' + labels + ')[】\\]]?\\s*[:：]?\\s*$', 'i');
  for (const [index, line] of lines.entries()) {
    const match = line.match(re);
    if (match && !/^[:：\s]+$/.test(match[2])) return { label: match[1], value: match[2].trim() };
    const next = lines[index + 1];
    const heading = line.match(standalone);
    if (heading && next && !next.includes('：') && !next.includes(':')) return { label: heading[1], value: next.trim() };
  }
  return { label: '', value: '' };
}

function personalDetails(lines) {
  const labeledValue=key=>labeled(lines,fields[key]).value;
  const emailPattern=/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i;
  const phonePattern=/(?:\+\d{1,3}[ .-]*)?(?:\(\d{2,5}\)[ .-]*)?\d(?:[ .-]?\d){6,14}/;
  const account=new RegExp(prefix+'('+socialLabels+String.raw`)[】\]]?\s*(?:[:：]\s*(.*))?$`,'i');
  const socialAccounts=[];
  for (const [index,line] of lines.entries()) {
    const match=line.match(account);
    if (!match) continue;
    const next=lines[index+1] ?? '';
    const value=match[2] || (/^(?:https?:\/\/|@?[\w.-]+$)/i.test(next) ? next : '');
    if (value) socialAccounts.push(`${match[1]}：${value}`);
  }
  const badgeTokens=lines.flatMap(line=>line.split(/[|｜/／·\t]+/).map(part=>part.replace(/[|｜]+$/,'').trim()).filter(Boolean));
  const age=labeledValue('age').match(/^(\d{1,3})\s*(?:岁|歲|周岁|years?(?: old)?)?$/i)?.[1] ??
    badgeTokens.map(token=>token.match(/^(\d{2})\s*(?:岁|歲|周岁)$/)?.[1]).find(Boolean);
  const genderValue=labeledValue('gender') || badgeTokens.find(token=>/^(?:男|女)$/.test(token)) || '';
  const phone=labeledValue('phone').match(phonePattern)?.[0] ?? lines.find(line=>/^\+?[\d ()-]+$/.test(line) &&
    !/^\d{4}[-/.]\d{1,2}[-/.]\d{1,2}$/.test(line) && phonePattern.test(line)) ?? '';
  return {
    gender:clean(genderValue,30), personalAge:age && Number(age)<=130 ? age : '',
    phone:clean(phone,40), email:clean(([labeledValue('email'),...lines].find(line=>emailPattern.test(line)) ?? '').match(emailPattern)?.[0],200),
    socialAccounts:[...new Set(socialAccounts)].slice(0,30),
  };
}

function resumeStructure(text) {
  const lines = text.split(/\r?\n/).flatMap((line) => line.replace(/[\u00a0\u3000]/g, ' ').trim().split(columnBreak)).map((line) => line.trim()).filter(Boolean);
  const groups = Object.fromEntries(Object.keys(headingGroups).map((key) => [key, []]));
  const supplements = [];
  const startLines = [];
  let current = '', section;
  for (const line of lines) {
    if (current==='work' && workEvidenceHeading(line)) {
      groups.work.push(line);
      continue;
    }
    const heading = sectionsPatterns.map(([name, pattern]) => [name, line.match(pattern)]).find(([, match]) => match);
    if (heading) {
      const [name, match] = heading;
      const value = match[2]?.trim();
      if (name === 'achievements' && current === 'projects') {
        groups[current].push(line);
        continue;
      }
      if (name === 'work' && value && /^\d{1,2}(?:\.\d+)?\s*(?:年|years?)/i.test(value)) {
        startLines.push(line);
        continue;
      }
      current = name;
      if (name === 'other') {
        section = { title:match[1],lines:[] };
        supplements.push(section);
      }
      if (value) (name === 'other' ? section.lines : groups[current]).push(value);
    } else if (current!=='work' && current!=='projects' && current!=='education' && isEmploymentHeader(line)) {
      current='work';
      groups.work.push(line);
    } else if (current) {
      (current === 'other' ? section.lines : groups[current]).push(line);
    } else {
      startLines.push(line);
    }
  }
  return { lines, startLines, supplements, ...groups };
}

function duration(value) {
  const cn = value.match(/^(?:累计|累計|共计|共計|共)?\s*(\d{1,2}(?:\.\d+)?)\s*(?:\+|＋)?\s*(?:年(?:以上|半)?(?:\s*(\d{1,2})\s*(?:个|個)?月)?|years?\b(?:\s*(\d{1,2})\s*months?)?|$)/i);
  if (!cn) {
    const months = value.match(/^(\d{1,3})\s*(?:个|個)?(?:月|months?\b)/i);
    if (!months) return null;
    return Math.round(Number(months[1]) / 12 * 10) / 10;
  }
  const years = Number(cn[1]) + (value.includes('年半') ? .5 : Number(cn[2] || cn[3] || 0) / 12);
  return years <= 80 ? Math.round(years * 10) / 10 : null;
}

export function normalizeBirthDate(value) {
  const text = clean(value, 60).normalize('NFKC');
  const match = text.match(/(?:^|[^\d])((?:19|20)\d{2})(?:[年./\-\s]+\s*(\d{1,2})(?:[月./\-\s]+\s*(\d{1,2})(?:日|号)?)?月?)?(?!\d)/);
  if (!match) return '';
  const year = Number(match[1]);
  if (!match[2]) return String(year);
  const month = Number(match[2]), day = match[3] ? Number(match[3]) : null;
  if (month < 1 || month > 12 || (day !== null && (day < 1 || day > new Date(Date.UTC(year, month, 0)).getUTCDate()))) return '';
  return [year, String(month).padStart(2, '0'), day === null ? '' : String(day).padStart(2, '0')].filter(Boolean).join('-');
}

function joinWrappedBlock(lines) {
  const output = [];
  const blockStarter = /^(?:\d{1,2}[.、)）]|[一二三四五六七八九十]+[、.]|[（(]\d{1,2}[）)]|[•●▪◦*–—-]|(?:项目|專案)(?:名称|名稱|描述|简介|职责|成果|业绩|时间|角色)\s*[:：])/u;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    const prev = output.at(-1);
    if (prev && /[\p{Script=Han}]/u.test(prev) && prev.length >= 28 && !/[。；;！!？?.]$/u.test(prev) && !blockStarter.test(line)) {
      output[output.length - 1] = prev + line;
    } else {
      output.push(line);
    }
  }
  return output;
}

function sourceTerms(value) {
  const base = clean(value, 1000)
    .replace(/^\s*(?:[+-]?\d+[、.)）]\s*|[•●▪*–-]\s*)/, '')
    .replace(/^[^:：()（）]{1,12}[:：]\s*/, '')
    .replace(/^(?:[擅熟精掌运運具了]{1,2}(?:长|長|悉|练|練|通|握|用|备|備|解)?(?:使用|操作|掌握)?\s*)/, '')
    .replace(/[。；;！!]+$/g, '');
  const parens = [...base.matchAll(/[（(]([^()（）]{1,40})[)）]/g)].flatMap(([, inner]) => inner.split(/[,，、/／+＋|｜]+/));
  const stripped = base.replace(/\bCI\/CD\b/gi, 'CI_CD_TOKEN').replace(/[（(][^()（）]*[)）]/g, ' ');
  const rawParts = [...stripped.split(/[,，;；、/／+＋|｜\n]+/), ...parens];
  const extracted = rawParts.flatMap((raw) => {
    let item = raw.replaceAll('CI_CD_TOKEN', 'CI/CD').trim()
      .replace(/^(?:以及|并且|及|和|与|并|且)\s*/u, '')
      .replace(/^(?:熟练(?:使用|掌握)?|精通|熟悉|掌握|了解|擅长|具备|拥有|能够?独立(?:完成|搭建)?|独立搭建(?:基于)?|会写(?:简单的|基本的)?|能写(?:简单的)?)\s*/u, '')
      .replace(/\s*(?:等的|等)?(?:丰富的)?(?:工作经验|项目经验|开发经验|基本操作|编程思想|流水线|自动化框架|工具)$/u, '')
      .replace(/\s*的(?:\s*UI)?$/iu, '')
      .replace(/[。；;！!]+$/g, '')
      .trim();
    if (!item) return [];
    const ofMatch = item.match(/^(.{2,20}?)\s*的\s*(?:UI\s*)?(?:自动化框架|持续集成|流水线|基本操作)$/iu);
    if (ofMatch) item = ofMatch[1].trim();
    const buildMatch = item.match(/^([A-Za-z][\w.+#/-]{1,18})\s+搭建/u);
    if (buildMatch) item = buildMatch[1].trim();
    if (!item || item.length > 22) return [];
    if (/[（(][^）)]*$|^[^（(]*[）)]/.test(item)) return [];
    if (/(?:^对|^与|^同时|进行|协作|能力$|支持招投标|等行业|负责|主导|参与|协助|推进|实现|解决|通过|针对|打通|输出|完成|增删改查|面向对象|能力强|高强度|加班|网感好|项目定制|自研)/u.test(item)) return [];
    return [item];
  });
  return terms(extracted);
}

const nonNameToken = /^(?:个人简历|求职简历|简历|基本信息|个人信息|个人资料|联系方式|求职意向|工作经历|工作经验|教育经历|教育背景|专业技能|职业技能|项目经历|项目经验|核心优势|自我评价|个人优势|男|女|本科|学士|硕士|博士|大专|专科|高中|职高)$/iu;
const titleHintPattern = /[师師]|经理|經理|主管|专员|專員|助理|总监|總監|运营|營運|开发|開發|设计|設計|剪辑|策划|编导|摄影|文案|顾问|銷售|销售|客服|会计|人事|行政|analyst|manager|engineer|designer|developer|editor/i;

function inferPersonName(startLines, contactLines) {
  for (const line of startLines.slice(0, 4)) {
    const header = line.match(/^([\p{Script=Han}]{2,4})\s*[-–—|｜·]\s*(.{2,32})$/u);
    if (header && !nonNameToken.test(header[1]) && titleHintPattern.test(header[2])) return header[1];
  }
  for (const line of [...contactLines, ...startLines.slice(0, 4)]) {
    const parts = line.split(/[|｜\t]+/).map((part) => part.trim()).filter(Boolean);
    if (parts.length >= 2 && /^[\p{Script=Han}]{2,4}$/u.test(parts[0]) && !nonNameToken.test(parts[0]) &&
        parts.slice(1).some((part) => /^(?:\d{2}\s*[岁歲]|男|女|(?:全日制|统招)?(?:博士|硕士|本科|学士|大专|专科)(?:学历)?)$/u.test(part))) {
      return parts[0];
    }
  }
  return '';
}

export function roleTerms(value) {
  const parts = (Array.isArray(value) ? value : [value]).flatMap((item) => String(item ?? '').split(/[,，、;；/／\n]+/));
  return terms(parts.map((item) => clean(item).split(/\t+| {2,}/).at(-1)
    .replace(/^.*?(?:事业部|事业群|研发部|技术部|销售部|市场部|产品部)\s+/, '').trim())
    .filter((item) => item && !/(?:有限公司|股份公司|[（(]\s*\d+\s*人|(?:公司|集团|集團|办事处|辦事處)\s*(?:$|[（(]))/.test(item)));
}

export function parseResumeProfile(text, recognized, now) {
  const resume = resumeStructure(text);
  const get = (key, lines = resume.lines) => labeled(lines, fields[key]).value;
  const contactSection=new RegExp('^(?:'+personalHeading+'|简历|簡歷)$','i');
  const contactLines = resume.supplements.filter((section) => contactSection.test(section.title)).flatMap((section) => section.lines);
  const personal=[...resume.startLines,...resume.summary,...resume.supplements.flatMap(section=>{
    if (contactSection.test(section.title)) return section.lines;
    return /^(?:作品集|portfolio)$/i.test(section.title) ? [section.title,...section.lines] : [];
  })];
  const workHistory = resume.work.length ? parseWorkHistory(resume.work) :
    parseWorkHistory(resume.startLines).filter((entry) => entry.period && (entry.title || entry.company));
  const explicitDuration = get('years');
  const summaryDuration = [...resume.startLines, ...resume.summary].join(' ').match(
    /(?:累计|累計|共计|共計|拥有|擁有|具备|具備|over|with)?\s*(\d{1,2}(?:\.\d+)?\s*[+＋]?\s*(?:年(?:以上|半)?(?:\s*\d+\s*[个個]?月)?(?=\s*(?:工作|从业|從業)?[经經][验驗])|years?(?=\s+(?:of\s+)?(?:work\s+)?experience\b)))/i,
  )?.[1];
  const declared = duration(explicitDuration || summaryDuration || '');
  const years = declared ?? workYears(workHistory, now);
  const intentTokens = resume.intent.flatMap((line) => line.split(/\s*[|｜]\s*/).map((part) => part.trim()).filter(Boolean));
  const intentHeadline = resume.lines.find((line) => /^(?:求[职職]意向|求[职職]目[标標])\s*[:：]/.test(line))?.split(/[:：]/).slice(1).join('：').trim() || '';
  const headlineTitle = intentHeadline && intentHeadline.length <= 65 && !/[:：；;。]/.test(intentHeadline) ? intentHeadline.split(/[|｜]/)[0].trim() :
    intentTokens.find((line) => /^[^:：；;。]{2,60}$/.test(line) && titleHintPattern.test(line)) || '';
  const target = get('title') || labeled(intentTokens, '岗位|職務|职位|職位|職稱|role|position|job title').value || headlineTitle;
  const recentRoles = workHistory.filter((entry) => roleTerms(entry.title).length);
  const currentRole = roleTerms(get('current')).join('、') || roleTerms(recentRoles.find((entry) => /至今|迄今|现在|現在|目前|(?:present|current|now)$/i.test(entry.period))?.title || recentRoles[0]?.title).join('、');
  const explicitCities = labeled(intentTokens, fields.city + '|城市|地点|地點|city|location').value || get('city', [...resume.startLines,...resume.lines.filter(line => !/^工作地[点點]\s*[:：]/.test(line))]);
  const inferredCities = intentTokens.flatMap(line => line.split(/[、，,；;／/]/)).map(value => value.trim())
    .filter(value => cityChoices.includes(cityName(value)) || cityChoices.some(city => value.startsWith(city)));
  const { cities,districts } = targetLocation(explicitCities || inferredCities, true);
  const regions = get('region') || labeled(intentTokens, '地区|地區|區域|region').value;
  const salary = labeled(resume.lines, fields.salary);
  const expected = salary.value ? salary : labeled(intentTokens, fields.salary + '|薪资|薪資|待遇|薪酬|月薪|年薪|salary|compensation');
  const parsedPay = salaryFromText(expected.label + ' ' + expected.value);
  const onlyMaximum = /上限|最高|不高于|不超[过過]|以下|up to|maximum/i.test(expected.value);
  const intentDetails = [...resume.intent];
  for (const key of ['availability','jobStatus','industry','workMode','employmentType']) {
    const labels=fields[key];
    if (labeled(intentDetails,labels).value) continue;
    const { label,value }=labeled(personal,labels);
    if (value) intentDetails.push(`${label}：${value}`);
  }
  const personalDegreeBadges = [...resume.startLines, ...contactLines]
    .flatMap((line) => line.split(/[|｜/／·\t]+/).map((part) => part.trim()))
    .filter((token) => /^(?:全日制|统招)?(?:博士(?:研究生)?|硕士(?:研究生)?|本科|学士|大专|专科|高中|职高)(?:学历|学位)?$/u.test(token));
  const education = degreeHits([get('degree'), ...personalDegreeBadges, ...resume.education, ...resume.startLines.filter((line) => /(?:大学|大學|学院|學院|university|college)/i.test(line))].join('\n')).at(-1) ?? '';
  const educationBody = joinWrappedBlock(resume.education).join('\n');
  const educationDetails = [...new Set([get('school'), get('major')].filter(value => value && !educationBody.includes(value)))].concat(joinWrappedBlock(resume.education)).join('\n');
  const personName = clean(get('name') || inferPersonName(resume.startLines, contactLines), 80);
  const filteredSupplements = resume.supplements.filter((section) => section.lines.length && !contactSection.test(section.title));
  return {
    personName, birthDate: normalizeBirthDate(get('birthDate')),
    residence: clean(get('residence', resume.startLines) || get('residence'), 200),
    ...personalDetails(personal),
    currentRole: clean(currentRole, 150), education, educationDetails: clean(educationDetails, 12000),
    years, yearsSource: declared != null ? 'stated' : years != null ? 'estimated' : '',
    workHistory, skills: terms([...resume.skills.flatMap(sourceTerms), ...recognized], 160), skillLines:resume.skills,
    capabilities:resume.capabilities, resumeAchievements:resume.achievements, resumeIntent:intentDetails,
    resumeSections:filteredSupplements,
    careerSummary: clean(joinWrappedBlock(resume.summary).join('\n'), 12000),
    projectExperience: clean(joinWrappedBlock(resume.projects).join('\n'), 24000),
    titles: roleTerms(target || currentRole), titleFromCurrent: !target && Boolean(currentRole),
    cities, districts, regions: /^(不限|均可|any)$/i.test(regions) ? [] : terms(regions),
    minSalary: onlyMaximum ? 0 : parsedPay.min ?? 0, maxSalary: parsedPay.range || onlyMaximum ? parsedPay.max ?? 0 : 0,
    currency: parsedPay.currency || '', period: parsedPay.period || '', salaryText: expected.value,
  };
}
