import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const electron = createRequire(require.resolve('electron/package.json'));
const { version } = electron('./package.json');
const { downloadArtifact } = electron('@electron/get');
const checksums = electron('./checksums.json');
const idleLimit = 60000;

async function downloadRuntime() {
  const controller = new AbortController();
  const idle = setTimeout(() => controller.abort(new Error('60 秒未收到 Electron 下载数据。')), idleLimit);
  let lastReport = 0;
  try {
    await downloadArtifact({
      artifactName: 'electron', version, platform: process.platform, arch: process.arch, checksums,
      cacheRoot: process.env.electron_config_cache,
      downloadOptions: {
        quiet: true, signal: controller.signal,
        getProgressCallback({ transferred, total }) {
          idle.refresh();
          if (Date.now() - lastReport < 5000 && transferred !== total) return;
          lastReport = Date.now();
          const mb = (bytes) => (bytes / (1024 * 1024)).toFixed(1) + ' MB';
          console.log('已下载 ' + mb(transferred) + (total ? ' / ' + mb(total) : ''));
        },
      },
    });
  } finally {
    clearTimeout(idle);
  }
}

try {
  try { await downloadRuntime(); }
  catch (error) {
    const custom = Object.keys(process.env).some((name) => /(?:^|_)electron_(?:mirror|custom_dir|custom_filename)$/i.test(name));
    const networkError = error.name === 'HTTPError' || error instanceof TypeError || /下载数据/.test(error.message);
    if (custom || !networkError) throw error;
    console.error('GitHub 下载未能完成。' + error.message);
    console.log('改用 Electron 文档提供的镜像，继续按官方校验值验证文件。');
    process.env.ELECTRON_MIRROR = 'https://npmmirror.com/mirrors/electron/';
    await downloadRuntime();
  }
  console.log('下载校验完成，正在安装 Electron...');
  const result = spawnSync(process.execPath, [electron.resolve('./install.js')], {
    stdio: 'inherit', windowsHide: true,
    env: { ...process.env, force_no_cache: 'false', electron_use_remote_checksums: '', npm_config_electron_use_remote_checksums: '' },
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error('Electron 安装程序退出，代码 ' + (result.status ?? result.signal) + '。');
} catch (error) {
  console.error('Electron 安装未完成。' + error.message);
  if (error.cause?.code) console.error('网络错误代码 ' + error.cause.code);
  process.exitCode = 1;
}
