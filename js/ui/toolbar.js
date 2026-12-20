import { h } from '../utils/dom.js';
import { KINDS, fmtLabel } from '../config.js';
import { isBusy, needsConvert } from '../item.js';
import { plural } from '../utils/format.js';

/**
 * Summary line, batch actions and the "set all images to…" pickers.
 * @param {object} els  the toolbar's DOM nodes
 * @param {{convertAll, downloadAll, combine, clear, setAllTargets}} actions
 * @returns {(items: object[], ctx?: {combining?: string|null}) => void} render function
 */
export function createToolbar(els, actions) {
  els.convertAll.addEventListener('click', actions.convertAll);
  els.download.addEventListener('click', actions.downloadAll);
  els.combine.addEventListener('click', actions.combine);
  els.clear.addEventListener('click', actions.clear);

  // The pickers are rebuilt only when the set of kinds changes, so an open menu isn't disturbed.
  let bulkSignature = '';

  function renderBulk(items) {
    const counts = {};
    for (const it of items) if (it.kind) counts[it.kind] = (counts[it.kind] || 0) + 1;
    const kinds = Object.keys(KINDS).filter((k) => counts[k] >= 2);
    const signature = kinds.join(',');
    if (signature === bulkSignature) return;
    bulkSignature = signature;
    els.bulk.hidden = !kinds.length;
    els.bulk.replaceChildren(
      ...kinds.map((kind) => {
        const options = KINDS[kind].targets.filter((t) => items.some((it) => it.kind === kind && it.targets.includes(t)));
        const select = h('select', { class: 'select', 'aria-label': `Set the output format for all ${KINDS[kind].label.toLowerCase()}` },
          h('option', { value: '' }, 'Choose format'),
          options.map((t) => h('option', { value: t }, fmtLabel(t))));
        select.addEventListener('change', () => {
          if (select.value) actions.setAllTargets(kind, select.value);
          select.value = '';
        });
        return h('label', { class: 'bulk__field' }, h('span', {}, `All ${KINDS[kind].label.toLowerCase()} to`), select);
      })
    );
  }

  return function render(items, ctx = {}) {
    els.workspace.hidden = items.length === 0;
    if (!items.length) { bulkSignature = ''; return; }

    const busy = items.filter(isBusy).length;
    const done = items.filter((i) => i.state === 'done').length;
    const pending = items.filter(needsConvert).length;
    const images = items.filter((i) => i.kind === 'image' && !isBusy(i)).length;

    let summary = plural(items.length, 'file');
    if (busy) summary += `, ${busy} in progress`;
    else if (done) summary += `, ${done} converted`;
    els.summary.textContent = summary;

    els.convertAll.hidden = pending < 2;
    els.convertAll.textContent = `Convert all (${pending})`;
    els.download.hidden = done < 2;
    els.combine.hidden = images < 2 && !ctx.combining;
    els.combine.disabled = Boolean(ctx.combining);
    els.combine.textContent = ctx.combining ? `Building PDF… ${ctx.combining}` : `Combine ${images} images into one PDF`;

    renderBulk(items);
  };
}
