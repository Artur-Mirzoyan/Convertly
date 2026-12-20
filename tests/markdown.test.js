import test from 'node:test';
import assert from 'node:assert/strict';
import { markdownToHtml as html, markdownToText as text } from '../js/lib/markdown.js';

test('headings, emphasis, code and links', () => {
  const out = html('# Title\n\nSome **bold**, *italic*, ~~gone~~ and `a<b` with [a link](https://example.com/?a=1&b=2).');
  assert.match(out, /<h1>Title<\/h1>/);
  assert.match(out, /<strong>bold<\/strong>/);
  assert.match(out, /<em>italic<\/em>/);
  assert.match(out, /<del>gone<\/del>/);
  assert.match(out, /<code>a&lt;b<\/code>/);
  assert.match(out, /<a href="https:\/\/example.com\/\?a=1&amp;b=2">a link<\/a>/);
});

test('raw HTML and unsafe links are neutralised', () => {
  const out = html('<script>alert(1)</script> [x](javascript:alert(1)) [y](https://a.com/"onmouseover="x)');
  assert.ok(!out.includes('<script>'));
  assert.ok(!out.includes('href="javascript'));
  assert.ok(!/href="[^"]*"[^>]*onmouseover/.test(out));
});

test('code spans are not formatted and fenced code is preserved', () => {
  assert.match(html('`**not bold**`'), /<code>\*\*not bold\*\*<\/code>/);
  assert.match(html('```js\nlet a = "<x>";\n  indented\n```'), /<pre><code>let a = &quot;&lt;x&gt;&quot;;\n  indented<\/code><\/pre>/);
});

test('lists, quotes, rules and paragraphs', () => {
  const out = html('- one\n- two\n  more\n\n1. a\n2. b\n\n> quoted\n> text\n\n---\n\nline one\nline two');
  assert.match(out, /<ul><li>one<\/li><li>two more<\/li><\/ul>/);
  assert.match(out, /<ol><li>a<\/li><li>b<\/li><\/ol>/);
  assert.match(out, /<blockquote><p>quoted\ntext<\/p><\/blockquote>/);
  assert.match(out, /<hr>/);
  assert.match(out, /<p>line one\nline two<\/p>/);
});

test('tables with alignment and escaped pipes', () => {
  const out = html('| a | b |\n|:--|--:|\n| 1 \\| x | 2 |');
  assert.match(out, /<th align="">a<\/th>|<th>a<\/th>/);
  assert.match(out, /<th align="right">b<\/th>/);
  assert.match(out, /<td>1 \| x<\/td>/);
});

test('plain text export strips syntax', () => {
  const out = text('# Hi\n\n**bold** and *it* and `code` [site](https://x.io)\n\n> quote\n\n```\nfenced\n```\n');
  assert.equal(out, 'Hi\n\nbold and it and code site (https://x.io)\n\nquote\n\nfenced\n');
});
