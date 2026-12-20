import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPdf, layoutPage } from '../js/lib/pdf.js';

const fakeJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
const latin1 = (u8) => Buffer.from(u8).toString('latin1');

test('fit mode scales pixels to points and caps huge pages', () => {
  const a = layoutPage(800, 400, 'fit');
  assert.deepEqual([a.pw, a.ph, a.x, a.y], [600, 300, 0, 0]);
  const b = layoutPage(40000, 10000, 'fit');
  assert.ok(b.pw <= 14400 && b.ph <= 14400);
});

test('a4 mode centres the image inside the margins and follows orientation', () => {
  const p = layoutPage(1000, 500, 'a4');
  assert.ok(p.pw > p.ph);
  assert.ok(p.x >= 28 - 1e-9 && p.y >= 28 - 1e-9);
  assert.ok(Math.abs(p.x - (p.pw - p.iw) / 2) < 1e-9);
  const q = layoutPage(500, 1000, 'letter');
  assert.deepEqual([q.pw, q.ph], [612, 792]);
});

test('pdf cross-reference table points at every object', async () => {
  const blob = buildPdf([{ jpeg: fakeJpeg, width: 10, height: 20 }, { jpeg: fakeJpeg, width: 30, height: 15 }], 'fit');
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const text = latin1(bytes);
  const total = 2 + 2 * 3;
  const startxref = Number(/startxref\n(\d+)\n%%EOF/.exec(text)[1]);
  assert.equal(text.slice(startxref, startxref + 4), 'xref');
  const lines = text.slice(startxref).split('\n');
  assert.equal(lines[1], `0 ${total + 1}`);
  for (let id = 1; id <= total; id++) {
    const entry = lines[2 + id];
    assert.equal(entry.length, 19 + 0); // 10 + 1 + 5 + 1 + 1 + 1 trailing space
    const offset = Number(entry.slice(0, 10));
    assert.ok(text.startsWith(`${id} 0 obj`, offset), `object ${id} at ${offset}`);
  }
  assert.match(text, /\/Count 2/);
  assert.match(text, /\/Kids\[3 0 R 6 0 R\]/);
  assert.match(text, /\/Length 4>>\nstream\n/);
});

test('empty input is rejected', () => {
  assert.throws(() => buildPdf([], 'fit'), /no images/);
});
