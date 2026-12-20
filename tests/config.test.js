import test from 'node:test';
import assert from 'node:assert/strict';
import { detect, targetsFor, defaultTarget, inputExts, fmtLabel } from '../js/config.js';

test('detect reads the extension and folds aliases', () => {
  assert.deepEqual(detect({ name: 'Photo.JPEG', type: '' }), { ext: 'jpg', kind: 'image' });
  assert.deepEqual(detect({ name: 'notes.markdown', type: '' }), { ext: 'md', kind: 'text' });
  assert.deepEqual(detect({ name: 'page.htm', type: '' }), { ext: 'html', kind: 'text' });
  assert.deepEqual(detect({ name: 'data.csv', type: '' }), { ext: 'csv', kind: 'data' });
});

test('detect falls back to the MIME type, then gives up', () => {
  assert.deepEqual(detect({ name: 'pasted', type: 'image/png' }), { ext: 'png', kind: 'image' });
  assert.equal(detect({ name: 'archive.rar', type: 'application/x-rar' }).kind, null);
  assert.equal(detect({ name: 'noext', type: '' }).kind, null);
});

test('targets never offer the input format for data and text', () => {
  assert.deepEqual(targetsFor('data', 'csv'), ['tsv', 'json', 'html', 'md']);
  assert.deepEqual(targetsFor('text', 'html'), ['txt']);
  assert.deepEqual(targetsFor('text', 'txt'), ['html']);
});

test('images and audio may re-encode to the same format', () => {
  assert.ok(targetsFor('image', 'png').includes('png'));
  assert.ok(targetsFor('audio', 'mp3').includes('mp3'));
});

test('default target is sensible and never the input', () => {
  assert.equal(defaultTarget('csv', targetsFor('data', 'csv')), 'json');
  assert.equal(defaultTarget('png', targetsFor('image', 'png')), 'jpg');
  assert.equal(defaultTarget('jpg', ['png', 'jpg', 'pdf']), 'png'); // webp unavailable
  assert.equal(defaultTarget('wav', targetsFor('audio', 'wav')), 'mp3');
});

test('labels and display lists', () => {
  assert.equal(fmtLabel('webp'), 'WebP');
  assert.equal(fmtLabel('png'), 'PNG');
  assert.deepEqual(inputExts('image').filter((e) => e === 'jpg' || e === 'jpeg'), ['jpg']);
});

import { fmtChange, outputName } from '../js/utils/format.js';

test('size change labels stay readable', () => {
  assert.equal(fmtChange(1000, 400), '−60%');
  assert.equal(fmtChange(1000, 1120), '+12%');
  assert.equal(fmtChange(1000, 1000), 'same size');
  assert.equal(fmtChange(110, 46000), '418× larger');
  assert.equal(fmtChange(0, 5), '');
});

test('output names avoid clobbering the original', () => {
  assert.equal(outputName('a.photo.png', 'jpg', false), 'a.photo.jpg');
  assert.equal(outputName('a.png', 'png', true), 'a-converted.png');
  assert.equal(outputName('.hidden', 'txt', false), '.hidden.txt');
});
