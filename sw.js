/*
 * Service worker: makes Convertly work offline.
 * Strategy: network first (so a new deploy is picked up straight away), cache as the fallback.
 * Bump VERSION when you want to drop old caches.
 */
const VERSION = 'v1';
const CACHE = `convertly-${VERSION}`;

const ASSETS = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/fonts.css', 'css/tokens.css', 'css/base.css', 'css/layout.css', 'css/buttons.css',
  'css/dropzone.css', 'css/options.css', 'css/files.css', 'css/formats.css', 'css/toast.css',
  'js/main.js', 'js/app.js', 'js/config.js', 'js/item.js', 'js/queue.js', 'js/settings.js', 'js/theme-init.js',
  'js/lib/csv.js', 'js/lib/html.js', 'js/lib/markdown.js', 'js/lib/pdf.js', 'js/lib/table.js', 'js/lib/wav.js', 'js/lib/zip.js',
  'js/converters/index.js', 'js/converters/audio.js', 'js/converters/data.js', 'js/converters/image.js', 'js/converters/text.js',
  'js/ui/dropzone.js', 'js/ui/fileRow.js', 'js/ui/formats.js', 'js/ui/options.js', 'js/ui/theme.js', 'js/ui/toast.js', 'js/ui/toolbar.js',
  'js/utils/dom.js', 'js/utils/download.js', 'js/utils/format.js', 'js/utils/support.js',
  'js/workers/mp3.worker.js',
  'vendor/lame.min.js',
  'assets/fonts/bricolage-grotesque-latin-wght-normal.woff2',
  'assets/fonts/ibm-plex-sans-latin-400-normal.woff2',
  'assets/fonts/ibm-plex-sans-latin-500-normal.woff2',
  'assets/icons/favicon.svg', 'assets/icons/icon-192.png', 'assets/icons/icon-512.png',
  'assets/icons/icon-maskable-512.png', 'assets/icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(ASSETS.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('convertly-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      try {
        const response = await fetch(request);
        if (response.ok && response.type === 'basic') cache.put(request, response.clone());
        return response;
      } catch {
        const cached = await cache.match(request, { ignoreSearch: true });
        if (cached) return cached;
        if (request.mode === 'navigate') {
          const shell = await cache.match('index.html');
          if (shell) return shell;
        }
        return Response.error();
      }
    })()
  );
});
