import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import defaults from '../config/platforms.json' with {type:'json'};
import template from '../config/adapter.template.json' with {type:'json'};
import { validateAdapter } from '../lib/adapter.mjs';

const text = path => readFileSync(new URL('../' + path, import.meta.url),'utf8');

test('运行入口仅使用 Electron IPC，生产模块遵守框架、存储和来源规则', () => {
  const pkg = JSON.parse(text('package.json'));
  assert.equal(pkg.main,'desktop/main.mjs');
  for (const name of ['vue','react','vite','webpack','better-sqlite3','sqlite3']) {
    assert.ok(!Object.hasOwn({...pkg.dependencies,...pkg.devDependencies},name),name);
  }
  const prohibited = [String.fromCodePoint(0x722c,0x866b),String.fromCodePoint(0x7834,0x89e3),String.fromCodePoint(0x7ed5,0x8fc7)];
  for (const root of ['desktop','lib','public']) {
    const files = readdirSync(new URL('../' + root,import.meta.url),{recursive:true})
      .filter(path=>/\.(?:mjs|cjs|js|html)$/.test(path));
    for (const file of files) {
      const path = join(root,file).replaceAll('\\','/');
      const source = text(path);
      assert.doesNotMatch(source, /node:sqlite|node:http\b|new\s+(?:EventSource|WebSocket)\s*\(|\bcreateServer\s*\(/,path);
      for (const term of [...prohibited,...defaults.map(item=>item.name)]) assert.ok(!source.includes(term),path + ' · ' + term);
    }
  }
  assert.match(text('desktop/main.mjs'),/ipcMain\.handle/);
  assert.match(text('desktop/preload.cjs'),/ipcRenderer\.invoke/);
  assert.equal(validateAdapter(template).network.items,'data.openings');
});


test('Windows 唯一双击入口保留 CRLF，启动和自测共用运行环境检查',()=>{
  const script=text('start-desktop.cmd');
  assert.ok(script.endsWith('\r\n'));
  assert.doesNotMatch(script.replaceAll('\r\n',''),/[\r\n]/);
  assert.match(script,/node\.exe "qa\\run\.mjs" --check-public-source/);
  assert.match(script,/--verify/);
  assert.equal(JSON.parse(text('package.json')).scripts['verify:desktop'],'node qa/run.mjs --check-public-source');
});
