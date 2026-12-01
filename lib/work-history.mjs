import { clean } from './text.mjs';

const englishMonth = 'Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?';
const date = String.raw`(?:\d{4}(?:\s*[./-]\s*\d{1,2}(?:[./-]\d{1,2}(?!\d))?|\s*年(?:\s*\d{1,2}\s*月(?:\d{1,2}\s*[日号])?)?)?|(?:` +
  englishMonth + String.raw`)\.?\s+\d{4})`;
const periodPattern = new RegExp('(' + date + ')\\s*(?:[-–—－]{1,2}|[~～至到]|to)\\s*(' + date + '|至今|迄今|今|现在|現在|目前|present|current|now)', 'i');

export function workYears(entries, now = new Date()) {
  const months = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
  const current = now.getUTCFullYear() * 12 + now.getUTCMonth();
  function monthIndex(value) {
    const year = Number(value.match(/\b(?:19|20)\d{2}\b/)?.[0]);
    const numeric = value.match(/^\d{4}\s*[./年-]\s*(\d{1,2})/);
    const english = months.indexOf(value.slice(0, 3).toLowerCase());
    const month = numeric ? Number(numeric[1]) - 1 : english < 0 ? 0 : english;
    return year && month >= 0 && month < 12 ? year * 12 + month : null;
  }
  const ranges = [];
  for (const { period } of entries) {
    const parsed = period?.normalize('NFKC').match(periodPattern);
    if (!parsed) continue;
    const start = monthIndex(parsed[1]);
    const end = monthIndex(parsed[2]) ?? (!/\d/.test(parsed[2]) ? current : null);
    if (start != null && end != null && start <= end && start <= current) {
      ranges.push([start, Math.min(end, current) + 1]);
    }
  }
  if (!ranges.length) return null;
  ranges.sort((a, b) => a[0] - b[0]);
  let total = 0, through = 0;
  for (const [start, end] of ranges) {
    total += Math.max(0, end - Math.max(start, through));
    through = Math.max(through, end);
  }
  const years = Math.round(total / 12 * 10) / 10;
  return years <= 80 ? years : null;
}
const employerPattern = /(?:公司|有限|集[团團]|事务所|事務所|研究院|银行|銀行|机构|機構|工作室|学校|學校|\b(?:Inc\.?|Ltd\.?|LLC|Corp\.?|GmbH|Limited|Group|University))(?:\s*[(（][^()（）]{1,120}[)）])*\s*$/iu;
const rolePattern = /(?:(?:工程[师師]|分析[师師]|設計師|设计师|[经經]理|[总總]监|[总總]監|主管|专员|專員|[顾顧][问問]|助理|[开发開發]{2}|实习生|實習生|研究[员員]|剪辑[师師]?|运营|營運|策划|编辑|编导|摄影)(?:\s*[(（][^()（）]{1,30}[)）])?)$|\b(?:engineer|developer|manager|analyst|designer|director|lead|assistant|specialist|consultant|intern|researcher)\b/i;
const departmentName = /(?:部|中心|事业群|事業群|团队|團隊|组|組)$/;
const dutyHeading = /^(工作[内內]容|(?:工作|主要|[岗崗]位|[职職][务務])?[职職][责責](?:能力|描述)?|责任描述|主要任[务務]|(?:工作|任职|项目|主要|个人)?(?:[业業][绩績]|成果|成就|[贡貢][献獻]|亮点)|(?:key )?responsibilities|duties|(?:key )?achievements|accomplishments|results)(?:\s*[:：]\s*|$)/i;
const resultHeading = /[业業][绩績]|成果|[成贡貢][就献獻]|亮点|achievements|accomplishments|results/i;
const numberedBullet = /^(?:\d{1,3}[.、)）](?!\d)|[（(]\d{1,3}[）)])\s*/;
const bullet = /^(?:[•●▪◦*–—-]\s*|\d{1,3}[.、)）](?!\d)\s*|[（(]\d{1,3}[）)]\s*)/;
const roleMetadata = /^(?<label>公司(?:名称|名稱)?|[单單]位|[雇僱]主|company|employer|[岗崗]位|[职職]位|[职職][务務]|role|title|position|工作[时時][间間]|[时時][间間]|任[职職][时時][间間]|任期|dates?|period|(?:所属|所屬)?行[业業]|industry|部门|部門|团队|團隊|department|team)\s*[:：]\s*(?<body>.*)$/i;
const narrative = /^(?:主要从事|主要從事|主要|负[责責]|負責|参与|參與|主[导導]|搭建|协助|協助|对接|對接|管理了|制作|製作|built\b|led\b|managed\b|worked\b|responsible\b|designed\b|developed\b|implemented\b)/i;
const metadataKeys = ['title','company','period','department','industry'];
const empty = () => ({ title: '', company: '', period: '', duties: [] });

export function workEvidenceHeading(line) {
  const content = line.trim().replace(bullet,'');
  const heading = content.match(dutyHeading);
  return heading && {key:resultHeading.test(heading[1])?'achievements':'duties',text:content.slice(heading[0].length).trim()};
}

function labeledMetadata(value) {
  const match = value.match(roleMetadata);
  if (!match) return null;
  const {label,body} = match.groups;
  const key = /公司|[单單]位|[雇僱]主|company|employer/i.test(label) ? 'company' :
    /[时時][间間]|任期|date|period/i.test(label) ? 'period' :
    /[业業]|industry/i.test(label) ? 'industry' :
    /部[门門]|[团團]队|隊|department|team/i.test(label) ? 'department' : 'title';
  return {key,body:body.trim()};
}

function contentMetadata(value) {
  const explicit = labeledMetadata(value);
  if (explicit && !/[|｜\t]/.test(explicit.body)) return {[explicit.key]:explicit.body};
  if (value.length > 115 || narrative.test(value) || /[。；;\n]/.test(value)) return null;
  if (employerPattern.test(value)) return {company:value};
  const team = value.match(/^(.{1,26}?)\s+(.+)$/);
  if (team && departmentName.test(team[1]) && rolePattern.test(team[2])) return {department:team[1],title:team[2]};
  return rolePattern.test(value) ? {title:value} : null;
}

function metadata(value) {
  const explicit = labeledMetadata(value);
  if (narrative.test(value) && !explicit) return null;
  const span = value.match(periodPattern);
  const atStart = span?.index === 0;
  if (explicit && !/[|｜\t]/.test(explicit.body)) {
    return {[explicit.key]:explicit.body};
  }
  const singleYear = !span ? value.match(/^((?:19|20)\d{2}\s*年(?:\s*\d{1,2}\s*月)?)\s+(.+)$/u) : null;
  if (atStart || singleYear) {
    const leadPeriod = atStart ? span[0] : singleYear[1];
    const rest = (atStart ? value.slice(span[0].length) : singleYear[2]).replace(/^[\s,，:：·–—|｜-]+/g, '').trim();
    const splitDuty = rest.match(/^([^,，。；;|｜\t]{2,50}?)[,，]\s*((?:主要|负[责責]|負責|参与|參與|主[导導]|独立|协助|完成).+)$/u);
    const head = (splitDuty ? splitDuty[1] : rest).trim();
    const empRole = head.match(/^(\S+)\s+(\S+)$/u);
    if (empRole && employerPattern.test(empRole[1]) && rolePattern.test(empRole[2])) {
      return {
        period: leadPeriod,
        company: empRole[1],
        title: empRole[2],
        ...(splitDuty ? { duties: [splitDuty[2].trim()] } : {}),
      };
    }
  }
  const text = (span ? value.replace(span[0],'') : value).replace(/^[\s,，:：·–—|｜-]+|[\s,，:：·–—|｜-]+$/g,'');
  const columns = text.split(/\s*[|｜\t]\s*|\s+(?:[·–—-]|@)\s+|[ \u00a0\u3000]{2,}/).filter(Boolean);
  const parts = columns.map(contentMetadata);
  const section = span ? {period:span[0]} : {};
  if (columns.length>1 && parts.some(Boolean)) {
    for (const part of parts.filter(Boolean)) {
      for (const [key,field] of Object.entries(part)) if (field) section[key]=field;
    }
    const remaining=columns.filter((_,index)=>!parts[index]);
    if (remaining.length===1 && section.title && !section.company && !section.department && !narrative.test(remaining[0])) {
      const orgDept = remaining[0].match(/^(.+?(?:公司|集团|集團|银行|銀行|证券|基金|医院|醫院|大学|大學|学院|學院|研究院|事务所|机构|機構))(.+(?:部|中心|事业群|事業群|团队|團隊|组|組))$/u);
      if (orgDept) {
        section.company = orgDept[1];
        section.department = orgDept[2];
      } else {
        const department=departmentName.test(remaining[0]) || !/[|｜\t]/.test(text);
        section[department?'department':'company']=remaining[0];
      }
    } else if (remaining.length===1 && section.company && !section.title && !narrative.test(remaining[0])) {
      section.title=remaining[0];
    } else if (remaining.length) section.duties=remaining;
    return section;
  }
  if (parts[0]) return {...section,...parts[0]};
  if (!span) return null;
  if (!text) return section;
  return atStart ? {...section,duties:[text]} : null;
}

export function isEmploymentHeader(line) {
  const info = metadata(line.trim().replace(bullet,''));
  return Boolean(info?.period && info.company);
}

function evidenceLines(value) {
  return value.split(/(?<=[；;])\s*(?=(?:\d{1,3}[.、)）](?!\d)|[（(]\d{1,3}[）)]))|\s+[•●▪]\s*/)
    .map(line=>line.trim().replace(bullet,'')).filter(Boolean);
}

export function parseWorkHistory(lines) {
  const entries = [];
  let entry = empty();
  let dutySection = false, workField = 'duties', waitingKey;
  const hasEvidence = () => entry.duties.length || entry.achievements?.length;
  function finish() {
    if (metadataKeys.some(key=>entry[key]) || hasEvidence()) entries.push(entry);
    entry = empty();
    dutySection = false;
    workField = 'duties';
    waitingKey = undefined;
  }
  function addEvidence(text, canJoin = false) {
    const items=evidenceLines(text);
    if (!items.length) return;
    const list = (entry[workField] ??= []);
    const prev = list.at(-1);
    if (canJoin && items.length === 1 && prev && /[\p{Script=Han}]/u.test(prev) && prev.length >= 28 && !/[。；;！!？?.]$/u.test(prev)) {
      list[list.length - 1] = prev + items[0];
      return;
    }
    list.push(...items);
  }
  const contentLines = lines.map((line) => line.trim()).filter(Boolean);
  for (const [index, line] of contentLines.entries()) {
    const heading = workEvidenceHeading(line);
    if (heading) {
      dutySection = true;
      workField = heading.key;
      waitingKey = undefined;
      addEvidence(heading.text);
      continue;
    }
    const content = line.replace(bullet, '');
    const numbered = numberedBullet.test(line);
    const dotted = content !== line && !numbered;
    if (!numbered && !dotted && !hasEvidence() && !dutySection && entry.company.endsWith('有限') &&
        /^公司(?:\s*[(（][^()（）]{1,40}[)）])?$/u.test(content)) {
      entry.company += content;
      continue;
    }
    const explicit = labeledMetadata(content);
    let info = dotted ? null : metadata(content);
    if (waitingKey && !explicit && !info?.period && !info?.company) {
      entry[waitingKey] = content;
      waitingKey = undefined;
      continue;
    }
    waitingKey = undefined;
    const nextContent=(contentLines[index+1] ?? '').replace(bullet,'');
    const next=info && (info.title || info.company) && !info.period && !workEvidenceHeading(nextContent) ? metadata(nextContent) : null;
    const followedByHeader = next?.period || info?.title && next?.company || info?.company && next?.title;
    if ((dutySection || hasEvidence()) && numbered && !explicit && !(info?.period && info.company) && !followedByHeader) info=null;
    if ((dutySection || hasEvidence()) && info?.title && !info.period && !info.company && !explicit && !followedByHeader) info=null;
    if (info && !hasEvidence() && !info.period && info.company && entry.company && !entry.department &&
        (entry.company.includes(info.company) || info.company.length <= 4 && !employerPattern.test(info.company))) {
      info = { ...info, department: info.company, company: '' };
    }
    if (info) {
      const conflict = ['title', 'company', 'period'].some((key) => info[key] && entry[key] && info[key] !== entry[key]);
      if (conflict || hasEvidence() && (info.period || info.company || followedByHeader)) finish();
      if (explicit && !explicit.body) waitingKey=explicit.key;
      for (const key of metadataKeys) if (info[key]) entry[key] = info[key];
      if (info.duties) entry.duties.push(...info.duties.flatMap(evidenceLines));
    } else addEvidence(content, !numbered && !dotted);
  }
  finish();
  return entries;
}

export function normalizeWorkHistory(value, legacy) {
  if (!Array.isArray(value)) return legacy ? parseWorkHistory(legacy.split(/\r?\n/)) : [];
  return value.filter((item) => item && typeof item === 'object').map((item) => ({
    title: clean(item.title, 1000),
    company: clean(item.company, 1000),
    period: clean(item.period, 1000),
    ...(clean(item.department, 1000) && {department:clean(item.department,1000)}),
    ...(clean(item.industry, 1000) && {industry:clean(item.industry,1000)}),
    duties: Array.isArray(item.duties) ? item.duties.map((duty) => clean(duty, 100000)).filter(Boolean) : [],
    ...(Array.isArray(item.achievements) && item.achievements.length ? {achievements:item.achievements.map(value => clean(value,100000)).filter(Boolean)} : {}),
  })).filter((item) => metadataKeys.some(key=>item[key]) || item.duties.length || item.achievements?.length);
}
