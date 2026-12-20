/** Feature detection for what this browser can encode. */

const cache = new Map();

/** Browsers silently fall back to PNG for image types they can't encode, so check the result. */
export function canEncode(mime) {
  if (cache.has(mime)) return cache.get(mime);
  let ok = false;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    ok = canvas.toDataURL(mime).startsWith(`data:${mime}`);
  } catch {
    ok = false;
  }
  cache.set(mime, ok);
  return ok;
}
