import { MIME } from '../config.js';
import { stripExt } from '../utils/format.js';
import { parseTable, tableToCsv, tableToTsv, tableToJson, tableToMarkdown, tableToHtml } from '../lib/table.js';

/** CSV, TSV and JSON to CSV, TSV, JSON, HTML or a Markdown table. */
export async function convert(file, ext, target, settings) {
  const table = parseTable(await file.text(), ext);
  let out;
  switch (target) {
    case 'csv': out = tableToCsv(table); break;
    case 'tsv': out = tableToTsv(table); break;
    case 'json': out = tableToJson(table, { inferTypes: settings.inferTypes }); break;
    case 'md': out = tableToMarkdown(table); break;
    case 'html': out = tableToHtml(table, stripExt(file.name)); break;
    default: throw new Error(`Converting to ${target.toUpperCase()} isn’t supported.`);
  }
  return new Blob([out], { type: `${MIME[target]};charset=utf-8` });
}
