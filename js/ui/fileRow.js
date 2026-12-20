import { h } from '../utils/dom.js';
import { fmtLabel } from '../config.js';
import { fmtSize, fmtChange } from '../utils/format.js';
import { isBusy } from '../item.js';

const THUMB_MAX_BYTES = 30 * 1024 * 1024;

/** Thumbnails load only as rows scroll near the viewport, so big batches stay light. */
const thumbObserver =
  'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          thumbObserver.unobserve(e.target);
          e.target._loadThumb?.();
        }
      }, { rootMargin: '300px' })
    : null;

const CONVERT_LABEL = { idle: 'Convert', queued: 'Queued', running: 'Converting…', error: 'Try again', done: 'Convert again' };

/**
 * One row in the file list. Built once, then patched by update() so focus and open menus survive.
 * @param {object} item
 * @param {{setTarget, convert, download, remove}} actions
 */
export function createRow(item, actions) {
  const name = item.file.name;

  const thumb = h('div', { class: 'file__thumb', 'aria-hidden': 'true' }, (item.ext || '?').toUpperCase().slice(0, 4));
  let thumbUrl = null;
  if (item.kind === 'image' && item.file.size <= THUMB_MAX_BYTES) {
    thumb._loadThumb = () => {
      thumbUrl = URL.createObjectURL(item.file);
      const img = h('img', { alt: '', decoding: 'async' });
      img.addEventListener('load', () => thumb.replaceChildren(img));
      img.addEventListener('error', () => { URL.revokeObjectURL(thumbUrl); thumbUrl = null; });
      img.src = thumbUrl;
    };
    if (thumbObserver) thumbObserver.observe(thumb);
    else thumb._loadThumb();
  }

  const meta = h('p', { class: 'file__meta' }, `${(item.ext || 'Unknown').toUpperCase()} · ${fmtSize(item.file.size)}`);
  const controls = h('div', { class: 'file__controls' });

  let select = null;
  let convertBtn = null;
  let downloadBtn = null;
  if (item.kind) {
    select = h('select', { class: 'select', 'aria-label': `Output format for ${name}` },
      item.targets.map((t) => h('option', { value: t }, fmtLabel(t))));
    select.addEventListener('change', () => actions.setTarget(item, select.value));
    convertBtn = h('button', { class: 'btn btn--primary btn--sm', type: 'button', onclick: () => actions.convert(item) });
    downloadBtn = h('button', { class: 'btn btn--accent btn--sm', type: 'button', onclick: () => actions.download(item) }, 'Download');
    controls.append(h('span', { class: 'file__to' }, 'to'), select, convertBtn, downloadBtn);
  }
  const removeBtn = h('button', {
    class: 'btn btn--ghost btn--sm', type: 'button', 'aria-label': `Remove ${name}`, onclick: () => actions.remove(item),
  }, 'Remove');
  controls.append(removeBtn);

  const bar = h('span', { class: 'progress__bar' });
  const progress = h('div', { class: 'progress', role: 'progressbar', 'aria-label': `Converting ${name}`, 'aria-valuemin': '0', 'aria-valuemax': '100' }, bar);
  const statusText = h('span', { class: 'file__status-text' });
  const status = h('div', { class: 'file__status' }, statusText, progress);

  const el = h('li', { class: 'file' },
    thumb,
    h('div', { class: 'file__main' }, h('p', { class: 'file__name', title: name }, name), meta),
    controls,
    status
  );

  function update() {
    const busy = isBusy(item);
    el.dataset.state = item.state;

    if (select) {
      select.disabled = busy;
      if (select.value !== item.target) select.value = item.target;
      convertBtn.hidden = item.state === 'done' && !item.stale;
      convertBtn.disabled = busy;
      convertBtn.textContent = CONVERT_LABEL[item.state] || 'Convert';
      convertBtn.classList.toggle('btn--primary', item.state !== 'done');
      downloadBtn.hidden = item.state !== 'done';
    }

    let text = '';
    let tone = '';
    if (item.state === 'queued') text = 'Waiting for a free slot…';
    else if (item.state === 'running') text = item.progress == null ? 'Converting…' : `Converting… ${Math.round(item.progress * 100)}%`;
    else if (item.state === 'done') {
      const change = fmtChange(item.file.size, item.blob.size);
      text = `Done. ${fmtSize(item.file.size)} to ${fmtSize(item.blob.size)}${change ? ` (${change})` : ''}.`;
      if (item.stale) text += ' Options changed since then.';
      tone = 'ok';
    } else if (item.state === 'error') { text = item.message; tone = 'err'; }
    else if (item.state === 'unsupported') { text = item.message; tone = 'err'; }

    statusText.textContent = text;
    status.hidden = !text;
    status.className = `file__status${tone ? ` is-${tone}` : ''}`;

    progress.hidden = !busy;
    progress.classList.toggle('is-indeterminate', busy && item.progress == null);
    if (busy && item.progress != null) {
      bar.style.setProperty('--p', String(item.progress));
      progress.setAttribute('aria-valuenow', String(Math.round(item.progress * 100)));
    } else {
      progress.removeAttribute('aria-valuenow');
    }
  }

  function destroy() {
    thumbObserver?.unobserve(thumb);
    if (thumbUrl) URL.revokeObjectURL(thumbUrl);
    el.remove();
  }

  update();
  return { el, update, destroy };
}
