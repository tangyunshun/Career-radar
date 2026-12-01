import { clean, fold, includesTerm, salaryLabel, terms, urlKey } from './text.mjs';
import { degreeLevel, degrees, jobDegree, normalizeBirthDate, parseResumeProfile, roleTerms, salaryFromText } from './profile-fields.mjs';
import { normalizeWorkHistory } from './work-history.mjs';
import { cityName, districtCatalog, targetLocation } from '../public/location-data.js';
import { portals } from './sources.mjs';

export const statuses = {
  inbox: '待查看', opened: '已打开入口', saved: '已收藏', contacted: '已联系', applied: '已投递',
  interview: '面试中', done: '已结束', hidden: '已隐藏',
};
export const jobTypes = { fulltime: '全职', parttime: '兼职', intern: '实习', contract: '合同制', temporary: '临时' };
export const workModes = { remote: '远程', hybrid: '混合办公', onsite: '到岗办公' };
const cityNames = [
  ['台北', '臺北', 'Taipei'], ['新北', 'New Taipei'], ['上海', 'Shanghai'],
  ['北京', 'Beijing'], ['深圳', 'Shenzhen'], ['广州', '廣州', 'Guangzhou'],
  ['杭州', 'Hangzhou'], ['成都', 'Chengdu'], ['香港', 'Hong Kong'],
  ['台湾', '台灣', '臺灣', 'Taiwan'], ['新加坡', 'Singapore'], ['东京', '東京', 'Tokyo'],
  ['苏州', '蘇州', 'Suzhou'], ['南京', 'Nanjing'], ['武汉', '武漢', 'Wuhan'],
  ['西安', "Xi'an", 'Xi’an', 'Xian'], ['重庆', '重慶', 'Chongqing'],
];
const recognizedSkills = terms('Java,JavaScript,TypeScript,Python,C++,C#,Golang,Go,Rust,PHP,Swift,Kotlin,SQL,MySQL,PostgreSQL,SQLite,MongoDB,Redis,React,Vue,Vue3,Angular,Node.js,Spring Boot,SpringBoot,MyBatis,Django,FastAPI,Docker,Kubernetes,AWS,Azure,GCP,Linux,Git,Jenkins,CI/CD,Pytest,Selenium,Postman,JMeter,Terraform,Power BI,Tableau,Excel,Figma,Axure,墨刀,Visio,XMind,PRD,原型设计,蓝湖,MasterGo,禅道,剪映,Premiere,AutoCAD,SAP,财务分析,数据分析,数据建模,数据中台,数据可视化,数字孪生,智慧政务,解决方案,售前支持,B端产品,产品设计,产品规划,产品运营,用户研究,项目管理,供应链,量化分析,用户增长,机器学习,深度学习,数据仓库,测试自动化,接口自动化,性能测试,网络安全,内容运营,新媒体运营,短视频剪辑,客户成功,跨境电商,市场营销,商业分析,资料分析,資料分析,數據分析,专案管理,專案管理,業務開發,业务开发,风险管理,風險管理,合规,法务,稽核,精益生产,品质管理,品質管理,采购管理,採購管理,人力资源,人力資源,财务建模,財務建模,内控,招投标,商務談判,商业谈判,需求分析,流程优化,流程優化,品牌策划,品牌策劃,客户关系,客戶關係,渠道管理,用户运营,會員經營,广告投放,廣告投放,SEO,SEM,GA4,Google Analytics,Salesforce,HubSpot,Notion,Jira,Sales Operations,CRM,ERP,OKR,Agile,Scrum,大模型,RAG,LLM,Prompt Engineering,PyTorch,TensorFlow,Hadoop,Spark,Flink,Kafka,Elasticsearch,Snowflake,BigQuery,Airflow,dbt,Looker,SPSS,SAS,MATLAB,RPA,VBA,ETL,SolidWorks,Adobe Illustrator,Photoshop', 260);

export function resumeFields(text, now) {
  const skills = recognizedSkills.filter((skill) => includesTerm(text, skill));
  const experience = [...new Set((text.match(/(?:\d{1,2}\s*\+?\s*年(?:以上)?(?:相关|工作|开发|行业)?[经經][验驗]|\d{1,2}\s*\+?\s*years?(?:\s+of)?\s+experience)/gi) ?? []))].slice(0, 12);
  const fields = parseResumeProfile(text, skills, now);
  return { ...fields, experience };
}

export function normalizeProfile(body) {
  const amount = (value) => Number(value) > 0 && Number(value) <= 1000000000 ? Number(value) : 0;
  const minSalary = amount(body.minSalary), maxSalary = amount(body.maxSalary);
  if (minSalary && maxSalary && maxSalary < minSalary) throw new Error('期望薪资上限应大于或等于下限。');
  const allowedCurrency = ['CNY', 'TWD', 'USD', 'HKD', 'SGD', 'JPY', 'EUR'];
  const years = body.years === '' || body.years == null ? null : Number(body.years);
  const preparedLocation=targetLocation(body.cities);
  const cities = terms(preparedLocation.cities);
  const districts = [];
  for (const item of [...preparedLocation.districts,...(Array.isArray(body.districts)?body.districts:[])].slice(0,100)) {
    const city = cityName(item?.city), district = clean(item?.district, 80);
    if (district && cities.some((value) => cityName(value) === city) &&
        !districts.some((value) => value.city === city && value.district === district)) districts.push({ city, district });
  }
  return {
    name: clean(body.name, 50) || '我的求职方向', personName: clean(body.personName, 80), currentRole: clean(body.currentRole, 150),
    gender:clean(body.gender,30), personalAge:clean(body.personalAge,8), phone:clean(body.phone,40), email:clean(body.email,200),
    socialAccounts:resumeLines(body.socialAccounts).slice(0,30).map(line=>line.slice(0,500)),
    matchBasis: body.matchBasis === 'manual' ? 'manual' : 'resume',
    birthDate: normalizeBirthDate(body.birthDate), residence: clean(body.residence, 200),
    careerSummary: clean(body.careerSummary, 12000), projectExperience: clean(body.projectExperience, 24000),
    resumeSource: clean(body.resumeSource, 100000),
    skillLines: resumeLines(body.skillLines), capabilities: resumeLines(body.capabilities), resumeAchievements:resumeLines(body.resumeAchievements),
    resumeIntent: resumeLines(body.resumeIntent),
    resumeSections: Array.isArray(body.resumeSections) ? body.resumeSections.slice(0,60).map(section => ({
      title:clean(section?.title,100),lines:resumeLines(section?.lines),
    })).filter(section => section.title && section.lines.length) : [],
    resumeIds: Array.isArray(body.resumeIds) ? [...new Set(body.resumeIds.map(id => clean(id,80)).filter(Boolean))].slice(0,5) : [],
    yearsSource: ['stated', 'estimated', 'edited'].includes(body.yearsSource) && Number.isFinite(years) ? body.yearsSource : '',
    education: Object.hasOwn(degrees, body.education) ? body.education : '',
    educationDetails: clean(body.educationDetails, 12000),
    workHistory: normalizeWorkHistory(body.workHistory, clean(body.experienceDetails, 100000)),
    years: Number.isFinite(years) && years >= 0 && years <= 80 ? years : null,
    titles: roleTerms(body.titles), cities, districts, regions: terms(body.regions), skills: terms(body.skills, 160),
    excluded: terms(body.excluded), blockedTerms: terms(body.blockedTerms),
    remote: ['any', 'allow', 'only', 'no'].includes(body.remote) ? body.remote : 'any',
    type: Object.hasOwn(jobTypes, body.type) ? body.type : '',
    minSalary, maxSalary, currency: allowedCurrency.includes(body.currency) ? body.currency : 'CNY',
    period: body.period === 'year' ? 'year' : 'month',
    maxDegree: Object.hasOwn(degrees, body.maxDegree) ? body.maxDegree : '',
    minMatch: Math.max(0, Math.min(100, Number.parseInt(body.minMatch ?? 55, 10) || 0)),
    showUncertain: body.showUncertain !== false,
  };
}

function resumeLines(value) {
  return Array.isArray(value) ? value.slice(0,400).map(line => clean(line,10000)).filter(Boolean) : [];
}

function sameCity(place, city) {
  const cityKey = fold(city).replace(/市$| city$/i, '');
  const aliases = cityNames.find((list) => list.some((name) => fold(name) === cityKey));
  const value = fold(place).replace(/new taipei/g, '新北').replace(/台北市|臺北市/g, '台北').replace(/新北市/g, '新北');
  return (aliases || [cityKey]).some((name) => includesTerm(value, name));
}

const titleAliases = [
  ['数据分析', '數據分析', '資料分析', 'data analyst', 'data analytics'],
  ['数据工程', '數據工程', '資料工程', 'data engineer'],
  ['后端开发', '後端開發', '后端工程师', '後端工程師', 'backend engineer', 'back-end engineer', 'backend developer', 'back-end developer'],
  ['前端开发', '前端開發', '前端工程师', '前端工程師', 'frontend engineer', 'front-end engineer', 'frontend developer', 'front-end developer'],
  ['产品经理', '產品經理', '產品管理師', 'product manager'],
  ['项目经理', '專案經理', '项目管理', '專案管理', 'project manager', 'project management'],
  ['方案经理', '解决方案', '解決方案', '售前', '售前技术支持', 'solutions architect', 'solutions engineer', 'pre-sales', 'presales'],
  ['客户经理', '客戶經理', 'account manager', 'key account manager', '客户关系'],
  ['软件工程师', '軟體工程師', '軟件工程師', 'software engineer', 'software developer'],
  ['客户成功', '客戶成功', 'customer success'],
  ['IT 经理', 'IT 經理', 'IT主管', '資訊主管', 'IT Manager'],
];

const regions = [
  { names: ['台湾', '臺灣', '台灣', 'Taiwan'], places: ['台北', '新北', '桃园', '桃園', '台中', '臺中', '高雄', '台南', '臺南', '新竹', 'Taoyuan', 'Taichung', 'Kaohsiung', 'Tainan', 'Hsinchu'] },
  { names: ['中国大陆', '中国内地', '中国', '中國大陸', 'Mainland China', 'China'], places: ['上海', '北京', '深圳', '广州', '杭州', '成都', '苏州', '南京', '武汉', '西安', '重庆'] },
  { names: ['大湾区', '大灣區', 'Greater Bay Area'], places: ['深圳', '广州', '香港', '澳门', '澳門', '珠海', '佛山', '东莞', '東莞', 'Dongguan', 'Zhuhai', 'Foshan'] },
];

function sameRegion(location, region) {
  const aliases = regions.find((item) => item.names.some((name) => fold(name) === fold(region)));
  if (!aliases) return sameCity(location, region);
  if (aliases.places.some((place) => sameCity(location, place))) return true;
  if (aliases.names.includes('China') && /hong kong|hongkong|香港|taiwan|[台臺]灣|台湾|maca[uo]|澳[門门]/i.test(location)) return false;
  return aliases.names.some((name) => sameCity(location, name));
}

const domesticSources = new Set(portals.map((portal) => portal.id));

function advertisedSalary(job) {
  if (job.salary?.currency && job.salary.period && Number.isFinite(job.salary.max)) return job.salary;
  const inline = salaryFromText(salaryLabel(job.salary?.label));
  if (inline.currency && inline.period && inline.max) return inline;
  if ((job.acquisition || domesticSources.has(job.sourceId)) && inline.max) {
    const range = /^\s*\d[\d.]*(?:\s*k?\s*[-–—至~]\s*\d[\d.]*)?\s*k(?:\s*[·×]\s*\d+薪)?\s*$/i.test(inline.label);
    const period = inline.period || (range ? 'month' : '');
    if (period && !/\$|港币|新台币|澳币|欧元|英镑/.test(inline.label || '')) return { ...inline, currency: inline.currency || 'CNY', period };
  }
  for (const line of (job.description ?? '').split('\n')) {
    if (!/^(?:[•\-*\s]*)(?:base salary|salary(?: range)?|compensation range|年薪|月薪|薪资范围|薪資範圍|薪酬范围)\s*[:：]/i.test(line)) continue;
    const parsed = salaryFromText(line);
    if (parsed.currency && parsed.period && parsed.max) return parsed;
  }
  return null;
}

export function displaySalary(job) {
  const raw=salaryLabel(job.salary?.label);
  const value=advertisedSalary(job);
  if(!value || value.currency!=='CNY' || !['month','year'].includes(value.period))return raw;
  const upper=value.max.toLocaleString('zh-CN');
  const amount=value.min==null?'最高 '+upper:value.min===value.max?upper:value.min.toLocaleString('zh-CN')+'–'+upper;
  const months=raw.match(/\d{1,2}\s*薪\s*$/u)?.[0];
  return amount+' 元/'+(value.period==='month'?'月':'年')+(months?' · '+months:'');
}

export function jobRequirements(job,profile,now=new Date()) {
  const desc=(job.description||'').normalize('NFKC');
  const listed=(job.experience||'').normalize('NFKC');
  const years=listed.match(/^(\d{1,2})\s*(?:[-–—至~]\s*\d{1,2})?\s*年/u) ??
    desc.match(/(?<!\d)(\d{1,2})\s*(?:[-–—至~]\s*\d{1,2}|\+)?\s*(?:年(?:及|以)?(?:上)?(?:的|相关|工作|行业|开发|从业){0,3}经验|years?\s+(?:of\s+)?(?:relevant\s+|work\s+)?experience)/iu);
  const months=listed.match(/^(\d{1,3})\s*个月/u) ?? desc.match(/(?<!\d)(\d{1,2})\s*个月(?:以上)?(?:相关|工作|行业)*经验/u);
  const half=desc.match(/半年(?:以上)?[^。；\n]{0,20}(?:工作|相关)?经验/u);
  const ageRange=desc.match(/(?:年龄(?:要求)?[：:\s在]*)((?:1[6-9]|[2-6]\d|70))\s*[-–—至到~]\s*((?:1[6-9]|[2-6]\d|70))\s*(?:周?岁)?/u) ??
    desc.match(/(?<!\d)((?:1[6-9]|[2-6]\d|70))\s*(?:[-–—至到~]\s*((?:1[6-9]|[2-6]\d|70)))?\s*周?岁\s*(以内|以下|及以下|以上|及以上)?/u);
  let ageHint='';
  const ageText=ageRange && (ageRange[2]||ageRange[3]) ? ageRange[0].trim() : '';
  if(ageText && profile?.birthDate && profile.matchBasis!=='manual') {
    const [year,month,day]=profile.birthDate.split('-').map(Number);
    if(year && month && day) {
      const age=now.getFullYear()-year-Number((now.getMonth()+1)*100+now.getDate()<month*100+day);
      const bound=Number(ageRange[1]);
      const fits=ageRange[2]?age>=bound && age<=Number(ageRange[2]):ageRange[3].endsWith('上')?age>=bound:age<=bound;
      ageHint=fits?'符合原站所写年龄范围':'超出原站所写年龄范围，建议核对';
    }
  }
  return {experience:job.experience||years?.[0]||months?.[0]||half?.[0]||'',years:years?Number(years[1]):months?Number(months[1])/12:half?.[0]?0.5:null,
    education:job.education||'',degree:jobDegree(job.education||'')||job.degree||jobDegree(desc),ageText,ageHint};
}

export function matchingTitles(profile) {
  const titles = roleTerms(profile.titles);
  if (titles.length || profile.matchBasis === 'manual') return titles;
  return roleTerms(profile.workHistory?.flatMap((entry) => roleTerms(entry.title)) ?? []);
}

export function assess(job, profile, searchTitles = matchingTitles(profile)) {
  const reasons = [], uncertain = [], mismatch = [], dimensions = [];
  const resumeMatching = profile.matchBasis !== 'manual';
  let score = 0, possible = 0;
  const add = (label, weight, value, text, status) => {
    score += weight * value;
    possible += weight;
    dimensions.push({ label, score: Math.round(value * 100), status, text });
    if (status === 'match') reasons.push(text);
    if (status === 'check') uncertain.push(text);
    if (status === 'miss') mismatch.push(text);
  };
  const description = job.description || '';
  let outsideTarget = false;
  const cityEvidence = profile.cities.some((city) => sameCity(job.location, city)) ||
    (profile.regions ?? []).some((region) => sameRegion(job.location, region));
  if (searchTitles.length) {
    const direct = searchTitles.filter((title) => includesTerm(job.title, title));
    const related = searchTitles.filter((title) => titleAliases.some((aliases) =>
      aliases.some((alias) => includesTerm(title, alias)) && aliases.some((alias) => includesTerm(job.title, alias))));
    if (direct.length) add('岗位', 40, 1, '岗位名称命中：' + direct.join('、'), 'match');
    else if (related.length) add('岗位', 40, .85, '相关岗位：' + related.join('、'), 'match');
    else add('岗位', 40, 0, '岗位名称与目标岗位未匹配', 'miss');
  }
  if (profile.cities.length || profile.regions?.length) {
    const cityHits = profile.cities.filter((city) => sameCity(job.location, city));
    const regionHits = (profile.regions ?? []).filter((region) => sameRegion(job.location, region));
    const locationFits = profile.cities.length ? cityHits.length > 0 : regionHits.length > 0;
    if (locationFits) {
      const locations = String(job.location ?? '').split(/[,，、;；/／|｜\n]+/);
      const districtChecks = cityHits.map((value) => {
        const city = cityName(value);
        const selected = (profile.districts ?? []).filter((item) => item.city === city).map((item) => item.district);
        if (!selected.length) return 'match';
        const names = Object.hasOwn(districtCatalog, city) ? districtCatalog[city] : [];
        const labels = [...names,...selected];
        const local = [];
        let followingCity = false;
        for (const chunk of locations) {
          const place = chunk.trim();
          followingCity = sameCity(place,value) || followingCity && labels.some(district =>
            place === district || place === district.replace(/新区$|[区县]$/, '') || place.startsWith(district + ' '));
          if (followingCity) local.push(place);
        }
        const localMatch = district => local.some(place => includesTerm(place, district) ||
          names.includes(district) && includesTerm(place, district.replace(/新区$|[区县]$/, '')));
        if (selected.some(localMatch)) return 'match';
        return names.some(localMatch) ? 'miss' : 'check';
      });
      if (!districtChecks.length || districtChecks.includes('match')) add('地区与城市', 22, 1, '地点命中：' + [...cityHits, ...regionHits].join('、'), 'match');
      else if (districtChecks.includes('check')) add('地区与城市', 22, .7, '城市匹配，岗位具体区县待核对', 'check');
      else add('地区与城市', 22, 0, '岗位所在区县不在所选范围', 'miss');
    }
    else if (job.workMode === 'remote' && ['allow', 'only'].includes(profile.remote)) add('地区与城市', 22, .35, '远程岗位的可工作地区待确认', 'check');
    else if (!job.location || /^remote$|^远程$|^遠端$/i.test(job.location)) add('地区与城市', 22, 0, '职位地点待确认', 'check');
    else {
      outsideTarget = true;
      add('地区与城市', 22, 0, '岗位地点不在目标范围', 'miss');
    }
  }
  const salary = advertisedSalary(job);
  if (profile.minSalary || profile.maxSalary) {
    if (!salary || salary.currency !== profile.currency || !['month','year'].includes(salary.period)) add('薪资', 18, 0, '原站缺少可比较的薪资金额、币种或周期', 'check');
    else {
      const factor = salary.period === profile.period ? 1 : profile.period === 'year' ? 12 : 1 / 12;
      const low = salary.min == null ? null : salary.min * factor, high = salary.max * factor;
      if (high < (profile.minSalary || 0)) add('薪资', 18, 0, '原站薪资上限低于你的期望下限', 'miss');
      else if (profile.maxSalary && low !== null && low > profile.maxSalary) add('薪资', 18, 0, '原站薪资下限高于你设置的期望上限', 'miss');
      else if (low === null || low < (profile.minSalary || 0)) add('薪资', 18, .55, '薪资区间部分达到期望，具体报价待确认', 'check');
      else if (profile.maxSalary && high > profile.maxSalary) add('薪资', 18, .85, '原站薪资与期望区间有重叠', 'match');
      else add('薪资', 18, 1, '原站披露的薪资达到期望', 'match');
    }
  }
  if (resumeMatching && profile.skills.length) {
    const skills = profile.skills.filter((skill) => includesTerm(description, skill) || includesTerm(job.title, skill));
    if (skills.length) add('简历技能', 12, Math.min(1, skills.length / Math.min(4, profile.skills.length)), '职位原文与简历技能重合：' + skills.slice(0, 8).join('、'), 'match');
    else add('简历技能', 12, 0, description ? '职位原文未识别到已确认的简历技能' : '职位描述缺失，技能待确认', 'check');
  }
  const requirements=jobRequirements(job,profile);
  const {degree}=requirements;
  if ((resumeMatching && profile.education) || profile.maxDegree) {
    if (!degree) add('学历', 5, 0, '原站最低学历要求待确认', 'check');
    else if (profile.maxDegree && degreeLevel(degree) > degreeLevel(profile.maxDegree)) add('学历', 5, 0, '岗位学历要求高于你设置的上限', 'miss');
    else if (resumeMatching && profile.education && degreeLevel(degree) > degreeLevel(profile.education)) add('学历', 5, 0, '岗位学历要求高于简历学历', 'miss');
    else add('学历', 5, 1, '原站学历要求符合：' + degrees[degree], 'match');
  }
  if (resumeMatching && profile.years != null && requirements.years!==null) {
    const required = requirements.years;
    add('工作年限', 3, profile.years >= required ? 1 : 0, profile.years >= required ? '所填工作年限达到职位原文提及的年限' : '职位原文提及的工作年限偏高，请确认具体要求', profile.years >= required ? 'match' : 'check');
  }
  const blocked = (profile.blockedTerms ?? []).filter((term) => includesTerm(job.title + ' ' + description, term));
  if (blocked.length) mismatch.push('命中排除词：' + blocked.join('、'));
  if (profile.excluded.some((company) => includesTerm(job.company, company))) mismatch.push('雇主在排除列表内');
  if (profile.remote === 'only' && job.workMode && job.workMode !== 'remote') mismatch.push('工作方式不满足仅远程');
  if (profile.remote === 'no' && job.workMode === 'remote') mismatch.push('岗位标注为远程');
  if (['only', 'no'].includes(profile.remote) && !job.workMode) uncertain.push('工作方式待确认');
  if (profile.type && job.type && profile.type !== job.type) mismatch.push('用工类型与要求不同');
  if (profile.type && !job.type) uncertain.push('用工类型待确认');
  if (profile.type && job.type === profile.type) reasons.push('用工类型符合');
  if (profile.remote === 'only' && job.workMode === 'remote') reasons.push('符合仅远程要求');
  const percent = possible ? Math.round(score / possible * 100) : null;
  const recommended = !mismatch.length && (profile.showUncertain || !uncertain.length) && reasons.length > 0 &&
    (percent === null || percent >= (profile.minMatch ?? 55));
  const related = !recommended && !blocked.length && !profile.excluded.some((company) => includesTerm(job.company, company)) &&
    !outsideTarget && !mismatch.includes('工作方式不满足仅远程') && !mismatch.includes('岗位标注为远程') &&
    (dimensions.some((item) => ['岗位', '简历技能'].includes(item.label) && item.status === 'match') ||
      (cityEvidence && (!searchTitles.length || dimensions.some((item) => item.label === '薪资' && item.status === 'match'))));
  return { score: percent, reasons, uncertain, mismatch, dimensions, salary: displaySalary(job), degree, requirements,
    eligible: !mismatch.length && (profile.showUncertain || !uncertain.length),
    recommended, related, outsideTarget,
  };
}

export function groupJobs(jobs) {
  const groups = [];
  const keys = new Map();
  const employers = new Map();
  for (const job of jobs) {
    const direct = job.references ? 'record:' + job.id : 'url:' + urlKey(job.url);
    const requisition = job.requisition ? 'req:' + [job.company, job.requisition, job.title, job.location].map(fold).join('|') : '';
    const identity = job.company && job.title && job.location ? [job.company, job.title, job.location].map(fold).join('|') : '';
    const sameEmployer = identity ? employers.get(identity) ?? [] : [];
    const otherPlatforms = job.references ? [] : sameEmployer.filter((group) => group.every((entry) => entry.sourceId !== job.sourceId &&
      (!entry.requisition || !job.requisition || entry.requisition === job.requisition)));
    const found = keys.get(direct) ?? (requisition ? keys.get(requisition) : undefined) ??
      (otherPlatforms.length === 1 ? otherPlatforms[0] : undefined);
    const group = found ?? [];
    if (!found) groups.push(group);
    group.push(job);
    keys.set(direct, group);
    if (requisition) keys.set(requisition, group);
    if (identity && !sameEmployer.includes(group)) employers.set(identity, [...sameEmployer, group]);
  }
  return groups;
}
