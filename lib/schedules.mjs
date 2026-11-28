import { randomUUID } from 'node:crypto';
import { matchingTitles } from './match.mjs';
import { defaultSchedule, localDay, nextSchedule } from './store.mjs';
import { clean } from './text.mjs';

const terminal = new Set(['done','cancelled']);
const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const modes = ['off','fixed','window'];
const minuteAt = (day,time) => Date.parse(`${day}T${time}:00+08:00`);
const atMinute = date => new Date(Math.floor(date.getTime()/60000)*60000);

export function createSchedules({ store,scheduler,sources,notify,now=()=>new Date() }) {
  function plans() {
    const saved=store.getSetting('schedulePlans');
    if (saved) return saved;
    const legacy=store.getSetting('schedule');
    if (!legacy) return [];
    return [{...defaultSchedule,...legacy,id:'legacy',name:'岗位同步',sourceIds:legacy.sourceIds ?? []}];
  }

  function directions() {
    return store.getProfiles().map(profile=>{
      const titles=matchingTitles(profile);
      return {id:profile.id,name:profile.name,titles,cities:profile.cities,districts:profile.districts,regions:profile.regions,
        minSalary:profile.minSalary,maxSalary:profile.maxSalary,currency:profile.currency,period:profile.period,
        eligible:Boolean(titles.length || profile.cities.length || profile.regions.length || profile.minSalary ||
          profile.maxSalary || profile.type || profile.remote==='only' || profile.maxDegree ||
          (profile.matchBasis!=='manual' && (profile.skills.length || profile.education)))};
    });
  }

  const history=()=>store.getSetting('scheduleRuns',[]);
  function replace(plan) {
    const current=plans();
    store.putSetting('schedulePlans',current.some(item=>item.id===plan.id) ? current.map(item=>item.id===plan.id?plan:item) : [...current,plan]);
  }

  function snapshot() {
    const runs=[...history()];
    const previous=store.getSetting('schedule')?.lastRun;
    if (previous?.at && !runs.some(run=>run.planId==='legacy' && run.at===previous.at)) {
      runs.push({id:'legacy-run',planId:'legacy',name:'岗位同步',direction:'旧版运行记录',at:previous.at,
        trigger:previous.trigger,tasks:[],skipped:[],reason:`已排队 ${previous.started?.length ?? 0} 个来源，跳过 ${previous.skipped?.length ?? 0} 个来源`});
    }
    return {schedules:plans(),directions:directions(),scheduleRuns:runs};
  }

  function save(body) {
    const previous=plans().find(item=>item.id===body.id);
    if (body.id && !previous) throw new Error('这份计划已不可用，请重新选择。');
    if (!previous && plans().length>=20) throw new Error('最多可保存 20 份定时计划。');
    const name=clean(body.name,80);
    if (!name) throw new Error('请输入任务名称。');
    if (plans().some(item=>item.id!==body.id && item.name.toLowerCase()===name.toLowerCase())) throw new Error('已有同名任务。');
    const mode=body.mode, start=body.start||previous?.start||defaultSchedule.start, end=body.end||previous?.end||defaultSchedule.end;
    if (!modes.includes(mode) || !timePattern.test(start) || !timePattern.test(end) || (mode==='window' && start>=end)) {
      throw new Error('请核对运行时间，时段结束须晚于开始，且在同一天。');
    }
    const direction=directions().find(item=>item.id===body.profileId && item.eligible);
    if (!direction) throw new Error('请先在岗位匹配中保存有条件的求职方向，再选择该方向。');
    const sourceIds=[...new Set(Array.isArray(body.sourceIds)?body.sourceIds:[])];
    const selected=sources().filter(item=>sourceIds.includes(item.id));
    if (sourceIds.length!==selected.length) throw new Error('部分同步来源已失去授权，请更新勾选后保存。');
    // 允许「先保存、暂不启用」的草稿计划（无来源），但启用状态下必须有可运行来源。
    if (!sourceIds.length && body.paused!==true) throw new Error('请勾选至少一个当前仍获授权的同步来源；也可以勾选「保存后暂不启用」先保存计划。');
    const sourceNames=Object.fromEntries(selected.map(item=>[item.id,item.name]));
    const plan={...previous,id:previous?.id ?? randomUUID(),name,mode,start,end,sourceIds,sourceNames,profileId:direction.id,
      paused:mode!=='off' && (body.paused===true || (body.paused===undefined && previous?.paused===true))};
    const sameTime=previous?.mode===mode && previous.start===start && (mode!=='window'||previous.end===end);
    const saved=plan.paused ? {...plan,nextAt:null} : sameTime && previous.nextAt ? plan : nextSchedule(plan,atMinute(now()));
    replace(saved);
    notify();
    return saved;
  }

  function setPaused(id,paused) {
    const plan=plans().find(item=>item.id===id);
    if (!plan || plan.mode==='off') throw new Error('这个计划没有自动运行规则。');
    if (!paused && (!directions().some(direction=>direction.id===plan.profileId && direction.eligible) ||
      !sources().some(source=>plan.sourceIds.includes(source.id)))) throw new Error('请更新有效的求职方向和来源后再恢复自动运行。');
    replace(paused ? {...plan,paused:true,nextAt:null} : nextSchedule({...plan,paused:false},atMinute(now())));
    notify();
  }

  function remove(id) {
    if (!plans().some(plan=>plan.id===id)) throw new Error('这份计划已不可用。');
    store.putSetting('schedulePlans',plans().filter(plan=>plan.id!==id));
    notify();
  }

  function start(plan,trigger,at,reason='') {
    const direction=directions().find(item=>item.id===plan.profileId);
    const profile=direction?.eligible ? store.getProfile(direction.id) : null;
    const byId=new Map(sources().map(source=>[source.id,source.name]));
    const ids=plan.sourceIds.filter(id=>byId.has(id));
    const blocked=plan.sourceIds.filter(id=>!byId.has(id)).map(id=>({id,name:plan.sourceNames?.[id]||id,reason:'来源的自动同步授权已失效'}));
    if (trigger==='manual' && !profile) throw new Error('求职方向已不可用，请修改并保存计划。');
    if (trigger==='manual' && !ids.length) throw new Error('计划没有可运行的已授权来源，请修改并保存计划。');
    const runId=randomUUID();
    const record=(result,taskRows=[],skipped=[])=>{
      const entry={id:runId,planId:plan.id,name:plan.name,direction:direction?.name ?? '求职方向已不可用',profileId:plan.profileId,
        at:at.toISOString(),trigger,tasks:taskRows.map(({id,platformId,profileId,criteria,status})=>({id,platformId,profileId,criteria,status,
          sourceName:byId.get(platformId),pages:0,added:0,updated:0,rejected:0})),
        skipped:[...blocked,...skipped],reason};
      let finished=0;
      const retained=[entry,...history()].filter(run=>run.tasks.some(task=>!terminal.has(task.status)) || finished++<60);
      store.putSetting('scheduleRuns',retained);
      const lastRun={at:entry.at,trigger,started:result.started,skipped:entry.skipped.map(item=>item.name),reason};
      replace(trigger==='automatic' ? nextSchedule({...plan,lastRun,lastAutomaticAt:entry.at},at,true) : {...plan,lastRun});
    };
    if (reason || !profile || !ids.length) {
      reason ||= !profile ? '求职方向已不可用' : '没有可运行的已授权来源';
      store.transaction(()=>record({started:[]}));
      notify();
      return {started:[],skipped:blocked.map(item=>item.name)};
    }
    const result=scheduler.enqueueBatch(ids,profile,{skipUnavailable:true,runId,record});
    return {...result,skipped:[...result.skipped,...blocked.map(item=>item.name)]};
  }

  function run(id) {
    const plan=plans().find(item=>item.id===id);
    if (!plan) throw new Error('请先保存要运行的计划。');
    return start(plan,'manual',now());
  }

  function tick() {
    const at=now(),day=localDay(at);
    for (let plan of plans()) {
      if (plan.mode==='off' || plan.paused) continue;
      let due=Date.parse(plan.nextAt);
      if (!Number.isFinite(due) || localDay(new Date(due))<day) {
        plan=nextSchedule(plan,atMinute(at));
        replace(plan);
        notify();
        due=Date.parse(plan.nextAt);
      }
      if (due>at.getTime()) continue;
      if (plan.lastAutomaticAt && localDay(new Date(plan.lastAutomaticAt))>=day) { replace(nextSchedule(plan,at,true)); notify(); continue; }
      const end=minuteAt(day,plan.mode==='window'?plan.end:plan.start)+60000;
      start(plan,'automatic',at,at.getTime()>=end?'已错过当天运行时间':'');
    }
  }

  function progress(tasks) {
    const live=new Map(tasks.filter(task=>task.runId).map(task=>[task.id,task]));
    let changed=false;
    const updated=history().map(run=>{
      const next=run.tasks.map(previous=>{
        if (terminal.has(previous.status)) return previous;
        const task=live.get(previous.id);
        if (!task) return previous;
        const {status,message,pages,added,updated,rejected,deadline,finishedAt,retryAt}=task;
        if (status===previous.status && message===previous.message && pages===previous.pages && deadline===previous.deadline &&
          finishedAt===previous.finishedAt && retryAt===previous.retryAt) return previous;
        changed=true;
        return {...previous,status,message,pages,added,updated,rejected,deadline,finishedAt,retryAt};
      });
      return {...run,tasks:next};
    });
    if (changed) store.putSetting('scheduleRuns',updated);
  }

  return {snapshot,save,remove,setPaused,run,tick,progress};
}
