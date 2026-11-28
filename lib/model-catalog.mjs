import { modelHeaders } from './model-service.mjs';

export async function listModels(connection,key,request=fetch) {
  let address=connection.catalog;
  if(!address && connection.id==='custom' && !connection.exactEndpoint) {
    address=connection.api==='gemini'?connection.endpoint:connection.endpoint.replace(/\/(?:chat\/completions|responses|messages)$/,'/models');
  }
  if(!address) throw new Error('该服务商未提供已配置的列表接口。可直接填写控制台中的模型名称或推理接入点。');
  const url=new URL(address), models=new Map(), signal=AbortSignal.timeout(12000);
  if(connection.api==='messages')url.searchParams.set('limit','100');
  if(connection.api==='gemini')url.searchParams.set('pageSize','100');
  for(let page=0;page<8;page++) {
    let response;
    try {response=await request(url.href,{method:'GET',headers:modelHeaders(connection,key),redirect:'error',signal});}
    catch {throw new Error('无法读取模型列表。请检查网络和接口地址，也可以手动填写模型名称。');}
    if(!response.ok)throw new Error('读取模型列表失败（HTTP '+response.status+'）。请检查密钥权限，或手动填写模型名称。');
    const result=await response.json().catch(()=>null);
    const entries=connection.api==='gemini'?result?.models:result?.data;
    if(!Array.isArray(entries))throw new Error('服务商返回了无法识别的模型列表，可手动填写模型名称。');
    for(const item of entries) {
      if(connection.id==='ark' && Array.isArray(item?.task_type) && !item.task_type.some(task=>task==='Chat' || task==='TextGeneration')) continue;
      const name=connection.api==='gemini'?item?.name?.replace?.(/^models\//,''):item?.id;
      if(typeof name!=='string'||!name||name.length>180||/[\s\p{Cc}\p{Cf}]/u.test(name) ||
        connection.api==='gemini' && !item?.supportedGenerationMethods?.includes?.('generateContent'))continue;
      const label=item.display_name||item.displayName||(connection.id==='ark'?item.name:'')||name;
      models.set(name,{name,label:typeof label==='string'?label.slice(0,180):name});
      if(models.size>=800)return [...models.values()];
    }
    if(connection.api==='gemini' && typeof result.nextPageToken==='string' && result.nextPageToken)url.searchParams.set('pageToken',result.nextPageToken);
    else if(connection.api==='messages' && result.has_more===true && typeof result.last_id==='string' && result.last_id)url.searchParams.set('after_id',result.last_id);
    else break;
  }
  return [...models.values()];
}
