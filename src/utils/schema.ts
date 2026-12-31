export const COLUMNS = [
  'state_code', 'state_name', 'district_code', 'district_name',
  'sub-district_code', 'sub-district_name', 'village_code', 'village_name',
] as const;

export const COL = { sc: 0, sn: 1, dc: 2, dn: 3, sdc: 4, sdn: 5, vc: 6, vn: 7 } as const;

/** One source row: the eight original values in original column order. */
export type Row = string[];
