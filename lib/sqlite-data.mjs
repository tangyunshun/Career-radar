import { existsSync, readFileSync, mkdirSync, writeFileSync, renameSync, rmSync } from 'node:fs';
import { dirname } from 'node:path';
import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
import initSqlJs from 'sql.js';
import { openData } from './json-data.mjs';

const tables = ['settings','profiles','jobs','sources','tracking','history'];
const resolve = createRequire(import.meta.url).resolve;

export async function prepareSqlite() {
  const SQL = await initSqlJs({wasmBinary:readFileSync(resolve('sql.js/dist/sql-wasm.wasm'))});

  return function openSqlite(path) {
    const memory = path===':memory:';
    const load = () => {
      const db = !memory && existsSync(path) ? new SQL.Database(readFileSync(path)) : new SQL.Database();
      for (const table of tables) db.run(`CREATE TABLE IF NOT EXISTS ${table} (id TEXT PRIMARY KEY, value TEXT NOT NULL)`);
      return db;
    };
    let db=load(), writing=false;
    const tableName = name => {
      if (!tables.includes(name)) throw new Error('无效的数据表。');
      return name;
    };
    function save() {
      mkdirSync(dirname(path),{recursive:true});
      const pending=`${path}.${randomUUID()}.tmp`;
      try {
        writeFileSync(pending,db.export(),{flag:'wx',mode:0o600,flush:true});
        renameSync(pending,path);
      } finally { rmSync(pending,{force:true}); }
    }
    function transaction(action) {
      if (writing) return action();
      let committed=false;
      db.run('BEGIN');
      writing=true;
      try {
        const result=action();
        db.run('COMMIT');
        committed=true;
        if (!memory) save();
        return result;
      } catch(error) {
        if (committed) { db.close(); db=load(); }
        else db.run('ROLLBACK');
        throw error;
      } finally { writing=false; }
    }
    const entries = table => (db.exec(`SELECT id,value FROM ${tableName(table)} ORDER BY rowid`)[0]?.values||[])
      .map(([id,value])=>[id,JSON.parse(value)]);
    const get = (table,id) => {
      // undefined 主键按未命中处理，与 JSON 存储保持一致，避免绑定错误。
      if (id === undefined) return undefined;
      const value=db.exec(`SELECT value FROM ${tableName(table)} WHERE id=?`,[id])[0]?.values[0]?.[0];
      return value===undefined ? undefined : JSON.parse(value);
    };
    const set = (table,id,value) => transaction(()=>db.run(
      `INSERT INTO ${tableName(table)} (id,value) VALUES (?,?) ON CONFLICT(id) DO UPDATE SET value=excluded.value`,[id,JSON.stringify(value)]));
    return {transaction,entries,get,set,values:table=>entries(table).map(([,value])=>value),
      remove:(table,id)=>transaction(()=>db.run(`DELETE FROM ${tableName(table)} WHERE id=?`,[id])),
      reset:()=>transaction(()=>{for(const table of tables)db.run(`DELETE FROM ${table}`);}),
      close:()=>db.close()};
  };
}

export function importJsonStore(openSqlite,path,source) {
  if (existsSync(path) || !source) return false;
  const previous=openData(source);
  const target=openSqlite(path);
  try {
    target.transaction(()=>{
      for (const table of tables) for (const [id,value] of previous.entries(table)) target.set(table,id,value);
    });
    return true;
  } finally { target.close(); }
}
