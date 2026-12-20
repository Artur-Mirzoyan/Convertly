import { readFileSync } from 'node:fs';
export const read = (rel) => readFileSync(new URL(rel, import.meta.url));
