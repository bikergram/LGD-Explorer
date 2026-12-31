// Splits the source CSV into one file per State/UT, copying each row's text unchanged.
import { mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { parseArgs } from 'node:util';
import { parseCsv } from '../src/utils/csv.ts';
import { COL, COLUMNS } from '../src/utils/schema.ts';
import { csvFromZip, decode, sha256 } from './lib.mjs';

const { values: opt, positionals } = parseArgs({
  allowPositionals: true,
  options: { out: { type: 'string', default: 'public/data' }, 'allow-count-mismatch': { type: 'boolean' } },
});
const EXPECTED = { states: 35, districts: 781, subDistricts: 7081, records: 677673 };
const input = positionals[0];
if (!input) throw new Error('Usage: npm run data -- "path/to/21838- Dataful.zip"');

// A folder of already-split State/UT CSVs is also accepted; rows are joined unchanged.
function fromFolder(dir) {
  const files = readdirSync(dir).filter((f) => /\.csv$/i.test(f)).sort();
  let head;
  const bodies = files.map((f) => {
    const t = decode(readFileSync(join(dir, f))).replace(/^\uFEFF/, '');
    const cut = t.indexOf('\n') + 1;
    const h = t.slice(0, cut).replace(/\r?\n$/, '');
    if ((head ??= h) !== h) throw new Error(`${f}: header differs from the other files`);
    const body = t.slice(cut);
    return body.endsWith('\n') ? body : body + '\r\n';
  });
  return { name: `${files.length} State/UT CSV files (split copy of the source dataset)`, data: Buffer.from(head + '\r\n' + bodies.join('')) };
}
const source = statSync(input).isDirectory() ? fromFolder(input)
  : /\.zip$/i.test(input) ? csvFromZip(readFileSync(input))
  : { name: basename(input), data: readFileSync(input) };
const text = decode(source.data);

let header, headerText;
const states = new Map(), districts = new Map(), subs = new Map();
const problems = [];
let records = 0;
parseCsv(text, (f, start, end) => {
  if (!header) {
    header = f; headerText = text.slice(start, end);
    if (String(f) !== String(COLUMNS)) throw new Error(`Unexpected header:\n${f.join(',')}\nExpected:\n${COLUMNS.join(',')}`);
    return;
  }
  records++;
  if (f.length !== COLUMNS.length) throw new Error(`Data record ${records} has ${f.length} fields, not 8.`);
  const code = f[COL.sc];
  if (!code) throw new Error(`Data record ${records} has no state_code.`);
  let s = states.get(code);
  if (!s) states.set(code, (s = { code, name: f[COL.sn], lines: [], d: new Set(), sd: new Set() }));
  if (s.name !== f[COL.sn]) problems.push(`state_code ${code} has two names: "${s.name}" and "${f[COL.sn]}"`);
  s.lines.push(text.slice(start, end));
  if (f[COL.dc]) { s.d.add(f[COL.dc]); districts.set(`${code}|${f[COL.dc]}|${f[COL.dn]}`, [code, f[COL.dc], f[COL.dn]]); }
  if (f[COL.sdc]) { s.sd.add(f[COL.sdc]); subs.set(`${code}|${f[COL.dc]}|${f[COL.sdc]}|${f[COL.sdn]}`, [code, f[COL.dc], f[COL.sdc], f[COL.sdn]]); }
});

const union = (key) => new Set([...states.values()].flatMap((s) => [...s[key]])).size;
const totals = { states: states.size, districts: union('d'), subDistricts: union('sd'), records };
const mismatches = Object.keys(EXPECTED).filter((k) => totals[k] !== EXPECTED[k]);
console.table({ expected: EXPECTED, actual: totals });
new Set(problems).forEach((p) => console.warn('WARNING', p));
if (mismatches.length && !opt['allow-count-mismatch']) {
  console.error(`Counts differ for: ${mismatches.join(', ')}. Nothing was written.\nCheck the source; to proceed anyway add --allow-count-mismatch`);
  process.exit(1);
}

mkdirSync(opt.out, { recursive: true });
for (const f of readdirSync(opt.out)) if (/\.(csv|json)$/.test(f)) rmSync(join(opt.out, f));
const eol = text.includes('\r\n') ? '\r\n' : '\n';
const entries = [...states.values()].sort((a, b) => a.name.localeCompare(b.name)).map((s) => {
  const slug = s.name.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'state';
  const file = `${slug}-${s.code.replace(/[^\p{L}\p{N}]+/gu, '')}.csv`;
  const body = [headerText, ...s.lines].join(eol) + eol;
  writeFileSync(join(opt.out, file), body);
  return { code: s.code, name: s.name, file, records: s.lines.length, districts: s.d.size, subDistricts: s.sd.size, sha256: sha256(body) };
});

// Round trip: the output rows must be exactly the source rows.
const written = entries.flatMap((e) => {
  const out = [], body = readFileSync(join(opt.out, e.file), 'utf8');
  parseCsv(body, (_, a, b) => out.push(body.slice(a, b)));
  return out.slice(1);
}).sort();
const original = [...states.values()].flatMap((s) => s.lines).sort();
if (written.length !== records || written.some((line, i) => line !== original[i])) throw new Error('Round-trip check failed.');

writeFileSync(join(opt.out, 'index.json'), JSON.stringify({ districts: [...districts.values()], subDistricts: [...subs.values()] }));
writeFileSync(join(opt.out, 'states.json'), JSON.stringify({
  referenceDate: '12 October 2026',
  source: 'Ministry of Panchayati Raj – Local Government Directory (LGD), distributed through Dataful',
  sourceFile: source.name, sourceSha256: sha256(source.data), totals, states: entries,
}, null, 1));
console.log(`PASS: ${records} rows written to ${entries.length} files; every source row accounted for.`);
