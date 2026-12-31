import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv } from '../src/utils/csv.ts';
import { filterRows, haystack, options, sortRows } from '../src/utils/query.ts';

// Synthetic values only; none of this is geographical data.
const rows = [
  ['01', 'Test State', '002', 'Zed', '0004', 'Sub B', '000006', 'Same Name'],
  ['01', 'Test State', '001', 'Alpha', '0003', 'Sub A', '000005', 'Same Name'],
];

test('parser keeps strings, quotes, commas, newlines and duplicates', () => {
  const out = [];
  parseCsv('\ufeffa,b\r\n007,"x, ""y""\nz"\r\n007, sp \r\n007, sp \r\n', (f) => out.push(f));
  assert.deepEqual(out, [['a', 'b'], ['007', 'x, "y"\nz'], ['007', ' sp '], ['007', ' sp ']]);
  assert.throws(() => parseCsv('"open', () => {}));
});

test('sorting, search and combined filters', () => {
  const sorted = sortRows(rows.map((r) => [...r]));
  assert.equal(sorted[0][3], 'Alpha');
  const hay = sorted.map(haystack);
  const run = (q, district = '', subDistrict = '') => filterRows(sorted, hay, { q, district, subDistrict }).length;
  for (const value of rows[0]) assert.ok(run(`  ${value.toUpperCase()} `) >= 1, value);
  assert.equal(run('same'), 2);
  assert.equal(run('same', '001'), 1);
  assert.equal(run('000006', '001'), 0);
  assert.equal(run('', '001', '0004'), 0);
  assert.equal(run('Alpha0003'), 0);
});

test('options are distinct by code', () => {
  assert.equal(options(rows, 6, 7, 4).length, 2);
});
