import type { LibheifModule } from "@/lib/metadata/extract-heif-handle";
import { readHeifMetadataBlockBytes } from "@/lib/metadata/extract-heif-handle";
import { isIccExifTagKey } from "@/lib/metadata/extract-icc-metadata";
import type { MetadataEntry } from "@/lib/metadata/types";
import { push } from "@/lib/metadata/utils";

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

function pushExifEntryValue(
  entries: MetadataEntry[],
  key: string,
  value: unknown,
): void {
  const entryKey = `source.exif.${key}`;

  if (value instanceof Date) {
    push(entries, entryKey, value.toISOString());
    return;
  }

  if (typeof value === "object" && value !== null) {
    if (Array.isArray(value)) {
      push(entries, entryKey, value.join(", "));
      return;
    }
    if (!isRawByteMap(value)) {
      push(entries, entryKey, JSON.stringify(value));
    }
    return;
  }

  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean" ||
    typeof value === "bigint"
  ) {
    if (value !== "") {
      push(entries, entryKey, String(value));
    }
  }
}

function pushExifEntries(
  entries: MetadataEntry[],
  obj: Record<string, unknown> | null | undefined,
): void {
  if (!obj || typeof obj !== "object") {
    return;
  }
  for (const [key, value] of Object.entries(obj)) {
    if (isIccExifTagKey(key) || isRawByteMap(value)) {
      continue;
    }
    pushExifEntryValue(entries, key, value);
  }
}

async function parseExifBytes(bytes: Uint8Array): Promise<MetadataEntry[]> {
  const entries: MetadataEntry[] = [];
  const exifr = await import("exifr");

  const ifd = await exifr
    .parse(bytes, {
      tiff: true,
      exif: true,
      translateKeys: true,
      reviveValues: true,
      sanitize: true,
    })
    .catch((error) => {
      console.debug("Failed to parse source EXIF block", error);
      return null;
    });

  pushExifEntries(entries, ifd as Record<string, unknown>);

  const gps = await exifr.gps(bytes).catch((error) => {
    console.debug("Failed to parse source GPS metadata", error);
    return null;
  });
  if (gps && typeof gps === "object") {
    const { latitude, longitude, altitude } = gps as {
      latitude?: number;
      longitude?: number;
      altitude?: number;
    };
    if (latitude !== undefined) {
      push(entries, "source.exif.GPSLatitude", latitude);
    }
    if (longitude !== undefined) {
      push(entries, "source.exif.GPSLongitude", longitude);
    }
    if (altitude !== undefined) {
      push(entries, "source.exif.GPSAltitude", altitude);
    }
  }

  return entries;
}

export async function extractExifMetadata(
  buffer: ArrayBuffer,
  options?: { libheif?: LibheifModule; handle?: unknown },
): Promise<MetadataEntry[]> {
  try {
    if (options?.libheif && options.handle !== undefined) {
      const exifBytes = readHeifMetadataBlockBytes(
        options.libheif,
        options.handle,
        "Exif",
      );
      if (exifBytes?.length) {
        return parseExifBytes(exifBytes);
      }
    }

    return parseExifBytes(new Uint8Array(buffer));
  } catch (error) {
    console.debug("Failed to extract EXIF metadata", error);
    return [];
  }
}
