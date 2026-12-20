import test from 'node:test';
import assert from 'node:assert/strict';
import { encodeWav, mixDown } from '../js/lib/wav.js';

test('wav header and samples', () => {
  const l = Float32Array.from([0, 1, -1, 2]);
  const r = Float32Array.from([0.5, 0, 0, -2]);
  const buf = encodeWav([l, r], 44100);
  const v = new DataView(buf);
  const tag = (o) => String.fromCharCode(...new Uint8Array(buf, o, 4));
  assert.equal(tag(0), 'RIFF');
  assert.equal(tag(8), 'WAVE');
  assert.equal(v.getUint16(22, true), 2);
  assert.equal(v.getUint32(24, true), 44100);
  assert.equal(v.getUint32(28, true), 44100 * 4);
  assert.equal(v.getUint32(40, true), 16);
  assert.equal(buf.byteLength, 44 + 16);
  assert.equal(v.getUint32(4, true), buf.byteLength - 8);
  assert.equal(v.getInt16(44, true), 0);
  assert.equal(v.getInt16(48, true), 32767); // 1.0 -> max
  assert.equal(v.getInt16(52, true), -32768); // -1.0 -> min
  assert.equal(v.getInt16(56, true), 32767); // 2.0 clipped
  assert.equal(v.getInt16(58, true), -32768); // -2.0 clipped
});

test('mono option mixes channels down', () => {
  const mixed = mixDown([Float32Array.from([1, 0]), Float32Array.from([0, 1])]);
  assert.deepEqual([...mixed], [0.5, 0.5]);
  const buf = encodeWav([Float32Array.from([1, 0]), Float32Array.from([0, 1])], 8000, true);
  assert.equal(new DataView(buf).getUint16(22, true), 1);
  assert.equal(buf.byteLength, 44 + 4);
});
