import { createHash } from 'node:crypto';

export const mysqlDatabase = 'career_radar';
export const mysqlTables = ['settings','profiles','jobs','sources','tracking','history'];
export const mysqlKey = id=>createHash('sha256').update(id,'utf8').digest('hex');

export function mysqlTable(table) {
  if(!mysqlTables.includes(table))throw new Error('无效的数据表。');
  return '`'+table+'`';
}

const hex = bytes=>`X'${bytes.toString('hex')}'`;
const utf8 = value=>`CONVERT(${hex(Buffer.from(value,'utf8'))} USING utf8mb4)`;

export function mysqlDump(database) {
  const statements=[
    '-- Career-radar · SQLite → MySQL 8.0',
    '-- 可重复导入。相同 ID 的现有记录保留原值。',
    'SET NAMES utf8mb4;',
    'CREATE DATABASE IF NOT EXISTS `career_radar` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;',
    'USE `career_radar`;',
  ];
  for(const table of mysqlTables) {
    statements.push(`CREATE TABLE IF NOT EXISTS ${mysqlTable(table)} (\n`+
      '  `seq` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,\n'+
      '  `id_hash` CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,\n'+
      '  `id` TEXT COLLATE utf8mb4_0900_bin NOT NULL,\n'+
      '  `value` JSON NOT NULL\n'+
      ') ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;');
  }
  statements.push('START TRANSACTION;');
  for(const table of mysqlTables) {
    for(const [id,value] of database.entries(table)) {
      if(table==='settings' && id==='modelCredentials')continue;
      statements.push(`INSERT INTO ${mysqlTable(table)} (id_hash,id,value) VALUES ('${mysqlKey(id)}',${utf8(id)},${utf8(JSON.stringify(value))}) ON DUPLICATE KEY UPDATE id_hash=id_hash;`);
    }
  }
  statements.push('COMMIT;','');
  return statements.join('\n');
}
