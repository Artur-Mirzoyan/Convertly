import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, statSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = new URL('../', import.meta.url).pathname;

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

test('every file the service worker precaches exists', () => {
  const src = readFileSync(join(root, 'sw.js'), 'utf8');
  const list = src.slice(src.indexOf('const ASSETS = ['), src.indexOf('];', src.indexOf('const ASSETS = [')));
  const files = [...list.matchAll(/'([^']+)'/g)].map((m) => m[1]);
  assert.ok(files.length > 40);
  for (const f of files) assert.ok(existsSync(join(root, f === './' ? 'index.html' : f)), `missing ${f}`);
});

test('every JS, CSS and font file is precached for offline use', () => {
  const src = readFileSync(join(root, 'sw.js'), 'utf8');
  const cached = new Set([...src.matchAll(/'([^']+)'/g)].map((m) => m[1]));
  const shipped = ['js', 'css', 'vendor', 'assets']
    .flatMap((d) => walk(join(root, d)))
    .map((p) => relative(root, p))
    .filter((p) => /\.(js|css|woff2|png|svg)$/.test(p));
  for (const f of shipped) assert.ok(cached.has(f), `${f} is not in the service worker list`);
});

test('all relative imports resolve to real files', () => {
  for (const file of walk(join(root, 'js')).filter((f) => f.endsWith('.js') && !f.endsWith('theme-init.js'))) {
    const code = readFileSync(file, 'utf8');
    for (const m of code.matchAll(/(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]/g)) {
      const target = new URL(m[1], 'file://' + file).pathname;
      assert.ok(existsSync(target), `${relative(root, file)} imports missing ${m[1]}`);
    }
  }
});

test('index.html only references files that exist, using relative paths', () => {
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  for (const m of html.matchAll(/(?:href|src)="([^"#]+)"/g)) {
    const url = m[1];
    if (url === './') continue;
    assert.ok(!url.startsWith('/') && !/^https?:/.test(url), `non-relative path ${url}`);
    assert.ok(existsSync(join(root, url)), `index.html references missing ${url}`);
  }
});
