import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import electron from 'electron';

const root = resolve(import.meta.dirname,'..');
const temporary = realpathSync(tmpdir());
const directory = mkdtempSync(join(temporary,'career-desktop-qa-'));
const target = process.env.CAREER_DESKTOP_QA_REPORT || resolve(root,'data','desktop-qa.json');
const result = { time:new Date().toISOString(), cases:[] };
mkdirSync(dirname(target),{recursive:true});
const writeReport = () => writeFileSync(target,JSON.stringify(result,null,2));
writeReport();
mkdirSync(join(directory,'electron'));
const env = {...process.env,CAREER_DESKTOP_QA_PATH:directory};
delete env.ELECTRON_RUN_AS_NODE;
try {
  const phases = process.argv.includes('--domestic-only') ? ['domestic-sites'] : process.argv.includes('--workbench-only') ? ['workbench'] :
    process.argv.includes('--check-public-source') ? ['workbench','browser','restart','domestic-sites'] : ['workbench','browser','restart'];
  const argsFor = {workbench:'--verify-workbench',restart:'--verify-restart','domestic-sites':'--verify-domestic-sites'};
  const success = {workbench:'工作台的简历、采集、定时、模型与跟进通过。', browser:'真实窗口提取、验证恢复和释放通过。',
    restart:'重启后会话隔离和岗位落盘通过。','domestic-sites':'七个国内来源均检出公开页岗位。'};
  for (const phase of phases) {
    if (phase==='restart' && !result.cases.find(item=>item.phase==='browser')?.lifecycle) continue;
    const args = argsFor[phase] ? [argsFor[phase]] : [];
    const child = spawn(electron,[import.meta.dirname,'--enable-logging=stderr',...args],{
      cwd:root,env,stdio:['ignore','ignore','pipe'],
    });
    let stderr = '';
    child.stderr.setEncoding('utf8');
    child.stderr.on('data',text=>{
      stderr=(stderr+text).slice(-4000);
      if(stderr.includes('install_dir_access.cc'))child.kill();
    });
    const timer = setTimeout(()=>child.kill(),['domestic-sites','workbench'].includes(phase)?90000:45000);
    let code;
    try {
      code = await new Promise((resolve,reject)=>{ child.once('error',reject); child.once('close',resolve); });
    } finally { clearTimeout(timer); }
    let check;
    try { check = JSON.parse(readFileSync(join(directory,phase+'.json'),'utf8')); }
    catch { check = {phase,ok:false,message:stderr.trim() || '测试窗口未完成启动'}; }
    result.cases.push(check);
    for(const site of check.sites||[]) console.log(`${site.name} · ${site.status}${site.rows?' · '+site.rows+' 条':''}`);
    for(const item of check.checks||[]) console.log(`${item.name} · ${item.ok?'通过':item.message||'未通过'}`);
    if (code!==0 || !check.ok) {
      check.ok=false;
      console.error(phase + '未通过。' + (check.message || 'Electron 退出代码 ' + code));
    } else {
      console.log(success[phase]);
    }
    writeReport();
  }
  result.ok=result.cases.length===phases.length && result.cases.every(item=>item.ok);
  if (!result.ok) process.exitCode=1;
} catch(error) {
  result.ok=false;
  result.error=error.message;
  console.error('桌面自测未完成。' + error.message);
  process.exitCode=1;
} finally {
  writeReport();
  console.log('报告已写入 ' + target);
  const resolved = realpathSync(directory);
  if (resolved === directory && dirname(resolved) === temporary) rmSync(resolved,{recursive:true,force:true});
}

