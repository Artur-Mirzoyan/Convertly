/**
 * Entry point for conversions. Each converter is loaded only when a file of that kind
 * is first converted, so the first paint stays small.
 */
const loaders = {
  image: () => import('./image.js'),
  audio: () => import('./audio.js'),
  data: () => import('./data.js'),
  text: () => import('./text.js'),
};

/**
 * @param {{file: File, ext: string, kind: string, target: string}} item
 * @param {object} settings  a snapshot of the user's options
 * @param {(fraction: number) => void} onProgress
 * @returns {Promise<Blob>}
 */
export async function convertFile(item, settings, onProgress) {
  const mod = await loaders[item.kind]();
  return mod.convert(item.file, item.ext, item.target, settings, onProgress);
}
