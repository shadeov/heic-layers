import type { MetadataEntry } from "@/lib/metadata/types";
import { formatBytes, push, pushAlways } from "@/lib/metadata/utils";

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function pixelSampleStep(pixelCount: number): number {
  if (pixelCount > 4_000_000) {
    return 64;
  }
  if (pixelCount > 1_000_000) {
    return 16;
  }
  if (pixelCount > 100_000) {
    return 4;
  }
  return 1;
}

function hasTranslucentPixels(imageData: ImageData): boolean {
  const { data, width, height } = imageData;
  const step = pixelSampleStep(width * height);

  for (let i = 3; i < data.length; i += 4 * step) {
    const alpha = data[i];
    if (alpha !== undefined && alpha < 255) {
      return true;
    }
  }
  return false;
}

function channelStats(
  imageData: ImageData,
  channelOffset: number,
): { min: number; max: number; avg: number } {
  const { data, width, height } = imageData;
  const step = pixelSampleStep(width * height);

  let min = 255;
  let max = 0;
  let sum = 0;
  let count = 0;
  for (let i = channelOffset; i < data.length; i += 4 * step) {
    const v = data[i] ?? 0;
    if (v < min) {
      min = v;
    }
    if (v > max) {
      max = v;
    }
    sum += v;
    count++;
  }
  return { min, max, avg: count > 0 ? Math.round(sum / count) : 0 };
}

export function extractOutputPixelMetadata(params: {
  imageData: ImageData;
  pngByteSize: number;
  canvasColorSpace?: string;
}): MetadataEntry[] {
  const { imageData, pngByteSize, canvasColorSpace: canvasCs } = params;
  const entries: MetadataEntry[] = [];
  const { width, height } = imageData;
  const pixelCount = width * height;
  const divisor = gcd(width, height);

  pushAlways(entries, "output.width", width);
  pushAlways(entries, "output.height", height);
  push(entries, "output.pixel_count", pixelCount.toLocaleString("en-US"));
  push(entries, "output.aspect_ratio", `${width / divisor}:${height / divisor}`);
  push(entries, "output.mime_type", "image/png");
  push(entries, "output.pixel_format", "RGBA");
  pushAlways(entries, "output.bits_per_pixel", 32);
  pushAlways(entries, "output.bytes_per_pixel", 4);
  push(entries, "output.raw_rgba_size", formatBytes(pixelCount * 4));
  push(entries, "output.png_size", formatBytes(pngByteSize));
  pushAlways(entries, "output.has_alpha_channel", true);
  pushAlways(entries, "output.uses_transparency", hasTranslucentPixels(imageData));

  if ("colorSpace" in imageData && typeof imageData.colorSpace === "string") {
    push(entries, "output.image_data.color_space", imageData.colorSpace);
  }

  if (
    "pixelFormat" in imageData &&
    typeof (imageData as ImageData & { pixelFormat?: string }).pixelFormat ===
      "string"
  ) {
    const pixelFormat = (imageData as ImageData & { pixelFormat?: string })
      .pixelFormat;
    if (pixelFormat) {
      push(entries, "output.image_data.pixel_format", pixelFormat);
    }
  }

  if (canvasCs) {
    push(entries, "output.canvas.color_space", canvasCs);
  }

  for (const [ch, offset] of [
    ["r", 0],
    ["g", 1],
    ["b", 2],
    ["a", 3],
  ] as const) {
    const stats = channelStats(imageData, offset);
    pushAlways(entries, `output.channel.${ch}.min`, stats.min);
    pushAlways(entries, `output.channel.${ch}.max`, stats.max);
    pushAlways(entries, `output.channel.${ch}.avg`, stats.avg);
  }

  return entries;
}
