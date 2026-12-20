import { MIME } from '../config.js';
import { stripExt } from '../utils/format.js';
import { escapeHtml, htmlPage } from '../lib/html.js';
import { markdownToHtml, markdownToText } from '../lib/markdown.js';

const BLOCKS = 'p,div,section,article,header,footer,nav,aside,main,h1,h2,h3,h4,h5,h6,li,tr,pre,blockquote,ul,ol,table,figure';
const PARAGRAPH_BREAKS = 'p,h1,h2,h3,h4,h5,h6,blockquote,ul,ol,table,pre';

/** Readable plain text from HTML. The document is parsed inertly: nothing runs and nothing loads. */
function htmlToText(source) {
  const doc = new DOMParser().parseFromString(source, 'text/html');
  doc.querySelectorAll('script,style,noscript,template,head').forEach((n) => n.remove());
  if (!doc.body) return '';

  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  const nodes = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n);
  for (const n of nodes) {
    if (!n.parentElement.closest('pre')) n.nodeValue = n.nodeValue.replace(/\s+/g, ' ');
  }
  doc.querySelectorAll('br').forEach((b) => b.replaceWith('\n'));
  doc.querySelectorAll('td,th').forEach((c) => c.append('\t'));
  doc.querySelectorAll(BLOCKS).forEach((el) => el.append('\n'));
  doc.querySelectorAll(PARAGRAPH_BREAKS).forEach((el) => el.append('\n'));

  return (
    doc.body.textContent
      .split('\n')
      .map((l) => l.replace(/^[ \t]+|[ \t]+$/g, ''))
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim() + '\n'
  );
}

/** TXT, Markdown and HTML to TXT or HTML. */
export async function convert(file, ext, target) {
  const text = (await file.text()).replace(/^\uFEFF/, '');
  if (!text.trim()) throw new Error('This file is empty.');
  const title = stripExt(file.name);
  let out;
  if (target === 'html') {
    out = ext === 'md' ? htmlPage(title, markdownToHtml(text)) : htmlPage(title, `<pre>${escapeHtml(text)}</pre>`);
  } else if (target === 'txt') {
    out = ext === 'md' ? markdownToText(text) : htmlToText(text);
  } else {
    throw new Error(`Converting to ${target.toUpperCase()} isn’t supported.`);
  }
  return new Blob([out], { type: `${MIME[target]};charset=utf-8` });
}
