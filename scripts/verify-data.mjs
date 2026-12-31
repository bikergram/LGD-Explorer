// Checks the committed data files before a deployment.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseCsv } from '../src/utils/csv.ts';
import { COLUMNS } from '../src/utils/schema.ts';
import { decode, sha256 } from './lib.mjs';

const dir = process.argv[2] ?? 'public/data';
const catalogue = JSON.parse(readFileSync(join(dir, 'states.json'), 'utf8'));
JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8'));
let total = 0;
for (const s of catalogue.states) {
  const bytes = readFileSync(join(dir, s.file));
  if (sha256(bytes) !== s.sha256) throw new Error(`${s.file}: contents changed since preparation`);
  let n = -1;
  parseCsv(decode(bytes), (f) => {
    if (++n === 0) { if (String(f) !== String(COLUMNS)) throw new Error(`${s.file}: wrong header`); }
    else if (f.length !== 8 || f[0] !== s.code) throw new Error(`${s.file}: bad record ${n}`);
  });
  if (n !== s.records) throw new Error(`${s.file}: expected ${s.records} records, found ${n}`);
  total += n;
}
if (total !== catalogue.totals.records || catalogue.states.length !== catalogue.totals.states) throw new Error('Totals do not match');
console.log(`PASS: ${catalogue.states.length} files, ${total} records.`);
