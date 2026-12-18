const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, number) => {
  let crc = number;
  for (let bit = 0; bit < 8; bit++) crc = (crc & 1) ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
  return crc >>> 0;
});

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function entryBytes(value, encoder) {
  if (value == null) return new Uint8Array();
  if (typeof value === 'string') return encoder.encode(value);
  if (value instanceof Uint8Array) return value;
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  if (ArrayBuffer.isView(value)) return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  throw new TypeError('ZIP: data должно быть строкой, Uint8Array или ArrayBuffer. Сначала прочитайте File.arrayBuffer().');
}

/**
 * Creates a deterministic, uncompressed ZIP with UTF-8 names and CRC32.
 * entries: [{ name: 'Чертежи/душевая.pdf', data: string | Uint8Array | ArrayBuffer }].
 * Returns Uint8Array synchronously. File/Blob inputs should be read by the caller.
 */
export function makeZip(entries = []) {
  if (!Array.isArray(entries)) throw new TypeError('ZIP: entries должен быть массивом.');
  if (entries.length > 65535) throw new RangeError('ZIP: поддерживается не более 65535 файлов.');
  const encoder = new TextEncoder();
  let localSize = 0;
  let centralSize = 0;
  const prepared = entries.map(entry => {
    const name = String(entry?.name ?? '').replace(/\\/g, '/');
    if (!name || name.includes('\0') || name.startsWith('/') || /^[a-z]:/i.test(name)
      || name.split('/').includes('..')) throw new TypeError('ZIP: недопустимое имя файла.');
    const nameBytes = encoder.encode(name);
    if (nameBytes.length > 65535) throw new RangeError('ZIP: слишком длинное имя файла.');
    const data = entryBytes(entry.data, encoder);
    if (data.length > 0xffffffff) throw new RangeError('ZIP: файл превышает предел ZIP32.');
    const result = { nameBytes, data, crc: crc32(data), offset: localSize, directory: name.endsWith('/') };
    localSize += 30 + nameBytes.length + data.length;
    centralSize += 46 + nameBytes.length;
    return result;
  });
  if (localSize + centralSize + 22 > 0xffffffff) throw new RangeError('ZIP: архив превышает предел ZIP32.');
  const output = new Uint8Array(localSize + centralSize + 22);
  const view = new DataView(output.buffer);
  const u16 = (offset, value) => view.setUint16(offset, value, true);
  const u32 = (offset, value) => view.setUint32(offset, value, true);
  let centralOffset = localSize;
  for (const entry of prepared) {
    const { nameBytes, data, crc, offset, directory } = entry;
    u32(offset, 0x04034b50); // Local file header.
    u16(offset + 4, 20);
    u16(offset + 6, 0x0800); // UTF-8 filenames.
    u16(offset + 8, 0); // Stored, not compressed.
    u16(offset + 10, 0);
    u16(offset + 12, 0x0021); // 1980-01-01, reproducible metadata.
    u32(offset + 14, crc);
    u32(offset + 18, data.length);
    u32(offset + 22, data.length);
    u16(offset + 26, nameBytes.length);
    u16(offset + 28, 0);
    output.set(nameBytes, offset + 30);
    output.set(data, offset + 30 + nameBytes.length);

    u32(centralOffset, 0x02014b50);
    u16(centralOffset + 4, 20); // DOS platform, ZIP 2.0.
    u16(centralOffset + 6, 20);
    u16(centralOffset + 8, 0x0800);
    u16(centralOffset + 10, 0);
    u16(centralOffset + 12, 0);
    u16(centralOffset + 14, 0x0021);
    u32(centralOffset + 16, crc);
    u32(centralOffset + 20, data.length);
    u32(centralOffset + 24, data.length);
    u16(centralOffset + 28, nameBytes.length);
    u16(centralOffset + 30, 0);
    u16(centralOffset + 32, 0);
    u16(centralOffset + 34, 0);
    u16(centralOffset + 36, 0);
    u32(centralOffset + 38, directory ? 0x10 : 0);
    u32(centralOffset + 42, offset);
    output.set(nameBytes, centralOffset + 46);
    centralOffset += 46 + nameBytes.length;
  }
  u32(centralOffset, 0x06054b50); // End of central directory.
  u16(centralOffset + 4, 0);
  u16(centralOffset + 6, 0);
  u16(centralOffset + 8, prepared.length);
  u16(centralOffset + 10, prepared.length);
  u32(centralOffset + 12, centralSize);
  u32(centralOffset + 16, localSize);
  u16(centralOffset + 20, 0);
  return output;
}
