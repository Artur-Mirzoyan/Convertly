import { MIME, fmtLabel } from '../config.js';
import { buildPdf } from '../lib/pdf.js';

const MAX_PIXELS = 268435456; // the most any current browser will give one canvas (16384 x 16384)

/* ---------- loading ---------- */

/**
 * SVGs often lack a size, which makes browsers guess. Give the root explicit dimensions,
 * and scale small vectors up so they don't come out as tiny bitmaps.
 */
async function prepareSvg(file) {
  const doc = new DOMParser().parseFromString(await file.text(), 'image/svg+xml');
  const root = doc.documentElement;
  if (!root || root.nodeName.toLowerCase() !== 'svg' || doc.querySelector('parsererror')) {
    throw new Error('This SVG file isn’t valid.');
  }
  const px = (v) => (v && !/%\s*$/.test(v) && parseFloat(v) > 0 ? parseFloat(v) : 0);
  let w = px(root.getAttribute('width'));
  let h = px(root.getAttribute('height'));
  const vb = (root.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
  const hasViewBox = vb.length === 4 && vb[2] > 0 && vb[3] > 0;
  if (hasViewBox) {
    if (!w && !h) { w = vb[2]; h = vb[3]; }
    else if (!h) h = (w * vb[3]) / vb[2];
    else if (!w) w = (h * vb[2]) / vb[3];
  }
  if (!w || !h) { w = w || h || 1024; h = h || w; }
  if (!hasViewBox) root.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const boost = Math.max(w, h) < 1024 ? 1024 / Math.max(w, h) : 1;
  w = Math.round(w * boost);
  h = Math.round(h * boost);
  root.setAttribute('width', String(w));
  root.setAttribute('height', String(h));
  const markup = new XMLSerializer().serializeToString(doc);
  return { blob: new Blob([markup], { type: 'image/svg+xml' }), width: w, height: h };
}

function loadImage(blob) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('This image couldn’t be read. It may be damaged or use a format this browser doesn’t support.'));
    };
    img.src = url;
  });
}

/** Draw the image to a canvas, applying the max-size option and an optional solid background. */
async function render(file, ext, settings, { opaque }) {
  let source = file;
  let width = 0;
  let height = 0;
  if (ext === 'svg') {
    const svg = await prepareSvg(file);
    source = svg.blob;
    width = svg.width;
    height = svg.height;
  }
  const img = await loadImage(source);
  width = width || img.naturalWidth;
  height = height || img.naturalHeight;
  if (!width || !height) throw new Error('This image has no size.');

  let scale = 1;
  const longest = Math.max(width, height);
  if (settings.maxSize > 0 && longest > settings.maxSize) scale = settings.maxSize / longest;
  const w = Math.max(1, Math.round(width * scale));
  const h = Math.max(1, Math.round(height * scale));
  if (w * h > MAX_PIXELS) throw new Error('This image is too large for your browser. Try the “Max size” option.');

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('This image is too large for your browser. Try the “Max size” option.');
  if (opaque) {
    ctx.fillStyle = settings.background;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, w, h);
  return { canvas, width: w, height: h };
}

function toBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) return reject(new Error('The image couldn’t be encoded. It may be too large for your browser.'));
      // Browsers fall back to PNG for formats they can't write, so verify what we got.
      if (blob.type !== type) {
        const name = fmtLabel(Object.keys(MIME).find((k) => MIME[k] === type) || type);
        return reject(new Error(`Your browser can’t save ${name} images. Pick another format.`));
      }
      resolve(blob);
    }, type, quality);
  });
}

/* ---------- public API ---------- */

async function jpegPage(file, ext, settings) {
  const { canvas, width, height } = await render(file, ext, settings, { opaque: true });
  try {
    const blob = await toBlob(canvas, 'image/jpeg', settings.quality);
    return { jpeg: new Uint8Array(await blob.arrayBuffer()), width, height };
  } finally {
    canvas.width = canvas.height = 0; // release the bitmap straight away
  }
}

export async function convert(file, ext, target, settings) {
  if (target === 'pdf') return buildPdf([await jpegPage(file, ext, settings)], settings.pdfPage);
  const { canvas } = await render(file, ext, settings, { opaque: target === 'jpg' });
  try {
    return await toBlob(canvas, MIME[target], settings.quality);
  } finally {
    canvas.width = canvas.height = 0;
  }
}

/**
 * Put several images in one PDF, one per page, in the order given.
 * @param {{file: File, ext: string}[]} entries
 */
export async function combineToPdf(entries, settings, onProgress = () => {}) {
  const pages = [];
  for (let i = 0; i < entries.length; i++) {
    onProgress(i, entries.length);
    pages.push(await jpegPage(entries[i].file, entries[i].ext, settings));
  }
  onProgress(entries.length, entries.length);
  return buildPdf(pages, settings.pdfPage);
}
