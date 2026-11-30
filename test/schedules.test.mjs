import assert from 'node:assert/strict';
import test from 'node:test';
import { openStore } from '../lib/store.mjs';
import { createSchedules } from '../lib/schedules.mjs';
import { startScheduler } from '../lib/scheduler.mjs';

const rule={id:'authorized',name:'授权招聘来源',mode:'authorized',domains:['jobs.example.org'],
  startUrl:'https://jobs.example.org/search',search:{title:'q',city:'city'},maxPages:1};
const secondRule={...rule,id:'second',name:'另一授权来源'};

function fixture(t) {
  const store=openStore(':memory:');
  let at=new Date('2026-11-27T01:59:00Z'), allowed=[rule,secondRule], schedules;
  const scheduler=startScheduler({store,rules:()=>allowed,sessions:{},notify:()=>schedules?.progress(scheduler.list())});
  schedules=createSchedules({store,scheduler,sources:()=>allowed,notify(){},now:()=>at});
  t.after(async()=>{await scheduler.close();store.close();});
  const profile=(name,title,city)=>store.updateProfile({name,titles:[title],cities:[city],matchBasis:'manual'});
  return {store,scheduler,schedules,profile,at:value=>{at=new Date(value);},allow:rules=>{allowed=rules;}};
}

test('迁移已有计划，保留方向和来源且拦截空画像、过期授权与跨天时段',t=>{
  const {store,schedules,profile}=fixture(t);
  const blank=store.activeProfile().id;
  const direction=profile('上海数据方向','数据分析师','上海');
  store.putSetting('schedule',{mode:'off',profileId:direction.id,sourceIds:[rule.id],lastRun:{at:'2026-11-26T01:00:00Z',trigger:'manual',started:[rule.name],skipped:[]}});
  const {schedules:[legacy],directions,scheduleRuns}=schedules.snapshot();
  assert.deepEqual([legacy.id,legacy.profileId,legacy.sourceIds],['legacy',direction.id,[rule.id]]);
  assert.equal(scheduleRuns[0].trigger,'manual');
  assert.equal(directions.find(item=>item.id===blank).eligible,false);
  const fields={id:legacy.id,name:'早间数据岗',mode:'off',sourceIds:[rule.id],profileId:direction.id};
  assert.throws(()=>schedules.save({...fields,profileId:blank}),/有效求职意向/);
  assert.throws(()=>schedules.save({...fields,sourceIds:[],paused:true}),/同步来源/);
  assert.throws(()=>schedules.save({...fields,sourceIds:['revoked']}),/失去授权/);
  assert.throws(()=>schedules.save({...fields,mode:'window',start:'22:00',end:'02:00'}),/同一天/);
  assert.equal(schedules.save(fields).id,'legacy');
  assert.equal(schedules.snapshot().schedules.length,1);
  schedules.remove('legacy');
  assert.equal(schedules.snapshot().schedules.length,0);
  assert.equal(schedules.snapshot().scheduleRuns.length,1);
});

test('固定计划按北京时间各触发一次，重复方向跳过，不同方向各自排队并可取消或继续',t=>{
  const {schedules,scheduler,profile,at}=fixture(t);
  const first=profile('上海数据方向','数据分析师','上海');
  const second=profile('西安产品方向','产品经理','西安');
  const save=(name,profileId)=>schedules.save({name,mode:'fixed',start:'10:00',profileId,sourceIds:[rule.id]});
  const plan=save('上海计划',first.id);
  const another=save('西安计划',second.id);
  at('2026-11-27T02:00:21Z');
  schedules.tick();
  schedules.tick();
  let plans=schedules.snapshot();
  assert.deepEqual(plans.schedules.map(item=>item.nextAt),['2026-11-28T02:00:00.000Z','2026-11-28T02:00:00.000Z']);
  assert.equal(plans.scheduleRuns.length,2);
  const [firstTask,secondTask]=scheduler.list();
  assert.deepEqual([firstTask.profileId,secondTask.profileId],[first.id,second.id]);
  assert.equal(new URL(secondTask.url).searchParams.get('q'),'产品经理');
  assert.equal(new URL(secondTask.url).searchParams.get('city'),'西安');
  assert.deepEqual(schedules.run(plan.id),{started:[],skipped:[rule.name]});
  plans=schedules.snapshot();
  assert.match(plans.scheduleRuns[0].skipped[0].reason,/同一方向/);
  scheduler.pause(secondTask.id);
  assert.equal(schedules.snapshot().scheduleRuns.find(run=>run.planId===another.id).tasks[0].status,'suspended');
  scheduler.resume(secondTask.id);
  scheduler.cancel(secondTask.id);
  const archived=schedules.snapshot().scheduleRuns.find(run=>run.planId===another.id);
  assert.equal(archived.tasks[0].status,'cancelled');
  schedules.setPaused(another.id,true);
  assert.equal(schedules.snapshot().schedules.find(item=>item.id===another.id).nextAt,null);
  schedules.setPaused(another.id,false);
  assert.equal(schedules.snapshot().schedules.find(item=>item.id===another.id).nextAt,'2026-11-28T02:00:00.000Z');
});

test('定时任务汇总简历解析出的意向，并支持一份计划选择多个意向',t=>{
  const {store,schedules,scheduler}=fixture(t);
  store.putSetting('resumeLibrary',[
    {id:'resume-a',name:'数据简历.docx',parsed:{name:'数据方向',titles:['数据分析师'],cities:['上海'],matchBasis:'manual'}},
    {id:'resume-b',name:'产品简历.docx',parsed:{name:'产品方向',titles:['产品经理'],cities:['西安'],matchBasis:'manual'}},
  ]);
  const duplicate=store.updateProfile({name:'重复数据方向',titles:['数据分析师'],cities:['上海'],matchBasis:'manual'});
  const {directions}=schedules.snapshot();
  assert.deepEqual(directions.filter(item=>item.id==='resume-a' || item.id==='resume-b').map(item=>item.name),['数据方向','产品方向']);
  assert.equal(directions.some(item=>item.id===duplicate.id),false);
  const plan=schedules.save({name:'双意向计划',mode:'fixed',start:'10:00',profileIds:[duplicate.id,'resume-b'],sourceIds:[rule.id]});
  assert.deepEqual(plan.profileIds,['resume-a','resume-b']);
  assert.deepEqual(schedules.run(plan.id).started,[rule.name]);
  assert.deepEqual(scheduler.list().map(item=>item.profileId).sort(),['resume-a','resume-b']);
});

test('已命名的求职方案关联上传简历时，定时任务优先保留方案自身标识与名称',t=>{
  const {store,schedules}=fixture(t);
  const saved=store.updateProfile({name:'上海数据方向',titles:['数据分析师'],cities:['上海'],resumeIds:['resume-owned'],matchBasis:'resume'});
  store.putSetting('resumeLibrary',[
    {id:'resume-owned',name:'简历.html',parsed:{id:saved.id,name:'我的求职方向',titles:['数据分析师'],cities:['上海'],matchBasis:'resume'}},
  ]);
  const {directions}=schedules.snapshot();
  const hit=directions.find(item=>item.id===saved.id);
  assert.ok(hit);
  assert.equal(hit.name,'上海数据方向');
  assert.equal(directions.some(item=>item.id==='resume-owned'),false);
});

test('时段内补上触发，同一天错过固定分钟会记下原因，撤回授权后跳过相应来源',t=>{
  const {schedules,scheduler,profile,allow,at}=fixture(t);
  const direction=profile('上海数据方向','分析师','上海');
  const plan=schedules.save({name:'早间范围',mode:'window',start:'10:00',end:'10:10',profileId:direction.id,sourceIds:[rule.id,secondRule.id]});
  const late=schedules.save({name:'固定时间',mode:'fixed',start:'10:02',profileId:direction.id,sourceIds:[rule.id]});
  assert.ok(plan.nextAt>='2026-11-27T02:00:00.000Z' && plan.nextAt<='2026-11-27T02:10:00.000Z');
  allow([rule]);
  at('2026-11-27T02:10:31Z');
  schedules.tick();
  const runs=schedules.snapshot().scheduleRuns;
  const windowed=runs.find(run=>run.planId===plan.id);
  assert.equal(windowed.tasks.length,1);
  assert.deepEqual(windowed.skipped,[{id:secondRule.id,name:secondRule.name,reason:'来源的自动同步授权已失效'}]);
  assert.equal(runs.find(run=>run.planId===late.id).reason,'已错过当天运行时间');
  const task=scheduler.list()[0];
  scheduler.cancel(task.id);
  allow([]);
  assert.throws(()=>schedules.run(plan.id),/没有可运行/);
  assert.equal(scheduler.list().length,1);
});
