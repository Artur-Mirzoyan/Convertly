/** Turns CSV, TSV and JSON into one table shape, then writes it back out. No DOM access. */
import { detectDelimiter, parseDelimited, toDelimited } from './csv.js';
import { escapeHtml, htmlPage } from './html.js';

const cell = (v) => (v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v));

/** @returns {{head: string[], rows: string[][]}} */
export function parseTable(text, ext) {
  text = text.replace(/^\uFEFF/, '');
  if (!text.trim()) throw new Error('This file is empty.');
  return ext === 'json' ? fromJson(text) : fromDelimited(text, ext);
}

function fromDelimited(text, ext) {
  const rows = parseDelimited(text, ext === 'tsv' ? '\t' : detectDelimiter(text));
  if (!rows.length) throw new Error('No rows were found in this file.');
  let width = 0;
  for (const r of rows) if (r.length > width) width = r.length;
  const pad = (r) => (r.length < width ? r.concat(new Array(width - r.length).fill('')) : r);
  return { head: pad(rows[0]), rows: rows.slice(1).map(pad) };
}

function fromJson(text) {
  let data;
  try { data = JSON.parse(text); } catch (e) { throw new Error('This isn’t valid JSON (' + e.message + ').'); }
  if (!Array.isArray(data)) data = data && typeof data === 'object' ? [data] : [{ value: data }];
  if (!data.length) throw new Error('This JSON has no records to convert.');

  if (data.every(Array.isArray)) {
    let width = 0;
    for (const r of data) if (r.length > width) width = r.length;
    return {
      head: Array.from({ length: width }, (_, i) => `column_${i + 1}`),
      rows: data.map((r) => Array.from({ length: width }, (_, i) => cell(r[i]))),
    };
  }

  const isRecord = (o) => o && typeof o === 'object' && !Array.isArray(o);
  const keys = [];
  const seen = new Set();
  for (const o of data) {
    if (isRecord(o)) {
      for (const k of Object.keys(o)) if (!seen.has(k)) { seen.add(k); keys.push(k); }
    } else if (!seen.has('value')) { seen.add('value'); keys.push('value'); }
  }
  const rows = data.map((o) => keys.map((k) => cell(isRecord(o) ? o[k] : k === 'value' ? o : undefined)));
  return { head: keys, rows };
}

const NUMBER = /^-?(?:0|[1-9]\d*)(?:\.\d+)?$/;
export function inferValue(v) {
  if (v === 'true') return true;
  if (v === 'false') return false;
  // Only plain numbers that survive a round trip. Long ids and codes stay strings.
  if (NUMBER.test(v) && v.replace(/[-.]/g, '').length <= 15) return Number(v);
  return v;
}

export function uniqueKeys(head) {
  const used = new Set();
  return head.map((h, i) => {
    const base = h === '' ? `column_${i + 1}` : h;
    let key = base;
    for (let n = 2; used.has(key); n++) key = `${base}_${n}`;
    used.add(key);
    return key;
  });
}

export function tableToJson(t, { inferTypes = false } = {}) {
  const keys = uniqueKeys(t.head);
  const out = t.rows.map((r) => {
    const o = Object.create(null); // safe even for a column literally named "__proto__"
    keys.forEach((k, i) => { const v = r[i] ?? ''; o[k] = inferTypes ? inferValue(v) : v; });
    return o;
  });
  return JSON.stringify(out, null, 2) + '\n';
}

export const tableToCsv = (t) => toDelimited(t.head, t.rows, ',');
export const tableToTsv = (t) => toDelimited(t.head, t.rows, '\t');

export function tableToMarkdown(t) {
  const clean = (v) => String(v).replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>');
  const head = t.head.length ? t.head : [''];
  const line = (r) => `| ${r.map(clean).join(' | ')} |`;
  return [line(head), line(head.map(() => '---')), ...t.rows.map(line)].join('\n') + '\n';
}

export function tableToHtml(t, title) {
  const th = t.head.map((h) => `<th>${escapeHtml(h)}</th>`).join('');
  const body = t.rows
    .map((r) => '<tr>' + t.head.map((_, i) => `<td>${escapeHtml(r[i] ?? '')}</td>`).join('') + '</tr>')
    .join('\n');
  return htmlPage(title, `<div class="table-wrap"><table>\n<thead><tr>${th}</tr></thead>\n<tbody>\n${body}\n</tbody>\n</table></div>`);
}
