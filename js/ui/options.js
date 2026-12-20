import { settings, setSetting, resetSettings } from '../settings.js';
import { $, $$ } from '../utils/dom.js';

/** Binds every [data-setting] control to the settings store. */
export function initOptions(root) {
  const controls = $$('[data-setting]', root);
  const qualityOut = $('#quality-out', root);

  const read = (el) => {
    if (el.type === 'checkbox') return el.checked;
    if (el.type === 'range' || el.dataset.type === 'number') return Number(el.value);
    return el.value;
  };
  const write = (el, value) => {
    if (el.type === 'checkbox') el.checked = Boolean(value);
    else el.value = String(value);
  };
  const showQuality = () => { if (qualityOut) qualityOut.textContent = `${Math.round(settings.quality * 100)}%`; };

  function reflect() {
    for (const el of controls) write(el, settings[el.dataset.setting]);
    showQuality();
  }

  for (const el of controls) {
    el.addEventListener('input', () => {
      setSetting(el.dataset.setting, read(el));
      showQuality();
    });
  }
  $('#reset-options', root).addEventListener('click', () => { resetSettings(); reflect(); });
  reflect();
}
