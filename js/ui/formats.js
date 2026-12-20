import { KINDS, inputExts, fmtLabel } from '../config.js';
import { h } from '../utils/dom.js';

/** "Supported formats" list, generated from the same config the converters use. */
export function renderFormats(list) {
  const chips = (items) => h('ul', { class: 'chips' }, items.map((t) => h('li', {}, t)));
  const rows = Object.entries(KINDS).map(([kind, def]) =>
    h('div', { class: 'formats__row' },
      h('dt', {}, def.label),
      h('dd', {},
        h('div', { class: 'formats__group' }, h('span', { class: 'formats__label' }, 'Reads'), chips(inputExts(kind).map((e) => fmtLabel(e)))),
        h('div', { class: 'formats__group' }, h('span', { class: 'formats__label' }, 'Saves as'), chips(def.targets.map(fmtLabel))),
      )
    )
  );
  list.replaceChildren(...rows);
}
