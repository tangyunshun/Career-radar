import { createHash } from 'node:crypto';
import { mkdirSync, closeSync, existsSync, openSync, unlinkSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { readdir, readFile, unlink, realpath, rm } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { openData } from '../lib/json-data.mjs';
import { clearResumeFiles } from './resume-files.mjs';

export function dataDirectoryId(directory) {
  return createHash('sha256').update(resolve(directory).toLowerCase()).digest('hex');
}

export async function removeMigratedLegacy(directory, legacy, marker) {
  let request;
  try { request=JSON.parse(await readFile(marker,'utf8')); }
  catch(error) { if(error.code==='ENOENT')return false; throw error; }
  if (directory===legacy || basename(legacy)!=='Career-radar' || request.legacy!==dataDirectoryId(legacy) ||
      request.directory!==dataDirectoryId(directory) || !existsSync(join(directory,'career-store.sqlite'))) return false;
  if(!existsSync(legacy)){await unlink(marker);return true;}
  const [target,parent]=await Promise.all([realpath(legacy),realpath(dirname(legacy))]);
  if(dataDirectoryId(target)!==dataDirectoryId(join(parent,'Career-radar')) || existsSync(join(target,'lockfile')) ||
      existsSync(join(target,'career-store.sqlite'))) return false;
  const contents=await readFile(join(target,'career-store.json'));
  if(createHash('sha256').update(contents).digest('hex')!==request.oldHash)return false;
  await rm(target,{recursive:true,force:true,maxRetries:2,retryDelay:150});
  await unlink(marker);
  return true;
}

export function chooseDataDirectory(project,legacy,{override,packaged}={}) {
  if (override || packaged) return resolve(override||legacy);
  const directory=join(project,'data','workbench');
  try {
    mkdirSync(directory,{recursive:true});
    const probe=join(directory,`.write-${randomUUID()}`);
    closeSync(openSync(probe,'wx',0o600));
    unlinkSync(probe);
    return directory;
  } catch(error) {
    if (['EACCES','EPERM','EROFS'].includes(error.code)) return legacy;
    throw error;
  }
}

export async function applyPendingReset(directory, marker, session, {
  browserDirectory=directory, databasePath=join(directory,'career-store.json'), openDatabase=openData,
}={}) {
  let target;
  try { target=(await readFile(marker,'utf8')).trim(); }
  catch(error) { if(error.code==='ENOENT')return false; throw error; }
  if(target!==dataDirectoryId(directory))return false;
  const partitions=await readdir(join(browserDirectory,'Partitions'),{withFileTypes:true}).catch(error=>{
    if(error.code==='ENOENT')return [];
    throw error;
  });
  const sessions=[session.defaultSession,...partitions.filter(entry=>entry.isDirectory()&&/^[a-z0-9][a-z0-9_-]{0,49}$/i.test(entry.name))
    .map(entry=>session.fromPartition('persist:'+entry.name))];
  for (const item of sessions) {
    await item.clearStorageData();
    await item.clearCache();
    await item.clearAuthCache();
    await item.cookies.flushStore();
  }
  const store=openDatabase(databasePath);
  try { store.reset(); } finally { store.close?.(); }
  const previous=join(directory,'career-store.json');
  if(databasePath!==previous && existsSync(previous))openData(previous).reset();
  clearResumeFiles(directory);
  await unlink(marker);
  return true;
}
