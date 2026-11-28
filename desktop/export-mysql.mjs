import { stat, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { prepareSqlite } from '../lib/sqlite-data.mjs';
import { mysqlDump, mysqlTables } from '../lib/mysql-schema.mjs';

const source=resolve(process.env.CAREER_RADAR_USER_DATA || 'data/workbench','career-store.sqlite');
const output=resolve(process.argv[2]||'data/career-radar-mysql.sql');
let data;
try {
  if(!(await stat(source)).isFile())throw new Error('没有找到 SQLite 数据库文件。');
  data=(await prepareSqlite())(source);
  await writeFile(output,mysqlDump(data),{encoding:'utf8',flag:'wx',mode:0o600});
  console.log(output);
  console.log(mysqlTables.map(table=>`${table}=${data.entries(table).filter(([key])=>table!=='settings'||key!=='modelCredentials').length}`).join(' · '));
} catch(error) {
  console.error(error.code==='EEXIST'?'目标 SQL 文件已存在，请指定新的导出文件名。':error.message);
  process.exitCode=1;
} finally {data?.close();}
