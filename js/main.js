import { loadSettings } from './settings.js';
import { initTheme } from './ui/theme.js';
import { initOptions } from './ui/options.js';
import { renderFormats } from './ui/formats.js';
import { initDropzone } from './ui/dropzone.js';
import { initApp } from './app.js';
import { $ } from './utils/dom.js';

loadSettings();
initTheme($('#theme-toggle'));
initOptions($('#options'));
renderFormats($('#formats-list'));
const addFiles = initApp();
initDropzone({ zone: $('#dropzone'), input: $('#file-input'), onFiles: addFiles });

// Offline support. Skipped on plain http (except localhost), where service workers aren't allowed.
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
