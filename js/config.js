/**
 * Format catalogue: the single source of truth for what Convertly can read,
 * what it can write, and how formats are labelled. Pure data, no DOM.
 */

export const KINDS = {
  image: {
    label: 'Images',
    exts: ['png', 'jpg', 'jpeg', 'jfif', 'webp', 'gif', 'bmp', 'svg', 'avif', 'ico'],
    targets: ['png', 'jpg', 'webp', 'pdf'],
    allowSame: true, // re-encoding is useful: compress or resize without changing format
  },
  audio: {
    label: 'Audio',
    exts: ['mp3', 'wav', 'ogg', 'oga', 'm4a', 'aac', 'flac', 'opus', 'weba', 'webm'],
    targets: ['mp3', 'wav'],
    allowSame: true,
  },
  data: {
    label: 'Data',
    exts: ['csv', 'tsv', 'json'],
    targets: ['csv', 'tsv', 'json', 'html', 'md'],
    allowSame: false,
  },
  text: {
    label: 'Text',
    exts: ['txt', 'md', 'markdown', 'html', 'htm'],
    targets: ['txt', 'html'],
    allowSame: false,
  },
};

/** Alternative extensions folded into one canonical name. */
export const ALIASES = { jpeg: 'jpg', jfif: 'jpg', htm: 'html', markdown: 'md', oga: 'ogg', weba: 'webm' };

export const MIME = {
  png: 'image/png',
  jpg: 'image/jpeg',
  webp: 'image/webp',
  pdf: 'application/pdf',
  wav: 'audio/wav',
  mp3: 'audio/mpeg',
  csv: 'text/csv',
  tsv: 'text/tab-separated-values',
  json: 'application/json',
  html: 'text/html',
  md: 'text/markdown',
  txt: 'text/plain',
  zip: 'application/zip',
};

/** Output formats a browser may not be able to encode. Checked at runtime. */
export const ENCODE_CHECK = { jpg: 'image/jpeg', webp: 'image/webp', pdf: 'image/jpeg' };

/** The most useful conversion for each input, tried first. */
const DEFAULT_TARGET = {
  png: 'jpg', jpg: 'webp', webp: 'png', gif: 'png', bmp: 'png', svg: 'png', avif: 'jpg', ico: 'png',
  mp3: 'wav', wav: 'mp3', ogg: 'mp3', m4a: 'mp3', aac: 'mp3', flac: 'mp3', opus: 'mp3', webm: 'mp3',
  csv: 'json', tsv: 'csv', json: 'csv',
  txt: 'html', md: 'html', html: 'txt',
};

const LABELS = { webp: 'WebP', md: 'Markdown', html: 'HTML', json: 'JSON', csv: 'CSV', tsv: 'TSV', txt: 'TXT' };

export const fmtLabel = (ext) => LABELS[ext] || ext.toUpperCase();

const EXT_KIND = {};
for (const [kind, def] of Object.entries(KINDS)) {
  for (const e of def.exts) EXT_KIND[ALIASES[e] || e] = kind;
}

const MIME_TO_EXT = {
  'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'image/bmp': 'bmp',
  'image/svg+xml': 'svg', 'image/avif': 'avif', 'image/x-icon': 'ico', 'image/vnd.microsoft.icon': 'ico',
  'audio/mpeg': 'mp3', 'audio/mp3': 'mp3', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/wave': 'wav',
  'audio/ogg': 'ogg', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/aac': 'aac', 'audio/flac': 'flac',
  'audio/webm': 'webm', 'audio/opus': 'opus',
  'text/csv': 'csv', 'text/tab-separated-values': 'tsv', 'application/json': 'json',
  'text/plain': 'txt', 'text/markdown': 'md', 'text/html': 'html',
};

/** Work out a file's canonical extension and kind from its name, falling back to its MIME type. */
export function detect(file) {
  const m = /\.([^.\\/]+)$/.exec(file.name || '');
  let ext = m ? m[1].toLowerCase() : '';
  ext = ALIASES[ext] || ext;
  let kind = EXT_KIND[ext] || null;
  if (!kind && file.type && MIME_TO_EXT[file.type]) {
    ext = MIME_TO_EXT[file.type];
    kind = EXT_KIND[ext] || null;
  }
  return { ext, kind };
}

/** Output formats offered for an input of this kind and extension. */
export function targetsFor(kind, ext) {
  const { targets, allowSame } = KINDS[kind];
  return allowSame ? targets.slice() : targets.filter((t) => t !== ext);
}

/** Pick the starting output format from those available. */
export function defaultTarget(ext, available) {
  const preferred = DEFAULT_TARGET[ext];
  if (preferred && available.includes(preferred)) return preferred;
  return available.find((t) => t !== ext) || available[0];
}

/** Canonical, de-duplicated input extensions for a kind (for display). */
export function inputExts(kind) {
  return [...new Set(KINDS[kind].exts.map((e) => ALIASES[e] || e))];
}

/** Value for <input accept>. */
export function acceptList() {
  return Object.values(KINDS).flatMap((k) => k.exts.map((e) => '.' + e)).join(',') + ',image/*,audio/*';
}

export const UNSUPPORTED_MESSAGE = 'This format isn’t supported. Try an image, audio, CSV, JSON, Markdown, HTML, or text file.';
