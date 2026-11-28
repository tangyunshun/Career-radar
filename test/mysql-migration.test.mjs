import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readMysqlConfig } from '../desktop/mysql-config.mjs';
import { mysqlDump, mysqlTables } from '../lib/mysql-schema.mjs';

test('MySQL 导出选中独立数据库，保留中文数据和重复导入前的记录，排除模型凭据', () => {
  const profile = { name: '候选人', comment: "有 5 年经验，也用过 O'Brien\\资料" };
  const records = {
    settings: [['profile', 'default'], ['modelCredentials', { sealed: 'SECRET' }]],
    profiles: [['default', profile]],
  };
  const dump = mysqlDump({ entries: table => records[table] || [] });
  assert.match(dump, /CREATE DATABASE IF NOT EXISTS `career_radar`/);
  assert.match(dump, /USE `career_radar`;/);
  assert.equal([...dump.matchAll(/CREATE TABLE IF NOT EXISTS `(\w+)`/g)].map(match => match[1]).join(','), mysqlTables.join(','));
  assert.equal([...dump.matchAll(/ON DUPLICATE KEY UPDATE id_hash=id_hash;/g)].length, 2);
  assert.ok(dump.includes(Buffer.from(JSON.stringify(profile)).toString('hex')));
  assert.ok(!dump.includes(Buffer.from('modelCredentials').toString('hex')));
  assert.ok(!dump.includes(Buffer.from('SECRET').toString('hex')));
  assert.doesNotMatch(dump, /\b(?:DROP|TRUNCATE)\b/);
});

test('MySQL 连接只使用本机，端口及凭据缺失可在连接前发现', async () => {
  const credentials = { CAREER_RADAR_MYSQL_USER: 'career_app', CAREER_RADAR_MYSQL_PASSWORD: 'fixture' };
  assert.deepEqual(await readMysqlConfig('unused.json', credentials), {
    host: '127.0.0.1', port: 3306, user: 'career_app', password: 'fixture',
  });
  await assert.rejects(readMysqlConfig('unused.json', { ...credentials, CAREER_RADAR_MYSQL_PORT: '70000' }));
  await assert.rejects(readMysqlConfig('unused.json', { CAREER_RADAR_MYSQL_USER: 'career_app' }));
});
