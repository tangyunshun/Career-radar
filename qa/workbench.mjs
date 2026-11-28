import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { writeFileSync, mkdirSync, readFileSync, renameSync } from 'node:fs';
import { basename, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { setTimeout as wait } from 'node:timers/promises';
import { app, BrowserWindow, dialog, session, shell } from 'electron';
import { imageResumeFixture, scannedPdfResumeFixture, slidesResumeFixture, spreadsheetResumeFixture, textPdfResumeFixture, wordResumeFixture } from './resume-fixtures.mjs';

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
const report=()=>writeFileSync(join(directory,'workbench.json'),JSON.stringify({phase:'workbench',ok:state.length===7&&state.every(item=>item.ok),checks:state},null,2));
const rule=(id)=>({id,name:'回归来源 '+id,mode:'authorized',url:'https://jobs.example.org',domains:['jobs.example.org'],permissionUrl:'https://jobs.example.org/permission',startUrl:'https://jobs.example.org/openings',detailPattern:'^/jobs/',maxPages:1,dom:{card:'article',link:'a',title:'h1',company:'h2',location:'p'}});
const {openStore}=await import(appFile('lib/store.mjs'));
const {prepareSqlite}=await import(appFile('lib/sqlite-data.mjs'));
mkdirSync(base,{recursive:true});
const seed=openStore(join(base,'career-store.sqlite'),await prepareSqlite());
seed.putSetting('adapters',[rule('qa-first'),rule('qa-second')]);
seed.close();
const auths=[];
let holdModelProbe;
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
  const request=JSON.parse(body);
  const {model}=request;
  if(req.url!=='/v1/chat/completions'||model!=='fixture-manual') {
    res.writeHead(400);res.end('{}');return;
  }
  if (holdModelProbe) await holdModelProbe;
  const content = JSON.stringify(request).includes('招聘文章回归样本') ? {jobs:[{title:'文章导入岗位',company:'测试公司',location:'上海',
    salary:'',description:'负责报表核对。',externalId:'article-qa',applyUrl:'',contactUrl:''}]} : {score:88,highlights:['测试'],risks:['测试']};
  res.end(JSON.stringify({choices:[{message:{content:JSON.stringify(content)}}],usage:{total_tokens:8}}));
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
  session.fromPartition('persist:qa-second').protocol.handle('https',request=>new Response(
    new URL(request.url).pathname==='/jobs/2' ? '<!doctype html><main><h1>待跟进岗位</h1><h2>测试公司</h2><p>上海市浦东新区</p></main>' :
      '<!doctype html><main><h1>回归招聘网站</h1><a id="fixture-detail" href="/jobs/2">职位详情</a></main>',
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
  // PDF.js renders previews on animation frames, even when the test window is covered.
  win.webContents.setBackgroundThrottling(false);
  const js=(fn,...args)=>win.webContents.executeJavaScript('('+fn.toString()+')(...'+JSON.stringify(args)+')',true);
  const run=(name,body)=>body().then(details=>state.push({name,ok:true,details})).catch(e=>state.push({name,ok:false,message:e.message})).finally(report);
  const press=(selector)=>js(sel=>document.querySelector(sel).click(),selector);
  const nav=async(page,sel)=>{await press('a[data-page="'+page+'"]');await until(()=>js(x=>!!document.querySelector(x),sel),page);};
  const ipc=(name,body)=>js((n,b)=>window.careerDesktop.request(n,b),name,body);
  const text=(sel)=>js(s=>document.querySelector(s)?.textContent??'',sel);
  const value=(sel)=>js(s=>document.querySelector(s)?.value??'',sel);
  const put=(sel,v,event='input')=>js((s,v,e)=>{const el=document.querySelector(s);el.value=v;el.dispatchEvent(new Event(e,{bubbles:true}));},sel,v,event);
  const previewInSystem=async(name,bytes)=>{
    const platformOpen=shell.openPath;
    let path;
    shell.openPath=async selected=>{path=selected;return '';};
    try {
      await press('[data-action=preview-resume]');
      await until(()=>path,'系统默认应用打开 '+name);
      assert.equal(basename(path),name);
      assert.deepEqual(readFileSync(path),Buffer.from(bytes));
      assert.equal(await js(()=>document.querySelector('dialog').open),false);
    } finally { shell.openPath=platformOpen; }
  };
  const discardAndNavigate=async(page,selector)=>{
    await press('a[data-page="'+page+'"]');
    await until(async()=> (await text('#dialog-title'))==='求职资料尚未保存','离开页面前提示未保存');
    await press('[data-action=discard-profile-draft]');
    await until(()=>js(x=>!!document.querySelector(x),selector),page);
  };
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
    assert.ok(Number(await value('#profile-progress progress')) > 0, '完成度应使用本次解析结果');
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
    await previewInSystem('fixture.md',markdown);
    await press('[data-action=manual-profile]');
    assert.equal(await value('#profile-form [name=titles]'),'手填草稿岗位');
    await press('[data-action=resume-profile]');
    await upload('bill.txt','月度水费账单\n本期用量：12 吨\n应缴金额：60 元\n请于下月缴费。','text/plain');
    await until(async()=> (await text('.resume-file-error')).includes('未检测到足够的简历信息'),'账单提示');
    assert.match(await text('.resume-file-error'),/重新上传/);
    assert.match(await text('#selected-resume'),/fixture\.md.*已解析/s);
    await previewInSystem('fixture.md',markdown);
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
    await previewInSystem('fixture.html',html);
    await put('[name=work-0-department]','待再核对');
    await press('[data-action=reparse-resume]');
    await until(async()=> (await value('[name=work-0-department]'))==='研发部','从简历原文恢复经历字段');
    await press('#profile-form button[value=save]');
    await until(async()=> (await text('#dialog-title'))==='求职资料待补充','保存并匹配前提示简历缺项');
    assert.match(await text('#dialog-content'),/最高学历/);
    await press('[data-action=match-incomplete-profile]');
    await until(async()=> (await ipc('state')).profile.workHistory[0]?.department==='研发部','保存求职条件');
    const savedTitles=(await ipc('state')).profile.titles.join('，');
    await until(()=>js(()=>!document.querySelector('#profile-panel').open),'保存后收起资料面板');
    await press('#profile-panel > summary');
    await until(()=>js(()=>document.querySelector('#profile-form [name=titles]')?.getClientRects().length),'首次展开已保存简历');
    assert.equal(await value('#profile-form [name=titles]'),savedTitles);
    assert.ok(await js(()=>document.querySelector('#resume-intake').hidden));
    assert.deepEqual(await js(()=>[...document.querySelectorAll('#selected-resume .actions button')].map(button=>button.textContent.trim())),
      ['预览','重新上传','移除']);
    assert.ok(await js(()=>document.querySelector('#resume-drop').hidden));
    await press('[data-action=manual-profile]');
    assert.match(await text('#selected-resume'),/fixture\.html/);
    await previewInSystem('fixture.html',html);
    assert.equal((await ipc('tasks')).tasks.length,0);
    return '拖放 Markdown、选择 HTML 与账单、上海 16 区、草稿和滚动位置、解析结果和预览';
  });
  await run('Excel、PPTX、双栏 PDF、图片和扫描 PDF 的桌面上传',async()=>{
    await press('[data-action=resume-profile]');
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
    const workbook=spreadsheetResumeFixture(), slides=slidesResumeFixture();
    await upload('workbook.xlsx',workbook,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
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
      assert.ok(await js(()=>['#profile-form','.resume-private','.work-list','#selected-resume .resume-file'].every(selector=>{
        const node=document.querySelector(selector);
        return node.clientWidth>0 && node.scrollWidth<=node.clientWidth+1;
      })),'个人资料和工作卡片应适应窄窗口宽度');
    } finally { win.setSize(...size); }
    await previewInSystem('workbook.xlsx',workbook);
    await upload('slides.pptx',slides,'application/vnd.openxmlformats-officedocument.presentationml.presentation');
    assert.match(await text('.work-list'),/合成企业.*更新报表/s);
    await previewInSystem('slides.pptx',slides);
    await upload('columns.pdf',textPdfResumeFixture(),'application/pdf');
    assert.match(await text('#resume-skills'),/Python.*SQL/s);
    assert.match(await text('.work-list'),/Example Systems Inc\..*Reduced downtime\./s);
    await press('[data-action=preview-resume]');
    let pdfStatus;
    await until(async()=>{
      pdfStatus=await text('.pdf-page-counter');
      if (pdfStatus.includes('无法预览')) throw new Error(pdfStatus);
      return /1 \/ 1/.test(pdfStatus);
    },'PDF 原件预览',30000).catch(async error=>{
      throw new Error(error.message+' · '+(await text('#dialog-title'))+' · '+pdfStatus);
    });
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
  if (await js(()=>document.querySelector('#profile-unsaved')?.hidden===false)) {
    await js(()=>document.querySelector('dialog').close());
    await discardAndNavigate('sources','#import-list');
  }
  await run('定时任务三模式、来源选择、重复排队和接管恢复',async()=>{
    const first=(await ipc('state')).profile;
    await ipc('profile',{id:first.id,name:'上海数据方向',titles:['数据分析师']});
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
  await run('来源浏览、登录确认、提取、入库与跟进',async()=>{
    await nav('sources','#account-list');
    const account='.source-row[data-source-key=qa-second]';
    const paste=account+' [data-action=account-paste]';
    await until(()=>js(s=>!!document.querySelector(s),paste),'来源卡片');
    assert.equal(await js(()=>document.querySelector('.workspace-heading a[href="#tasks"]')),null);
    assert.ok(await js(()=>Boolean(document.querySelector('.source-sync-panel a[href="#tasks"]'))));
    await press(account+' [data-action=account-browse]');
    const sourceWindow=await until(()=>BrowserWindow.getAllWindows().find(window=>window!==win && window.webContents.getURL()==='https://jobs.example.org/'),'已打开测试来源');
    const accountState=async()=> (await ipc('accounts')).accounts.find(source=>source.id==='qa-second');
    assert.equal((await accountState()).loginPending,false);
    await until(()=>js(s=>!!document.querySelector(s),account+' [data-action=account-login]'),'浏览中仍能打开登录');
    await press(account+' [data-action=account-login]');
    await until(()=>js(s=>!!document.querySelector(s),account+' [data-action=account-confirm]'),'待确认登录');
    assert.equal((await accountState()).loginPending,true);
    await press(account+' [data-action=account-confirm]');
    await until(async()=>{const state=await accountState();return state.authenticated&&!state.loginPending;},'登录状态已确认');
    await sourceWindow.webContents.executeJavaScript('document.querySelector("#fixture-detail").click()');
    await until(()=>sourceWindow.webContents.getURL().endsWith('/jobs/2'),'测试原站详情');
    await press(account+' [data-action=account-capture]');
    await until(async()=> (await value('[data-clip-field=title]'))==='待跟进岗位','提取当前页结果');
    assert.equal((await ipc('jobs?view=collected-all&source=qa-second')).count,0);
    await js(()=>document.querySelector('dialog').close());
    await press(paste);
    await put('form[data-form=source-link] [name=url]','https://jobs.example.org/jobs/2');
    await press('form[data-form=source-link] button[value=capture]');
    await until(async()=> (await value('[data-clip-field=title]'))==='待跟进岗位','粘贴链接提取结果');
    assert.equal((await ipc('jobs?view=collected-all&source=qa-second')).count,0);
    await press('form[data-form=desktop-clip] button[type=submit]');
    const imported=await until(async()=> (await ipc('jobs?view=collected-all&source=qa-second')).items[0],'核对后入库');
    await until(()=>js(()=>location.hash==='#jobs' && !!document.querySelector('#job-results')),'入库后进入岗位看板');
    for (const source of BrowserWindow.getAllWindows().filter(source=>source!==win)) source.close();
    await nav('sources','#account-list');
    await until(()=>js(s=>!!document.querySelector(s),account+' [data-action=account-jobs]'),'来源已导入计数');
    await press(account+' [data-action=account-jobs]');
    const detail=`[data-action=detail][data-id="${imported.id}"]`;
    await until(()=>js(s=>!!document.querySelector(s),detail),'导入看板');
    await press(detail);
    const tracking='form[data-form=tracking]';
    await until(()=>js(s=>document.querySelector('dialog').open&&!!document.querySelector(s),tracking),'跟进表单');
    assert.equal(await text('#dialog-title'),'待跟进岗位');
    const submitted=await js(selector=>{
      const form=document.querySelector(selector);
      // A close event queued by the preceding dialog can arrive after this one opens.
      form.closest('dialog').dispatchEvent(new Event('close'));
      form.elements.status.value='applied';
      form.elements.status.dispatchEvent(new Event('change',{bubbles:true}));
      form.elements.nextFollowUp.value='2024-02-29';
      form.elements.note.value='已核对岗位';
      const values=Object.fromEntries(new FormData(form));
      form.querySelector('button[type=submit]').click();
      return values;
    },tracking);
    assert.deepEqual(submitted,{status:'applied',nextFollowUp:'2024-02-29',note:'已核对岗位'});
    const due=await until(async()=>{
      const error=await js(()=>{const toast=document.querySelector('#dialog-toast');return !toast.hidden&&toast.classList.contains('error')?toast.textContent:'';});
      if (error) throw new Error(error);
      const {items}=await ipc('jobs?view=due&source=qa-second');return items[0];
    },'到期岗位出现',15000).catch(async error=>{
      const {track}=await ipc('detail?id='+imported.id);
      throw new Error(`${error.message}（当前状态 ${track.status}，跟进日期 ${track.nextFollowUp || '空'}）`);
    });
    assert.equal(due.title,'待跟进岗位');
    await js(()=>document.querySelector('dialog').close());
    await nav('tracker','#job-results');
    assert.equal((await ipc('detail?id='+due.id)).track.note,'已核对岗位');
    await nav('sources','#source-sync-list');
    const revoke='.source-sync-item[data-source-key=qa-second] [data-action=adapter-revoke]';
    await until(()=>js(s=>!!document.querySelector(s),revoke),'授权同步管理');
    await press(revoke);
    assert.equal((await accountState()).mode,'authorized');
    await press('[data-action=adapter-revoke-confirm]');
    await until(async()=> (await accountState()).mode==='browse','确认撤销后可继续浏览');
    assert.ok(await js(s=>!!document.querySelector(s),paste));
    const mini='.source-import-card[data-source-key=mini-share-manual] [data-action=source-mini]';
    await until(()=>js(s=>!!document.querySelector(s),mini),'小程序导入入口');
    await press(mini);
    const miniForm='form[data-form=desktop-mini]';
    const share = new URL('https://wxaurl.cn/qa');
    share.search = new URLSearchParams({title:'分享导入岗位',company:'测试公司',city:'上海',jobId:'qa-share'});
    await put(miniForm+' [name=url]',share.href);
    await press(miniForm+' button[type=submit]');
    await until(async()=> (await value('[data-clip-field=title]'))==='分享导入岗位','核对小程序分享');
    await press('form[data-form=desktop-clip] button[type=submit]');
    await until(async()=> (await ipc('jobs?view=collected-all&source=mini-share-manual')).count===1,'分享岗位入库');
    await until(()=>js(()=>location.hash==='#jobs' && !!document.querySelector('#job-results')),'分享岗位看板');
    return '区分打开原站与待登录，提取、粘贴、核对入库、查看、跟进、确认撤权、导入分享';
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
    await js(()=>document.querySelector('dialog').close());
    const profileId=(await ipc('model/profiles')).activeProfileId;
    const card=`.model-profile[data-profile-id="${profileId}"]`;
    const cardTest=`${card} [data-action=model-profile-test]`;
    await until(()=>js(s=>!!document.querySelector(s),cardTest),'已保存模型测试按钮');
    const openNewModel=async()=>{
      await press('[data-action=model-config]');
      await until(async()=> (await text('#dialog-title'))==='添加模型','添加模型弹窗');
    };
    const assertBlankProbe=async()=>{
      assert.doesNotMatch(await text('#dialog-content'),/上次测试|连接通过|测试连接失败/);
      assert.equal(await js(()=>document.querySelector('#model-test-result')===null && document.querySelector('#dialog-toast').hidden),true);
      assert.equal(await value(field('model')),'');
    };
    let releaseProbe;
    holdModelProbe = new Promise(resolve=>{releaseProbe=resolve;});
    const requestsBefore=auths.length;
    try {
      await press(cardTest);
      await until(()=>auths.length>requestsBefore,'卡片测试请求进行中');
      await openNewModel();
      await assertBlankProbe();
    } finally {
      holdModelProbe=undefined;
      releaseProbe();
    }
    await until(async()=> (await text(`${card} .model-test-state`)).includes('上次测试：通过'),'结果留在模型卡片');
    await assertBlankProbe();
    await js(()=>document.querySelector('dialog').close());
    await openNewModel();
    await assertBlankProbe();
    await js(()=>document.querySelector('dialog').close());
    await nav('sources','#import-list');
    await until(()=>js(()=>!!document.querySelector('[data-action=source-article]')),'招聘文章导入入口');
    await press('[data-action=source-article]');
    const articleForm='form[data-form=desktop-article]';
    await put(articleForm+' [name=url]','https://mp.weixin.qq.com/s/career-radar-fixture');
    await put(articleForm+' [name=text]','招聘文章回归样本，发布文章导入岗位，负责报表核对。');
    await press(articleForm+' [name=allowed]');
    await press(articleForm+' button[type=submit]');
    await until(async()=> (await value('[data-clip-field=title]'))==='文章导入岗位','文章提取并核对');
    await press('form[data-form=desktop-clip] button[type=submit]');
    await until(async()=> (await ipc('jobs?view=collected-all&source=article-manual')).count===1,'文章岗位入库');
    return '模型配置、密钥替换、卡片与弹窗结果隔离、文章授权提取和核对入库';
  });
  await run('手动资料首次展开、缺项定位、草稿保护和窗口关闭',async()=>{
    const manual=(await ipc('profile',{name:'手动资料回归',titles:['数据分析师'],matchBasis:'manual'})).profile;
    await ipc('profile/select',{id:manual.id});
    await win.webContents.loadURL('career://workbench/public/index.html');
    await until(()=>js(()=>document.querySelector('#profile-panel')?.open===false),'冷启动收起已保存方向');
    assert.equal(await value('#profile-progress progress'),17);
    await press('#profile-panel > summary');
    await until(()=>js(()=>document.querySelector('#profile-form [name=titles]')?.getClientRects().length),'首次点击即显示手动表单');
    assert.equal(await value('#profile-form [name=titles]'),'数据分析师');
    assert.ok(await js(()=>document.querySelector('#resume-intake').hidden));
    await press('#profile-form button[value=save]');
    await until(async()=> (await text('#dialog-title'))==='求职资料待补充','匹配前列出缺项');
    assert.match(await text('#dialog-content'),/工作地点.*工作年限.*最高学历.*职业技能.*工作或项目经历/s);
    await press('[data-action=edit-incomplete-profile]');
    assert.equal(await js(()=>document.activeElement.name),'cities');
    await put('[name=cities]','上海');
    await put('[name=years]','0');
    await put('[name=education]','bachelor','change');
    await put('[name=skills]','SQL');
    await press('[data-action=add-work]');
    assert.equal(await js(()=>document.activeElement.name),'work-0-title');
    await put('[name=work-0-company]','测试单位');
    await put('[name=work-0-duties]','核对经营指标');
    assert.equal(await value('#profile-progress progress'),100);
    await press('[data-action=edit-work]');
    assert.ok(await js(()=>document.querySelector('.work-editor').hidden));
    await press('[data-action=edit-work]');
    assert.equal(await js(()=>document.activeElement.name),'work-0-title');
    await press('a[data-page=sources]');
    await until(async()=> (await text('#dialog-title'))==='求职资料尚未保存','切换页面提示');
    await press('[data-action=keep-profile-draft]');
    assert.equal(await value('[name=work-0-company]'),'测试单位');
    assert.equal((await ipc('state')).profile.workHistory.length,0);
    const showMessageBox=dialog.showMessageBoxSync;
    let closePrompt;
    dialog.showMessageBoxSync=(window,options)=>{
      if (options?.title!=='求职资料尚未保存') return showMessageBox(window,options);
      closePrompt=options;
      return 0;
    };
    try {
      app.quit();
      await until(()=>closePrompt,'关闭桌面触发原生确认');
      assert.deepEqual(closePrompt.buttons,['返回保存','放弃修改并关闭']);
      assert.equal(await value('[name=work-0-company]'),'测试单位');
      assert.equal((await ipc('state')).profile.id,manual.id);
    } finally { dialog.showMessageBoxSync=showMessageBox; }
    await press('#profile-form button[value=save]');
    await until(async()=> (await ipc('state')).profile.workHistory[0]?.company==='测试单位','保存手动工作经历');
    await until(()=>js(()=>!document.querySelector('#profile-panel').open),'保存后返回岗位看板');
    assert.ok(await js(()=>document.querySelector('#profile-unsaved').hidden));
    await nav('sources','#import-list');
    return '冷启动手动表单、0 年有效、100% 实时更新、编辑聚焦、缺项弹窗、切页和退出保护';
  });
  await run('保存 DOCX 原件、文件名与格式，重开后交给系统预览',async()=>{
    const profile=(await ipc('state')).profile;
    const legacyText='简历旧记录：负责核对经营指标与编制报告。';
    const fileName='测试候选人－项目简历.docx';
    const original=join(directory,fileName);
    const moved=join(directory,'已移动简历.docx');
    const originalBytes=wordResumeFixture();
    writeFileSync(original,originalBytes);
    const reopen=async()=>{
      await win.webContents.loadURL('career://workbench/public/index.html');
      await until(()=>js(()=>document.querySelector('#profile-panel')?.open===false),'重新读取已保存资料');
      await press('#profile-panel > summary');
      await until(()=>js(()=>document.querySelector('#profile-form')?.getClientRects().length),'首次打开已保存表单');
    };
    const actions=()=>js(()=>[...document.querySelectorAll('#selected-resume .actions button')].map(button=>button.textContent.trim()));
    const visibleActions=['预览','重新上传','移除'];
    await ipc('profile',{id:profile.id,matchBasis:'resume',resumeSource:legacyText});
    await reopen();
    assert.match(await text('#selected-resume'),/仅保存了简历文字/);
    assert.deepEqual(await actions(),visibleActions);
    assert.ok(await js(()=>document.querySelector('#resume-drop').hidden));
    await press('[data-action=preview-resume]');
    assert.match(await text('#dialog-content'),/核对经营指标与编制报告/);
    await js(()=>document.querySelector('dialog').close());

    const debuggerSession=win.webContents.debugger;
    debuggerSession.attach('1.3');
    let chooser;
    const onMessage=(_event,method,params)=>{if(method==='Page.fileChooserOpened')chooser=params;};
    debuggerSession.on('message',onMessage);
    try {
      await debuggerSession.sendCommand('Page.enable');
      await debuggerSession.sendCommand('Page.setInterceptFileChooserDialog',{enabled:true});
      await press('[data-action=replace-resume]');
      await until(()=>chooser?.backendNodeId,'重新上传打开文件选择器');
      await debuggerSession.sendCommand('DOM.setFileInputFiles',{files:[original],backendNodeId:chooser.backendNodeId});
    } finally {
      debuggerSession.off('message',onMessage);
      debuggerSession.detach();
    }
    await until(async()=> (await text('#selected-resume')).includes('已解析，待保存'),'实际本机 DOCX 解析');
    assert.equal(await text('#selected-resume strong'),fileName);
    assert.equal(await text('#selected-resume .resume-file-format'),'DOCX');
    await previewInSystem(fileName,originalBytes);
    await press('#profile-form button[value=save]');
    await until(()=>js(()=>!document.querySelector('#profile-panel').open ||
      !!document.querySelector('[data-action="match-incomplete-profile"]')),'提交简历');
    if (await js(()=>!!document.querySelector('[data-action="match-incomplete-profile"]'))) {
      await press('[data-action=match-incomplete-profile]');
    }
    await until(()=>js(()=>!document.querySelector('#profile-panel').open),'保存完成');
    const link=await js(id=>window.careerDesktop.resumeLinkInfo(id),profile.id);
    assert.equal(link?.name,fileName);
    assert.equal(link.available,true);

    await reopen();
    assert.ok(await js(()=>document.querySelector('#resume-intake').hidden));
    assert.deepEqual(await actions(),visibleActions);
    assert.equal(await text('#selected-resume strong'),fileName);
    assert.equal(await text('#selected-resume .resume-file-format'),'DOCX');
    assert.match(await text('#selected-resume'),/已保存/);
    await previewInSystem(fileName,originalBytes);

    renameSync(original,moved);
    try {
      await reopen();
      assert.equal(await text('#selected-resume strong'),fileName);
      assert.equal(await text('#selected-resume .resume-file-format'),'DOCX');
      assert.deepEqual(await actions(),visibleActions);
      await previewInSystem(fileName,originalBytes);
    } finally { renameSync(moved,original); }

    await reopen();
    await press('[data-action=remove-resume]');
    assert.equal(await text('#dialog-title'),'移除简历？');
    await press('[data-action=cancel-resume-removal]');
    assert.equal(await text('#selected-resume strong'),fileName);
    await press('[data-action=remove-resume]');
    await press('[data-action=confirm-resume-removal]');
    await until(()=>js(()=>document.querySelector('#selected-resume').hidden),'移除后简历卡片消失');
    assert.deepEqual(readFileSync(original),originalBytes);
    const stripped=(await ipc('state')).profile;
    assert.equal(stripped.resumeSource,'');
    assert.ok(stripped.workHistory.some(entry=>entry.company.includes('示例科技有限公司')));
    await reopen();
    assert.deepEqual(await actions(),[]);

    await ipc('profile',{id:profile.id,resumeSource:legacyText});
    await reopen();
    assert.deepEqual(await actions(),visibleActions);
    await press('[data-action=remove-resume]');
    await press('[data-action=confirm-resume-removal]');
    await until(()=>js(()=>document.querySelector('#selected-resume').hidden),'仅有文字的旧简历也可移除');
    await reopen();
    assert.deepEqual(await actions(),[]);
    assert.equal((await ipc('state')).profile.resumeSource,'');
    return '原文件名及 DOCX 格式、系统应用打开相同字节、原文件移动后仍可打开副本、移除保留已填资料';
  });
} catch(e) {
  state.push({name:'启动',ok:false,message:e.message});
} finally {
  clearTimeout(watchdog);
  report();
  server.closeAllConnections();
  server.close();
  if(state.some(r=>!r.ok))process.exitCode=1;
  for(const window of BrowserWindow.getAllWindows()) {
    if (state.some(row=>!row.ok)) window.destroy();
    else window.close();
  }
}


});
