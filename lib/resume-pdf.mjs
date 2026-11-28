import { fileURLToPath } from 'node:url';
import { createCanvas } from '@napi-rs/canvas';
import { linkText, parsedResume } from './resume.mjs';
import { resumeReadingOrder } from './resume-layout.mjs';
import { resumeGridText } from './resume-grid.mjs';
import { recognizeResumeImages } from './resume-ocr.mjs';

export async function extractPdfResume(bytes) {
  const { getDocument, GlobalWorkerOptions, OPS } = await import('../vendor/pdfjs/build/pdf.min.mjs');
  GlobalWorkerOptions.workerSrc = new URL('../vendor/pdfjs/build/pdf.worker.min.mjs', import.meta.url).href;
  const resources = (directory) => fileURLToPath(new URL('../vendor/pdfjs/' + directory + '/', import.meta.url)).replaceAll('\\', '/');
  const task = getDocument({
    data: Uint8Array.from(bytes), cMapUrl: resources('cmaps'), cMapPacked: true,
    standardFontDataUrl: resources('standard_fonts'), useWasm: false, isEvalSupported: false, useWorkerFetch: false,
  });
  try {
    const pdf = await task.promise;
    if (pdf.numPages > 60) throw new Error('简历最多支持 60 页。');
    const pages=[], scans=[];
    for (let number=1;number<=pdf.numPages;number++) {
      const page=await pdf.getPage(number);
      try {
        const viewport=page.getViewport({scale:1});
        const {items}=await page.getTextContent();
        const boxes=items.filter(item=>item.str?.trim()).map(item=>{
          const [x,y]=viewport.convertToViewportPoint(item.transform[4],item.transform[5]);
          return {text:item.str,x,y,w:item.width,h:item.height || 10};
        });
        const annotations=boxes.length ? await page.getAnnotations({intent:'display'}).catch(()=>[]) : [];
        for (const {url,rect,subtype} of annotations) {
          if (subtype!=='Link' || !url || !rect) continue;
          const [x1,y1,x2,y2]=viewport.convertToViewportRectangle(rect);
          const left=Math.min(x1,x2),right=Math.max(x1,x2),top=Math.min(y1,y2),bottom=Math.max(y1,y2);
          const linked=boxes.find(({x,y,w,h})=>x>=left-2 && x+w<=right+2 && y-h/2>=top-2 && y-h/2<=bottom+2);
          if (linked) linked.text=linkText(linked.text,url);
        }
        const layout=resumeReadingOrder(boxes,viewport.width);
        const text=resumeGridText(layout.split('\n').map(row=>row.split('\t')));
        const sparse=text.trim().length<45;
        const hasImage=sparse && (await page.getOperatorList()).fnArray.some(op=>
          [OPS.paintImageXObject,OPS.paintInlineImageXObject,OPS.paintImageMaskXObject].includes(op));
        if (text.trim() && !hasImage) { pages.push(text); continue; }
        if (!hasImage) { pages.push(''); continue; }
        const raster=page.getViewport({scale:2400/Math.max(viewport.width,viewport.height)});
        const canvas=createCanvas(Math.ceil(raster.width),Math.ceil(raster.height));
        await page.render({canvas,canvasContext:canvas.getContext('2d'),viewport:raster,background:'#fff'}).promise;
        scans.push({index:pages.length,bytes:canvas.toBuffer('image/png')});
        pages.push(text);
      } finally { page.cleanup(); }
    }
    if (scans.length) {
      const recognized=await recognizeResumeImages(scans.map(scan=>scan.bytes));
      scans.forEach((scan,index)=>{pages[scan.index]=recognized[index] || pages[scan.index];});
    }
    const text=pages.join('\n\n');
    if (!text.trim()) throw new Error('PDF 未识别到文字，请选择清晰的扫描件或粘贴简历正文。');
    return {...parsedResume(text),ocrPages:scans.length};
  } catch (error) {
    if (error.name==='PasswordException') throw new Error('PDF 有密码，请另存为未加密版本或粘贴文字。');
    if (error.name==='InvalidPDFException') throw new Error('无法读取这个 PDF，请检查文件是否损坏。');
    throw error;
  } finally { await task.destroy(); }
}
