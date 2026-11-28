import { MessageChannel, receiveMessageOnPort, Worker } from 'node:worker_threads';
import { mysqlTable, mysqlTables } from './mysql-schema.mjs';

export async function openMysql(connection) {
  const {port1,port2}=new MessageChannel();
  const worker=new Worker(new URL('./mysql-worker.mjs',import.meta.url),{workerData:{connection,replies:port2},transferList:[port2],execArgv:[]});
  let unavailable=false;
  worker.on('error',()=>{unavailable=true;});
  worker.on('exit',()=>{unavailable=true;});
  const close=()=>{unavailable=true;port1.close();return worker.terminate();};
  let opened;
  try {
    opened=await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(new Error('MySQL 初始化超时，请核对端口和库结构。')),9000);
      worker.once('message',message=>{clearTimeout(timer);resolve(message);});
      worker.once('error',()=>{clearTimeout(timer);reject(new Error('无法加载 MySQL 数据源。'));});
      worker.once('exit',()=>{clearTimeout(timer);reject(new Error('MySQL 数据源提前关闭。'));});
    });
    if(opened.error)throw new Error(opened.error);
  } catch(error) {await close();throw error;}
  let state=Object.fromEntries(mysqlTables.map(table=>[table,new Map(opened.snapshot[table])])), changes=null;

  function transaction(action) {
    if(changes)return action();
    if(unavailable)throw new Error('MySQL 数据源已中断，请重新启动。');
    const previous=state;
    state={...state};changes=[];
    try {
      const result=action();
      if(!changes.length)return result;
      const signal=new Int32Array(new SharedArrayBuffer(4));
      worker.postMessage({signal,changes});
      if(Atomics.wait(signal,0,0,10000)==='timed-out') {
        void close();
        throw new Error('MySQL 未确认事务结果，请重新启动后核对。');
      }
      const reply=receiveMessageOnPort(port1)?.message;
      if(!reply?.ok)throw new Error(reply?.error||'MySQL 未确认事务结果。');
      return result;
    } catch(error) {state=previous;throw error;}
    finally {changes=null;}
  }

  const writable=table=>{
    mysqlTable(table);
    if(!changes.some(change=>change[1]===table))state[table]=new Map(state[table]);
    return state[table];
  };
  const entries=table=>{mysqlTable(table);return structuredClone([...state[table]]);};
  return {transaction,entries,close,
    get:(table,id)=>{mysqlTable(table);return structuredClone(state[table].get(id));},
    values:table=>entries(table).map(([,value])=>value),
    set:(table,id,value)=>transaction(()=>{const encoded=JSON.stringify(value);writable(table).set(id,JSON.parse(encoded));changes.push(['put',table,id,encoded]);}),
    remove:(table,id)=>transaction(()=>{if(writable(table).delete(id))changes.push(['remove',table,id]);}),
    reset:()=>transaction(()=>{for(const table of mysqlTables){state[table]=new Map();changes.push(['reset',table]);}}),
  };
}
