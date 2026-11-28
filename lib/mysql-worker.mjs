import { parentPort, workerData } from 'node:worker_threads';
import mysql from 'mysql2/promise';
import { mysqlDatabase, mysqlKey, mysqlTable, mysqlTables } from './mysql-schema.mjs';

const { connection, replies } = workerData;
let client, broken=false;

function explain(error) {
  return ({ER_ACCESS_DENIED_ERROR:'账号或密码不正确，或该账号无本机登录权限。',ER_BAD_DB_ERROR:'请先导入 SQL 创建 career_radar 数据库。',
    ER_NO_SUCH_TABLE:'请先导入 SQL 创建职途职达的数据表。',ER_DBACCESS_DENIED_ERROR:'该账号无权访问 career_radar 数据库。',
    ER_TABLEACCESS_DENIED_ERROR:'请为该账号配置 career_radar 的读写权限。',ECONNREFUSED:'请检查本机 MySQL 服务和端口。',
    ETIMEDOUT:'本机 MySQL 连接超时。',PROTOCOL_CONNECTION_LOST:'MySQL 连接中断，请重新启动。'})[error.code] ||
    (error.publicMessage || 'MySQL 操作失败'+(error.code?'（'+error.code+'）':'')+'。');
}

async function initialize() {
  client=await mysql.createConnection({...connection,database:mysqlDatabase,charset:'utf8mb4',jsonStrings:true,connectTimeout:5000});
  client.on('error',()=>{broken=true;});
  const [lock]=await client.query('SELECT GET_LOCK(?,0) AS acquired',['career_radar.workbench.writer']);
  if(lock[0]?.acquired!==1)throw {publicMessage:'已有职途职达连接此 MySQL 库，请退出后重试。'};
  await client.beginTransaction();
  const snapshot={};
  for(const table of mysqlTables) {
    const [rows]=await client.query(`SELECT id,value FROM ${mysqlTable(table)} ORDER BY seq`);
    snapshot[table]=rows.map(row=>[row.id,JSON.parse(row.value)]);
  }
  await client.commit();
  return snapshot;
}

async function commit(changes) {
  if(broken)throw {publicMessage:'MySQL 连接中断，请重新启动。'};
  await client.beginTransaction();
  try {
    for(const [operation,table,id,value] of changes) {
      const name=mysqlTable(table);
      if(operation==='reset')await client.query(`DELETE FROM ${name}`);
      else if(operation==='remove')await client.execute(`DELETE FROM ${name} WHERE id_hash=?`,[mysqlKey(id)]);
      else await client.execute(`INSERT INTO ${name} (id_hash,id,value) VALUES (?,?,?) AS incoming ON DUPLICATE KEY UPDATE value=incoming.value`,[mysqlKey(id),id,value]);
    }
  } catch(error) {
    await client.rollback().catch(()=>{broken=true;});
    throw error;
  }
  try { await client.commit(); }
  catch(error) {
    broken=true;
    throw {publicMessage:'MySQL 未确认事务结果，请重新启动后核对。',cause:error};
  }
}

try {
  const snapshot=await initialize();
  parentPort.postMessage({snapshot});
  parentPort.on('message',async ({signal,changes})=>{
    try { await commit(changes);replies.postMessage({ok:true}); }
    catch(error) {replies.postMessage({error:explain(error)});}
    finally {Atomics.store(signal,0,1);Atomics.notify(signal,0);}
  });
} catch(error) {
  client?.destroy();
  parentPort.postMessage({error:explain(error)});
}
