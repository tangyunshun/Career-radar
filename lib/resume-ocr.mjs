import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { existsSync } from 'node:fs';
import { mkdtemp, writeFile, unlink, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { parsedResume } from './resume.mjs';
import { resumeReadingOrder } from './resume-layout.mjs';
import { resumeGridText } from './resume-grid.mjs';

const run = promisify(execFile);
const script = fileURLToPath(new URL('./resume-ocr.ps1', import.meta.url));
const windowsPowerShell = (() => {
  const systemPath = join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  return existsSync(systemPath) ? systemPath : 'powershell.exe';
})();

export const resumeImageExtension = /\.(?:png|jpe?g|webp|bmp)$/i;

export async function recognizeResumeImages(images) {
  if (process.platform !== 'win32') throw new Error('图片或扫描版 PDF 的本机文字识别需要 Windows。也可以粘贴已识别的简历文字。');
  const directory = await mkdtemp(join(tmpdir(), 'career-radar-ocr-'));
  const paths = images.map((_,index)=>join(directory,String(index).padStart(3,'0')+'.png'));
  try {
    for (const [index,path] of paths.entries()) await writeFile(path,images[index]);
    let output;
    try {
      ({ stdout: output } = await run(windowsPowerShell, ['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',script,directory],
        { windowsHide:true,timeout:Math.max(35000,images.length*8000),maxBuffer:16*1024*1024,encoding:'utf8' }));
    } catch (error) {
      if (error.code === 3) throw new Error('未找到 Windows 图片识别语言。请安装对应的 Windows OCR 语言，或粘贴简历文字。');
      throw new Error('Windows 未能读取图片文字。请换用清晰图片，或粘贴简历文字。');
    }
    let pages;
    try { pages=JSON.parse(output).pages; }
    catch { throw new Error('Windows 未返回可读取的图片文字，请重新选择清晰图片。'); }
    if (!Array.isArray(pages) || pages.length!==images.length) throw new Error('图片文字识别未完成，请重新上传。');
    return pages.map(({width,words})=>{
      const text=resumeReadingOrder(words,width).replace(/(?<=\p{Script=Han}) +(?=\p{Script=Han})/gu,'')
        .replace(/(^|[\n\t])性\s*另\s*刂(?=\s*[:：])/gu,'$1性别');
      return resumeGridText(text.split('\n').map(row=>row.split('\t')));
    });
  } finally {
    await Promise.all(paths.map(path=>unlink(path).catch(()=>{})));
    await rmdir(directory).catch(() => {});
  }
}

export async function extractImageResume(bytes) {
  const header=bytes.subarray(0,12);
  const valid=header.length>=8 && header.readBigUInt64BE()===0x89504e470d0a1a0an ||
    header[0]===0xff && header[1]===0xd8 || header.toString('ascii',0,2)==='BM' ||
    header.toString('ascii',0,4)==='RIFF' && header.toString('ascii',8,12)==='WEBP';
  if (!valid) throw new Error('无法读取这个图片文件，请换用清晰的 PNG、JPG、WebP 或 BMP。');
  let image;
  try { image=await loadImage(bytes); }
  catch { throw new Error('无法解码这个图片文件，请检查文件后重新上传。'); }
  const scale=Math.min(1,2400/Math.max(image.width,image.height));
  const canvas=createCanvas(Math.max(1,Math.round(image.width*scale)),Math.max(1,Math.round(image.height*scale)));
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#fff';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(image,0,0,canvas.width,canvas.height);
  const [text]=await recognizeResumeImages([canvas.toBuffer('image/png')]);
  return {...parsedResume(text),ocrPages:1};
}
