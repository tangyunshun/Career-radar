import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { modelConnection, modelEnvironment, modelPresets } from '../lib/model-config.mjs';
import { modelHeaders, modelService, probeModel } from '../lib/model-service.mjs';
import { validateAdapter } from '../lib/adapter.mjs';
import { openStore } from '../lib/store.mjs';
import { workbenchService } from '../desktop/workbench.mjs';

const score = {score:78,highlights:['符合岗位'],risks:[]};
const response = value => Response.json({usage:{total_tokens:12},output:[{content:[{type:'output_text',text:JSON.stringify(value)}]}]});
const chatResponse = text => Response.json({usage:{total_tokens:12},choices:[{message:{content:text}}]});
const vault = {isAsyncEncryptionAvailable:async()=>true,encryptStringAsync:async value=>Buffer.from(value),
  decryptStringAsync:async value=>({result:value.toString()})};

test('火山方舟查询账号的模型列表，保留对话和文本生成模型，仍可手填接入点',async t=>{
  const app=workbenchService({path:':memory:',defaultRules:[],sessions:{},notify(){},vault,modelRequest:async(url,options)=>{
    assert.equal(url,'https://ark.cn-beijing.volces.com/api/v3/models');
    assert.equal(options.method,'GET');
    assert.equal(options.headers.Authorization,'Bearer fixture-key');
    return Response.json({data:[{id:'seed-test-1',name:'Seed Test',task_type:['TextGeneration']},
      {id:'video-test',task_type:['TextToVideo']},{id:'chat-test',task_type:['Chat']}]});
  }});
  t.after(()=>app.close());
  await app.request('model/save',{provider:'ark',api:'chat',model:'ep-test',key:'fixture-key'});
  assert.equal((await app.request('model/config')).name,'ep-test');
  assert.deepEqual((await app.request('model/list',{provider:'ark',api:'chat'})).models,
    [{name:'seed-test-1',label:'Seed Test'},{name:'chat-test',label:'chat-test'}]);
});

test('DeepSeek Flash 使用 DeepSeek 官方 Responses 地址、结构化评分和图片输入',async t=>{
  const calls=[];
  const service=modelService(openStore(':memory:'),{key:'fixture',model:'deepseek-flash',connection:modelConnection({provider:'deepseek'}),request:async(url,options)=>{
    const body=JSON.parse(options.body);
    calls.push(body);
    assert.equal(url,'https://api.deepseek.com/responses');
    assert.equal(options.redirect,'error');
    assert.deepEqual(body.reasoning,{effort:'none'});
    assert.equal(body.text.format.type,'json_schema');
    assert.ok(!Object.hasOwn(body.text.format,'strict'));
    return response(calls.length===1?score:{jobs:[]});
  }});
  t.after(()=>service.close());
  assert.equal(service.limit,Infinity);
  assert.deepEqual(await probeModel(service),{ok:true});
  const image={type:'input_image',image_url:'data:image/png;base64,AA==',detail:'low'};
  await service.ask('article','解析图片',[image],{type:'object'},500);
  assert.deepEqual(calls[1].input,[{role:'user',content:[image]}]);
  assert.equal(service.usage(),24);
});

test('接口标记截断但 JSON 完整时不误判为输出超限',async t=>{
  const service=modelService(openStore(':memory:'),{key:'fixture',model:'glm-4.7',connection:modelConnection({provider:'zhipu'}),request:async()=>
    Response.json({usage:{total_tokens:12},choices:[{finish_reason:'length',message:{content:JSON.stringify(score)}}]})});
  t.after(()=>service.close());
  assert.deepEqual(await probeModel(service),{ok:true});
});

test('连接测试超长时自动降级为最短结构化请求',async t=>{
  const calls=[];
  const service=modelService(openStore(':memory:'),{key:'fixture',model:'glm-4.7',connection:modelConnection({provider:'zhipu'}),request:async(_url,options)=>{
    const body=JSON.parse(options.body);
    calls.push(body);
    if(calls.length===1)return Response.json({usage:{total_tokens:12},choices:[{finish_reason:'length',message:{content:'{"score":'}}]});
    return chatResponse(JSON.stringify({score:1}));
  }});
  t.after(()=>service.close());
  assert.deepEqual(await probeModel(service),{ok:true});
  assert.equal(calls.length,2);
  assert.equal(calls[0].max_tokens,120);
  assert.equal(calls[1].max_tokens,32);
});

test('OpenAI 使用独立的官方地址；401 归还预留额度且不输出服务端返回的凭据',async t=>{
  const store=openStore(':memory:');
  const service=modelService(store,{key:'fixture',model:'gpt-5-mini',connection:modelConnection({provider:'openai'}),request:async(url,options)=>{
    assert.equal(url,'https://api.openai.com/v1/responses');
    assert.equal(JSON.parse(options.body).text.format.strict,true);
    return Response.json({error:{code:'invalid_api_key',message:'secret-from-server'}},{status:401});
  }});
  t.after(()=>service.close());
  await assert.rejects(probeModel(service),error=>/OpenAI.*401/.test(error.message) &&
    !error.message.includes('secret-from-server') && error.retryable===false);
  assert.equal(service.usage(),0);
});

test('切换到 DeepSeek 时，不沿用 OpenAI 的求职资料授权',async t=>{
  const service=workbenchService({path:':memory:',defaultRules:[],sessions:{},notify(){},vault});
  t.after(()=>service.close());
  await service.request('model/save',{provider:'openai',key:'fixture-key',model:'gpt-5-mini'});
  await service.request('ranking/consent',{allowed:true});
  assert.equal((await service.request('state')).funnel.consent,true);
  await service.request('model/save',{provider:'deepseek',key:'fixture-key',model:'deepseek-flash'});
  const {funnel}=await service.request('state');
  assert.equal(funnel.provider,'DeepSeek');
  assert.equal(funnel.consent,false);
  await assert.rejects(service.request('ranking/start',{}),/确认允许/);
  await service.request('ranking/consent',{allowed:true});
  assert.equal((await service.request('state')).funnel.consent,true);
});

test('显式服务商优先于模型 ID，智谱及火山方舟采用各自的 Chat Completions 接口',async t=>{
  const cases=[
    ['zhipu','https://open.bigmodel.cn/api/paas/v4/chat/completions','glm-4.7'],
    ['ark','https://ark.cn-beijing.volces.com/api/v3/chat/completions','deepseek-flash'],
  ];
  for(const [provider,endpoint,model] of cases) {
    const calls=[];
    const service=modelService(openStore(':memory:'),{key:'fixture',model,connection:modelConnection({provider}),request:async(url,options)=>{
      assert.equal(url,endpoint);
      calls.push(JSON.parse(options.body));
      return chatResponse(JSON.stringify(calls.length===1?score:{jobs:[]}));
    }});
    t.after(()=>service.close());
    await probeModel(service);
    assert.equal(calls[0].model,model);
    assert.deepEqual(calls[0].response_format,{type:'json_object'});
    assert.match(calls[0].messages[0].content,/highlights/);
    await service.ask('article','解析图片',[{type:'input_image',image_url:'data:image/png;base64,AA==',detail:'low'}],{type:'object'},500);
    assert.equal(calls[1].messages[1].content[0].image_url.url,'data:image/png;base64,AA==');
    if (provider==='zhipu') assert.equal(calls[1].response_format,undefined);
  }
});

test('自定义地址支持两种协议，拒绝不安全地址和不符合结构的响应',async t=>{
  assert.throws(()=>modelConnection({provider:'custom',api:'chat',endpoint:'http://remote.example.com/v1'}),/HTTPS/);
  assert.throws(()=>modelConnection({provider:'custom',api:'chat',endpoint:'https://name:secret@remote.example.com/v1'}),/HTTPS/);
  assert.throws(()=>modelConnection({provider:'custom',api:'chat',endpoint:'https://remote.example.com/v1/responses'}),/协议/);
  assert.equal(modelConnection({provider:'custom',api:'chat',endpoint:'http://localhost:11434/v1/'}).optionalKey,true);
  const chat=modelConnection({provider:'custom',api:'chat',endpoint:'http://127.0.0.1:8080/v1/',outputFormat:'prompt',tokenLimit:'max_completion_tokens'});
  const localService=modelService(openStore(':memory:'),{model:'vendor/model:latest',connection:chat,request:async(url,options)=>{
    assert.equal(url,'http://127.0.0.1:8080/v1/chat/completions');
    assert.equal(options.headers.Authorization,undefined);
    const body=JSON.parse(options.body);
    assert.equal(body.model,'vendor/model:latest');
    assert.equal(body.response_format,undefined);
    assert.ok(body.max_completion_tokens);
    return chatResponse('```json\n'+JSON.stringify(score)+'\n```');
  }});
  t.after(()=>localService.close());
  await probeModel(localService);
  const remote=modelConnection({provider:'custom',api:'responses',endpoint:'https://gateway.example.com/v1/responses'});
  const remoteService=modelService(openStore(':memory:'),{key:'remote-key',model:'arbitrary-model',connection:remote,request:async(url,options)=>{
    assert.equal(url,'https://gateway.example.com/v1/responses');
    assert.deepEqual(JSON.parse(options.body).text.format,{type:'json_object'});
    return response({score:'78',highlights:[],risks:[]});
  }});
  t.after(()=>remoteService.close());
  await assert.rejects(probeModel(remoteService),/JSON 字段/);
});

test('切换自定义地址时，密钥、连通测试结果及资料授权均与保存的地址绑定',async t=>{
  const service=workbenchService({path:':memory:',defaultRules:[],sessions:{},notify(){},vault,modelRequest:async(url,options)=>{
    assert.equal(url,'https://first.example.com/v1/chat/completions');
    assert.equal(options.headers.Authorization,'Bearer first-key');
    return chatResponse(JSON.stringify(score));
  }});
  t.after(()=>service.close());
  const base={provider:'custom',endpoint:'https://first.example.com/v1',api:'chat',model:'vendor/model',label:'我的服务'};
  const saved=await service.request('model/save',{...base,key:'first-key'});
  await service.request('ranking/consent',{allowed:true,modelTarget:saved.funnel.target});
  await service.request('model/test',{modelTarget:saved.funnel.target});
  const previous=await service.request('model/config');
  assert.ok(previous.lastProbe.checkedAt);
  assert.equal(previous.recipient,'我的服务（first.example.com）');
  assert.ok(!JSON.stringify(previous).includes('first-key'));
  const edited=await service.request('model/save',{...base,model:'vendor/another'});
  assert.equal(edited.funnel.consent,true);
  assert.equal((await service.request('model/config')).lastProbe,null);
  const switched={...base,endpoint:'https://second.example.com/v1'};
  await assert.rejects(service.request('model/save',switched),/请输入此服务的 API 密钥/);
  const next=await service.request('model/save',{...switched,key:'second-key'});
  assert.equal(next.funnel.consent,false);
  await assert.rejects(service.request('model/test',{modelTarget:saved.funnel.target}),/已变更/);
  await assert.rejects(service.request('ranking/consent',{allowed:true,modelTarget:saved.funnel.target}),/已变更/);
});

test('预置服务商也能关闭接口 JSON 模式，供后续接入的模型使用',async t=>{
  const calls=[];
  const connection=modelConnection({provider:'zhipu',outputFormat:'prompt'});
  assert.equal(connection.outputFormat,'prompt');
  const service=modelService(openStore(':memory:'),{key:'fixture',model:'glm-4.7',connection,request:async(url,options)=>{
    calls.push(JSON.parse(options.body));
    return chatResponse(JSON.stringify(score));
  }});
  t.after(()=>service.close());
  await probeModel(service);
  assert.equal(calls[0].response_format,undefined);
  assert.match(calls[0].messages[0].content,/highlights/);
});

test('全部预置服务商都使用各自的官方接口与模型列表标记',()=>{
  const expected={
    openai:'https://api.openai.com/v1/responses',deepseek:'https://api.deepseek.com/responses',
    zhipu:'https://open.bigmodel.cn/api/paas/v4/chat/completions',
    ark:'https://ark.cn-beijing.volces.com/api/v3/chat/completions',
    anthropic:'https://api.anthropic.com/v1/messages',
    gemini:'https://generativelanguage.googleapis.com/v1beta/models',
  };
  assert.deepEqual(modelPresets.map(item=>item.id),Object.keys(expected));
  for(const [provider,endpoint] of Object.entries(expected)) {
    const connection=modelConnection({provider});
    assert.equal(connection.endpoint,endpoint,provider);
    assert.equal(connection.catalog?true:false,modelPresets.find(item=>item.id===provider).catalog,provider);
  }
  assert.equal(modelConnection({provider:'zhipu'}).catalog,undefined);
});

test('Anthropic Messages 使用官方版本头与 x-api-key，并读取文本结果',async t=>{
  const connection=modelConnection({provider:'anthropic'});
  assert.deepEqual(modelHeaders(connection,'fixture'),{'anthropic-version':'2023-06-01','x-api-key':'fixture'});
  const calls=[];
  const service=modelService(openStore(':memory:'),{key:'fixture',model:'claude-sonnet-4-5',connection,request:async(url,options)=>{
    calls.push({url,options});
    assert.equal(url,'https://api.anthropic.com/v1/messages');
    assert.equal(options.headers.Authorization,undefined);
    assert.match(JSON.parse(options.body).system,/highlights/);
    return Response.json({content:[{type:'text',text:JSON.stringify(score)}],usage:{input_tokens:5,output_tokens:7}});
  }});
  t.after(()=>service.close());
  assert.deepEqual(await probeModel(service),{ok:true});
  assert.equal(service.usage(),12);
});

test('Gemini 使用 generateContent 子路径与 JSON 响应配置',async t=>{
  const calls=[];
  const service=modelService(openStore(':memory:'),{key:'fixture',model:'models/gemini-2.5-flash',
    connection:modelConnection({provider:'gemini'}),request:async(url,options)=>{
    calls.push({url,options});
    assert.equal(url,'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent');
    assert.equal(options.headers['x-goog-api-key'],'fixture');
    const body=JSON.parse(options.body);
    assert.equal(body.generationConfig.responseMimeType,'application/json');
    assert.equal(body.generationConfig.maxOutputTokens,120);
    return Response.json({candidates:[{content:{parts:[{text:JSON.stringify(score)}]}}],usageMetadata:{totalTokenCount:9}});
  }});
  t.after(()=>service.close());
  assert.deepEqual(await probeModel(service),{ok:true});
  assert.equal(service.usage(),9);
});

test('请求失败一律归还预留 token，避免设置额度后误扣',async t=>{
  const store=openStore(':memory:');
  const service=modelService(store,{key:'fixture',model:'gpt-5-mini',connection:modelConnection({provider:'openai'}),request:async()=>
    Response.json({error:{message:'busy'}},{status:429})});
  t.after(()=>service.close());
  await assert.rejects(probeModel(service),/HTTP 429/);
  assert.equal(service.usage(),0);
});

test('编辑非当前模型时获取列表沿用该预设的密钥',async t=>{
  const seen=[];
  const app=workbenchService({path:':memory:',defaultRules:[],sessions:{},notify(){},vault,modelRequest:async(url,options)=>{
    seen.push(options.headers.Authorization);
    return Response.json({data:[{id:'gpt-5-mini'}]});
  }});
  t.after(()=>app.close());
  await app.request('model/save',{provider:'openai',key:'active-key',model:'gpt-5-mini'});
  const saved=await app.request('model/profile-save',{provider:'ark',key:'backup-key',model:'ep-test'});
  assert.equal(saved.activated,false);
  const list=await app.request('model/list',{provider:'ark',api:'chat',profileId:saved.id});
  assert.deepEqual(list.models,[{name:'gpt-5-mini',label:'gpt-5-mini'}]);
  assert.deepEqual(seen,['Bearer backup-key']);
});

test('服务商额度不足时切换到备用预设并重建精排签名',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'career-quota-fallback-'));
  const path=join(dir,'store.json');
  const rule=validateAdapter({id:'example',name:'示例来源',mode:'authorized',url:'https://jobs.example.org',
    domains:['jobs.example.org'],startUrl:'https://jobs.example.org/find',permissionUrl:'https://jobs.example.org/terms',maxPages:1});
  const seed=openStore(path);
  seed.ingest(rule,'web',[{title:'技术支持',company:'示例公司',location:'西安',description:'负责故障排查',url:'https://jobs.example.org/jobs/1'}]);
  seed.close();
  const notices=[];
  const calls=[];
  const app=workbenchService({path,defaultRules:[rule],sessions:{},vault,
    notify:(event,data)=>{if(event==='career:notice')notices.push(data);},
    modelRequest:async(url,options)=>{
      calls.push({url,headers:options.headers});
      if(url.includes('api.openai.com'))return Response.json({error:{code:'insufficient_quota'}},{status:402});
      assert.equal(options.headers.Authorization,'Bearer backup-key');
      return response(score);
    }});
  t.after(async()=>{await app.close();await rm(dir,{recursive:true,force:true});});
  await app.request('model/save',{provider:'openai',key:'active-key',model:'gpt-5-mini'});
  await app.request('ranking/consent',{allowed:true});
  const fallback=await app.request('model/profile-save',{provider:'deepseek',key:'backup-key',model:'deepseek-flash'});
  assert.equal(fallback.activated,false);
  await app.request('ranking/start',{});
  for(let i=0;i<100&&(await app.request('model/config')).provider!=='DeepSeek';i++)await new Promise(done=>setTimeout(done,30));
  const config=await app.request('model/config');
  assert.equal(config.provider,'DeepSeek');
  assert.equal(config.name,'deepseek-flash');
  assert.ok(notices.some(item=>/自动切换/.test(item)));
  const snapshot=await app.request('ranking/snapshot');
  assert.equal(snapshot.run,null);
});

test('已知旧模型保留正确服务配置，未知旧模型须先选服务商',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'career-model-routing-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  for(const model of ['deepseek-flash','vendor/unknown']) {
    const path=join(dir,model.includes('/')?'unknown.json':'known.json');
    const store=openStore(path);
    store.putSetting('modelCredentials',{model,sealed:Buffer.from('saved-key').toString('base64')});
    store.close();
    const service=workbenchService({path,defaultRules:[],sessions:{},notify(){},vault,
      modelRequest:async url=>{assert.equal(url,'https://api.deepseek.com/responses');return response(score);}});
    try {
      await service.initializeModel();
      const config=await service.request('model/config');
      assert.equal(config.name,model);
      if (model==='deepseek-flash') {
        assert.equal(config.provider,'DeepSeek');
        assert.equal((await service.request('model/test',{})).ok,true);
      } else {
        assert.equal(config.connection,null);
        assert.equal(config.configured,false);
        await assert.rejects(service.request('model/test',{}),/先配置/);
      }
    } finally { await service.close(); }
  }
  const env=modelEnvironment({CAREER_RADAR_AI_PROVIDER:'ark',CAREER_RADAR_AI_MODEL:'deepseek-flash',CAREER_RADAR_AI_KEY:'env-key'});
  assert.equal(env.connection.id,'ark');
});
