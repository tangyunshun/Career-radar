import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { promisify } from 'node:util';

const run = promisify(execFile);
const decrypt = Buffer.from(`
$ErrorActionPreference='Stop'
[Console]::OutputEncoding=[Text.Encoding]::UTF8
Import-Module (Join-Path $PSHOME 'Modules/Microsoft.PowerShell.Security/Microsoft.PowerShell.Security.psd1')
$document=Get-Content -Raw -LiteralPath $env:CAREER_MYSQL_CONFIG_FILE | ConvertFrom-Json
$secret=ConvertTo-SecureString -String $document.sealed
$pointer=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
try { [Console]::Write([Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)) }
finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer) }
`,'utf16le').toString('base64');

function validate({user,port,password}) {
  if(typeof user!=='string' || !user.trim() || user.length>32 || !Number.isInteger(port) || port<1 || port>65535) {
    throw new Error('MySQL 连接配置不完整，请运行 npm run setup:mysql。');
  }
  return {host:'127.0.0.1',user:user.trim(),port,password};
}

export async function readMysqlConfig(path,env=process.env) {
  if(env.CAREER_RADAR_MYSQL_USER!==undefined) {
    if(env.CAREER_RADAR_MYSQL_PASSWORD===undefined)throw new Error('请通过本机配置 MySQL 密码。');
    return validate({user:env.CAREER_RADAR_MYSQL_USER,port:Number(env.CAREER_RADAR_MYSQL_PORT||3306),password:env.CAREER_RADAR_MYSQL_PASSWORD});
  }
  let data;
  try {data=JSON.parse((await readFile(path,'utf8')).replace(/^\uFEFF/,''));}
  catch(error){if(error.code==='ENOENT')return null;throw new Error('无法读取 MySQL 连接配置，请重新运行 npm run setup:mysql。');}
  validate(data);
  if(typeof data.sealed!=='string'||!data.sealed)throw new Error('MySQL 配置缺少加密凭据，请重新运行 npm run setup:mysql。');
  try {
    const {stdout}=await run('powershell.exe',['-NoProfile','-NonInteractive','-EncodedCommand',decrypt],{
      env:{...process.env,CAREER_MYSQL_CONFIG_FILE:path},windowsHide:true,encoding:'utf8',timeout:10000,maxBuffer:8192,
    });
    return validate({...data,password:stdout});
  } catch {throw new Error('无法读取当前 Windows 用户保存的 MySQL 密码，请重新运行 npm run setup:mysql。');}
}
