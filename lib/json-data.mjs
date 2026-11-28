import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync, rmSync } from 'node:fs';
import { dirname } from 'node:path';
import { randomUUID } from 'node:crypto';

const tables = ['settings', 'profiles', 'jobs', 'sources', 'tracking', 'history'];
const emptyData = () => ({version:1,...Object.fromEntries(tables.map(name=>[name,{}]))});
export function openData(path) {
  const memory = path === ':memory:';
  const initial = !memory && existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) :
    emptyData();
  if (initial.version !== 1 || tables.some(name => !initial[name] || typeof initial[name] !== 'object' || Array.isArray(initial[name]))) {
    throw new Error('无法识别工作台数据，请保留原文件并检查备份。');
  }
  if (!memory) mkdirSync(dirname(path), { recursive: true });
  let state = initial, writing = false;
  function transaction(action) {
    if (writing) return action();
    const previous = state;
    state = { ...previous };
    writing = true;
    try {
      const result = action();
      if (!memory) {
        const temp = path + '.' + randomUUID() + '.tmp';
        try {
          writeFileSync(temp, JSON.stringify(state), { flag: 'wx', mode: 0o600, flush: true });
          renameSync(temp, path);
        } finally { rmSync(temp, { force: true }); }
      }
      return result;
    } catch (error) { state = previous; throw error; }
    finally { writing = false; }
  }
  const get = (table, key) => Object.hasOwn(state[table], key) ? structuredClone(state[table][key]) : undefined;
  const set = (table, key, value) => transaction(() => {
    state[table] = { ...state[table], [key]: structuredClone(value) };
  });
  const remove = (table,key) => transaction(()=>{
    state[table]={...state[table]};
    delete state[table][key];
  });
  return { transaction, get, set, values: table => Object.values(state[table]).map(value => structuredClone(value)),
    remove, reset:()=>transaction(()=>{state=emptyData();}),
    entries: table => Object.entries(structuredClone(state[table])) };
}
