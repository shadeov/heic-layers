import type { Metadata, MetadataEntry } from "@/lib/metadata/types";
import { extractHeifContainerMetadata } from "@/lib/metadata/extract-heif-container";
import { extractHeifHandleMetadata } from "@/lib/metadata/extract-heif-handle";
import type { LibheifModule } from "@/lib/metadata/extract-heif-handle";
import { mergeMetadata, sortMetadata } from "@/lib/metadata/utils";

/** Container fields shown in the top-level source summary panel. */
const FILE_SUMMARY_KEYS = new Set([
  "file.name",
  "file.size",
  "file.libheif_version",
  "file.heif_filetype",
  "file.main_brand",
  "file.compatible_brands",
  "file.mime_type",
  "file.top_level_image_count",
  "file.item_count",
]);

/** Primary-layer HEIC fields for the source summary (no decode probe / per-block detail). */
const SOURCE_SUMMARY_KEYS = new Set([
  "source.layer_index",
  "source.is_primary",
  "source.item_id",
  "source.display_width",
  "source.display_height",
  "source.ispe_width",
  "source.ispe_height",
  "source.has_alpha_channel",
  "source.premultiplied_alpha",
  "source.color_profile_type",
  "source.thumbnail_count",
  "source.auxiliary_image_count",
  "source.depth_image_count",
  "source.has_depth_image",
  "source.metadata.Exif.count",
]);

function pickKeys(
  entries: MetadataEntry[],
  allowed: Set<string>,
): MetadataEntry[] {
  return entries.filter((e) => allowed.has(e.key));
}

export function buildSourceSummaryMetadata(params: {
  libheif: LibheifModule;
  buffer: ArrayBuffer;
  fileName?: string;
  primary?: {
    handle: unknown;
    layerIndex: number;
    isPrimary: boolean;
  };
}): Metadata {
  const fileEntries = pickKeys(
    extractHeifContainerMetadata(params.libheif, params.buffer, {
      fileName: params.fileName,
    }),
    FILE_SUMMARY_KEYS,
  );

  const sourceEntries = params.primary
    ? pickKeys(
        extractHeifHandleMetadata(params.libheif, params.primary.handle, {
          layerIndex: params.primary.layerIndex,
          isPrimary: params.primary.isPrimary,
        }),
        SOURCE_SUMMARY_KEYS,
      )
    : [];

  return { entries: sortMetadata(mergeMetadata(fileEntries, sourceEntries)) };
}
