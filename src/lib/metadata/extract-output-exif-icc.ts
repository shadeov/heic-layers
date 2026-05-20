import type { MetadataEntry } from "@/lib/metadata/types";
import { isIccExifTagKey } from "@/lib/metadata/extract-icc-metadata";
import { push } from "@/lib/metadata/utils";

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

const ICC_EXIF_TAG_MAP: Record<string, string> = {
  desc: "profile_description",
  cprt: "copyright",
  wtpt: "media_white_point",
  dmnd: "device_manufacturer",
  dmdd: "device_model",
};

type UsableMetadataValue = string | number | boolean;

type GpsRecord = {
  latitude?: number;
  longitude?: number;
  altitude?: number;
};

function isRawByteMap(value: unknown): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const keys = Object.keys(value);
  return keys.length >= 8 && keys.every((k) => /^\d+$/.test(k));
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

function isUsableValue(value: unknown): value is UsableMetadataValue {
  if (value === null || value === undefined || typeof value === "object") {
    return false;
  }
  const text = metadataPrimitiveText(value);
  return Boolean(text) && !/^Error:/i.test(text);
}

function pushExif(
  entries: MetadataEntry[],
  key: string,
  value: UsableMetadataValue,
): void {
  if (!isUsableValue(value)) {
    return;
  }
  push(entries, `output.exif.${key}`, value);
}

function pushIcc(
  entries: MetadataEntry[],
  key: string,
  value: UsableMetadataValue,
): void {
  if (!isUsableValue(value)) {
    return;
  }
  push(entries, `output.icc.${key}`, value);
}

function pushIccFromParsed(
  entries: MetadataEntry[],
  parsed: Record<string, unknown>,
): void {
  if ("errors" in parsed) {
    return;
  }

  for (const [from, to] of Object.entries(ICC_TAG_MAP)) {
    const val = parsed[from];
    if (isUsableValue(val)) {
      pushIcc(entries, to, val);
    }
  }

  for (const [key, value] of Object.entries(parsed)) {
    if (!isIccExifTagKey(key) || isRawByteMap(value)) {
      continue;
    }
    const mapped = ICC_EXIF_TAG_MAP[key] ?? ICC_TAG_MAP[key] ?? key;
    if (isUsableValue(value)) {
      pushIcc(entries, mapped, value);
    }
  }
}

function pushExifEntriesFromObject(
  entries: MetadataEntry[],
  exif: Record<string, unknown>,
): void {
  for (const [key, value] of Object.entries(exif)) {
    if (isIccExifTagKey(key) || isRawByteMap(value)) {
      continue;
    }
    if (value instanceof Date) {
      pushExif(entries, key, value.toISOString());
    } else if (typeof value === "object" && value !== null) {
      if (!isRawByteMap(value)) {
        pushExif(entries, key, JSON.stringify(value));
      }
    } else if (isUsableValue(value)) {
      pushExif(entries, key, value);
    }
  }
}

function isGpsRecord(value: unknown): value is GpsRecord {
  return Boolean(value) && typeof value === "object";
}

function pushGpsEntries(
  entries: MetadataEntry[],
  gps: GpsRecord,
): void {
  if (gps.latitude !== undefined) {
    pushExif(entries, "GPSLatitude", gps.latitude);
  }
  if (gps.longitude !== undefined) {
    pushExif(entries, "GPSLongitude", gps.longitude);
  }
  if (gps.altitude !== undefined) {
    pushExif(entries, "GPSAltitude", gps.altitude);
  }
}

/** Parse EXIF/ICC embedded in the output PNG (eXIf / iCCP chunks) via exifr. */
export async function extractOutputExifIcc(
  bytes: Uint8Array,
): Promise<MetadataEntry[]> {
  if (!bytes.length) {
    return [];
  }

  const entries: MetadataEntry[] = [];

  try {
    const exifr = await import("exifr");

    const exif = await exifr
      .parse(bytes, {
        tiff: true,
        exif: true,
        translateKeys: true,
        reviveValues: true,
        sanitize: true,
      })
      .catch((error) => {
        console.debug("Failed to parse output PNG EXIF", error);
        return null;
      });

    if (exif && typeof exif === "object") {
      pushExifEntriesFromObject(entries, exif as Record<string, unknown>);
    }

    const gps = await exifr.gps(bytes).catch((error) => {
      console.debug("Failed to parse output PNG GPS metadata", error);
      return null;
    });
    if (isGpsRecord(gps)) {
      pushGpsEntries(entries, gps);
    }

    const icc = await exifr
      .parse(bytes, {
        icc: { translateKeys: true, reviveValues: true },
      })
      .catch((error) => {
        console.debug("Failed to parse output PNG ICC profile", error);
        return null;
      });

    if (icc && typeof icc === "object") {
      pushIccFromParsed(entries, icc as Record<string, unknown>);
    }
  } catch (error) {
    console.debug("No embedded metadata in output PNG", error);
  }

  const byKey = new Map<string, MetadataEntry>();
  for (const entry of entries) {
    byKey.set(entry.key, entry);
  }
  return [...byKey.values()];
}
