import { useEffect, useRef } from 'react';
import { COL, COLUMNS, type Row } from '../utils/schema.ts';

export function RecordDetails({ row, onClose }: { row: Row; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const levels = [
    ['State/UT', COL.sn, COL.sc], ['District', COL.dn, COL.dc],
    ['Sub-District', COL.sdn, COL.sdc], ['Village', COL.vn, COL.vc],
  ] as const;
  return (
    <dialog ref={ref} className="details" onClose={onClose} aria-labelledby="details-title">
      <h2 id="details-title">{row[COL.vn] || 'Record details'}</h2>
      <dl>
        {levels.map(([label, name, code]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{row[name] || '—'}</dd>
            <dd>LGD <code>{row[code] || '—'}</code></dd>
          </div>
        ))}
      </dl>
      <details>
        <summary>Source fields</summary>
        <table><tbody>
          {COLUMNS.map((c, i) => <tr key={c}><th scope="row">{c}</th><td>{row[i]}</td></tr>)}
        </tbody></table>
      </details>
      <button onClick={() => ref.current?.close()}>Close</button>
    </dialog>
  );
}
