import { useEffect, useMemo, useState } from 'react';
import { Pagination } from '../components/Pagination.tsx';
import { loadJson, type Catalogue, type NationalIndex } from '../services/index.ts';
import { normalise } from '../utils/query.ts';

interface Props {
  catalogue: Catalogue; q: string; page: number; size: number;
  onPage: (p: number) => void; onSize: (s: number) => void;
  onOpen: (state: string, district: string, subDistrict: string) => void;
}
interface Hit { level: string; name: string; code: string; context: string; state: string; d: string; sd: string }

export function NationalResults({ catalogue, q, page, size, onPage, onSize, onOpen }: Props) {
  const [index, setIndex] = useState<NationalIndex | null>(null);
  const [error, setError] = useState('');
  const needle = normalise(q);

  useEffect(() => {
    if (needle && !index) loadJson<NationalIndex>('index.json').then(setIndex, (e) => setError(e.message));
  }, [needle, index]);

  const all = useMemo<Hit[]>(() => {
    if (!index) return [];
    const states = new Map(catalogue.states.map((s) => [s.code, s.name]));
    const districts = new Map(index.districts.map(([, c, n]) => [c, n]));
    return [
      ...catalogue.states.map((s) => ({ level: 'State/UT', name: s.name, code: s.code, context: 'India', state: s.code, d: '', sd: '' })),
      ...index.districts.map(([s, c, n]) => ({ level: 'District', name: n, code: c, context: states.get(s)!, state: s, d: c, sd: '' })),
      ...index.subDistricts.map(([s, d, c, n]) => ({ level: 'Sub-District', name: n, code: c, context: `${districts.get(d) ?? ''}, ${states.get(s)}`, state: s, d, sd: c })),
    ];
  }, [index, catalogue]);

  if (!needle) {
    return (
      <>
        <h2>Browse by State/UT</h2>
        <ul className="states">
          {catalogue.states.map((s) => (
            <li key={s.code}>
              <button onClick={() => onOpen(s.code, '', '')}>
                <strong>{s.name}</strong>
                <span>{s.districts.toLocaleString('en-IN')} districts · {s.records.toLocaleString('en-IN')} records</span>
              </button>
            </li>
          ))}
        </ul>
      </>
    );
  }
  if (error) return <p className="notice error" role="alert">{error}</p>;
  if (!index) return <p className="notice" role="status">Loading national index…</p>;

  const hits = all.filter((h) => normalise(h.name).includes(needle) || h.code.toLocaleLowerCase().includes(needle));
  const current = Math.min(page, Math.max(1, Math.ceil(hits.length / size)));
  return (
    <>
      <p className="count" role="status">{hits.length.toLocaleString('en-IN')} matching States/UTs, Districts and Sub-Districts</p>
      <p className="hint">To search villages, choose a State/UT first.</p>
      {hits.length === 0 ? <p className="notice">No State/UT, District or Sub-District matches.</p> : (
        <div className="table-wrap">
          <table className="results">
            <thead><tr><th>Level</th><th>Name</th><th>LGD</th><th>Within</th></tr></thead>
            <tbody>
              {hits.slice((current - 1) * size, current * size).map((h) => (
                <tr key={`${h.level}-${h.state}-${h.d}-${h.code}`} onClick={() => onOpen(h.state, h.d, h.sd)}>
                  <td>{h.level}</td><td><button className="link">{h.name}</button></td><td><code>{h.code}</code></td><td>{h.context}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination total={hits.length} page={current} size={size} onPage={onPage} onSize={onSize} />
    </>
  );
}
