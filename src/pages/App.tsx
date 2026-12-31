import { useEffect, useState } from 'react';
import { Filters } from '../components/Filters.tsx';
import { loadJson, type Catalogue } from '../services/index.ts';
import type { Filters as Values } from '../utils/query.ts';
import { NationalResults } from './NationalResults.tsx';
import { StateExplorer } from './StateExplorer.tsx';

const EMPTY: Values = { q: '', district: '', subDistrict: '' };

export function App() {
  const [catalogue, setCatalogue] = useState<Catalogue | null>(null);
  const [error, setError] = useState('');
  const [hash, setHash] = useState(location.hash);
  const [values, setValues] = useState<Values>(EMPTY);
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(50);

  useEffect(() => {
    loadJson<Catalogue>('states.json').then(setCatalogue, (e) => setError(e.message));
    const onHash = () => setHash(location.hash);
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  }, []);

  // Hash routes (#/state/36) need no server rewrites on GitHub Pages.
  const stateCode = hash.match(/^#\/state\/([^/?]+)/)?.[1] ?? '';
  const state = catalogue?.states.find((s) => s.code === stateCode);

  // Browser back/forward to another State/UT must not keep the old filters.
  const [shown, setShown] = useState(stateCode);
  const [pending, setPending] = useState<Values | null>(null);
  if (shown !== stateCode) {
    setShown(stateCode); setValues(pending ?? EMPTY); setPending(null); setPage(1);
  }

  const open = (code: string, district = '', subDistrict = '') => {
    if (code === stateCode) return;
    setPending({ q: '', district, subDistrict });
    location.hash = code ? `/state/${code}` : '/';
  };
  const change = (v: Values) => { setValues(v); setPage(1); };
  const resize = (n: number) => { setSize(n); setPage(1); };
  const reset = () => { change(EMPTY); open(''); setPending(null); };

  const filters = (districts: Parameters<typeof Filters>[0]['districts'], subDistricts: Parameters<typeof Filters>[0]['subDistricts']) => (
    <Filters states={catalogue!.states} stateCode={state?.code ?? ''} values={values} districts={districts}
      subDistricts={subDistricts} onState={(c) => open(c)} onChange={change} onReset={reset} />
  );
  const t = catalogue?.totals;

  return (
    <>
      <header className="masthead">
        <a href="#/" className="brand">Bikergram</a>
        <h1>LGD Explorer</h1>
        <p>A read-only directory of India's States/UTs, Districts, Sub-Districts and Villages with their Local Government Directory codes.</p>
      </header>
      <main>
        {error && <p className="notice error" role="alert">The dataset is not available. {error}</p>}
        {!catalogue && !error && <p className="notice" role="status">Loading…</p>}
        {catalogue && t && (
          <>
            <dl className="stats">
              {[['States/UTs', t.states], ['Districts', t.districts], ['Sub-Districts', t.subDistricts], ['Village records', t.records]].map(([label, n]) => (
                <div key={label}><dt>{label}</dt><dd>{Number(n).toLocaleString('en-IN')}</dd></div>
              ))}
            </dl>
            {state ? (
              <StateExplorer key={state.code} state={state} filters={values} page={page} size={size}
                onPage={setPage} onSize={resize} renderFilters={filters} />
            ) : (
              <>
                {filters([], [])}
                <NationalResults catalogue={catalogue} q={values.q} page={page} size={size}
                  onPage={setPage} onSize={resize} onOpen={open} />
              </>
            )}
          </>
        )}
      </main>
      <footer>
        {catalogue && (
          <>
            <p><strong>Source:</strong> {catalogue.source}</p>
            <p><strong>Reference date:</strong> {catalogue.referenceDate}</p>
            <p><strong>Source file:</strong> {catalogue.sourceFile}<br />SHA-256 <code>{catalogue.sourceSha256}</code></p>
          </>
        )}
        <p>Independent reference tool. Names and codes are shown as supplied in the source.</p>
      </footer>
    </>
  );
}
