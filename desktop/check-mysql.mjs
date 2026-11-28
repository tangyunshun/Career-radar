import { resolve } from 'node:path';
import { readMysqlConfig } from './mysql-config.mjs';
import { mysqlTables } from '../lib/mysql-schema.mjs';
import { openMysql } from '../lib/mysql-data.mjs';

let store;
try {
  const requested=process.argv[2];
  const configPath=requested || resolve(process.env.CAREER_RADAR_USER_DATA || 'data/workbench','mysql.json');
  const config=await readMysqlConfig(resolve(configPath),requested ? {} : process.env);
  if(!config)throw new Error('请先运行 npm run setup:mysql。');
  store=await openMysql(config);
  console.log('MySQL career_radar · '+mysqlTables.map(table=>`${table}=${store.entries(table).length}`).join(' · '));
} catch(error) {
  console.error(error.message);
  process.exitCode=1;
} finally {await store?.close();}
