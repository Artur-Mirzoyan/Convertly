/** Minimal RFC 4180-style CSV/TSV reader and writer. No DOM access. */

/** Guess the delimiter from the first record, ignoring anything inside quotes. */
export function detectDelimiter(text) {
  const candidates = [',', ';', '\t', '|'];
  const counts = [0, 0, 0, 0];
  let quoted = false;
  for (let i = 0; i < text.length && i < 20000; i++) {
    const ch = text[i];
    if (ch === '"') quoted = !quoted;
    else if (!quoted) {
      if (ch === '\n' || ch === '\r') break;
      const k = candidates.indexOf(ch);
      if (k >= 0) counts[k]++;
    }
  }
  let best = 0;
  counts.forEach((c, i) => { if (c > counts[best]) best = i; });
  return counts[best] > 0 ? candidates[best] : ',';
}

export function parseDelimited(text, delimiter) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false;
      } else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delimiter) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c !== ''));
}

export function toDelimited(head, rows, delimiter) {
  const quote = (v) => {
    v = String(v);
    return /["\n\r]/.test(v) || v.includes(delimiter) ? '"' + v.replace(/"/g, '""') + '"' : v;
  };
  return [head, ...rows].map((r) => r.map(quote).join(delimiter)).join('\n') + '\n';
}
