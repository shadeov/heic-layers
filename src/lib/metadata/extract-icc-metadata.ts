import type { LibheifModule } from "@/lib/metadata/extract-heif-handle";
import { readHeifMetadataBlockBytes } from "@/lib/metadata/extract-heif-handle";
import type { MetadataEntry } from "@/lib/metadata/types";
import { formatBytes, push, readAsciiFourCC, readByte } from "@/lib/metadata/utils";

const ICC_TAG_MAP: Record<string, string> = {
  ProfileDescription: "profile_description",
  ProfileCopyright: "copyright",
  ProfileVersion: "profile_version",
  ColorSpace: "color_space",
  DeviceClass: "device_class",
  RenderingIntent: "rendering_intent",
  ProfileCreator: "profile_creator",
  Platform: "platform",
  Manufacturer: "manufacturer",
  Model: "model",
};

/** ICC profile tags embedded in EXIF (Apple HEIC uses 4-char keys). */
const ICC_EXIF_TAG_MAP: Record<string, string> = {
  desc: "profile_description",
  cprt: "copyright",
  wtpt: "media_white_point",
  dmnd: "device_manufacturer",
  dmdd: "device_model",
  vued: "viewing_conditions",
  view: "viewing_illuminant",
  lumi: "luminance",
  meas: "measurement",
  tech: "technology",
  rXYZ: "red_colorant",
  gXYZ: "green_colorant",
  bXYZ: "blue_colorant",
  rTRC: "red_trc",
  gTRC: "green_trc",
  bTRC: "blue_trc",
  chad: "chromatic_adaptation",
};

const ICC_EXIF_KEY_PATTERN =
  /^(desc|cprt|wtpt|dmnd|dmdd|vued|view|lumi|meas|tech|chad|[rgb](XYZ|TRC))$/;

export function isIccExifTagKey(key: string): boolean {
  if (/^\d+$/.test(key)) {
    return true;
  }
  if (key in ICC_EXIF_TAG_MAP || key in ICC_TAG_MAP) {
    return true;
  }
  return ICC_EXIF_KEY_PATTERN.test(key);
}

function isRawByteMap(value: unknown): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const keys = Object.keys(value);
  if (keys.length < 8) {
    return false;
  }
  return keys.every((k) => /^\d+$/.test(k));
}

function readIccFourCC(data: Uint8Array, offset: number): string | undefined {
  const fourcc = readAsciiFourCC(data, offset);
  return fourcc?.replaceAll("\0", "");
}

function metadataPrimitiveText(value: unknown): string {
  if (typeof value === "string") {
    return value.trim();
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return "";
}

function isUsableIccValue(value: unknown): value is string | number | boolean {
  if (value === null || value === undefined || typeof value === "object") {
    return false;
  }
  const text = metadataPrimitiveText(value);
  return Boolean(text) && !/^Error:/i.test(text);
}

function pushHeaderFields(
  entries: MetadataEntry[],
  data: Uint8Array,
): void {
  if (data.length < 128) {
    return;
  }
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const profileSize = view.getUint32(0, false);
  if (profileSize < 128 || profileSize > data.byteLength) {
    return;
  }

  push(entries, "source.icc.size", formatBytes(profileSize));

  const cmm = readIccFourCC(data, 4);
  if (cmm) {
    push(entries, "source.icc.cmm", cmm);
  }

  const versionMajor = readByte(data, 8);
  const versionMinor = readByte(data, 9);
  push(
    entries,
    "source.icc.profile_version",
    `${versionMajor}.${versionMinor >> 4}.${versionMinor & 0x0f}`,
  );

  const deviceClass = readIccFourCC(data, 12);
  if (deviceClass) {
    push(entries, "source.icc.device_class", deviceClass);
  }

  const colorSpace = readIccFourCC(data, 16);
  if (colorSpace) {
    push(entries, "source.icc.color_space", colorSpace);
  }

  const pcs = readIccFourCC(data, 20);
  if (pcs) {
    push(entries, "source.icc.pcs", pcs);
  }
}

function pushParsedTags(
  entries: MetadataEntry[],
  parsed: Record<string, unknown>,
): void {
  if ("errors" in parsed) {
    return;
  }

  for (const [from, to] of Object.entries(ICC_TAG_MAP)) {
    const val = parsed[from];
    if (isUsableIccValue(val)) {
      push(entries, `source.icc.${to}`, val);
    }
  }
}

function pushIccExifTags(
  entries: MetadataEntry[],
  parsed: Record<string, unknown>,
): void {
  for (const [key, value] of Object.entries(parsed)) {
    if (!isIccExifTagKey(key) || isRawByteMap(value)) {
      continue;
    }
    if (!isUsableIccValue(value)) {
      continue;
    }
    const mapped = ICC_EXIF_TAG_MAP[key] ?? ICC_TAG_MAP[key] ?? key;
    push(entries, `source.icc.${mapped}`, value);
  }
}

function findLargestIccProfile(data: Uint8Array): Uint8Array | undefined {
  let best: Uint8Array | undefined;
  let i = 36;

  while (i < data.length - 4) {
    if (
      data[i] !== 0x61 ||
      data[i + 1] !== 0x63 ||
      data[i + 2] !== 0x73 ||
      data[i + 3] !== 0x70
    ) {
      i++;
      continue;
    }

    const start = i - 36;
    if (start < 0) {
      i++;
      continue;
    }

    const size = new DataView(
      data.buffer,
      data.byteOffset + start,
      data.byteLength - start,
    ).getUint32(0, false);

    if (size < 128 || start + size > data.length) {
      i++;
      continue;
    }

    const slice = data.subarray(start, start + size);
    if (!best || slice.length > best.length) {
      best = slice;
    }
    i = start + size;
  }

  return best;
}

async function parseIccFromBytes(bytes: Uint8Array): Promise<MetadataEntry[]> {
  const entries: MetadataEntry[] = [];

  const embedded = findLargestIccProfile(bytes);
  if (embedded) {
    pushHeaderFields(entries, embedded);
    try {
      const exifr = await import("exifr");
      const parsed = await exifr.parse(embedded, {
        icc: { translateKeys: true, reviveValues: true },
      });
      if (parsed && typeof parsed === "object") {
        pushParsedTags(entries, parsed as Record<string, unknown>);
      }
    } catch {
      // header fields only
    }
  }

  try {
    const exifr = await import("exifr");
    const parsed = await exifr.parse(bytes, {
      tiff: true,
      translateKeys: false,
      reviveValues: true,
    });
    if (parsed && typeof parsed === "object") {
      pushIccExifTags(entries, parsed as Record<string, unknown>);
    }
  } catch {
    // optional
  }

  return entries;
}

async function extractIccFromFileBuffer(
  buffer: ArrayBuffer,
): Promise<MetadataEntry[]> {
  return parseIccFromBytes(new Uint8Array(buffer));
}

async function extractIccFromHeifHandle(
  libheif: LibheifModule,
  handle: unknown,
): Promise<MetadataEntry[]> {
  const exifBytes = readHeifMetadataBlockBytes(libheif, handle, "Exif");
  if (!exifBytes?.length) {
    return [];
  }
  return parseIccFromBytes(exifBytes);
}

export async function extractIccMetadata(params: {
  iccBytes?: Uint8Array;
  fileBuffer?: ArrayBuffer;
  libheif?: LibheifModule;
  handle?: unknown;
}): Promise<MetadataEntry[]> {
  const entries: MetadataEntry[] = [];

  if (params.iccBytes?.length) {
    entries.push(...(await parseIccFromBytes(params.iccBytes)));
  }

  if (params.libheif && params.handle !== undefined) {
    entries.push(...(await extractIccFromHeifHandle(params.libheif, params.handle)));
  } else if (params.fileBuffer) {
    entries.push(...(await extractIccFromFileBuffer(params.fileBuffer)));
  }

  const byKey = new Map<string, MetadataEntry>();
  for (const entry of entries) {
    byKey.set(entry.key, entry);
  }
  return [...byKey.values()];
}
