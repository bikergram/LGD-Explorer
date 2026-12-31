import { createHash } from 'node:crypto';
import { inflateRawSync } from 'node:zlib';

export const sha256 = (data) => createHash('sha256').update(data).digest('hex');

export function decode(buffer) {
  // Fail loudly rather than silently replacing characters in geographical names.
  return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(buffer);
}

/** Reads one CSV entry (not metadata.csv) from a standard, non-ZIP64 archive. */
export function csvFromZip(zip) {
  let end = zip.length - 22;
  while (end >= 0 && zip.readUInt32LE(end) !== 0x06054b50) end--;
  if (end < 0) throw new Error('Not a readable ZIP file. Unzip it and pass the CSV instead.');
  let p = zip.readUInt32LE(end + 16);
  const found = [];
  for (let k = zip.readUInt16LE(end + 10); k > 0; k--) {
    const method = zip.readUInt16LE(p + 10), size = zip.readUInt32LE(p + 20);
    const nameLen = zip.readUInt16LE(p + 28), local = zip.readUInt32LE(p + 42);
    const name = zip.toString('utf8', p + 46, p + 46 + nameLen);
    if (/\.csv$/i.test(name) && !/(^|\/)metadata\.csv$/i.test(name) && !name.startsWith('__MACOSX')) {
      if (method !== 0 && method !== 8) throw new Error('Unsupported ZIP compression. Unzip it and pass the CSV.');
      const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
      const raw = zip.subarray(start, start + size);
      found.push({ name, data: method === 8 ? inflateRawSync(raw) : raw });
    }
    p += 46 + nameLen + zip.readUInt16LE(p + 30) + zip.readUInt16LE(p + 32);
  }
  if (found.length !== 1) throw new Error(`Expected one data CSV in the ZIP, found ${found.length}.`);
  return found[0];
}
