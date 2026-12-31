/// <reference lib="webworker" />
import { parseCsv } from '../utils/csv.ts';
import { COL, COLUMNS, type Row } from '../utils/schema.ts';
import { filterRows, haystack, options, sortRows, type Filters, type Option } from '../utils/query.ts';

export type Request =
  | { type: 'load'; url: string; expected: number }
  | { type: 'query'; id: number; filters: Filters; page: number; size: number };

export type Response =
  | { type: 'loaded'; districts: Option[]; subDistricts: Option[] }
  | { type: 'result'; id: number; total: number; page: number; rows: Row[] }
  | { type: 'error'; message: string };

let rows: Row[] = [];
let hay: string[] = [];
const send = (message: Response) => self.postMessage(message);

async function load(url: string, expected: number) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not load the dataset (HTTP ${res.status}).`);
  const parsed: Row[] = [];
  let header: string[] | null = null;
  parseCsv(await res.text(), (fields) => {
    if (!header) { header = fields; return; }
    if (fields.length !== COLUMNS.length) throw new Error('A dataset row does not have eight fields.');
    parsed.push(fields);
  });
  if (String(header) !== String(COLUMNS)) throw new Error('The dataset header does not match the eight source columns.');
  if (parsed.length !== expected) throw new Error(`Incomplete dataset: expected ${expected} records, read ${parsed.length}.`);
  rows = sortRows(parsed);
  hay = rows.map(haystack);
  send({
    type: 'loaded',
    districts: options(rows, COL.dc, COL.dn, COL.sc),
    subDistricts: options(rows, COL.sdc, COL.sdn, COL.dc),
  });
}

self.onmessage = async (event: MessageEvent<Request>) => {
  const m = event.data;
  try {
    if (m.type === 'load') return await load(m.url, m.expected);
    const found = filterRows(rows, hay, m.filters);
    const page = Math.min(Math.max(1, m.page), Math.max(1, Math.ceil(found.length / m.size)));
    send({ type: 'result', id: m.id, total: found.length, page, rows: found.slice((page - 1) * m.size, page * m.size) });
  } catch (error) {
    send({ type: 'error', message: error instanceof Error ? error.message : String(error) });
  }
};
