import { inflateRawSync } from 'node:zlib';
import { posix } from 'node:path';
import { parse } from 'parse5';
import { delimitedRows, resumeGridText } from './resume-grid.mjs';
import { decodeEntities } from './text.mjs';
import { resumeFields } from './match.mjs';

const maxExpanded = 16 * 1024 * 1024;

function readParts(zip, allowed) {
  let end = zip.length - 22;
  const earliest = Math.max(0, zip.length - 65557);
  while (end >= earliest && zip.readUInt32LE(end) !== 0x06054b50) end--;
  if (end < earliest) throw new Error('无法读取这个 Office 文件。请确认文件未加密且可以正常打开。');
  const entries = zip.readUInt16LE(end + 10), parts = new Map();
  let offset = zip.readUInt32LE(end + 16), expandedTotal = 0;
  for (let index = 0; index < entries; index++) {
    if (offset + 46 > end || zip.readUInt32LE(offset) !== 0x02014b50) throw new Error('Office 文件目录损坏。');
    const nameSize = zip.readUInt16LE(offset + 28);
    const next = offset + 46 + nameSize + zip.readUInt16LE(offset + 30) + zip.readUInt16LE(offset + 32);
    const name = zip.toString('utf8', offset + 46, offset + 46 + nameSize);
    if (allowed.test(name)) {
      const flags = zip.readUInt16LE(offset + 8), method = zip.readUInt16LE(offset + 10);
      const compressed = zip.readUInt32LE(offset + 20), expanded = zip.readUInt32LE(offset + 24);
      const local = zip.readUInt32LE(offset + 42);
      if (flags & 1 || ![0, 8].includes(method) || local + 30 > end || zip.readUInt32LE(local) !== 0x04034b50) {
        throw new Error('Office 文件包含加密或无法读取的内容。');
      }
      const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
      const available = maxExpanded - expandedTotal;
      if (start + compressed > end || expanded > available || (method === 0 && compressed > available)) {
        throw new Error('Office 文件内容超过可读取上限或文件不完整。');
      }
      const bytes = zip.subarray(start, start + compressed);
      const content = method === 0 ? bytes : inflateRawSync(bytes, { maxOutputLength: available });
      expandedTotal += content.length;
      parts.set(name, content.toString('utf8'));
    }
    offset = next;
  }
  return parts;
}

function elementText(xml, element) {
  return [...xml.matchAll(new RegExp('<' + element + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + element + '>', 'g'))]
    .map((item) => decodeEntities(item[1])).join('');
}

const attr = (tag, name) => decodeEntities(tag.match(new RegExp('(?:^|\\s)' + name + '="([^"]*)"'))?.[1] ?? '');

function relationships(parts, part) {
  const file=posix.join(posix.dirname(part),'_rels',posix.basename(part)+'.rels');
  return [...(parts.get(file) ?? '').matchAll(/<Relationship\b[^>]*>/g)].map(([tag])=>tag);
}

function externalLinks(parts, part) {
  return new Map(relationships(parts,part).filter(tag=>attr(tag,'TargetMode')==='External')
    .map(tag=>[attr(tag,'Id'),attr(tag,'Target')]));
}

function related(parts, part, pattern) {
  const folder = posix.dirname(part);
  const refs = new Map(relationships(parts,part).filter(tag => attr(tag, 'TargetMode') !== 'External')
    .map(tag => {
      const target = attr(tag, 'Target');
      return [attr(tag, 'Id'), target.startsWith('/') ? target.slice(1) : posix.normalize(folder + '/' + target)];
    }));
  return [...(parts.get(part) ?? '').matchAll(pattern)].map(([tag]) => {
    const path=refs.get(attr(tag,'r:id'));
    return { name:attr(tag,'name'),path,xml:parts.get(path) };
  }).filter(item=>item.xml);
}

function docxListLabels(xml) {
  const abstracts = new Map();
  for (const [, attributes, body] of xml.matchAll(/<w:abstractNum\b([^>]*)>([\s\S]*?)<\/w:abstractNum>/g)) {
    const levels = new Map();
    for (const [, attrs, level] of body.matchAll(/<w:lvl\b([^>]*)>([\s\S]*?)<\/w:lvl>/g)) {
      levels.set(Number(attr(attrs,'w:ilvl')),{
        start:Number(attr(level.match(/<w:start\b[^>]*>/)?.[0] ?? '','w:val') || 1),
        kind:attr(level.match(/<w:numFmt\b[^>]*>/)?.[0] ?? '','w:val'),
        label:attr(level.match(/<w:lvlText\b[^>]*>/)?.[0] ?? '','w:val'),
      });
    }
    abstracts.set(attr(attributes,'w:abstractNumId'),levels);
  }
  const lists = new Map();
  for (const [, attrs, body] of xml.matchAll(/<w:num\b([^>]*)>([\s\S]*?)<\/w:num>/g)) {
    const levels = new Map(abstracts.get(attr(body.match(/<w:abstractNumId\b[^>]*>/)?.[0] ?? '','w:val')));
    for (const [, override, level] of body.matchAll(/<w:lvlOverride\b([^>]*)>([\s\S]*?)<\/w:lvlOverride>/g)) {
      const index=Number(attr(override,'w:ilvl'));
      const start=attr(level.match(/<w:startOverride\b[^>]*>/)?.[0] ?? '','w:val');
      if (start && levels.has(index)) levels.set(index,{...levels.get(index),start:Number(start)});
    }
    lists.set(attr(attrs,'w:numId'),{levels,counts:new Map()});
  }
  return paragraph => {
    const numbering=paragraph.match(/<w:numPr\b[^>]*>([\s\S]*?)<\/w:numPr>/)?.[1] ?? '';
    const list=lists.get(attr(numbering.match(/<w:numId\b[^>]*>/)?.[0] ?? '','w:val'));
    const index=Number(attr(numbering.match(/<w:ilvl\b[^>]*>/)?.[0] ?? '','w:val'));
    const level=list?.levels.get(index);
    if (!level) return '';
    const {counts,levels}=list;
    counts.set(index,(counts.get(index) ?? level.start-1)+1);
    for (const depth of counts.keys()) if (depth>index) counts.delete(depth);
    if (level.kind==='bullet') return '• ';
    if (!['decimal','decimalZero'].includes(level.kind) || !level.label) return '';
    return level.label.replace(/%([1-9])/g,(_slot,position)=>{
      const depth=Number(position)-1;
      const value=String(counts.get(depth) ?? levels.get(depth)?.start ?? 1);
      return levels.get(depth)?.kind==='decimalZero' ? value.padStart(2,'0') : value;
    })+' ';
  };
}

function docxText(parts) {
  return [...parts.entries()].filter(([name])=>/^word\/(?:document|header\d+)\.xml$/.test(name))
    .sort(([a], [b]) => Number(a === 'word/document.xml') - Number(b === 'word/document.xml')).flatMap(([name, xml])=>{
      const prefix=docxListLabels(parts.get('word/numbering.xml') ?? '');
      const links=externalLinks(parts,name);
      const paragraphs=value=>[...value.matchAll(/<w:p\b[^>]*>([\s\S]*?)<\/w:p>/g)].map(([, paragraph])=>{
        const runs=paragraph.replace(/<w:hyperlink\b([^>]*)>([\s\S]*?)<\/w:hyperlink>/g,(source,attrs,body)=>{
          const href=links.get(attr(attrs,'r:id'));
          const label=elementText(body,'w:t');
          return href ? '<w:t>'+linkText(label,href).replaceAll('&','&amp;').replaceAll('<','&lt;')+'</w:t>' : source;
        });
        const text=[...runs.matchAll(/<w:t\b[^>]*>([\s\S]*?)<\/w:t>|<w:(?:tab|br|cr)\b[^>]*\/>/g)]
          .map((part) => part[1] !== undefined ? decodeEntities(part[1]) : part[0].startsWith('<w:tab') ? '\t' : '\n').join('');
        return text.trim() ? prefix(paragraph)+text : '';
      }).join('\n');
      return [...xml.matchAll(/<w:(tbl|p)\b[^>]*>([\s\S]*?)<\/w:\1>/g)].map(([block,type,body])=>{
        if (type==='p' || /<w:tbl\b/.test(body)) return paragraphs(block);
        const rows=[...body.matchAll(/<w:tr\b[^>]*>([\s\S]*?)<\/w:tr>/g)]
          .map(([,row])=>[...row.matchAll(/<w:tc\b[^>]*>([\s\S]*?)<\/w:tc>/g)].map(([,cell])=>paragraphs(cell)));
        return rows.length ? resumeGridText(rows) : paragraphs(block);
      });
    }).join('\n');
}

function excelDateStyles(styles) {
  const custom = new Set([...styles.matchAll(/<numFmt\b[^>]*>/g)].filter(([tag]) =>
    /[yd]/i.test(attr(tag, 'formatCode').replace(/"[^"]*"|\\.|[\[][^\]]*]/g, ''))).map(([tag]) => attr(tag, 'numFmtId')));
  const cellStyles = styles.match(/<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/)?.[1] ?? '';
  return new Set([...cellStyles.matchAll(/<xf\b[^>]*>/g)].flatMap(([tag], index) => {
    const id = attr(tag, 'numFmtId');
    return /^(?:1[4-7]|22|2[7-9]|3[016]|5[0-8])$/.test(id) || custom.has(id) ? [index] : [];
  }));
}

function spreadsheet(parts) {
  const shared = [...(parts.get('xl/sharedStrings.xml') ?? '').matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)]
    .map((item) => elementText(item[1], 't'));
  const dateStyles = excelDateStyles(parts.get('xl/styles.xml') ?? '');
  const epoch = /date1904="(?:1|true)"/.test(parts.get('xl/workbook.xml') ?? '') ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 30);
  return related(parts, 'xl/workbook.xml', /<sheet\b[^>]*>/g).map(({ name, path, xml }) => {
    const links=externalLinks(parts,path);
    const cellsWithLinks=new Map([...xml.matchAll(/<hyperlink\b[^>]*>/g)].map(([tag])=>
      [attr(tag,'ref'),links.get(attr(tag,'r:id'))]));
    const rows = [];
    for (const [, body] of xml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
      const cells = [];
      for (const [, attributes, value] of body.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const type = attr(attributes, 't'), raw = elementText(value ?? '', 'v');
        let cell = type === 's' && raw ? shared[Number(raw)] ?? '' : type === 'inlineStr' ? elementText(value ?? '', 't') : raw;
        if (raw && (!type || type === 'n') && dateStyles.has(Number(attr(attributes, 's'))) && Number(raw) >= 0 && Number(raw) <= 2958465) {
          cell = new Date(epoch + Number(raw) * 86400000).toISOString().slice(0, 10);
        }
        const reference=attr(attributes,'r');
        const address=cellsWithLinks.get(reference);
        if (address) cell=linkText(cell,address);
        const column = reference.match(/^[A-Z]+/)?.[0];
        // Preserve ordinary blanks in the preview without expanding distant empty cells.
        const index = column ? [...column].reduce((number, letter) => number * 26 + letter.charCodeAt(0) - 64, 0) - 1 : cells.length;
        if (index < 40) cells[index] = cell;
        else if (cell) cells.push(cell);
      }
      if (cells.some(Boolean)) rows.push(Array.from(cells, (value) => value ?? ''));
    }
    return { name, rows };
  });
}

function gridPreview(sheets) {
  return {kind:'sheets',entries:sheets.slice(0,20).map(({name,rows})=>({name,
    rows:rows.slice(0,100).map(row=>row.map(cell=>String(cell ?? '').slice(0,1000))),truncated:rows.length>100}))};
}

function slideText(xml,links) {
  const paragraphs=body=>[...body.matchAll(/<a:p\b[^>]*>([\s\S]*?)<\/a:p>/g)].map(([,paragraph])=>
    [...paragraph.matchAll(/<a:(r|fld)\b[^>]*>([\s\S]*?)<\/a:\1>|<a:br\b[^>]*(?:\/>|>[\s\S]*?<\/a:br>)/g)]
      .map(([,kind,run])=>{
        if (!kind) return '\n';
        const label=elementText(run,'a:t');
        const tag=run.match(/<a:hlinkClick\b[^>]*>/)?.[0];
        return tag ? linkText(label,links.get(attr(tag,'r:id'))) : label;
      }).join('')).filter(Boolean).join('\n');
  return xml.split(/(<a:tbl\b[^>]*>[\s\S]*?<\/a:tbl>)/g).map(block=>{
    if (!block.startsWith('<a:tbl')) return paragraphs(block);
    const rows=[...block.matchAll(/<a:tr\b[^>]*>([\s\S]*?)<\/a:tr>/g)]
      .map(([,row])=>[...row.matchAll(/<a:tc\b[^>]*>([\s\S]*?)<\/a:tc>/g)].map(([,cell])=>paragraphs(cell)));
    return resumeGridText(rows);
  }).filter(Boolean).join('\n');
}

function textEncoding(bytes) {
  const encoding = bytes[0] === 0xff && bytes[1] === 0xfe ? 'utf-16le' : bytes[0] === 0xfe && bytes[1] === 0xff ? 'utf-16be' : 'utf-8';
  try { return new TextDecoder(encoding, { fatal: true }).decode(bytes); }
  catch { return new TextDecoder('gb18030').decode(bytes); }
}

export function linkText(label, href) {
  const address=String(href ?? '').trim();
  if (!/^(?:https?:\/\/|mailto:|tel:)/i.test(address)) return label;
  const visible=address.replace(/^(?:mailto:|tel:)/i,'');
  if (!label || label===visible || label==='邮箱' && /^mailto:/i.test(address) || label==='电话' && /^tel:/i.test(address)) {
    return label && label!==visible ? `${label}：${visible}` : visible;
  }
  if (/^(?:github|gitee|linkedin|领英|个人主页|个人网站|博客|作品集|portfolio|website)$/i.test(label.trim())) return `${label}：${visible}`;
  return `${label} (${visible})`;
}

function webResume(html) {
  const blocks = new Set(['article','aside','blockquote','div','dl','dt','dd','footer','header','main','p','section','table','tr','ul','ol','h1','h2','h3','h4','h5','h6']);
  const ignored = new Set(['head','script','style','noscript','template','iframe','object','svg','canvas','nav']);
  const fragments = [];
  const attribute = (node, key) => node.attrs?.find(({ name }) => name === key)?.value;
  const integer = (value, fallback) => {
    if (!/^[+-]?\d+$/.test(value?.trim() ?? '')) return fallback;
    const number = Number(value);
    return Number.isSafeInteger(number) ? number : fallback;
  };
  function visit(node, depth, listNumber, output=fragments) {
    if (depth > 300 || ignored.has(node.nodeName) || node.attrs?.some(({name,value}) =>
      name === 'hidden' || name === 'aria-hidden' && value === 'true' ||
      name === 'style' && /(?:display\s*:\s*none|visibility\s*:\s*hidden)/i.test(value))) return;
    const tag = node.nodeName;
    if (tag === '#text') { output.push(node.value.replace(/\s+/g, ' ')); return; }
    const children = node.childNodes ?? [];
    if (tag==='a') {
      const parts=[];
      for (const child of children) visit(child,depth+1,undefined,parts);
      output.push(linkText(parts.join('').trim(),attribute(node,'href')));
      return;
    }
    if (tag==='table') {
      const rows=children.flatMap(child=>child.nodeName==='tr'?[child]:child.childNodes?.filter(item=>item.nodeName==='tr') ?? []);
      if (rows.length) {
        const grid=rows.map(row=>(row.childNodes ?? []).filter(cell=>['td','th'].includes(cell.nodeName)).map(cell=>{
          const parts=[];
          visit(cell,depth+1,undefined,parts);
          return parts.join('').trim();
        }));
        output.push('\n',resumeGridText(grid),'\n');
        return;
      }
    }
    if (blocks.has(tag) || tag === 'br') output.push('\n');
    if (tag === 'li') {
      output.push('\n' + (listNumber == null ? '• ' : listNumber + '. '));
    }
    const reversed = attribute(node, 'reversed') !== undefined;
    let ordinal = integer(attribute(node, 'start'), reversed ? children.filter(child => child.nodeName === 'li').length : 1);
    for (const child of children) {
      if (tag !== 'ol' || child.nodeName !== 'li') visit(child, depth + 1,undefined,output);
      else {
        ordinal = integer(attribute(child, 'value'), ordinal);
        visit(child, depth + 1, ordinal,output);
        ordinal += reversed ? -1 : 1;
      }
    }
    if (blocks.has(tag) || tag === 'li') output.push('\n');
    if (tag === 'td' || tag === 'th') output.push('\t');
  }
  visit(parse(html, { scriptingEnabled: false }), 0, 0);
  return fragments.join('').replace(/(^|\n)(-?\d+\. |• )\s*\n\s*/g, '$1$2')
    .split('\n').map(line => line.trim()).filter(Boolean).join('\n');
}

function markdownResume(text) {
  const plain=text.replace(/^---\s*\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/, '')
    .replace(/^\s*(?:```|~~~).*$/gm, '')
    .replace(/!?\[([^\]\n]*)\]\(((?:\\.|[^)\n])*)\)/g, (source,label,href)=>source.startsWith('!')?label:linkText(label,href))
    .replace(/(\*\*|__)(\S[^\n]*?)\1/g, '$2').replace(/`([^`\n]+)`/g, '$1')
    .replace(/^\s*#{1,6}\s+|\s+#{1,6}\s*$/gm, '');
  const lines=plain.split(/\r?\n/), output=[];
  const cells=line=>line.trim().replace(/^\||\|$/g,'').split(/(?<!\\)\|/).map(part=>part.replaceAll('\\|','|').trim());
  for (let i=0;i<lines.length;i++) {
    const rule=lines[i+1];
    if (lines[i].includes('|') && rule?.includes('|') && cells(rule).every(cell=>/^:?-{3,}:?$/.test(cell))) {
      const rows=[cells(lines[i])];
      i+=2;
      while (i<lines.length && lines[i].includes('|')) rows.push(cells(lines[i++]));
      output.push(resumeGridText(rows));i--;
    } else output.push(lines[i]);
  }
  return output.join('\n');
}

export function requireResume(result) {
  const strongEvidence = result.workHistory.some(item => (item.title || item.company) && (item.period || item.duties.length || item.achievements?.length));
  const career = [result.titles.length && !result.titleFromCurrent, result.skillLines.length,
    result.educationDetails, result.yearsSource === 'stated', result.careerSummary, result.projectExperience,
    result.capabilities.length, result.resumeAchievements.length].filter(Boolean);
  const signals = [result.personName, result.cities.length, result.salaryText, /[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(result.text)].filter(Boolean);
  const labeled = /(?:个人简历|求职简历|个人履历|履歷表|curriculum vitae|(?:^|\n)\s*(?:resume|résumé|简历|簡歷|CV)\s*(?:$|\n))/im.test(result.text);
  if (!strongEvidence && (!career.length || career.length + signals.length < (labeled ? 1 : 2))) {
    throw new Error('未检测到足够的简历信息。请重新上传含工作经历、技能、教育或求职意向的简历文件，也可以通过粘贴简历文字信息进行录入简历。');
  }
  return result;
}

export function parsedResume(text, preview) {
  text = text.trim();
  if (text.length > 100000) throw new Error('文件提取后超过 10 万字符。请上传仅包含简历正文的文件或分段粘贴。');
  if (!text || !/[\p{L}\p{N}]/u.test(text)) throw new Error('这个文件没有可识别的文字。可以换用清晰图片或粘贴简历文字。');
  return { text, ...(preview ? { preview } : {}), ...resumeFields(text) };
}

export function extractSheetRows(bytes, extension) {
  if (!bytes?.length) throw new Error('请选择要导入的表格文件。');
  if (extension === '.xlsx') {
    const parts = readParts(bytes, /^xl\/(?:workbook\.xml|sharedStrings\.xml|styles\.xml|_rels\/workbook\.xml\.rels|worksheets\/(?:sheet\d+\.xml|_rels\/sheet\d+\.xml\.rels))$/);
    return spreadsheet(parts).flatMap(({ rows }) => rows);
  }
  if (['.csv', '.tsv', '.txt'].includes(extension)) {
    const text = textEncoding(bytes);
    const delimiter = extension === '.csv' || (!text.includes('\t') && text.includes(',')) ? ',' : '\t';
    return delimitedRows(text, delimiter);
  }
  throw new Error('仅支持 Excel (.xlsx)、CSV 或 TSV 表格文件。');
}

export function extractResume(bytes, extension) {
  if (!bytes.length) throw new Error('请选择简历文件或粘贴文字。');
  if (extension === '.docx') {
    const parts = readParts(bytes, /^word\/(?:(?:document|header\d+|numbering)\.xml|_rels\/(?:document|header\d+)\.xml\.rels)$/);
    if (!parts.has('word/document.xml')) throw new Error('该文件缺少 DOCX 正文。');
    return parsedResume(docxText(parts));
  }
  if (extension === '.xlsx') {
    const sheets = spreadsheet(readParts(bytes, /^xl\/(?:workbook\.xml|sharedStrings\.xml|styles\.xml|_rels\/workbook\.xml\.rels|worksheets\/(?:sheet\d+\.xml|_rels\/sheet\d+\.xml\.rels))$/));
    const text = sheets.map(({name,rows})=>resumeGridText(rows,name)).join('\n');
    return parsedResume(text,gridPreview(sheets));
  }
  if (['.csv','.tsv'].includes(extension)) {
    const originalText=textEncoding(bytes);
    const rows=delimitedRows(originalText,extension==='.csv'?',':'\t');
    return {...parsedResume(resumeGridText(rows),gridPreview([{name:'表格内容',rows}])),originalText:originalText.slice(0,100000)};
  }
  if (extension === '.pptx') {
    const parts = readParts(bytes, /^ppt\/(?:presentation\.xml|_rels\/presentation\.xml\.rels|slides\/(?:slide\d+\.xml|_rels\/slide\d+\.xml\.rels))$/);
    const slides = related(parts, 'ppt/presentation.xml', /<p:sldId\b[^>]*>/g).map(({path,xml})=>slideText(xml,externalLinks(parts,path)));
    return parsedResume(slides.join('\n'), {kind:'slides',entries:slides.slice(0,60).map(slide=>slide.slice(0,6000))});
  }
  if (['.txt', '.text'].includes(extension)) return parsedResume(textEncoding(bytes));
  if (['.html', '.htm', '.md', '.markdown'].includes(extension)) {
    const originalText = textEncoding(bytes);
    const plain = ['.html', '.htm'].includes(extension) ? webResume(originalText) : markdownResume(originalText);
    return { ...parsedResume(plain), originalText: originalText.slice(0, 100000) };
  }
  throw new Error('支持 PDF、DOCX、XLSX、CSV、TSV、PPTX、TXT、Markdown、HTML 和常见图片。旧版 Office 文件请先另存为新版格式。');
}
