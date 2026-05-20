import type { Metadata, MetadataEntry } from "@/lib/metadata/types";
import { formatBytes, push, sortMetadata } from "@/lib/metadata/utils";

export function buildOutputSummaryMetadata(params: {
  layers: {
    index: number;
    width: number;
    height: number;
    pngByteSize: number;
    isPrimary: boolean;
    metadataEntryCount: number;
  }[];
}): Metadata {
  const entries: MetadataEntry[] = [];

  const totalPngBytes = params.layers.reduce(
    (sum, layer) => sum + layer.pngByteSize,
    0,
  );
  const totalPixels = params.layers.reduce(
    (sum, layer) => sum + layer.width * layer.height,
    0,
  );

  push(entries, "summary.decoded_layer_count", params.layers.length);
  push(entries, "summary.total_output_pixels", totalPixels.toLocaleString("en-US"));
  push(entries, "summary.total_png_size", formatBytes(totalPngBytes));
  push(entries, "summary.decoder", "libheif-js/wasm-bundle");

  params.layers.forEach((layer) => {
    push(
      entries,
      `summary.layer_${layer.index + 1}`,
      `${layer.width}×${layer.height}, primary=${layer.isPrimary}, png=${formatBytes(layer.pngByteSize)}, metadata_fields=${layer.metadataEntryCount}`,
    );
  });

  return { entries: sortMetadata(entries) };
}
