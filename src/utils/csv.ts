/** RFC 4180 parser. Every value stays a string; nothing is trimmed or converted.
 *  start/end give the record's exact position (without its line break). */
export function parseCsv(text: string, onRecord: (fields: string[], start: number, end: number) => void): void {
  const n = text.length;
  let i = text.charCodeAt(0) === 0xfeff ? 1 : 0;
  while (i < n) {
    const start = i;
    const fields: string[] = [];
    for (;;) {
      let value = '';
      if (text[i] === '"') {
        i++;
        for (;;) {
          const q = text.indexOf('"', i);
          if (q === -1) throw new Error('CSV has an unterminated quoted field');
          value += text.slice(i, q);
          if (text[q + 1] === '"') { value += '"'; i = q + 2; } else { i = q + 1; break; }
        }
      }
      let j = i;
      while (j < n && text[j] !== ',' && text[j] !== '\n' && text[j] !== '\r') j++;
      fields.push(value + text.slice(i, j));
      i = j;
      if (text[i] !== ',') break;
      i++;
    }
    const end = i;
    if (text[i] === '\r') i++;
    if (text[i] === '\n') i++;
    if (fields.length > 1 || fields[0] !== '') onRecord(fields, start, end);
  }
}
