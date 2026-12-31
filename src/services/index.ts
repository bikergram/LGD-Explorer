export interface StateEntry {
  code: string; name: string; file: string;
  records: number; districts: number; subDistricts: number; sha256: string;
}
export interface Catalogue {
  referenceDate: string; source: string; sourceFile: string; sourceSha256: string;
  totals: { states: number; districts: number; subDistricts: number; records: number };
  states: StateEntry[];
}
export interface NationalIndex {
  districts: [stateCode: string, code: string, name: string][];
  subDistricts: [stateCode: string, districtCode: string, code: string, name: string][];
}

export const dataUrl = (file: string) => new URL(`data/${file}`, document.baseURI).href;

export async function loadJson<T>(file: string): Promise<T> {
  const res = await fetch(dataUrl(file));
  if (!res.ok) throw new Error(`data/${file} could not be loaded (HTTP ${res.status}).`);
  return res.json() as Promise<T>;
}
