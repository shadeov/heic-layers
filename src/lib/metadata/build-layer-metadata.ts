import type { Metadata } from "@/lib/metadata/types";
import { extractOutputExifIcc } from "@/lib/metadata/extract-output-exif-icc";
import type { LibheifModule } from "@/lib/metadata/extract-heif-handle";
import {
  readHeifMetadataBlockBytes,
  readRawIccProfileBytes,
} from "@/lib/metadata/extract-heif-handle";
import { extractOutputPixelMetadata } from "@/lib/metadata/extract-output-pixels";
import { extractPngMetadata } from "@/lib/metadata/extract-png-metadata";
import { embedPngMetadata } from "@/lib/png-embed-metadata";
import { mergeMetadata, sortMetadata } from "@/lib/metadata/utils";

export type LayerMetadataResult = {
  metadata: Metadata;
  pngBytes: Uint8Array;
};

export async function buildLayerMetadata(params: {
  libheif: LibheifModule;
  handle: unknown;
  imageData: ImageData;
  pngBytes: Uint8Array;
  canvasColorSpace?: string;
}): Promise<LayerMetadataResult> {
  const { libheif, handle, imageData, pngBytes, canvasColorSpace } = params;

  const iccProfile = readRawIccProfileBytes(libheif, handle);
  const exifBlock = readHeifMetadataBlockBytes(libheif, handle, "Exif");

  const outputPngBytes = await embedPngMetadata(pngBytes, {
    iccProfile,
    exifBlock,
  });

  const groups = [
    extractOutputPixelMetadata({
      imageData,
      pngByteSize: outputPngBytes.byteLength,
      canvasColorSpace,
    }),
    extractPngMetadata(outputPngBytes),
    await extractOutputExifIcc(outputPngBytes),
  ];

  return {
    metadata: { entries: sortMetadata(mergeMetadata(...groups)) },
    pngBytes: outputPngBytes,
  };
}
