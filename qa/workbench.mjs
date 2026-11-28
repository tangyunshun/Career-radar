import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { setTimeout as wait } from 'node:timers/promises';
import { app, BrowserWindow, session } from 'electron';
import { imageResumeFixture, scannedPdfResumeFixture, slidesResumeFixture, spreadsheetResumeFixture, textPdfResumeFixture } from './resume-fixtures.mjs';

const directory=process.env.CAREER_DESKTOP_QA_PATH;
if (!directory) throw new Error('工作台回归必须由隔离的桌面自测启动。');
const root=join(import.meta.dirname,'..');
const appFile=(name)=>pathToFileURL(join(root,name)).href;
const base=join(directory,'workbench');
for (const key of Object.keys(process.env)) {
  if (/^CAREER_RADAR_(?:AI_|MYSQL_|READY_FILE$|DAILY_TOKENS$)/.test(key)) delete process.env[key];
}
process.env.CAREER_RADAR_USER_DATA=base;
const state=[];
const report=()=>writeFileSync(join(directory,'workbench.json'),JSON.stringify({phase:'workbench',ok:state.length===5&&state.every(item=>item.ok),checks:state},null,2));
const rule=(id)=>({id,name:'回归来源 '+id,mode:'authorized',url:'https://jobs.example.org',domains:['jobs.example.org'],permissionUrl:'https://jobs.example.org/permission',startUrl:'https://jobs.example.org/openings',detailPattern:'^/jobs/',maxPages:1,dom:{card:'article',link:'a',title:'h1',company:'h2',location:'p'}});
const {openStore}=await import(appFile('lib/store.mjs'));
const {prepareSqlite}=await import(appFile('lib/sqlite-data.mjs'));
mkdirSync(base,{recursive:true});
const seed=openStore(join(base,'career-store.sqlite'),await prepareSqlite());
seed.putSetting('adapters',[rule('qa-first'),rule('qa-second')]);
seed.close();
const auths=[];
const server=createServer(async(req,res)=>{
  const auth=req.headers.authorization;
  auths.push({path:req.url,auth});
  res.setHeader('Content-Type','application/json');
  if(!['Bearer temporary-key-alpha','Bearer temporary-key-bravo'].includes(auth)) {
    res.writeHead(401);res.end('{}');return;
  }
  if(req.url==='/v1/models') return res.end(JSON.stringify({data:[{id:'fixture-listed'}]}));
  let body='';
  for await(const chunk of req) body+=chunk;
  const {model}=JSON.parse(body);
  if(req.url!=='/v1/chat/completions'||model!=='fixture-manual') {
    res.writeHead(400);res.end('{}');return;
  }
  res.end(JSON.stringify({choices:[{message:{content:JSON.stringify({score:88,highlights:['测试'],risks:['测试']})}}],usage:{total_tokens:8}}));
});
await new Promise(done=>server.listen(0,'127.0.0.1',done));
const endpoint='http://127.0.0.1:'+server.address().port+'/v1';
const watchdog=setTimeout(()=>{state.push({name:'timeout',ok:false});report();app.exit(1);},85000);
await import(appFile('desktop/main.mjs'));
void app.whenReady().then(async()=>{
try {
  let ready;
  let hits=0;
  let waiting=true;
  session.fromPartition('persist:qa-first').protocol.handle('https',async()=>{
    hits++;
    if(hits===1) await new Promise(done=>{ready=done;});
    return new Response(waiting?'<title>请完成验证</title>':'<!doctype html><main><article><h1>回归岗位</h1><h2>测试公司</h2><p>上海市浦东新区</p><a href="/jobs/1">职位详情</a></article></main>',{headers:{'Content-Type':'text/html; charset=utf-8'}});
  });
  session.fromPartition('persist:qa-second').protocol.handle('https',()=>new Response(
    '<!doctype html><main><h1>待跟进岗位</h1><h2>测试公司</h2><p>上海市浦东新区</p></main>',
    {headers:{'Content-Type':'text/html; charset=utf-8'}}));
  const until=async(fn,label,time=10000)=>{
    const end=Date.now()+time;
    let result;
    while(Date.now()<end){
      result=await fn();
      if(result)return result;
      await wait(60);
    }
    throw new Error('等待超时 '+label);
  };
  const win=await until(()=>BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().startsWith('career://')),'工作台窗口');
  const js=(fn,...args)=>win.webContents.executeJavaScript('('+fn.toString()+')(...'+JSON.stringify(args)+')',true);
  const run=(name,body)=>body().then(details=>state.push({name,ok:true,details})).catch(e=>state.push({name,ok:false,message:e.message})).finally(report);
  const press=(selector)=>js(sel=>document.querySelector(sel).click(),selector);
  const nav=async(page,sel)=>{await press('a[data-page="'+page+'"]');await until(()=>js(x=>!!document.querySelector(x),sel),page);};
  const ipc=(name,body)=>js((n,b)=>window.careerDesktop.request(n,b),name,body);
  const text=(sel)=>js(s=>document.querySelector(s)?.textContent??'',sel);
  const value=(sel)=>js(s=>document.querySelector(s)?.value??'',sel);
  const put=(sel,v,event='input')=>js((s,v,e)=>{const el=document.querySelector(s);el.value=v;el.dispatchEvent(new Event(e,{bubbles:true}));},sel,v,event);
  await until(()=>js(()=>!!document.querySelector('#resume-form')),'首屏上传表单');
  await run('简历 Markdown、HTML、账单与模式切换',async()=>{
    const markdown='# 个人简历\n姓名：测试候选人\n## 职业技能\n3. SQL 数据分析\n5. Python 报表\n## 工作经历\n数据分析师 | 测试公司 | 2020.01 – 2024.12\n职责：建立经营指标\n成果：将统计耗时降低 30%\n## 求职意向\n希望职称：数据分析师\n工作地点：上海市浦东新区\n期望月薪：15000 元';
    const html=[
      '<!doctype html><h1>个人简历</h1><p>姓名：测试候选人</p>',
      '<h2>职业技能</h2><ol start="3"><li>SQL 数据分析</li><li value="7">Python 报表</li></ol>',
      '<h2>工作经验</h2><p>2020.01–2024.12：测试信息有限公司（办事处）</p>',
      '<p>所属行业：</p><p>数据服务</p><p>研发部 数据分析师</p>',
      '<p>职责能力：1) 构建数据模型；2) 核对指标。</p><p>工作成果：将错误率降低 20%</p>',
      '<p>2018 /1--2019 /12：启航软件公司</p><p>所属行业：企业软件</p>',
      '<p>职责能力：整理业务数据。</p><p>工作成果：完成首次数据迁移。</p>',
      '<h2>项目经验</h2><p>报表平台独立项目。</p>',
      '<h2>求职意向</h2><p>希望职称：数据分析师</p><p>工作地点：上海市浦东新区</p>',
    ].join('');
    const upload=(name,content,type,drop=false)=>js((name,contents,type,drop)=>{
      const data=new DataTransfer();data.items.add(new File([contents],name,{type}));
      if(drop)document.querySelector('#resume-drop').dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:data}));
      else {
        const input=document.querySelector('#resume-form [name=resumeFile]');
        input.files=data.files;input.dispatchEvent(new Event('change',{bubbles:true}));
      }
    },name,content,type,drop);
    await js(()=>{document.querySelector('#profile-panel').open=false;});
    assert.ok(await js(()=>document.querySelector('[data-action=resume-profile]').getClientRects().length));
    await press('[data-action=resume-profile]');
    await upload('fixture.md',markdown,'text/markdown',true);
    await until(async()=> (await text('#selected-resume')).includes('已解析'),'Markdown 解析');
    assert.match(await text('#resume-skills'),/3\.\s*SQL/);
    assert.match(await text('#resume-skills'),/5\.\s*Python/);
    assert.match(await text('.work-list'),/建立经营指标/);
    assert.match(await text('.work-list'),/统计耗时降低 30%/);
    const districts=await js(()=>({checked:document.querySelector('[data-city=上海] input[value=浦东新区]')?.checked,count:document.querySelectorAll('[data-city=上海] input[type=checkbox]').length}));
    assert.deepEqual(districts,{checked:true,count:16});
    await put('#profile-form [name=titles]','简历草稿岗位');
    const before=await js(()=>window.scrollY);
    await press('[data-action=manual-profile]');
    assert.ok(await js(()=>document.querySelector('#resume-intake').hidden));
    assert.equal(await js(()=>window.scrollY),before);
    await put('#profile-form [name=titles]','手填草稿岗位');
    await press('[data-action=resume-profile]');
    assert.equal(await value('#profile-form [name=titles]'),'简历草稿岗位');
    assert.match(await text('#selected-resume'),/fixture\.md.*已解析/s);
    assert.match(await text('.work-list'),/建立经营指标/);
    await press('[data-action=preview-resume]');
    await until(async()=> (await text('#dialog-content')).includes('统计耗时降低 30%'),'Markdown 原文预览');
    await js(()=>document.querySelector('dialog').close());
    await press('[data-action=manual-profile]');
    assert.equal(await value('#profile-form [name=titles]'),'手填草稿岗位');
    await press('[data-action=resume-profile]');
    await upload('bill.txt','月度水费账单\n本期用量：12 吨\n应缴金额：60 元\n请于下月缴费。','text/plain');
    await until(async()=> (await text('.resume-file-error')).includes('未检测到足够的简历信息'),'账单提示');
    assert.match(await text('.resume-file-error'),/重新上传/);
    assert.match(await text('#selected-resume'),/fixture\.md.*已解析/s);
    await press('[data-action=preview-resume]');
    await until(async()=> (await text('#dialog-content')).includes('# 个人简历'),'重传失败后保留 Markdown 原件');
    await js(()=>document.querySelector('dialog').close());
    await upload('fixture.html',html,'text/html');
    await until(async()=> /fixture\.html.*已解析/s.test(await text('#selected-resume')),'HTML 解析');
    assert.match(await text('#resume-skills'),/3\.\s*SQL/);
    assert.match(await text('#resume-skills'),/7\.\s*Python/);
    assert.match(await text('[data-work-index="0"] .work-title'),/测试信息有限公司/);
    assert.match(await text('[data-work-index="0"] .work-meta'),/数据分析师.*研发部.*数据服务/s);
    assert.match(await text('[data-work-index="0"] .work-duty-content'),/构建数据模型.*核对指标/s);
    assert.match(await text('[data-work-index="0"] .work-achievement-content'),/错误率降低 20%/);
    assert.match(await text('[data-work-index="1"] .work-achievement-content'),/首次数据迁移/);
    assert.equal(await js(()=>document.querySelectorAll('.work-entry[open]').length),2);
    assert.match(await value('[name=projectExperience]'),/报表平台独立项目/);
    assert.ok(await js(()=>document.querySelector('[data-city=上海] input[value=浦东新区]').checked));
    await press('[data-action=preview-resume]');
    await until(async()=> (await text('#dialog-content')).includes('构建数据模型'),'HTML 原文预览');
    await js(()=>document.querySelector('dialog').close());
    await put('[name=work-0-department]','待再核对');
    await press('[data-action=reparse-resume]');
    await until(async()=> (await value('[name=work-0-department]'))==='研发部','从简历原文恢复经历字段');
    await press('#profile-form button[value=save]');
    await until(async()=> (await ipc('state')).profile.workHistory[0]?.department==='研发部','保存求职条件');
    assert.equal((await ipc('tasks')).tasks.length,0);
    return '拖放 Markdown、选择 HTML 与账单、上海 16 区、草稿和滚动位置、解析结果和预览';
  });
  await run('Excel、PPTX、双栏 PDF、图片和扫描 PDF 的桌面上传',async()=>{
    const upload=async(name,data,type)=>{
      await js((filename,encoded,mime)=>{
        const input=document.querySelector('#resume-form [name=resumeFile]');
        const transfer=new DataTransfer();
        const bytes=Uint8Array.from(atob(encoded),character=>character.charCodeAt(0));
        transfer.items.add(new File([bytes],filename,{type:mime}));
        input.files=transfer.files;
        input.dispatchEvent(new Event('change',{bubbles:true}));
      },name,data.toString('base64'),type);
      await until(async()=>{
        const error=await text('.resume-file-error');
        if (!await js(()=>document.querySelector('#resume-form [name=resumeFile]').disabled) && error) throw new Error(name+' '+error);
        const selected=await text('#selected-resume');
        return selected.includes(name)&&selected.includes('已解析');
      },name+' 解析',20000);
    };
    const closeDialog=()=>js(()=>document.querySelector('dialog').close());
    await upload('workbook.xlsx',spreadsheetResumeFixture(),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    assert.match(await text('.work-list'),/示例科技.*短统计时间.*示范数据.*完成产品上线/s);
    assert.match(await value('[name=educationDetails]'),/示例大学/);
    assert.match(await value('[name=projectExperience]'),/指标平台/);
    await js(()=>{const personal=document.querySelector('.resume-private');personal.parentElement.closest('details').open=true;personal.open=true;});
    assert.equal(await value('.resume-private [name=gender]'),'女');
    assert.equal(await value('.resume-private [name=phone]'),'+86 138 1234 5678');
    assert.match(await value('.resume-private [name=socialAccounts]'),/github\.com/);
    const size=win.getSize();
    try {
      win.setSize(760,size[1]);
      await until(()=>js(()=>innerWidth<=780),'窄窗口布局');
      assert.ok(await js(()=>['#profile-form','.resume-private','.work-list'].every(selector=>{
        const node=document.querySelector(selector);
        return node.clientWidth>0 && node.scrollWidth<=node.clientWidth+1;
      })),'个人资料和工作卡片应适应窄窗口宽度');
    } finally { win.setSize(...size); }
    await press('[data-action=preview-resume]');
    assert.equal(await js(()=>document.querySelectorAll('#dialog-content table').length),6);
    assert.match(await text('#dialog-content'),/撰写报表/);
    await closeDialog();
    await upload('slides.pptx',slidesResumeFixture(),'application/vnd.openxmlformats-officedocument.presentationml.presentation');
    assert.match(await text('.work-list'),/合成企业.*更新报表/s);
    await press('[data-action=preview-resume]');
    assert.equal(await js(()=>document.querySelectorAll('#dialog-content .resume-sheet').length),2);
    await closeDialog();
    await upload('columns.pdf',textPdfResumeFixture(),'application/pdf');
    assert.match(await text('#resume-skills'),/Python.*SQL/s);
    assert.match(await text('.work-list'),/Example Systems Inc\..*Reduced downtime\./s);
    await press('[data-action=preview-resume]');
    await until(async()=>/1 \/ 1/.test(await text('.pdf-page-counter')),'PDF 原件预览',30000);
    await closeDialog();
    await upload('illustrated.png',imageResumeFixture(),'image/png');
    assert.match(await text('.setup-notice'),/本机文字识别/);
    assert.equal(await value('[name=gender]'),'女');
    await press('[data-action=preview-resume]');
    await until(()=>js(()=>document.querySelector('.resume-preview-image')?.naturalWidth),'简历原图预览');
    await closeDialog();
    await upload('scan.pdf',scannedPdfResumeFixture(),'application/pdf');
    assert.match(await text('.setup-notice'),/本机文字识别/);
    assert.equal(await value('[name=gender]'),'女');
    assert.equal(await value('[name=titles]'),'数据分析师');
    assert.equal((await ipc('state')).profile.workHistory[0]?.department,'研发部');
    await ipc('profile',{id:(await ipc('state')).profile.id,titles:['数据分析师']});
    await until(async()=> (await ipc('state')).profile.titles?.includes('数据分析师'),'保存扫描件核对后的求职条件');
    return '表格预览、工作与个人资料分区、双栏职责归属、本机识别原图与扫描件';
  });
  await run('定时任务三模式、来源选择、重复排队和接管恢复',async()=>{
    const first=(await ipc('state')).profile;
    await ipc('profile',{id:first.id,name:'上海数据方向'});
    const second=(await ipc('profile',{name:'西安产品方向',titles:['产品经理'],cities:['西安'],matchBasis:'manual'})).profile;
    await ipc('profile/select',{id:first.id});
    await nav('tasks','#schedule-mode');
    const selector='form[data-form=schedule]';
    const planName='上海数据岗同步';
    const current=async()=> (await ipc('tasks')).schedules.find(item=>item.name===planName);
    const submit=()=>js(s=>document.querySelector(s).requestSubmit(),selector);
    const setMode=(v)=>put('#schedule-mode',v,'change');
    const saved=async(mode)=>until(async()=>{const p=await current();return p?.mode===mode?p:null;},mode+' 保存');
    assert.match(await text(selector),/北京时间/);
    assert.match(await text('#schedule-profile'),/上海数据方向.*数据分析师.*浦东新区.*西安产品方向.*产品经理.*西安/s);
    await put(selector+' [name=name]',planName);
    await put('#schedule-profile',first.id,'change');
    await js(()=>document.querySelector('input[value=qa-first]').click());
    await setMode('fixed');
    await put(selector+' [name=start]','21:35');
    await submit();
    const fixed=await saved('fixed');
    assert.deepEqual(fixed.sourceIds,['qa-first']);
    const localTime=(date)=>new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:'Asia/Shanghai'}).format(new Date(date));
    assert.equal(localTime(fixed.nextAt),'21:35');
    await until(async()=> (await text('#schedule-summary')).includes('21:35'),'固定时间展示');
    await press('[data-action=schedule-pause]');
    await until(async()=> (await current()).paused && (await text('#schedule-summary')).includes('已暂停'),'暂停后续自动触发');
    await press('[data-action=schedule-pause]');
    await until(async()=> !(await current()).paused && (await text('#schedule-summary')).includes('21:35'),'恢复自动触发');
    await setMode('window');
    await put(selector+' [name=start]','22:10');
    await put(selector+' [name=end]','22:25');
    await submit();
    const windowed=await saved('window');
    assert.ok(localTime(windowed.nextAt)>='22:10' && localTime(windowed.nextAt)<='22:25');
    assert.equal(windowed.profileId,fixed.profileId);
    await setMode('off');
    await submit();
    assert.equal((await saved('off')).nextAt,null);
    await until(async()=> (await text('#schedule-summary')).includes('等待手动运行'),'手动模式展示');
    await press('[data-action=schedule-new]');
    await put(selector+' [name=name]','西安产品岗同步');
    await put('#schedule-profile',second.id,'change');
    await js(()=>document.querySelector('input[value=qa-second]').click());
    await submit();
    await until(async()=> (await text('#schedule-plans')).includes('西安产品岗同步'),'第二个计划');
    await press('[data-action=schedule-select][data-id="'+fixed.id+'"]');
    await until(async()=> (await value('#schedule-profile'))===first.id,'切回上海方向');
    await put(selector+' [name=name]','未保存的名字');
    assert.ok(await js(()=>document.querySelector('[data-action=schedule-run]').disabled));
    await press('[data-action=schedule-reset]');
    assert.equal(await value(selector+' [name=name]'),planName);
    await press('[data-action=schedule-run]');
    await until(()=>ready,'模拟来源收到访问');
    await press('[data-action=schedule-run]');
    const duplicate=await until(async()=>{const x=await current();return x.lastRun?.skipped?.length?x:null;},'重复排队');
    assert.deepEqual(duplicate.lastRun.started,[]);
    assert.deepEqual(duplicate.lastRun.skipped,['回归来源 qa-first']);
    await until(async()=> (await text('#task-list')).includes('已有同一方向的任务'),'跳过原因');
    ready();
    await until(async()=> (await ipc('tasks')).tasks[0]?.status==='waiting','任务等待接管');
    const browser=BrowserWindow.getAllWindows().find(w=>w!==win);
    assert.ok(browser?.isVisible());
    assert.equal((await ipc('tasks')).tasks.length,1);
    waiting=false;
    await browser.reload();
    await until(()=>browser.webContents.executeJavaScript('Boolean(document.querySelector("article"))'),'测试原站已通过验证');
    await until(()=>js(()=>!!document.querySelector('[data-action=task-resume]')),'任务页继续按钮');
    await press('[data-action=task-resume]');
    const done=await until(async()=>{const t=(await ipc('tasks')).tasks[0];return t?.status==='done'?t:null;},'任务完成');
    assert.deepEqual([done.platformId,done.pages,done.added],['qa-first',1,1]);
    await until(async()=> (await text('#task-list')).includes('本次新增 1 个岗位'),'运行结果展示');
    assert.equal(BrowserWindow.getAllWindows().length,1);
    return '分别选择已保存方向，新建两份计划，三种运行规则，暂停自动触发，重复触发记录与人工接管';
  });
  await run('粘贴链接提取、核对入库和到期跟进',async()=>{
    await nav('sources','#account-list');
    const paste='[data-source-key=qa-second] [data-action=account-paste]';
    await until(()=>js(s=>!!document.querySelector(s),paste),'来源卡片');
    await press(paste);
    await put('form[data-form=source-link] [name=url]','https://jobs.example.org/jobs/2');
    await press('form[data-form=source-link] button[value=capture]');
    await until(async()=> (await value('[data-clip-field=title]'))==='待跟进岗位','粘贴链接提取结果');
    assert.equal((await ipc('jobs?view=collected-all&source=qa-second')).count,0);
    await press('form[data-form=desktop-clip] button[type=submit]');
    await until(async()=> (await ipc('jobs?view=collected-all&source=qa-second')).count===1,'核对后入库');
    for (const source of BrowserWindow.getAllWindows().filter(source=>source!==win)) source.close();
    const detail='[data-action=detail]';
    await until(()=>js(s=>!!document.querySelector(s),detail),'导入看板');
    await press(detail);
    const tracking='form[data-form=tracking]';
    await until(()=>js(s=>!!document.querySelector(s),tracking),'跟进表单');
    await wait(500);
    await put(tracking+' [name=status]','applied','change');
    await wait(120);
    await put(tracking+' [name=nextFollowUp]','2024-02-29');
    await wait(120);
    await put(tracking+' [name=note]','已核对岗位');
    await press(tracking+' button[type=submit]');
    const due=await until(async()=>{const {items}=await ipc('jobs?view=due');return items[0];},'到期岗位出现',25000);
    assert.equal(due.title,'待跟进岗位');
    await nav('tracker','#job-results');
    assert.equal((await ipc('detail?id='+due.id)).track.note,'已核对岗位');
    return '提取后可核对再入库，保存跟进日期后进入到期列表';
  });
  await run('模型协议、模拟目录、手填、密钥保存与替换',async()=>{
    const selector='form[data-form=desktop-model]';
    const field=(n)=>selector+' [name='+n+']';
    await nav('models','[data-action=model-config]');
    await press('[data-action=model-config]');
    await until(()=>js(()=>!!document.querySelector('form[data-form=desktop-model]')||document.querySelector('#dialog-content')?.textContent.includes('系统密钥存储不可用')),'模型配置');
    assert.ok((await ipc('model/config')).canSave,'Windows Electron 安全存储不可用');
    assert.ok(await js(s=>document.querySelector(s).disabled,field('provider')));
    await put(field('protocol'),'responses','change');
    const providers=await js(s=>[...document.querySelector(s).options].map(o=>o.value),field('provider'));
    assert.ok(providers.includes('openai')&&providers.includes('deepseek')&&!providers.includes('anthropic'));
    await put(field('protocol'),'custom','change');
    assert.equal(await value(field('provider')),'custom');
    await put(field('protocolName'),'回归协议');
    await put(field('label'),'回归模型服务');
    await put(field('endpoint'),endpoint);
    await put(field('key'),'incorrect-fixture-key');
    await press('#fetch-models');
    await until(async()=> (await text('#model-catalog-status')).includes('HTTP 401'),'目录错误提示');
    await put(field('key'),'temporary-key-alpha');
    await press('#fetch-models');
    await until(async()=> (await text('#model-catalog-status')).includes('找到 1 个模型'),'目录列表');
    await put(field('modelChoice'),'fixture-listed','change');
    assert.equal(await value(field('model')),'fixture-listed');
    await put(field('model'),'fixture-manual');
    await press(selector+' button[value=test]');
    await until(async()=> (await text('#model-test-result')).includes('连接通过'),'保存并测试',25000);
    const saved=await ipc('model/config');
    assert.equal(saved.name,'fixture-manual');
    assert.equal(saved.hasSavedKey,true);
    assert.match(saved.keyHint,/•/);
    assert.equal(await value(field('key')),'');
    await put(field('key'),'temporary-key-bravo');
    await press(selector+' button[value=test]');
    await until(async()=> (await ipc('model/config')).keyHint?.endsWith('ravo'),'替换密钥保存');
    await until(async()=> auths.some(x=>x.path==='/v1/chat/completions'&&x.auth==='Bearer temporary-key-bravo'),'替换密钥实际请求');
    await until(async()=> (await text('#model-test-result')).includes('连接通过'),'替换后连通性');
    return '协议筛选、自定义兼容格式、目录 HTTP 401、列表选择、手填模型、密钥掩码和替换';
  });
} catch(e) {
  state.push({name:'启动',ok:false,message:e.message});
} finally {
  clearTimeout(watchdog);
  report();
  server.closeAllConnections();
  server.close();
  if(state.some(r=>!r.ok))process.exitCode=1;
  for(const window of BrowserWindow.getAllWindows()) window.close();
}


});
