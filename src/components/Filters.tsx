import type { StateEntry } from '../services/index.ts';
import type { Filters as Values, Option } from '../utils/query.ts';

interface Props {
  states: StateEntry[]; stateCode: string; values: Values;
  districts: Option[]; subDistricts: Option[];
  onState: (code: string) => void; onChange: (v: Values) => void; onReset: () => void;
}

/** Adds the LGD code (and parent name) only where two options share a name. */
function labels(list: Option[], parents?: Option[]) {
  const count = new Map<string, number>();
  list.forEach((o) => count.set(o.name, (count.get(o.name) ?? 0) + 1));
  return list.map((o) => {
    const parent = parents?.find((p) => p.code === o.parent)?.name;
    const label = count.get(o.name)! > 1 ? `${o.name} (${parent ? parent + ', ' : ''}LGD ${o.code})` : o.name;
    return <option key={o.code} value={o.code}>{label}</option>;
  });
}

export function Filters({ states, stateCode, values, districts, subDistricts, onState, onChange, onReset }: Props) {
  const visible = values.district ? subDistricts.filter((s) => s.parent === values.district) : subDistricts;
  return (
    <section className="filters" aria-label="Search and filters">
      <label className="search">Search names or LGD codes
        <input type="search" value={values.q} autoComplete="off"
          placeholder={stateCode ? 'Village, Sub-District, District or code' : 'State/UT, District, Sub-District or code'}
          onChange={(e) => onChange({ ...values, q: e.target.value })} />
      </label>
      <label>State/UT
        <select aria-label="State/UT" value={stateCode} onChange={(e) => onState(e.target.value)}>
          <option value="">All India</option>
          {states.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
        </select>
      </label>
      <label>District
        <select aria-label="District" value={values.district} disabled={!stateCode}
          onChange={(e) => onChange({ ...values, district: e.target.value, subDistrict: '' })}>
          <option value="">All districts</option>
          {labels(districts)}
        </select>
      </label>
      <label>Sub-District
        <select aria-label="Sub-District" value={values.subDistrict} disabled={!stateCode}
          onChange={(e) => onChange({ ...values, subDistrict: e.target.value })}>
          <option value="">All Sub-Districts</option>
          {labels(visible, values.district ? undefined : districts)}
        </select>
      </label>
      <button onClick={onReset}>Reset Filters</button>
    </section>
  );
}
