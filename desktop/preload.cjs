const { contextBridge, ipcRenderer } = require('electron');
function listen(channel,callback) {
  const listener=(_event,data)=>callback(data);
  ipcRenderer.on(channel,listener);
  return ()=>ipcRenderer.removeListener(channel,listener);
}
// Electron 会把主进程抛错包装成 “Error invoking remote method '…': …”，界面上只应显示业务消息本身。
function unwrapError(error) {
  const raw = error instanceof Error ? error.message : String(error ?? '操作未完成。');
  const match = raw.match(/^Error invoking remote method '[^']+':\s*(?:Error:\s*)?([\s\S]+)$/);
  return match ? match[1] : raw;
}
const invoke = (channel, ...args) => ipcRenderer.invoke(channel, ...args).catch(error => { throw new Error(unwrapError(error)); });
const request=(name,body)=>invoke('career:request',name,body);
contextBridge.exposeInMainWorld('careerDesktop',{
  request, capture:()=>invoke('career:capture'),saveClip:payload=>invoke('career:save-clip',payload),
  openResumeFile:file=>invoke('career:open-resume',file),
  resumeLinkInfo:id=>invoke('career:resume-link-info',id),
  readResumeLink:id=>invoke('career:read-resume-link',id),
  openResumeLink:id=>invoke('career:open-resume-link',id),
  saveResumeLink:(id,file)=>invoke('career:save-resume-link',id,file),
  openBrowser:url=>invoke('career:open-url',url),onClip:cb=>listen('career:clip',cb),onNotice:cb=>listen('career:notice',cb),
  onTasks:cb=>listen('tasks-updated',cb),onAccounts:cb=>listen('account-updated',cb),onJobs:cb=>listen('jobs-updated',cb),
  onTaskAttention:cb=>listen('task-attention',cb),
  diagnostics:()=>invoke('career:diagnostics'),
  watchRanking(callback,onError){
    let active=true,revision;
    const pending=[];
    const receive=event=>{
      if(revision===undefined)pending.push(event);
      else if(event.revision>revision){revision=event.revision;callback(event);}
    };
    const off=listen('ai-score-updated',receive);
    request('ranking/snapshot').then(snapshot=>{
      if(!active)return;
      revision=snapshot.revision;
      callback(snapshot);
      pending.splice(0).forEach(receive);
    }).catch(e=>{if(active)onError(unwrapError(e));});
    return ()=>{active=false;off();};
  }
});
