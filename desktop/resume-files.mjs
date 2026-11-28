import { randomUUID } from 'node:crypto';
import { lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, rmdirSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, extname, isAbsolute, join } from 'node:path';

const extensions = new Set(['.pdf', '.docx', '.xlsx', '.csv', '.tsv', '.pptx', '.txt', '.text',
  '.md', '.markdown', '.html', '.htm', '.png', '.jpg', '.jpeg', '.webp', '.bmp']);
const maxBytes = 8 * 1024 * 1024;
const resumeLinksPath = directory => join(directory, 'resume-file-links.json');
const originalsPath = directory => join(directory, 'resume-originals');
const archiveId = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export function clearResumeFiles(directory) {
  const originals = originalsPath(directory);
  if (lstatSync(originals, { throwIfNoEntry: false })?.isDirectory()) {
    for (const entry of readdirSync(originals)) {
      const extension = extname(entry);
      if (extensions.has(extension) && archiveId.test(basename(entry, extension))) {
        rmSync(join(originals, entry), { force: true });
      }
    }
  }
  rmSync(resumeLinksPath(directory), { force: true });
}

export function resumeFiles(directory, openPath) {
  const destination = resumeLinksPath(directory);
  const originals = originalsPath(directory);
  const previews = [];
  function links() {
    try { return new Map(Object.entries(JSON.parse(readFileSync(destination, 'utf8')))); }
    catch (error) {
      if (error.code === 'ENOENT') return new Map();
      throw error;
    }
  }
  function write(items) {
    const temporary = destination + '.' + randomUUID() + '.tmp';
    try {
      writeFileSync(temporary, JSON.stringify(Object.fromEntries(items)), { flag: 'wx', mode: 0o600 });
      renameSync(temporary, destination);
    } finally { rmSync(temporary, { force: true }); }
  }
  function fileInfo(path) {
    if (typeof path !== 'string' || !isAbsolute(path) || !extensions.has(extname(path).toLowerCase())) return;
    const stat = statSync(path, { throwIfNoEntry: false });
    if (stat?.isFile() && stat.size > 0 && stat.size <= maxBytes) return stat;
  }
  function archivedPath(link) {
    if (!link?.archive || !archiveId.test(link.archive) || typeof link.name !== 'string') return null;
    const extension = extname(link.name).toLowerCase();
    return extensions.has(extension) ? join(originals, link.archive + extension) : null;
  }
  function get(id) {
    const link = links().get(id);
    if (!link) return null;
    const path = link.archive ? archivedPath(link) : link.path;
    let stat;
    try { stat = fileInfo(path); }
    catch (error) {
      if (!['EACCES', 'EPERM', 'ENOTDIR', 'EBUSY'].includes(error.code)) throw error;
    }
    const available = Boolean(stat && stat.size === link.size && (link.archive || stat.mtimeMs === link.mtimeMs));
    return { ...link, path, available };
  }
  function current(id) {
    const link = get(id);
    if (!link?.available) throw new Error('本机原件已移动、修改或无法读取，请重新选择文件。');
    return link;
  }
  function display(link) {
    return link && { name: link.name ?? basename(link.path), size: link.size, available: link.available };
  }
  function upload(value) {
    const name = value?.name;
    const bytes = value?.bytes;
    if (typeof name !== 'string' || name.length > 255 || !extensions.has(extname(name).toLowerCase()) ||
        !(bytes instanceof ArrayBuffer) || !bytes.byteLength || bytes.byteLength > maxBytes) {
      throw new Error('无法读取简历文件，请选择支持的文件，大小不超过 8 MB。');
    }
    return { name, bytes: Buffer.from(bytes) };
  }
  function remember(id, value) {
    if (typeof id !== 'string' || !id || id.length > 100) throw new Error('请先保存求职方向。');
    const items = links();
    const old = archivedPath(items.get(id));
    if (value === null) {
      if (old) rmSync(old, { force: true });
      if (items.delete(id)) write(items);
      return null;
    }
    const { name, bytes } = upload(value);
    const link = { name, size: bytes.length, archive: randomUUID() };
    const path = archivedPath(link);
    mkdirSync(originals, { recursive: true });
    items.set(id, link);
    try {
      writeFileSync(path, bytes, { flag: 'wx', mode: 0o600 });
      write(items);
    }
    catch (error) {
      rmSync(path, { force: true });
      throw error;
    }
    if (old) rmSync(old, { force: true });
    return display({ ...link, available: true });
  }
  function read(link) {
    const bytes = readFileSync(link.path);
    if (bytes.length !== link.size) throw new Error('简历文件已修改，请重新上传。');
    return bytes;
  }
  async function open({ name, bytes }) {
    const folder = mkdtempSync(join(tmpdir(), 'career-resume-'));
    const extension = extname(name);
    const stem = basename(name, extension).replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').replace(/[. ]+$/, '').slice(0, 160);
    const safeName = !stem || /^(?:con|prn|aux|nul|com\d|lpt\d)(?:\.|$)/i.test(stem) ? '简历' : stem;
    const path = join(folder, safeName + extension);
    previews.push({path,folder});
    writeFileSync(path, bytes, { flag: 'wx', mode: 0o600 });
    if (await openPath(path)) {
      throw new Error('未能打开简历。请在 Windows 中为此格式设置默认应用。');
    }
    return true;
  }
  return {
    info(id) {
      const link = get(id);
      if (link?.available && !link.archive) {
        try { return remember(id, { name: basename(link.path), bytes: Uint8Array.from(read(link)).buffer }); }
        catch { return display(link); }
      }
      return display(link);
    },
    remember,
    read: id => read(current(id)),
    openUpload: value => open(upload(value)),
    openLinked(id) {
      const link = current(id);
      return open({ name: display(link).name, bytes: read(link) });
    },
    close() {
      for (const {path,folder} of previews) {
        try { rmSync(path, { force: true }); rmdirSync(folder); }
        catch { /* The system application may still be using the preview. */ }
      }
    },
  };
}
