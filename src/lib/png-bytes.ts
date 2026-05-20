const PNG_SIGNATURE = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

function readByte(bytes: Uint8Array, index: number): number {
  return bytes[index] ?? 0;
}

export function dataUrlToBytes(dataUrl: string): Uint8Array | null {
  const comma = dataUrl.indexOf(",");
  if (comma === -1) {
    return null;
  }
  const base64 = dataUrl.slice(comma + 1);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (const [index, char] of [...binary].entries()) {
    bytes[index] = char.codePointAt(0) ?? 0;
  }
  return bytes;
}

export function bytesToDataUrl(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCodePoint(byte);
  }
  return `data:image/png;base64,${btoa(binary)}`;
}

export function readUint32BE(bytes: Uint8Array, offset: number): number {
  return (
    (readByte(bytes, offset) << 24) |
    (readByte(bytes, offset + 1) << 16) |
    (readByte(bytes, offset + 2) << 8) |
    readByte(bytes, offset + 3)
  );
}

export function writeUint32BE(bytes: Uint8Array, offset: number, value: number): void {
  bytes[offset] = (value >>> 24) & 0xff;
  bytes[offset + 1] = (value >>> 16) & 0xff;
  bytes[offset + 2] = (value >>> 8) & 0xff;
  bytes[offset + 3] = value & 0xff;
}

function readChunkType(bytes: Uint8Array, offset: number): string {
  return String.fromCodePoint(
    readByte(bytes, offset),
    readByte(bytes, offset + 1),
    readByte(bytes, offset + 2),
    readByte(bytes, offset + 3),
  );
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    const tableEntry = CRC_TABLE[(crc ^ byte) & 0xff];
    crc = (tableEntry ?? 0) ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function writeChunk(
  parts: Uint8Array[],
  type: string,
  data: Uint8Array,
): void {
  const chunk = new Uint8Array(12 + data.length);
  writeUint32BE(chunk, 0, data.length);
  chunk[4] = type.codePointAt(0) ?? 0;
  chunk[5] = type.codePointAt(1) ?? 0;
  chunk[6] = type.codePointAt(2) ?? 0;
  chunk[7] = type.codePointAt(3) ?? 0;
  chunk.set(data, 8);
  const crc = crc32(chunk.subarray(4, 8 + data.length));
  writeUint32BE(chunk, 8 + data.length, crc);
  parts.push(chunk);
}

async function deflateZlib(data: Uint8Array): Promise<Uint8Array> {
  const stream = new CompressionStream("deflate");
  const writer = stream.writable.getWriter();
  await writer.write(new Uint8Array(data));
  await writer.close();

  const reader = stream.readable.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    chunks.push(value);
    total += value.length;
  }

  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

/** Insert chunks after IHDR (before IDAT). */
export function insertPngChunksAfterIhdr(
  png: Uint8Array,
  chunks: { type: string; data: Uint8Array }[],
): Uint8Array {
  if (chunks.length === 0) {
    return png;
  }

  if (png.length < 8 || !PNG_SIGNATURE.every((b, i) => png[i] === b)) {
    return png;
  }

  let insertAt = 8;
  const firstLength = readUint32BE(png, 8);
  const firstType = readChunkType(png, 12);
  if (firstType === "IHDR") {
    insertAt = 8 + 12 + firstLength;
  }

  const parts: Uint8Array[] = [
    png.subarray(0, insertAt),
    ...chunks.flatMap((c) => {
      const part: Uint8Array[] = [];
      writeChunk(part, c.type, c.data);
      return part;
    }),
    png.subarray(insertAt),
  ];

  const total = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

export async function buildIccpChunkData(
  profile: Uint8Array,
  profileName = "ICC Profile",
): Promise<Uint8Array> {
  const nameBytes = new TextEncoder().encode(`${profileName}\0`);
  const compressed = await deflateZlib(profile);
  const data = new Uint8Array(nameBytes.length + 1 + compressed.length);
  data.set(nameBytes, 0);
  data[nameBytes.length] = 0;
  data.set(compressed, nameBytes.length + 1);
  return data;
}

export function buildExifChunkData(exifTiff: Uint8Array): Uint8Array {
  return exifTiff;
}
