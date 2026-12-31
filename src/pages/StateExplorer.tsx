import { useState, type ReactNode } from 'react';
import { Pagination } from '../components/Pagination.tsx';
import { RecordDetails } from '../components/RecordDetails.tsx';
import { useStateData } from '../hooks/useStateData.ts';
import type { StateEntry } from '../services/index.ts';
import type { Filters, Option } from '../utils/query.ts';
import { COL, type Row } from '../utils/schema.ts';

interface Props {
  state: StateEntry; filters: Filters; page: number; size: number;
  onPage: (p: number) => void; onSize: (s: number) => void;
  renderFilters: (districts: Option[], subDistricts: Option[]) => ReactNode;
}

export function StateExplorer({ state, filters, page, size, onPage, onSize, renderFilters }: Props) {
  const { lists, result, error } = useStateData(state, filters, page, size);
  const [selected, setSelected] = useState<Row | null>(null);
  return (
    <>
      <header className="context">
        <h2>{state.name} <code>LGD {state.code}</code></h2>
        <p>{state.districts.toLocaleString('en-IN')} districts · {state.records.toLocaleString('en-IN')} source records</p>
      </header>
      {renderFilters(lists?.districts ?? [], lists?.subDistricts ?? [])}
      {error ? <p className="notice error" role="alert">{error}</p>
        : !result ? <p className="notice" role="status">Loading {state.name} records…</p>
        : (
          <>
            <p className="count" role="status">{result.total.toLocaleString('en-IN')} matching records</p>
            {result.total === 0 ? <p className="notice">No records match. Change the search or reset the filters.</p> : (
              <div className="table-wrap">
                <table className="results">
                  <caption className="sr-only">Records in {state.name}. Select a village to see details.</caption>
                  <thead><tr>
                    <th>District</th><th>District LGD</th><th>Sub-District</th><th>Sub-District LGD</th><th>Village</th><th>Village LGD</th>
                  </tr></thead>
                  <tbody>
                    {result.rows.map((r, i) => (
                      <tr key={i} onClick={() => setSelected(r)}>
                        <td>{r[COL.dn]}</td><td><code>{r[COL.dc]}</code></td>
                        <td>{r[COL.sdn]}</td><td><code>{r[COL.sdc]}</code></td>
                        <td><button className="link">{r[COL.vn] || 'View record'}</button></td><td><code>{r[COL.vc]}</code></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <Pagination total={result.total} page={result.page} size={size} onPage={onPage} onSize={onSize} />
          </>
        )}
      {selected && <RecordDetails row={selected} onClose={() => setSelected(null)} />}
    </>
  );
}
