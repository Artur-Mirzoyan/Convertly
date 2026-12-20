/** User options, remembered in localStorage when it is available. */

const KEY = 'convertly:settings:v1';

export const DEFAULTS = {
  quality: 0.9,
  maxSize: 0,
  background: '#ffffff',
  pdfPage: 'fit',
  bitrate: 128,
  mono: false,
  inferTypes: false,
  autoDownload: false,
};

/** Which kinds of file each option affects, so only those results are marked out of date. */
export const AFFECTS = {
  quality: ['image'],
  maxSize: ['image'],
  background: ['image'],
  pdfPage: ['image'],
  bitrate: ['audio'],
  mono: ['audio'],
  inferTypes: ['data'],
  autoDownload: [],
};

const VALID = {
  quality: (v) => typeof v === 'number' && v >= 0.3 && v <= 1,
  maxSize: (v) => [0, 3840, 2560, 1920, 1280, 800].includes(v),
  background: (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v),
  pdfPage: (v) => ['fit', 'a4', 'letter'].includes(v),
  bitrate: (v) => [96, 128, 160, 192, 256, 320].includes(v),
  mono: (v) => typeof v === 'boolean',
  inferTypes: (v) => typeof v === 'boolean',
  autoDownload: (v) => typeof v === 'boolean',
};

export const settings = { ...DEFAULTS };
const listeners = new Set();

function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* private mode or blocked: keep in memory */ }
}

export function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && typeof saved === 'object') {
      for (const k of Object.keys(DEFAULTS)) if (VALID[k](saved[k])) settings[k] = saved[k];
    }
  } catch { /* corrupt or unavailable: use defaults */ }
}

export function setSetting(key, value) {
  if (!(key in DEFAULTS) || !VALID[key](value)) return;
  settings[key] = value;
  persist();
  listeners.forEach((fn) => fn(key, value));
}

export function resetSettings() {
  for (const k of Object.keys(DEFAULTS)) settings[k] = DEFAULTS[k];
  persist();
  listeners.forEach((fn) => fn(null, null));
}

export const onSettingsChange = (fn) => listeners.add(fn);
