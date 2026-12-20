import { settings, onSettingsChange, AFFECTS } from './settings.js';
import { createItem, resetResult, isBusy, needsConvert } from './item.js';
import { createQueue } from './queue.js';
import { convertFile } from './converters/index.js';
import { createRow } from './ui/fileRow.js';
import { createToolbar } from './ui/toolbar.js';
import { toast } from './ui/toast.js';
import { $ } from './utils/dom.js';
import { outputName, sleep, plural } from './utils/format.js';
import { saveBlob } from './utils/download.js';
import { buildZip, dedupeNames } from './lib/zip.js';

/** Wires the file list, queue, toolbar and downloads together. Returns the function that adds files. */
export function initApp() {
  const list = $('#file-list');
  const items = [];
  const rows = new Map();
  let combining = null;

  const refresh = () => renderToolbar(items, { combining });
  const update = (item) => rows.get(item.id)?.update();

  /* ---------- conversion ---------- */

  const queue = createQueue({
    limit: 2,
    run: runItem,
    onQueued: update,
    onDrain: () => {
      refresh();
      if (settings.autoDownload) deliver(items.filter((i) => i.state === 'done' && !i.delivered));
    },
  });

  async function runItem(item) {
    resetResult(item);
    item.state = 'running';
    update(item);
    refresh();
    await sleep(16); // let the "Converting…" state paint before heavy work starts
    try {
      const blob = await convertFile(item, { ...settings }, (fraction) => {
        const value = Math.round(fraction * 100) / 100;
        if (item.removed || value === item.progress) return;
        item.progress = value;
        update(item);
      });
      if (item.removed) return;
      item.blob = blob;
      item.outName = outputName(item.file.name, item.target, item.target === item.ext);
      item.state = 'done';
      item.progress = null;
    } catch (err) {
      if (item.removed) return;
      item.state = 'error';
      item.progress = null;
      item.message = `Conversion failed. ${err && err.message ? err.message : 'Something went wrong.'}`;
    }
    update(item);
    refresh();
  }

  /* ---------- downloads ---------- */

  async function deliver(done) {
    done = done.filter((i) => i.state === 'done' && i.blob);
    if (!done.length) return;
    try {
      if (done.length === 1) {
        saveBlob(done[0].blob, done[0].outName);
      } else {
        toast(`Building a ZIP of ${plural(done.length, 'file')}…`);
        const names = dedupeNames(done.map((i) => i.outName));
        saveBlob(await buildZip(done.map((i, k) => ({ name: names[k], blob: i.blob }))), 'convertly-files.zip');
      }
      done.forEach((i) => { i.delivered = true; });
    } catch (err) {
      toast(`Download failed. ${err.message || 'Please try again.'}`, { type: 'error' });
    }
  }

  async function combine() {
    const images = items.filter((i) => i.kind === 'image' && !isBusy(i));
    if (images.length < 2 || combining) return;
    combining = `0/${images.length}`;
    refresh();
    try {
      const { combineToPdf } = await import('./converters/image.js');
      const blob = await combineToPdf(images, { ...settings }, (n, total) => { combining = `${n}/${total}`; refresh(); });
      saveBlob(blob, 'combined.pdf');
      toast(`Combined ${plural(images.length, 'image')} into combined.pdf.`);
    } catch (err) {
      toast(`Couldn’t build the PDF. ${err.message || 'Please try again.'}`, { type: 'error' });
    } finally {
      combining = null;
      refresh();
    }
  }

  /* ---------- list management ---------- */

  const actions = {
    setTarget(item, target) {
      if (isBusy(item) || !item.targets.includes(target)) return;
      item.target = target;
      resetResult(item);
      update(item);
      refresh();
    },
    convert: (item) => queue.enqueue([item]),
    download: (item) => deliver([item]),
    remove(item) {
      item.removed = true;
      items.splice(items.indexOf(item), 1);
      rows.get(item.id)?.destroy();
      rows.delete(item.id);
      refresh();
    },
  };

  const renderToolbar = createToolbar(
    {
      workspace: $('#workspace'), summary: $('#summary'), bulk: $('#bulk'),
      convertAll: $('#btn-convert-all'), download: $('#btn-download'), combine: $('#btn-combine'), clear: $('#btn-clear'),
    },
    {
      convertAll: () => queue.enqueue(items.filter(needsConvert)),
      downloadAll: () => deliver(items.filter((i) => i.state === 'done')),
      combine,
      clear: () => [...items].forEach(actions.remove),
      setAllTargets(kind, target) {
        for (const item of items) if (item.kind === kind && item.targets.includes(target) && !isBusy(item)) actions.setTarget(item, target);
      },
    }
  );

  // Results made with older options are flagged rather than discarded.
  onSettingsChange((key) => {
    for (const item of items) {
      const affected = key === null ? item.kind : AFFECTS[key]?.includes(item.kind);
      if (item.state === 'done' && affected && !item.stale) { item.stale = true; update(item); }
    }
    refresh();
  });

  return function addFiles(files) {
    const seen = new Set(items.map((i) => `${i.file.name}|${i.file.size}|${i.file.lastModified}`));
    const fragment = document.createDocumentFragment();
    let duplicates = 0;
    let unsupported = 0;
    for (const file of files) {
      const key = `${file.name}|${file.size}|${file.lastModified}`;
      if (seen.has(key)) { duplicates++; continue; }
      seen.add(key);
      const item = createItem(file);
      if (!item.kind) unsupported++;
      const row = createRow(item, actions);
      items.push(item);
      rows.set(item.id, row);
      fragment.append(row.el);
    }
    list.append(fragment);
    refresh();
    if (duplicates) toast(`Skipped ${plural(duplicates, 'file')} already in the list.`);
    if (unsupported) toast(`${plural(unsupported, 'file')} can’t be converted. See the list below.`, { type: 'error' });
  };
}
