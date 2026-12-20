import { acceptList } from '../config.js';

const TITLE_IDLE = 'Drop files here';
const TITLE_OVER = 'Drop to add files';
const MAX_DEPTH = 8;

const readEntryFile = (entry) => new Promise((resolve, reject) => entry.file(resolve, reject));
const readEntries = (reader) => new Promise((resolve, reject) => reader.readEntries(resolve, reject));

async function walk(entry, out, depth = 0) {
  if (depth > 0 && entry.name.startsWith('.')) return; // .DS_Store and friends
  if (entry.isFile) {
    try { out.push(await readEntryFile(entry)); } catch { /* unreadable file: skip it */ }
  } else if (entry.isDirectory && depth < MAX_DEPTH) {
    const reader = entry.createReader();
    for (;;) {
      let batch = [];
      try { batch = await readEntries(reader); } catch { break; }
      if (!batch.length) break;
      for (const child of batch) await walk(child, out, depth + 1);
    }
  }
}

/** Files from a drop, including the contents of any folders. Must read entries before the first await. */
async function filesFromDrop(dt) {
  const plain = [...dt.files];
  const entries = [];
  for (const item of dt.items || []) {
    if (item.kind === 'file' && typeof item.webkitGetAsEntry === 'function') {
      const entry = item.webkitGetAsEntry();
      if (entry) entries.push(entry);
    }
  }
  if (!entries.length) return plain;
  const out = [];
  for (const entry of entries) await walk(entry, out);
  return out;
}

export function initDropzone({ zone, input, onFiles }) {
  const title = zone.querySelector('.dropzone__title');
  input.accept = acceptList();

  const open = () => input.click();
  zone.addEventListener('click', open);
  zone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
  });
  input.addEventListener('change', () => {
    const files = [...input.files];
    input.value = '';
    if (files.length) onFiles(files);
  });

  // Dropping works anywhere on the page. The zone lights up so people know where to aim.
  const hasFiles = (e) => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
  let depth = 0;
  const setOver = (on) => {
    zone.classList.toggle('is-over', on);
    title.textContent = on ? TITLE_OVER : TITLE_IDLE;
  };
  window.addEventListener('dragenter', (e) => { if (hasFiles(e)) { e.preventDefault(); depth++; setOver(true); } });
  window.addEventListener('dragover', (e) => { if (hasFiles(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
  window.addEventListener('dragleave', (e) => { if (hasFiles(e)) { depth = Math.max(0, depth - 1); if (!depth) setOver(false); } });
  window.addEventListener('drop', async (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    depth = 0;
    setOver(false);
    const files = await filesFromDrop(e.dataTransfer);
    if (files.length) onFiles(files);
  });

  // Paste screenshots or copied files straight from the clipboard.
  document.addEventListener('paste', (e) => {
    const files = [...(e.clipboardData?.files || [])];
    if (files.length) { e.preventDefault(); onFiles(files); }
  });
}
