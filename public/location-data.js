export const districtCatalog = {
  西安: ['新城区', '碑林区', '莲湖区', '灞桥区', '未央区', '雁塔区', '阎良区', '临潼区', '长安区', '高陵区', '鄠邑区', '蓝田县', '周至县'],
  上海: ['黄浦区', '徐汇区', '长宁区', '静安区', '普陀区', '虹口区', '杨浦区', '闵行区', '宝山区', '嘉定区', '浦东新区', '金山区', '松江区', '青浦区', '奉贤区', '崇明区'],
};

export const cityChoices = ['西安', '北京', '上海', '深圳', '广州', '杭州', '成都', '南京', '武汉', '重庆', '苏州', '天津', '青岛', '台北', '新北', '台中', '高雄', '香港', '新加坡'];

const aliases = { "xi'an": '西安', xian: '西安', "xi’an": '西安', 西安市: '西安', shanghai:'上海', beijing:'北京',
  shenzhen:'深圳', guangzhou:'广州', hangzhou:'杭州', chengdu:'成都', suzhou:'苏州', nanjing:'南京', wuhan:'武汉',
  台北市: '台北', 臺北: '台北', 臺北市: '台北', taipei: '台北', 'new taipei': '新北', 新北市: '新北' };

export function cityName(value) {
  const plain = String(value ?? '').trim().normalize('NFKC');
  return Object.hasOwn(aliases, plain.toLowerCase()) ? aliases[plain.toLowerCase()] : plain.replace(/市$/, '');
}

export function cityTerms(value) {
  const list = Array.isArray(value) ? value : String(value ?? '').split(/[,，、;；/／|｜\n]+|\s+及\s+/);
  return targetLocation(list).cities;
}

export function targetLocation(value, displayOriginal = false) {
  const chunks = (Array.isArray(value) ? value : [value]).flatMap(item => String(item ?? '').normalize('NFKC')
    .split(/[,，、;；/／|｜\n()]+|\s+[及和]\s+|及(?=[\p{Script=Han}])/u)).map(item => item.trim()).filter(Boolean);
  const cities = new Map(), districts = [];
  let city = '';
  for (const chunk of chunks) {
    if (/^(?:不限|均可|any)$/i.test(chunk)) continue;
    const start = cityChoices.find(name => chunk.startsWith(name));
    if (start) city = start;
    const dictionary = Object.hasOwn(districtCatalog, city) ? districtCatalog[city] : [];
    const rest = start ? chunk.slice(start.length).replace(/^市/, '').trim() : chunk;
    const matches = dictionary.filter(district => rest.includes(district) || rest === district.replace(/新区$|[区县]$/, ''));
    const custom = !matches.length && rest.match(/^[\p{Script=Han}]{2,10}(?:区|县)$/u)?.[0];
    if (city && (matches.length || custom)) {
      if (!cities.has(city)) cities.set(city, city);
      for (const district of matches.length ? matches : [custom]) {
        if (!districts.some(item => item.city === city && item.district === district)) districts.push({ city,district });
      }
    } else {
      city = cityName(chunk);
      cities.set(city, displayOriginal ? chunk : city);
    }
  }
  return { cities:[...cities.values()],districts };
}
