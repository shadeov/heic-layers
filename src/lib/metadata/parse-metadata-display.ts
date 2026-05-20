import type { Metadata, MetadataEntry } from "@/lib/metadata/types";
import {
  formatMetadataValue,
  metadataGroupTitle,
  metadataLabel,
} from "@/lib/metadata/metadata-labels";

export type DisplayItem = {
  key: string;
  label: string;
  value: string;
  rawValue: string;
};

export type DisplaySection = {
  id: string;
  title: string;
  items: DisplayItem[];
};

export type ChannelVisual = {
  min: number;
  max: number;
  avg: number;
};

export type MetadataVisuals = {
  width: number;
  height: number;
  avgColor: { r: number; g: number; b: number };
  channels: { r: ChannelVisual; g: ChannelVisual; b: ChannelVisual; a: ChannelVisual };
  rawRgbaBytes: number;
  pngBytes: number;
  colorSpace?: string;
  colorProfile?: string;
  gps?: { lat: number; lng: number };
  make?: string;
  model?: string;
  dateTime?: string;
  iso?: string;
  exposure?: string;
  fNumber?: string;
  focalLength?: string;
  pngChunks?: string;
  usesTransparency?: boolean;
  hasAlpha?: boolean;
};

function getNum(entries: MetadataEntry[], key: string): number | undefined {
  const v = entries.find((e) => e.key === key)?.value;
  if (v === undefined) return undefined;
  const n = Number(String(v).replace(/[^\d.-]/g, ""));
  return Number.isFinite(n) ? n : undefined;
}

function getStr(entries: MetadataEntry[], key: string): string | undefined {
  return entries.find((e) => e.key === key)?.value;
}

function parseBytes(s: string | undefined): number | undefined {
  if (!s) return undefined;
  const trimmed = s.trim();
  const match = /^([\d.]+)\s*(B|KB|MB)$/i.exec(trimmed);
  if (!match) return undefined;
  const n = Number.parseFloat(match[1] ?? "");
  const unit = (match[2] ?? "B").toUpperCase();
  if (!Number.isFinite(n)) return undefined;
  if (unit === "KB") return n * 1024;
  if (unit === "MB") return n * 1024 * 1024;
  return n;
}

const OUTPUT_ICC_ERROR_PREFIX = "output.icc.";

const HIDE_RULES: Array<(key: string, value: string) => boolean> = [
  (key) =>
    key.startsWith("output.exif.") &&
    /^\d+$/.test(key.slice("output.exif.".length)),
  (_key, value) => value.startsWith("{") && value.includes('"0":'),
  (key, value) =>
    key.includes("metadata.") && key.endsWith(".count") && value === "0",
  (key, value) => key === "source.ispe_width" && value === "0",
  (key, value) => key === "source.ispe_height" && value === "0",
  (key) => key === "output.icc.errors",
  (key, value) =>
    key.startsWith(OUTPUT_ICC_ERROR_PREFIX) && /^Error:/i.test(value),
  (key) => key === "output.icc.Orientation",
  (key) =>
    key.startsWith(OUTPUT_ICC_ERROR_PREFIX) &&
    (key.endsWith("_trc") || key.endsWith("_colorant")),
];

function shouldHide(key: string, value: string): boolean {
  return HIDE_RULES.some((rule) => rule(key, value));
}

function groupId(key: string): string {
  if (key.startsWith("output.exif.")) {
    return "output.exif";
  }
  if (key.startsWith("output.icc.")) {
    return "output.icc";
  }
  const dot = key.indexOf(".");
  return dot === -1 ? "other" : key.slice(0, dot);
}

export function parseMetadataForDisplay(metadata: Metadata): {
  sections: DisplaySection[];
  visuals: MetadataVisuals | null;
} {
  const items: DisplayItem[] = [];

  for (const entry of metadata.entries) {
    if (shouldHide(entry.key, entry.value)) {
      continue;
    }
    const label = metadataLabel(entry.key);
    if (!label) {
      continue;
    }
    items.push({
      key: entry.key,
      label,
      rawValue: entry.value,
      value: formatMetadataValue(entry.key, entry.value),
    });
  }

  const sectionMap = new Map<string, DisplayItem[]>();
  for (const item of items) {
    const gid = groupId(item.key);
    const list = sectionMap.get(gid) ?? [];
    list.push(item);
    sectionMap.set(gid, list);
  }

  const order = [
    "source",
    "file",
    "output",
    "output.exif",
    "output.icc",
    "summary",
  ];
  const sections: DisplaySection[] = [];

  for (const id of order) {
    const sectionItems = sectionMap.get(id);
    if (sectionItems?.length) {
      sections.push({
        id,
        title: metadataGroupTitle(id),
        items: sectionItems,
      });
      sectionMap.delete(id);
    }
  }
  for (const [id, sectionItems] of sectionMap) {
    sections.push({ id, title: metadataGroupTitle(id), items: sectionItems });
  }

  const e = metadata.entries;
  const width = getNum(e, "output.width") ?? getNum(e, "output.png.width") ?? 0;
  const height = getNum(e, "output.height") ?? getNum(e, "output.png.height") ?? 0;

  if (!width || !height) {
    return { sections, visuals: null };
  }

  const visuals: MetadataVisuals = {
    width,
    height,
    avgColor: {
      r: getNum(e, "output.channel.r.avg") ?? 0,
      g: getNum(e, "output.channel.g.avg") ?? 0,
      b: getNum(e, "output.channel.b.avg") ?? 0,
    },
    channels: {
      r: {
        min: getNum(e, "output.channel.r.min") ?? 0,
        max: getNum(e, "output.channel.r.max") ?? 255,
        avg: getNum(e, "output.channel.r.avg") ?? 0,
      },
      g: {
        min: getNum(e, "output.channel.g.min") ?? 0,
        max: getNum(e, "output.channel.g.max") ?? 255,
        avg: getNum(e, "output.channel.g.avg") ?? 0,
      },
      b: {
        min: getNum(e, "output.channel.b.min") ?? 0,
        max: getNum(e, "output.channel.b.max") ?? 255,
        avg: getNum(e, "output.channel.b.avg") ?? 0,
      },
      a: {
        min: getNum(e, "output.channel.a.min") ?? 0,
        max: getNum(e, "output.channel.a.max") ?? 255,
        avg: getNum(e, "output.channel.a.avg") ?? 255,
      },
    },
    rawRgbaBytes: parseBytes(getStr(e, "output.raw_rgba_size")) ?? width * height * 4,
    pngBytes: parseBytes(getStr(e, "output.png_size")) ?? 0,
    colorSpace:
      getStr(e, "output.image_data.color_space") ??
      getStr(e, "output.canvas.color_space"),
    colorProfile:
      getStr(e, "output.icc.profile_description") ??
      getStr(e, "output.exif.ColorSpace"),
    make: getStr(e, "output.exif.Make"),
    model: getStr(e, "output.exif.Model"),
    dateTime:
      getStr(e, "output.exif.DateTimeOriginal") ?? getStr(e, "output.exif.DateTime"),
    iso: getStr(e, "output.exif.ISO") ?? getStr(e, "output.exif.ISOSpeedRatings"),
    exposure: getStr(e, "output.exif.ExposureTime"),
    fNumber: getStr(e, "output.exif.FNumber"),
    focalLength: getStr(e, "output.exif.FocalLength"),
    pngChunks: getStr(e, "output.png.chunks"),
    usesTransparency: getStr(e, "output.uses_transparency") === "true",
    hasAlpha: getStr(e, "output.has_alpha_channel") === "true",
  };

  const lat = getNum(e, "output.exif.GPSLatitude");
  const lng = getNum(e, "output.exif.GPSLongitude");
  if (lat !== undefined && lng !== undefined) {
    visuals.gps = { lat, lng };
  }

  return { sections, visuals };
}
