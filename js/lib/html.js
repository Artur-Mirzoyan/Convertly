/** HTML helpers shared by the converters. No DOM access, so they run in Node too. */

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ENTITIES[c]);

const PAGE_CSS = `:root{color-scheme:light dark}
body{font:16px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif;max-width:48rem;margin:2rem auto;padding:0 1rem}
h1,h2,h3,h4,h5,h6{line-height:1.25}
pre{white-space:pre-wrap;overflow:auto;padding:1rem;background:#8882;border-radius:6px}
code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
blockquote{margin-left:0;padding-left:1rem;border-left:4px solid #8886}
.table-wrap{overflow-x:auto}
table{border-collapse:collapse}
th,td{border:1px solid #8886;padding:.4rem .7rem;text-align:left;vertical-align:top}
th{background:#8882}`;

export function htmlPage(title, body) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>
${PAGE_CSS}
</style>
</head>
<body>
${body}
</body>
</html>
`;
}
