import type { MetadataEntry } from "@/lib/metadata/types";

export function push(
  entries: MetadataEntry[],
  key: string,
  value: string | number | boolean | null | undefined,
): void {
  if (value === undefined || value === null) {
    return;
  }
  if (typeof value === "boolean") {
    entries.push({ key, value: value ? "true" : "false" });
    return;
  }
  if (typeof value === "object") {
    entries.push({ key, value: JSON.stringify(value) });
    return;
  }
  entries.push({ key, value: String(value) });
}

export function pushAlways(
  entries: MetadataEntry[],
  key: string,
  value: string | number | boolean,
): void {
  entries.push({ key, value: String(value) });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function fourccToString(fourcc: number): string {
  return String.fromCodePoint(
    (fourcc >>> 24) & 0xff,
    (fourcc >>> 16) & 0xff,
    (fourcc >>> 8) & 0xff,
    fourcc & 0xff,
  ).replaceAll("\0", "");
}

export function readAsciiFourCC(
  bytes: Uint8Array,
  offset: number,
): string | undefined {
  if (bytes.length < offset + 4) {
    return undefined;
  }
  return String.fromCodePoint(
    bytes[offset] ?? 0,
    bytes[offset + 1] ?? 0,
    bytes[offset + 2] ?? 0,
    bytes[offset + 3] ?? 0,
  );
}

export function readByte(bytes: Uint8Array, index: number): number {
  return bytes[index] ?? 0;
}

export function enumLabel(
  en: Record<string, { value: number }> | undefined,
  value: number | undefined,
  prefix: string,
): string | undefined {
  if (value === undefined || !en) {
    return undefined;
  }
  for (const [key, entry] of Object.entries(en)) {
    if (entry?.value === value) {
      return key.replace(prefix, "");
    }
  }
  return String(value);
}

export function safe<T>(fn: () => T): T | undefined {
  try {
    return fn();
  } catch {
    return undefined;
  }
}

export function mergeMetadata(
  ...groups: MetadataEntry[][]
): MetadataEntry[] {
  return groups.flat();
}

export function sortMetadata(entries: MetadataEntry[]): MetadataEntry[] {
  return [...entries].sort((a, b) => a.key.localeCompare(b.key));
}
