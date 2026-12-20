/** Small formatting helpers. */

export function fmtSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1073741824) return `${(bytes / 1048576).toFixed(1)} MB`;
  return `${(bytes / 1073741824).toFixed(2)} GB`;
}

/** "−42%" when the output is smaller, "+12%" when larger. Empty when it can't be worked out. */
export function fmtChange(before, after) {
  if (!before) return '';
  if (after >= before * 10) return `${Math.round(after / before)}× larger`;
  const pct = Math.round(((after - before) / before) * 100);
  if (pct === 0) return 'same size';
  return `${pct < 0 ? '−' : '+'}${Math.abs(pct)}%`;
}

export const stripExt = (name) => name.replace(/\.[^./\\]+$/, '') || name;

/** Name for the converted file. Adds "-converted" when the format didn't change. */
export function outputName(fileName, target, sameFormat) {
  return `${stripExt(fileName)}${sameFormat ? '-converted' : ''}.${target}`;
}

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
