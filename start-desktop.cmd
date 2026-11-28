@echo off
setlocal EnableExtensions DisableDelayedExpansion
chcp 65001 >nul
title 职途职达 - 桌面版
cd /d "%~dp0" || goto folder_error

echo [1/4] 正在检查 Node.js...
where node.exe >nul 2>nul || goto node_error
node.exe -e "process.exit(Number(process.versions.node.split('.')[0]) < 24 ? 1 : 0)"
if errorlevel 1 goto node_error

echo [2/4] 正在检查项目依赖...
if not exist "node_modules\electron\install.js" goto install_packages
node.exe -e "require('@napi-rs/canvas');require.resolve('sql.js/dist/sql-wasm.wasm');require.resolve('mysql2/promise');require.resolve('parse5')" >nul 2>nul
if not errorlevel 1 goto runtime

:install_packages
where npm.cmd >nul 2>nul || goto npm_error
echo 首次运行需要安装项目依赖，请保留这个窗口。
if exist "package-lock.json" (
  call npm.cmd install --include=dev --include=optional --prefer-offline --no-audit --no-fund
) else (
  call npm.cmd install --include=dev --include=optional --no-audit --no-fund
)
if errorlevel 1 goto packages_error
node.exe -e "require('@napi-rs/canvas');require.resolve('sql.js/dist/sql-wasm.wasm');require.resolve('mysql2/promise');require.resolve('parse5')"
if errorlevel 1 goto packages_error

:runtime
echo [3/4] 正在检查 Electron 运行环境...
if exist "node_modules\electron\dist\electron.exe" if exist "node_modules\electron\path.txt" goto launch
echo 正在下载 Electron 运行环境。首次下载可能需要几分钟，请保留这个窗口。
node.exe "desktop\install-runtime.mjs"
if errorlevel 1 goto runtime_error
if not exist "node_modules\electron\dist\electron.exe" goto runtime_error
if not exist "node_modules\electron\path.txt" goto runtime_error

:launch
if /i "%~1"=="--verify" goto verify
echo [4/4] 正在打开职途职达...
set "ELECTRON_RUN_AS_NODE="
node.exe "desktop\launch.mjs"
set "CAREER_RADAR_EXIT=%errorlevel%"
if "%CAREER_RADAR_EXIT%"=="2" goto existing_process
if not "%CAREER_RADAR_EXIT%"=="0" goto launch_error
exit /b 0

:verify
title 职途职达 - 实机自测
echo [4/4] 正在进行桌面实机自测，请保留这个窗口...
set "ELECTRON_RUN_AS_NODE="
node.exe "qa\run.mjs" --check-public-source
set "CAREER_RADAR_EXIT=%errorlevel%"
pause
exit /b %CAREER_RADAR_EXIT%

:folder_error
echo 无法进入职途职达的项目目录。
pause
exit /b 1

:node_error
echo 需要 Node.js 24 或更新版本。请确认 Node.js 已加入 Windows PATH。
pause
exit /b 1

:npm_error
echo 找不到 npm.cmd。请检查 Node.js 安装。
goto fallback

:packages_error
echo 项目依赖安装失败，具体原因见上方输出。
goto fallback

:runtime_error
echo Electron 运行环境下载或解压失败，具体原因见上方输出。
goto fallback

:launch_error
echo Electron 启动失败，退出代码 %CAREER_RADAR_EXIT%。请保留此窗口的信息。

:existing_process
:fallback
pause
exit /b 1
