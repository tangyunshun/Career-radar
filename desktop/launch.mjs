import { spawn } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, rmdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import electron from 'electron';

const root = fileURLToPath(new URL('../', import.meta.url));
const log = process.env.CAREER_RADAR_STARTUP_LOG || join(root, 'data', 'startup.log');
const work = mkdtempSync(join(tmpdir(), 'career-radar-launch-'));
const readyFile = join(work, 'ready');
let timer;

try {
  mkdirSync(dirname(log), { recursive: true });
  writeFileSync(log, new Date().toISOString() + ' · 启动职途职达\n');
  const child = spawn(electron, [root.replace(/[\\/]$/, ''), '--enable-logging=stderr'], {
    cwd: root, stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, CAREER_RADAR_READY_FILE: readyFile },
  });
  let ready = false;
  let failure = '', recent = '';
  const deadline = Date.now() + 45000;
  const record = chunk => {
    if (ready) return;
    appendFileSync(log, chunk);
    recent = (recent + chunk.toString()).slice(-4096);
    if (!failure && recent.includes('FATAL:electron\\shell\\browser\\win\\install_dir_access.cc')) {
      failure = 'Windows 权限阻止 Electron 读取运行环境。';
      child.kill();
    }
  };
  child.stdout.on('data', record);
  child.stderr.on('data', record);
  timer = setInterval(() => {
    if (existsSync(readyFile)) {
      ready = true;
      clearInterval(timer);
      console.log('职途职达窗口已打开。');
    } else if (Date.now() >= deadline) {
      failure ||= '等待工作台窗口启动超时。';
      clearInterval(timer);
      appendFileSync(log, '\n等待工作台窗口启动超时。\n');
      child.kill();
    }
  }, 250);
  const code = await new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('close', resolve);
  });
  if (failure || code !== 0) {
    console.error((failure || 'Electron 已退出，代码 ' + code + '。') + ' 启动日志位于 ' + log);
    process.exitCode = 1;
  } else if (!ready && !existsSync(readyFile)) {
    console.log('已有职途职达进程。请检查桌面，若旧进程卡住，请先结束它再启动。');
    process.exitCode = 2;
  }
} catch (error) {
  console.error('无法启动职途职达。' + error.message);
  process.exitCode = 1;
} finally {
  clearInterval(timer);
  rmSync(readyFile, { force: true });
  rmdirSync(work);
}
