import type { HeicLayerPreview } from "@/lib/decode-heic-layers";
import { buildLayerOutputFileName } from "@/lib/layer-output-filename";
import type { Metadata } from "@/lib/metadata";

/** Layer fields persisted across HMR (no blob URLs or image bytes). */
export type HeicLayerPreviewCached = Omit<HeicLayerPreview, "previewUrl">;

/** Snapshot restored after Fast Refresh / HMR in development. */
export type HeicPreviewDevSnapshot = {
  fileName: string | null;
  layers: HeicLayerPreviewCached[];
  sourceSummary: Metadata | null;
  outputSummary: Metadata | null;
  error: string | null;
};

const GLOBAL_KEY = "__HEIC_PREVIEW_DEV_SNAPSHOT__";

function globalStore(): Record<string, HeicPreviewDevSnapshot | undefined> {
  return globalThis as typeof globalThis & Record<string, HeicPreviewDevSnapshot | undefined>;
}

function toCachedLayer(layer: HeicLayerPreview): HeicLayerPreviewCached {
  return {
    index: layer.index,
    width: layer.width,
    height: layer.height,
    downloadFileName: layer.downloadFileName,
    isPrimary: layer.isPrimary,
    metadata: layer.metadata,
  };
}

function fromCachedLayer(
  cached: HeicLayerPreviewCached,
  inputFileName: string | null,
): HeicLayerPreview {
  return {
    ...cached,
    previewUrl: "",
    downloadFileName:
      cached.downloadFileName ??
      buildLayerOutputFileName(inputFileName ?? "heic", cached.index),
  };
}

/** Read cached decode results (survives module reload in dev). */
export function readHeicPreviewDevSnapshot(): {
  fileName: string | null;
  layers: HeicLayerPreview[];
  sourceSummary: Metadata | null;
  outputSummary: Metadata | null;
  error: string | null;
} | null {
  if (process.env.NODE_ENV !== "development") {
    return null;
  }
  const snapshot = globalStore()[GLOBAL_KEY];
  if (!snapshot) {
    return null;
  }
  if (
    snapshot.layers.length === 0 &&
    !snapshot.error &&
    !snapshot.fileName
  ) {
    return null;
  }
  return {
    fileName: snapshot.fileName,
    layers: snapshot.layers.map((layer) =>
      fromCachedLayer(layer, snapshot.fileName),
    ),
    sourceSummary: snapshot.sourceSummary,
    outputSummary: snapshot.outputSummary,
    error: snapshot.error,
  };
}

export function writeHeicPreviewDevSnapshot(params: {
  fileName: string | null;
  layers: HeicLayerPreview[];
  sourceSummary: Metadata | null;
  outputSummary: Metadata | null;
  error: string | null;
}): void {
  if (process.env.NODE_ENV !== "development") {
    return;
  }
  if (
    params.layers.length === 0 &&
    !params.error &&
    !params.fileName
  ) {
    delete globalStore()[GLOBAL_KEY];
    return;
  }
  globalStore()[GLOBAL_KEY] = {
    fileName: params.fileName,
    layers: params.layers.map(toCachedLayer),
    sourceSummary: params.sourceSummary,
    outputSummary: params.outputSummary,
    error: params.error,
  };
}

export function clearHeicPreviewDevSnapshot(): void {
  if (process.env.NODE_ENV !== "development") {
    return;
  }
  delete globalStore()[GLOBAL_KEY];
}
