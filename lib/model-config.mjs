const presets = {
  openai: { name:'OpenAI', api:'responses', endpoint:'https://api.openai.com/v1/responses', chat:'https://api.openai.com/v1/chat/completions',catalog:'https://api.openai.com/v1/models',example:'gpt-5-mini' },
  deepseek: { name:'DeepSeek', api:'responses', endpoint:'https://api.deepseek.com/responses',chat:'https://api.deepseek.com/chat/completions',catalog:'https://api.deepseek.com/models',example:'deepseek-flash' },
  zhipu: { name:'智谱 AI', api:'chat', endpoint:'https://open.bigmodel.cn/api/paas/v4/chat/completions', example:'glm-4.7' },
  ark: { name:'火山方舟', api:'chat', endpoint:'https://ark.cn-beijing.volces.com/api/v3/chat/completions', catalog:'https://ark.cn-beijing.volces.com/api/v3/models', example:'填写模型或推理接入点 ID' },
  anthropic: {name:'Anthropic',api:'messages',endpoint:'https://api.anthropic.com/v1/messages',catalog:'https://api.anthropic.com/v1/models'},
  gemini: {name:'Google Gemini',api:'gemini',endpoint:'https://generativelanguage.googleapis.com/v1beta/models',catalog:'https://generativelanguage.googleapis.com/v1beta/models'},
};
const routes = { responses:'/responses', chat:'/chat/completions',messages:'/messages',gemini:'/models' };
const loopback = url => ['localhost','127.0.0.1','[::1]'].includes(url.hostname);

export const modelProtocols = {chat:'OpenAI Chat Completions',responses:'OpenAI Responses',messages:'Anthropic Messages',gemini:'Google Gemini GenerateContent'};
export const modelPresets = Object.entries(presets).map(([id,preset])=>({
  id,name:preset.name,api:preset.api,apis:[preset.api,...(preset.chat?['chat']:[])],example:preset.example,
  catalog:Boolean(preset.catalog),
}));

export function legacyModelProvider(model) {
  if (/^deepseek-/i.test(model)) return 'deepseek';
  if (/^(?:(?:ft:)?gpt(?:-|$)|chatgpt-|o\d+(?:-|$))/i.test(model)) return 'openai';
  return '';
}

function endpointUrl(value) {
  let url;
  try {
    if (typeof value === 'string' && /^https?:\/\//i.test(value) && value.length <= 1000 && !/[\s?#\\]/u.test(value)) url = new URL(value);
  } catch { /* Report the same input error below. */ }
  if (!url || url.username || url.password || (url.protocol !== 'https:' && !loopback(url))) {
    throw new Error('请填写 HTTPS 接口地址。本机 localhost 或回环地址也可使用 HTTP。');
  }
  return url;
}

export function modelConnection({provider, endpoint, api, label, outputFormat, tokenLimit, protocolName, exactEndpoint, catalog} = {}) {
  if (Object.hasOwn(presets,provider)) {
    const preset=presets[provider], selected=api||preset.api;
    if (selected!==preset.api && !(selected==='chat' && preset.chat)) throw new Error('此服务商未配置所选协议。请选择其他服务商或手动添加。');
    return {id:provider,name:preset.name,api:selected,endpoint:selected===preset.api?preset.endpoint:preset.chat,catalog:preset.catalog,
      outputFormat:outputFormat==='prompt'?'prompt':'json'};
  }
  if (provider !== 'custom') throw new Error('请选择模型服务商。');
  if (!Object.hasOwn(routes,api)) throw new Error('请选择自定义接口的协议。');
  const name = typeof label === 'string' ? label.trim() : '';
  if (name.length > 80 || /[\p{Cc}\p{Cf}]/u.test(name)) throw new Error('请填写有效的服务显示名称。');
  const protocol = typeof protocolName === 'string' ? protocolName.trim() : '';
  if (protocol.length>80 || /[\p{Cc}\p{Cf}]/u.test(protocol)) throw new Error('请填写有效的自定义协议名称。');
  const url = endpointUrl(endpoint);
  const path = url.pathname.replace(/\/+$/, '');
  const suffix = routes[api];
  const exact = (exactEndpoint===true||exactEndpoint==='on') && api!=='gemini';
  if (Object.values(routes).some(route=>route!==suffix && path.endsWith(route))) throw new Error('接口地址与所选协议不一致。');
  url.pathname = exact || path.endsWith(suffix) ? path : path + suffix;
  const discovered = catalog ? endpointUrl(catalog) : null;
  if (discovered && discovered.origin!==url.origin) throw new Error('模型列表地址须与接口地址使用相同的域名、协议和端口。');
  return {id:'custom',name:name||url.host,label:name,api,endpoint:url.href,
    protocolName:protocol,exactEndpoint:exact,catalog:discovered?.href||'',
    outputFormat:outputFormat==='prompt'?'prompt':'json',tokenLimit:tokenLimit==='max_completion_tokens'?tokenLimit:'max_tokens',optionalKey:loopback(url)};
}

export function modelInput(payload, legacy = false) {
  const model = typeof payload?.model === 'string' ? payload.model.trim() : '';
  const provider = payload?.provider || (legacy ? legacyModelProvider(model) : '');
  if (legacy && !provider) return {model,connection:null};
  if (!model || model.length > 180 || !/^[^\s\p{Cc}\p{Cf}]+$/u.test(model)) throw new Error('请填写服务商提供的模型名称。');
  return {model,connection:modelConnection({...payload,provider})};
}

export function modelEnvironment(environment = process.env) {
  const key = environment.CAREER_RADAR_AI_KEY?.trim();
  const model = environment.CAREER_RADAR_AI_MODEL?.trim();
  if (!model) return {model:'',connection:null,source:'none'};
  try {
    const config = modelInput({model,provider:environment.CAREER_RADAR_AI_PROVIDER?.trim(),endpoint:environment.CAREER_RADAR_AI_BASE_URL?.trim(),
      api:environment.CAREER_RADAR_AI_API?.trim(),label:environment.CAREER_RADAR_AI_LABEL?.trim(),
      outputFormat:environment.CAREER_RADAR_AI_OUTPUT?.trim(),tokenLimit:environment.CAREER_RADAR_AI_TOKEN_LIMIT?.trim()},true);
    return {...config,key,source:'environment'};
  } catch(error) { return {model,connection:null,source:'environment',issue:error.message}; }
}
