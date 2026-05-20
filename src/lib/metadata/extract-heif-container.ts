import type { MetadataEntry } from "@/lib/metadata/types";
import {
  enumLabel,
  formatBytes,
  fourccToString,
  push,
  pushAlways,
  safe,
} from "@/lib/metadata/utils";
import type { LibheifModule } from "@/lib/metadata/extract-heif-handle";

export function extractHeifContainerMetadata(
  lib: LibheifModule,
  buffer: ArrayBuffer,
  context?: { fileName?: string },
): MetadataEntry[] {
  const entries: MetadataEntry[] = [];
  const bytes = new Uint8Array(buffer);

  if (context?.fileName) {
    push(entries, "file.name", context.fileName);
  }
  pushAlways(entries, "file.size", formatBytes(buffer.byteLength));

  push(entries, "file.libheif_version", safe(() => lib.heif_get_version()));

  const filetype = safe(() => lib.heif_js_check_filetype(bytes));
  if (filetype) {
    push(
      entries,
      "file.heif_filetype",
      enumLabel(lib.heif_filetype_result, filetype.value, "heif_filetype_"),
    );
  }

  const mainBrand = safe(() => lib.heif_read_main_brand(bytes));
  if (typeof mainBrand === "number") {
    push(entries, "file.main_brand", fourccToString(mainBrand));
  }

  const brands = safe(() => lib.heif_list_compatible_brands(bytes));
  if (Array.isArray(brands) && brands.length > 0) {
    push(
      entries,
      "file.compatible_brands",
      brands.map((b) => fourccToString(b)).join(", "),
    );
  }

  push(entries, "file.mime_type", safe(() => lib.heif_get_file_mime_type(bytes)));

  const ctx = safe(() => lib.heif_context_alloc());
  if (!ctx) {
    return entries;
  }

  try {
    const readError = safe(() => lib.heif_context_read_from_memory(ctx, bytes));
    if (readError?.code && readError.code.value !== 0) {
      push(entries, "file.read_error", readError.message ?? "read failed");
      return entries;
    }

    pushAlways(
      entries,
      "file.top_level_image_count",
      safe(() => lib.heif_context_get_number_of_top_level_images(ctx)) ?? 0,
    );

    const imageIds = safe(() =>
      lib.heif_js_context_get_list_of_top_level_image_IDs(ctx),
    );
    if (Array.isArray(imageIds)) {
      push(entries, "file.top_level_image_ids", imageIds.join(", "));
    }

    pushAlways(
      entries,
      "file.item_count",
      safe(() => lib.heif_context_get_number_of_items(ctx)) ?? 0,
    );

    const itemIds = safe(() => lib.heif_context_get_list_of_item_IDs(ctx));
    if (Array.isArray(itemIds) && itemIds.length > 0) {
      push(entries, "file.item_ids", itemIds.join(", "));
    }
  } finally {
    safe(() => lib.heif_context_free(ctx));
  }

  return entries;
}
