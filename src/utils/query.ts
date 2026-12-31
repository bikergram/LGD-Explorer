import { COL, type Row } from './schema.ts';

export interface Option { code: string; name: string; parent: string }
export interface Filters { q: string; district: string; subDistrict: string }

export const normalise = (s: string) => s.trim().toLocaleLowerCase('en-IN');

const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true });

export function sortRows(rows: Row[]): Row[] {
  return rows.sort((a, b) =>
    collator.compare(a[COL.dn], b[COL.dn]) ||
    collator.compare(a[COL.sdn], b[COL.sdn]) ||
    collator.compare(a[COL.vn], b[COL.vn]) ||
    collator.compare(a[COL.vc], b[COL.vc]));
}

/** Lower-cased search text per row. The separator stops matches spanning two fields. */
export const haystack = (row: Row) => normalise(row.join('\u0001'));

export function filterRows(rows: Row[], hay: string[], f: Filters): Row[] {
  const q = normalise(f.q);
  if (!q && !f.district && !f.subDistrict) return rows;
  return rows.filter((r, i) =>
    (!f.district || r[COL.dc] === f.district) &&
    (!f.subDistrict || r[COL.sdc] === f.subDistrict) &&
    (!q || hay[i].includes(q)));
}

/** Options are keyed by LGD code, never by name. */
export function options(rows: Row[], code: number, name: number, parent: number): Option[] {
  const seen = new Map<string, Option>();
  for (const r of rows) {
    if (r[code] && !seen.has(r[code])) seen.set(r[code], { code: r[code], name: r[name], parent: r[parent] });
  }
  return [...seen.values()].sort((a, b) => collator.compare(a.name, b.name));
}
