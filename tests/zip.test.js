import test from 'node:test';
import assert from 'node:assert/strict';
import { buildZip, crc32, dedupeNames } from '../js/lib/zip.js';

test('crc32 matches the standard check value', () => {
  assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926);
});

test('dedupeNames keeps order and numbers duplicates', () => {
  assert.deepEqual(dedupeNames(['a.png', 'a.png', 'A.png', 'b', 'b']), ['a.png', 'a (2).png', 'A (3).png', 'b', 'b (2)']);
});

test('zip has a valid structure that points at the right bytes', async () => {
  const entries = [
    { name: 'héllo.txt', blob: new Blob(['hello world']) },
    { name: 'empty.bin', blob: new Blob([]) },
  ];
  const zip = new Uint8Array(await (await buildZip(entries)).arrayBuffer());
  const v = new DataView(zip.buffer);
  const eocd = zip.length - 22;
  assert.equal(v.getUint32(eocd, true), 0x06054b50);
  assert.equal(v.getUint16(eocd + 10, true), 2);
  let p = v.getUint32(eocd + 16, true);
  const names = [];
  for (let i = 0; i < 2; i++) {
    assert.equal(v.getUint32(p, true), 0x02014b50);
    const nameLen = v.getUint16(p + 28, true);
    const size = v.getUint32(p + 24, true);
    const local = v.getUint32(p + 42, true);
    const name = new TextDecoder().decode(zip.subarray(p + 46, p + 46 + nameLen));
    names.push(name);
    assert.equal(v.getUint32(local, true), 0x04034b50);
    const data = zip.subarray(local + 30 + nameLen, local + 30 + nameLen + size);
    assert.equal(v.getUint32(p + 16, true), crc32(data));
    if (i === 0) assert.equal(new TextDecoder().decode(data), 'hello world');
    p += 46 + nameLen;
  }
  assert.deepEqual(names, ['héllo.txt', 'empty.bin']);
});
