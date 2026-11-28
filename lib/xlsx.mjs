import { crc32 } from 'node:zlib';

function zip(files) {
  const locals = [], entries = [];
  let offset = 0, directorySize = 0;
  for (const [path, value] of Object.entries(files)) {
    const name = Buffer.from(path), body = Buffer.from(value);
    const check = crc32(body);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(33, 12);
    local.writeUInt32LE(check, 14);
    local.writeUInt32LE(body.length, 18);
    local.writeUInt32LE(body.length, 22);
    local.writeUInt16LE(name.length, 26);
    locals.push(local, name, body);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(33, 14);
    central.writeUInt32LE(check, 16);
    central.writeUInt32LE(body.length, 20);
    central.writeUInt32LE(body.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(offset, 42);
    entries.push(central, name);
    offset += local.length + name.length + body.length;
    directorySize += central.length + name.length;
  }
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length / 2, 8);
  end.writeUInt16LE(entries.length / 2, 10);
  end.writeUInt32LE(directorySize, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, ...entries, end]);
}

const declaration = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const standard = 'http://schemas.openxmlformats.org';
const spreadsheet = standard + '/spreadsheetml/2006/main';
const rel = standard + '/officeDocument/2006/relationships';
const pkg = standard + '/package/2006';
const xml = (value) => String(value ?? '').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g, '')
  .replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]);
const relationship = (id, type, target) => '<Relationship Id="' + id + '" Type="' + rel + '/' + type + '" Target="' + target + '"/>';

function worksheet({ rows, widths }) {
  const columns = widths.map((width, i) => '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + width + '" customWidth="1"/>').join('');
  const data = rows.map((row, index) => '<row r="' + (index + 1) + '">' +
    row.map((value, col) => '<c r="' + String.fromCharCode(65 + col) + (index + 1) + '" t="inlineStr"><is><t xml:space="preserve">' +
      xml(value) + '</t></is></c>').join('') + '</row>').join('');
  return declaration + '<worksheet xmlns="' + spreadsheet + '"><sheetViews><sheetView workbookViewId="0">' +
    '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>' +
    columns + '</cols><sheetData>' + data + '</sheetData></worksheet>';
}

export function xlsx(sheets) {
  const sheetId = (index) => 'rId' + (index + 1);
  const sheetPath = (index) => 'worksheets/sheet' + (index + 1) + '.xml';
  const contentType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
  const files = {
    '[Content_Types].xml': declaration + '<Types xmlns="' + pkg + '/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="' + contentType + 'sheet.main+xml"/>' +
      sheets.map((_, i) => '<Override PartName="/xl/' + sheetPath(i) + '" ContentType="' + contentType + 'worksheet+xml"/>').join('') + '</Types>',
    '_rels/.rels': declaration + '<Relationships xmlns="' + pkg + '/relationships">' + relationship('rId1', 'officeDocument', 'xl/workbook.xml') + '</Relationships>',
    'xl/workbook.xml': declaration + '<workbook xmlns="' + spreadsheet + '" xmlns:r="' + rel + '"><bookViews><workbookView/></bookViews><sheets>' +
      sheets.map((sheet, i) => '<sheet name="' + xml(sheet.name) + '" sheetId="' + (i + 1) + '" r:id="' + sheetId(i) + '"/>').join('') + '</sheets></workbook>',
    'xl/_rels/workbook.xml.rels': declaration + '<Relationships xmlns="' + pkg + '/relationships">' +
      sheets.map((_, i) => relationship(sheetId(i), 'worksheet', sheetPath(i))).join('') + '</Relationships>',
  };
  for (const [index, sheet] of sheets.entries()) files['xl/' + sheetPath(index)] = worksheet(sheet);
  return zip(files);
}
