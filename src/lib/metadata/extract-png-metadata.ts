import type { MetadataEntry } from "@/lib/metadata/types";
import { readUint32BE } from "@/lib/png-bytes";
import { push, readAsciiFourCC, readByte } from "@/lib/metadata/utils";

const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];

const COLOR_TYPES: Record<number, string> = {
  0: "grayscale",
  2: "rgb",
  3: "indexed",
  4: "grayscale_alpha",
  6: "rgba",
};

function parseIhdrChunk(
  entries: MetadataEntry[],
  bytes: Uint8Array,
  dataStart: number,
): void {
  push(entries, "output.png.width", readUint32BE(bytes, dataStart));
  push(entries, "output.png.height", readUint32BE(bytes, dataStart + 4));
  push(entries, "output.png.bit_depth", readByte(bytes, dataStart + 8));
  const colorType = readByte(bytes, dataStart + 9);
  push(
    entries,
    "output.png.color_type",
    COLOR_TYPES[colorType] ?? colorType,
  );
  push(entries, "output.png.compression", readByte(bytes, dataStart + 10));
  push(entries, "output.png.filter", readByte(bytes, dataStart + 11));
  push(entries, "output.png.interlace", readByte(bytes, dataStart + 12));
}

function parsePhysChunk(
  entries: MetadataEntry[],
  bytes: Uint8Array,
  dataStart: number,
): void {
  const x = readUint32BE(bytes, dataStart);
  const y = readUint32BE(bytes, dataStart + 4);
  const unit = readByte(bytes, dataStart + 8);
  push(entries, "output.png.phy_pixels_per_unit_x", x);
  push(entries, "output.png.phy_pixels_per_unit_y", y);
  push(entries, "output.png.phy_unit", unit === 1 ? "meter" : "unknown");
}

function parseChunkPayload(
  entries: MetadataEntry[],
  bytes: Uint8Array,
  type: string,
  length: number,
  dataStart: number,
): void {
  switch (type) {
    case "IHDR":
      if (length >= 13) {
        parseIhdrChunk(entries, bytes, dataStart);
      }
      break;
    case "pHYs":
      if (length >= 9) {
        parsePhysChunk(entries, bytes, dataStart);
      }
      break;
    case "iCCP":
      push(entries, "output.png.has_iccp_chunk", true);
      push(entries, "output.png.icc_chunk_size", length);
      break;
    case "gAMA":
      if (length >= 4) {
        push(
          entries,
          "output.png.gamma",
          readUint32BE(bytes, dataStart) / 100_000,
        );
      }
      break;
    case "cHRM":
      if (length >= 32) {
        push(entries, "output.png.has_chromaticity", true);
      }
      break;
  }
}

export function extractPngMetadata(bytes: Uint8Array): MetadataEntry[] {
  const entries: MetadataEntry[] = [];
  if (!bytes.length || bytes.length < 8) {
    return entries;
  }

  const validSig = PNG_SIGNATURE.every((b, i) => bytes[i] === b);
  push(entries, "output.png.valid_signature", validSig);
  if (!validSig) {
    return entries;
  }

  const chunkCounts: Record<string, number> = {};
  let offset = 8;
  while (offset + 12 <= bytes.length) {
    const length = readUint32BE(bytes, offset);
    const type = readAsciiFourCC(bytes, offset + 4) ?? "";
    const dataStart = offset + 8;

    parseChunkPayload(entries, bytes, type, length, dataStart);
    chunkCounts[type] = (chunkCounts[type] ?? 0) + 1;

    offset += 12 + length;
    if (type === "IEND") {
      break;
    }
  }

  const chunkSummary = Object.entries(chunkCounts)
    .map(([chunkType, count]) =>
      count > 1 ? `${chunkType}×${count}` : chunkType,
    )
    .join(", ");
  push(entries, "output.png.chunks", chunkSummary);

  return entries;
}
