import { canvasToPngBytes } from "@/lib/canvas-to-png-bytes";
import {
  buildLayerMetadata,
  buildOutputSummaryMetadata,
  buildSourceSummaryMetadata,
  canvasColorSpace,
  type Metadata,
} from "@/lib/metadata";
import type { LibheifModule } from "@/lib/metadata/extract-heif-handle";
import { buildLayerOutputFileName } from "@/lib/layer-output-filename";
import { createPreviewUrlFromPngBytes } from "@/lib/preview-url-registry";
import type { HeifImage } from "libheif-js/wasm-bundle";

export type HeicLayerPreview = {
  index: number;
  width: number;
  height: number;
  previewUrl: string;
  /** Suggested name when saving the decoded PNG (e.g. `photo-layer0.png`). */
  downloadFileName: string;
  isPrimary: boolean;
  metadata: Metadata;
};

export type DecodeHeicPhase = "loading" | "parsing" | "rendering" | "complete";

export type DecodeHeicProgress = {
  phase: DecodeHeicPhase;
  percent: number;
  layerIndex: number;
  totalLayers: number;
  layer?: HeicLayerPreview;
  sourceSummary?: Metadata;
  outputSummary?: Metadata;
};

export type DecodeHeicOptions = {
  inputFileName?: string;
  onProgress?: (progress: DecodeHeicProgress) => void;
};

export type DecodeHeicResult = {
  layers: HeicLayerPreview[];
  sourceSummary: Metadata;
  outputSummary: Metadata;
};

type RenderResult = {
  pngBytes: Uint8Array;
  imageData: ImageData;
};

type LayerBuildResult = HeicLayerPreview & { pngByteSize: number };

function yieldToUi(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => resolve());
    });
  });
}

async function loadLibheif(): Promise<LibheifModule> {
  const mod = await import("libheif-js/wasm-bundle");
  return mod.default ?? mod;
}

function isPrimaryImage(lib: LibheifModule, handle: unknown): boolean {
  try {
    return Boolean(lib.heif_image_handle_is_primary_image(handle));
  } catch (error) {
    console.debug("Failed to detect primary HEIF image", error);
    return false;
  }
}

function renderLayer(image: HeifImage): Promise<RenderResult> {
  const width = image.get_width();
  const height = image.get_height();

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Canvas 2D context is not available");
  }

  const imageData = context.createImageData(width, height);

  return new Promise((resolve, reject) => {
    image.display(imageData, (displayData) => {
      if (!displayData) {
        reject(new Error("HEIF processing error"));
        return;
      }

      context.putImageData(displayData, 0, 0);
      canvasToPngBytes(canvas).then(
        (pngBytes) => resolve({ pngBytes, imageData: displayData }),
        reject,
      );
    });
  });
}

async function report(
  onProgress: DecodeHeicOptions["onProgress"],
  progress: DecodeHeicProgress,
): Promise<void> {
  onProgress?.(progress);
  await yieldToUi();
}

function layerPercent(
  layerIndex: number,
  totalLayers: number,
  stage: "render" | "metadata" | "done",
): number {
  const start = 20;
  const span = 75;
  const slice = span / totalLayers;
  const base = start + slice * layerIndex;
  switch (stage) {
    case "render":
      return Math.round(base + slice * 0.35);
    case "metadata":
      return Math.round(base + slice * 0.7);
    case "done":
      return Math.round(base + slice);
    default: {
      const _exhaustive: never = stage;
      return _exhaustive;
    }
  }
}

type DecodeSingleLayerParams = {
  libheif: LibheifModule;
  image: HeifImage;
  index: number;
  totalLayers: number;
  inputFileName?: string;
  outputCanvasColorSpace?: string;
  onProgress: DecodeHeicOptions["onProgress"];
};

async function decodeSingleLayer(
  params: DecodeSingleLayerParams,
): Promise<LayerBuildResult> {
  const {
    libheif,
    image,
    index,
    totalLayers,
    inputFileName,
    outputCanvasColorSpace,
    onProgress,
  } = params;
  const isPrimary = isPrimaryImage(libheif, image.handle);

  await report(onProgress, {
    phase: "rendering",
    percent: layerPercent(index, totalLayers, "render"),
    layerIndex: index,
    totalLayers,
  });

  const { pngBytes, imageData } = await renderLayer(image);

  await report(onProgress, {
    phase: "rendering",
    percent: layerPercent(index, totalLayers, "metadata"),
    layerIndex: index,
    totalLayers,
  });

  const { metadata, pngBytes: outputPngBytes } = await buildLayerMetadata({
    libheif,
    handle: image.handle,
    imageData,
    pngBytes,
    canvasColorSpace: outputCanvasColorSpace,
  });

  const previewUrl = createPreviewUrlFromPngBytes(outputPngBytes);
  const downloadFileName = buildLayerOutputFileName(
    inputFileName ?? "heic",
    index,
  );

  const layer: LayerBuildResult = {
    index,
    width: imageData.width,
    height: imageData.height,
    previewUrl,
    downloadFileName,
    isPrimary,
    metadata,
    pngByteSize: outputPngBytes.byteLength,
  };

  await report(onProgress, {
    phase: "rendering",
    percent: layerPercent(index, totalLayers, "done"),
    layerIndex: index,
    totalLayers,
    layer,
  });

  return layer;
}

function toLayerPreview(layer: LayerBuildResult): HeicLayerPreview {
  return {
    index: layer.index,
    width: layer.width,
    height: layer.height,
    previewUrl: layer.previewUrl,
    downloadFileName: layer.downloadFileName,
    isPrimary: layer.isPrimary,
    metadata: layer.metadata,
  };
}

export async function decodeHeicLayers(
  buffer: ArrayBuffer,
  options: DecodeHeicOptions = {},
): Promise<DecodeHeicResult> {
  const { onProgress, inputFileName } = options;

  await report(onProgress, {
    phase: "loading",
    percent: 5,
    layerIndex: 0,
    totalLayers: 0,
  });

  const libheif = await loadLibheif();
  const outputCanvasColorSpace = canvasColorSpace();

  await report(onProgress, {
    phase: "parsing",
    percent: 15,
    layerIndex: 0,
    totalLayers: 0,
  });

  const decoder = new libheif.HeifDecoder();
  const images = decoder.decode(buffer);

  if (images.length === 0) {
    throw new Error("No images found in HEIC container");
  }

  const totalLayers = images.length;
  const layerBuilds: LayerBuildResult[] = [];

  await report(onProgress, {
    phase: "parsing",
    percent: 18,
    layerIndex: 0,
    totalLayers,
  });

  for (let index = 0; index < images.length; index++) {
    const image = images[index];
    if (!image) {
      continue;
    }
    const layer = await decodeSingleLayer({
      libheif,
      image,
      index,
      totalLayers,
      inputFileName,
      outputCanvasColorSpace,
      onProgress,
    });
    layerBuilds.push(layer);
  }

  const layers: HeicLayerPreview[] = layerBuilds.map(toLayerPreview);

  const primaryLayer = layerBuilds.find((layer) => layer.isPrimary) ?? layerBuilds[0];
  if (!primaryLayer) {
    throw new Error("No layers decoded from HEIC container");
  }

  const primaryHandle = images[primaryLayer.index]?.handle;

  const sourceSummary = buildSourceSummaryMetadata({
    libheif,
    buffer,
    fileName: inputFileName,
    primary: primaryHandle
      ? {
          handle: primaryHandle,
          layerIndex: primaryLayer.index,
          isPrimary: primaryLayer.isPrimary,
        }
      : undefined,
  });

  const outputSummary = buildOutputSummaryMetadata({
    layers: layerBuilds.map((layer) => ({
      index: layer.index,
      width: layer.width,
      height: layer.height,
      pngByteSize: layer.pngByteSize,
      isPrimary: layer.isPrimary,
      metadataEntryCount: layer.metadata.entries.length,
    })),
  });

  await report(onProgress, {
    phase: "complete",
    percent: 100,
    layerIndex: totalLayers - 1,
    totalLayers,
    sourceSummary,
    outputSummary,
  });

  return { layers, sourceSummary, outputSummary };
}
