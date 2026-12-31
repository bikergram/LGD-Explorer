import { useEffect, useRef, useState } from 'react';
import DataWorker from '../services/data.worker.ts?worker';
import type { Request, Response } from '../services/data.worker.ts';
import { dataUrl, type StateEntry } from '../services/index.ts';
import type { Filters, Option } from '../utils/query.ts';
import type { Row } from '../utils/schema.ts';

export function useStateData(state: StateEntry, filters: Filters, page: number, size: number) {
  const worker = useRef<Worker | null>(null);
  const latest = useRef(0);
  const [lists, setLists] = useState<{ districts: Option[]; subDistricts: Option[] } | null>(null);
  const [result, setResult] = useState<{ total: number; page: number; rows: Row[] } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const w = new DataWorker();
    worker.current = w;
    setLists(null); setResult(null); setError('');
    w.onmessage = ({ data }: MessageEvent<Response>) => {
      if (data.type === 'loaded') setLists(data);
      else if (data.type === 'error') setError(data.message);
      else if (data.id === latest.current) setResult(data);
    };
    w.onerror = () => setError('The data processor stopped unexpectedly. Reload the page.');
    w.postMessage({ type: 'load', url: dataUrl(state.file), expected: state.records } satisfies Request);
    return () => w.terminate();
  }, [state]);

  useEffect(() => {
    if (!lists) return;
    const timer = setTimeout(() => {
      worker.current?.postMessage({ type: 'query', id: ++latest.current, filters, page, size } satisfies Request);
    }, 150);
    return () => clearTimeout(timer);
  }, [lists, filters.q, filters.district, filters.subDistrict, page, size]);

  return { lists, result, error };
}
