# Convertly

A private file converter that runs entirely in your browser. Nothing is uploaded: a Content-Security-Policy in `index.html` stops the page from talking to any server other than the one it was loaded from.

## Features

- **Images**: PNG, JPG, WebP, GIF, BMP, SVG, AVIF, ICO in; PNG, JPG, WebP, PDF out. Resize, set quality, choose the background for transparent areas, and pick A4, Letter or fit-to-image PDF pages.
- **Combine images into one PDF**, in list order.
- **Audio**: MP3, WAV, OGG, M4A, AAC, FLAC, Opus, WebM in; MP3 and WAV out. MP3 encoding runs in a Web Worker with live progress. Choose a bitrate or mix down to mono.
- **Data**: CSV, TSV and JSON to CSV, TSV, JSON, HTML or a Markdown table. Delimiters are detected automatically, and CSV to JSON can detect numbers and booleans.
- **Text**: TXT, Markdown and HTML to TXT or HTML.
- Drop files or whole folders anywhere on the page, paste from the clipboard, or pick files.
- Batch conversion with a two-at-a-time queue, per-kind "set all to…" pickers, and one-click ZIP download.
- Light, dark and system themes. Options are remembered. Works offline after the first visit and can be installed as an app.

## Project layout

```
index.html            page shell and Content-Security-Policy
manifest.webmanifest  install metadata
sw.js                 offline support (network first, cache fallback)
css/                  one stylesheet per feature, tokens.css holds the colours
js/
  main.js             entry point
  app.js              connects the list, queue, toolbar and downloads
  config.js           supported formats: the single source of truth
  item.js queue.js settings.js
  lib/                pure logic with no DOM (CSV, tables, Markdown, ZIP, PDF, WAV)
  converters/         image, audio, data and text, loaded on demand
  ui/                 drop zone, file rows, toolbar, options, theme, toasts
  utils/              small helpers
  workers/            MP3 encoder worker
vendor/lame.min.js    lamejs MP3 encoder (LGPL-3.0)
assets/               self-hosted fonts and icons
tests/                unit and integrity tests
```

There is no build step. The site is plain HTML, CSS and ES modules.

## Run locally

Browsers block ES modules and service workers on `file://`, so serve the folder:

```
npm start        # or: python3 -m http.server 8080
```

Then open http://localhost:8080. Run the tests with `npm test` (Node 20 or newer, no dependencies).

## Deploy to GitHub Pages

1. Push this folder to a GitHub repository (the files go in the repository root).
2. Open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, select `main` and `/ (root)`, then save.
4. After a minute the site is live at `https://<user>.github.io/<repo>/`.

Every path in the project is relative, so it works under a repository sub-path and on a custom domain.

## Adding a format

1. Add the extensions and targets to `js/config.js`.
2. Handle the new target in the matching file in `js/converters/`.
3. If you add a file, add it to the `ASSETS` list in `sw.js`. `npm test` fails if you forget.

Bump `VERSION` in `sw.js` if you ever need to force old offline caches to be dropped.

## Licenses

Convertly is MIT licensed (see `LICENSE`). Bundled third-party files keep their own licenses:
lamejs (`vendor/LICENSE-lamejs.txt`, LGPL-3.0), Bricolage Grotesque and IBM Plex Sans (SIL OFL 1.1, in `assets/fonts/`).
