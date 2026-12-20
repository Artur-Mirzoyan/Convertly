import test from 'node:test';
import assert from 'node:assert/strict';
import { detectDelimiter, parseDelimited, toDelimited } from '../js/lib/csv.js';
import { parseTable, tableToJson, tableToCsv, tableToTsv, tableToMarkdown, tableToHtml, inferValue, uniqueKeys } from '../js/lib/table.js';

test('csv parsing handles quotes, escaped quotes, CRLF and embedded newlines', () => {
  const rows = parseDelimited('a,b\r\n"x, y","say ""hi"""\r\n"multi\nline",z', ',');
  assert.deepEqual(rows, [['a', 'b'], ['x, y', 'say "hi"'], ['multi\nline', 'z']]);
});

test('csv writing quotes only when needed and round-trips', () => {
  const head = ['a', 'b'];
  const rows = [['x, y', 'say "hi"'], ['multi\nline', 'plain']];
  const text = toDelimited(head, rows, ',');
  assert.deepEqual(parseDelimited(text, ','), [head, ...rows]);
  assert.ok(text.includes('plain'));
  assert.ok(!text.includes('"plain"'));
});

test('delimiter detection', () => {
  assert.equal(detectDelimiter('a;b;c\n1;2;3'), ';');
  assert.equal(detectDelimiter('a\tb\n1\t2'), '\t');
  assert.equal(detectDelimiter('"a,b";c\n1;2'), ';');
  assert.equal(detectDelimiter('single\nvalue'), ',');
});

test('csv to json with and without type detection', () => {
  const t = parseTable('name,age,ok,zip\nAda,36,true,01234\nBob,,false,99999', 'csv');
  assert.deepEqual(JSON.parse(tableToJson(t)), [
    { name: 'Ada', age: '36', ok: 'true', zip: '01234' },
    { name: 'Bob', age: '', ok: 'false', zip: '99999' },
  ]);
  assert.deepEqual(JSON.parse(tableToJson(t, { inferTypes: true })), [
    { name: 'Ada', age: 36, ok: true, zip: '01234' },
    { name: 'Bob', age: '', ok: false, zip: 99999 },
  ]);
});

test('inferValue keeps ids and long numbers as strings', () => {
  assert.equal(inferValue('12345678901234567890'), '12345678901234567890');
  assert.equal(inferValue('007'), '007');
  assert.equal(inferValue('-1.5'), -1.5);
  assert.equal(inferValue('1e5'), '1e5');
});

test('json to csv unions keys, stringifies nested values and handles missing keys', () => {
  const t = parseTable('[{"a":1,"b":{"c":2}},{"a":null,"d":"x"}]', 'json');
  assert.deepEqual(t.head, ['a', 'b', 'd']);
  assert.deepEqual(t.rows, [['1', '{"c":2}', ''], ['', '', 'x']]);
  assert.equal(tableToCsv(t), 'a,b,d\n1,"{""c"":2}",\n,,x\n');
});

test('json shapes: single object, primitives, arrays of arrays', () => {
  assert.deepEqual(parseTable('{"a":1}', 'json'), { head: ['a'], rows: [['1']] });
  assert.deepEqual(parseTable('[1,2]', 'json'), { head: ['value'], rows: [['1'], ['2']] });
  assert.deepEqual(parseTable('[[1,2],[3]]', 'json'), { head: ['column_1', 'column_2'], rows: [['1', '2'], ['3', '']] });
});

test('ragged rows are padded and duplicate or empty headers get unique keys', () => {
  const t = parseTable('a,a,\n1,2,3,4\n5', 'csv');
  assert.equal(t.head.length, 4);
  assert.deepEqual(uniqueKeys(t.head), ['a', 'a_2', 'column_3', 'column_4']);
  assert.deepEqual(t.rows[1], ['5', '', '', '']);
});

test('a column named __proto__ survives', () => {
  const t = parseTable('__proto__,x\n1,2', 'csv');
  assert.match(tableToJson(t), /"__proto__": "1"/);
});

test('BOM is stripped and empty input is rejected with a clear message', () => {
  assert.deepEqual(parseTable('\uFEFFa,b\n1,2', 'csv').head, ['a', 'b']);
  assert.throws(() => parseTable('   ', 'csv'), /empty/);
  assert.throws(() => parseTable('{oops', 'json'), /valid JSON/);
  assert.throws(() => parseTable('[]', 'json'), /no records/);
});

test('tsv, markdown and html outputs', () => {
  const t = parseTable('a,b\n"x|y","l1\nl2"\n<b>,&', 'csv');
  assert.equal(tableToTsv(t), 'a\tb\nx|y\t"l1\nl2"\n<b>\t&\n');
  const md = tableToMarkdown(t);
  assert.match(md, /\| x\\\|y \| l1<br>l2 \|/);
  assert.match(md, /^\| a \| b \|\n\| --- \| --- \|/);
  const html = tableToHtml(t, 'My <file>');
  assert.match(html, /<title>My &lt;file&gt;<\/title>/);
  assert.match(html, /<td>&lt;b&gt;<\/td><td>&amp;<\/td>/);
  assert.ok(!html.includes('<td><b>'));
});
