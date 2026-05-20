import type { MetadataEntry } from "@/lib/metadata/types";
import {
  enumLabel,
  fourccToString,
  push,
  pushAlways,
  safe,
} from "@/lib/metadata/utils";

export type { LibheifModule } from "libheif-js/wasm-bundle";
import type { HeifMetadataFilter, LibheifModule } from "libheif-js/wasm-bundle";

const COLOR_PROFILE_TYPES: Record<number, string> = {
  0: "not_present",
  0x6e636c78: "NCLX",
  0x72494343: "rICC",
  0x70726f66: "prof",
};

function colorProfileTypeLabel(type: number): string {
  return COLOR_PROFILE_TYPES[type] ?? `unknown (${fourccToString(type)})`;
}

export function readHeifMetadataBlockBytes(
  lib: LibheifModule,
  handle: unknown,
  filter: HeifMetadataFilter = "Exif",
): Uint8Array | undefined {
  const count = safe(() =>
    lib.heif_image_handle_get_number_of_metadata_blocks(handle, filter),
  );
  if (!count || count <= 0) {
    return undefined;
  }

  const ids = safe(() =>
    lib.heif_image_handle_get_list_of_metadata_block_IDs(handle, filter),
  );
  if (!Array.isArray(ids) || ids.length === 0) {
    return undefined;
  }

  let best: Uint8Array | undefined;

  for (const id of ids) {
    const size = safe(() =>
      lib.heif_image_handle_get_metadata_size(handle, id),
    );
    if (!size || size <= 0) {
      continue;
    }

    const data = new Uint8Array(size);
    safe(() => lib.heif_image_handle_get_metadata(handle, id, data));
    if (!best || data.length > best.length) {
      best = data;
    }
  }

  return best;
}

export function readRawIccProfileBytes(
  lib: LibheifModule,
  handle: unknown,
): Uint8Array | undefined {
  const size = safe(() =>
    lib.heif_image_handle_get_raw_color_profile_size(handle),
  );
  if (!size || size <= 0) {
    return undefined;
  }
  try {
    const data = new Uint8Array(size);
    lib.heif_image_handle_get_raw_color_profile(handle, data);
    return data;
  } catch (error) {
    console.debug("Failed to read raw ICC profile from HEIF handle", error);
    return undefined;
  }
}

function readNclxProfile(
  lib: LibheifModule,
  handle: unknown,
): Record<string, number | boolean> | undefined {
  const type = safe(() =>
    lib.heif_image_handle_get_color_profile_type(handle),
  );
  if (type !== 0x6e636c78) {
    return undefined;
  }
  const alloc = lib.heif_nclx_color_profile_alloc;
  const getNclx = lib.heif_image_handle_get_nclx_color_profile;
  const freeNclx = lib.heif_nclx_color_profile_free;
  const heap: Uint8Array | undefined = lib.HEAPU8;
  if (!alloc || !getNclx || !heap) {
    return undefined;
  }

  const ptr = safe(() => alloc());
  if (ptr === undefined) {
    return undefined;
  }

  try {
    getNclx(handle, ptr);
    const primaries = heap[ptr + 1] ?? 0;
    const transfer = heap[ptr + 2] ?? 0;
    const matrix = heap[ptr + 3] ?? 0;
    const fullRange = (heap[ptr + 4] ?? 0) === 1;
    return {
      nclx_color_primaries: primaries,
      nclx_transfer_characteristics: transfer,
      nclx_matrix_coefficients: matrix,
      nclx_full_range: fullRange,
    };
  } catch (error) {
    console.debug("Failed to read NCLX color profile from HEIF handle", error);
    return undefined;
  } finally {
    safe(() => freeNclx(ptr));
  }
}

function extractMetadataBlocks(
  lib: LibheifModule,
  handle: unknown,
  entries: MetadataEntry[],
): void {
  for (const filter of [null, "Exif", "mime", "uri"] as const) {
    const count = safe(() =>
      lib.heif_image_handle_get_number_of_metadata_blocks(handle, filter),
    );
    const label = filter ?? "all";
    pushAlways(entries, `source.metadata.${label}.count`, count ?? 0);

    if (!count || count <= 0) {
      continue;
    }

    const ids = safe(() =>
      lib.heif_image_handle_get_list_of_metadata_block_IDs(handle, filter),
    );
    if (!Array.isArray(ids)) {
      continue;
    }

    for (const id of ids) {
      const prefix = `source.metadata.${label}[${id}]`;
      push(entries, `${prefix}.type`, safe(() =>
        lib.heif_image_handle_get_metadata_type(handle, id),
      ));
      push(
        entries,
        `${prefix}.content_type`,
        safe(() =>
          lib.heif_image_handle_get_metadata_content_type(handle, id),
        ),
      );
      push(entries, `${prefix}.size_bytes`, safe(() =>
        lib.heif_image_handle_get_metadata_size(handle, id),
      ));
      push(
        entries,
        `${prefix}.uri_type`,
        safe(() =>
          lib.heif_image_handle_get_metadata_item_uri_type(handle, id),
        ),
      );
    }
  }
}

function extractDecodeProbe(
  lib: LibheifModule,
  handle: unknown,
  entries: MetadataEntry[],
): void {
  const decoded = safe(() =>
    lib.heif_js_decode_image2(
      handle,
      lib.heif_colorspace_RGB,
      lib.heif_chroma_interleaved_RGBA,
    ),
  );
  if (!decoded || decoded.code) {
    return;
  }

  push(
    entries,
    "source.decode.colorspace",
    enumLabel(lib.heif_colorspace, decoded.colorspace?.value, "heif_colorspace_"),
  );
  push(
    entries,
    "source.decode.chroma",
    enumLabel(lib.heif_chroma, decoded.chroma?.value, "heif_chroma_"),
  );
  push(entries, "source.decode.width", decoded.width);
  push(entries, "source.decode.height", decoded.height);

  if (Array.isArray(decoded.channels)) {
    decoded.channels.forEach(
      (
        ch: {
          width?: number;
          height?: number;
          stride?: number;
          bits_per_pixel?: number;
          id?: { value?: number };
        },
        i: number,
      ) => {
        const p = `source.decode.channel[${i}]`;
        push(entries, `${p}.width`, ch.width);
        push(entries, `${p}.height`, ch.height);
        push(entries, `${p}.stride`, ch.stride);
        push(entries, `${p}.bits_per_pixel`, ch.bits_per_pixel);
        push(entries, `${p}.id`, ch.id?.value);
      },
    );
  }

  if (decoded.image && lib.heif_image_release) {
    safe(() => lib.heif_image_release(decoded.image));
  }
}

export function extractHeifHandleMetadata(
  lib: LibheifModule,
  handle: unknown,
  context: { layerIndex: number; isPrimary: boolean },
): MetadataEntry[] {
  const entries: MetadataEntry[] = [];
  const { layerIndex, isPrimary } = context;

  pushAlways(entries, "source.layer_index", layerIndex);
  pushAlways(entries, "source.is_primary", isPrimary);
  pushAlways(
    entries,
    "source.item_id",
    safe(() => lib.heif_image_handle_get_item_id(handle)) ?? 0,
  );

  pushAlways(
    entries,
    "source.display_width",
    safe(() => lib.heif_image_handle_get_width(handle)) ?? 0,
  );
  pushAlways(
    entries,
    "source.display_height",
    safe(() => lib.heif_image_handle_get_height(handle)) ?? 0,
  );
  pushAlways(
    entries,
    "source.ispe_width",
    safe(() => lib.heif_image_handle_get_ispe_width(handle)) ?? 0,
  );
  pushAlways(
    entries,
    "source.ispe_height",
    safe(() => lib.heif_image_handle_get_ispe_height(handle)) ?? 0,
  );

  pushAlways(
    entries,
    "source.has_alpha_channel",
    Boolean(safe(() => lib.heif_image_handle_has_alpha_channel(handle))),
  );
  pushAlways(
    entries,
    "source.premultiplied_alpha",
    Boolean(safe(() => lib.heif_image_handle_is_premultiplied_alpha(handle))),
  );

  const profileType = safe(() =>
    lib.heif_image_handle_get_color_profile_type(handle),
  );
  if (profileType !== undefined) {
    pushAlways(
      entries,
      "source.color_profile_type",
      colorProfileTypeLabel(profileType),
    );
  }

  const nclx = readNclxProfile(lib, handle);
  if (nclx) {
    for (const [key, value] of Object.entries(nclx)) {
      pushAlways(entries, `source.${key}`, value);
    }
  }

  pushAlways(
    entries,
    "source.thumbnail_count",
    safe(() => lib.heif_image_handle_get_number_of_thumbnails(handle)) ?? 0,
  );
  pushAlways(
    entries,
    "source.auxiliary_image_count",
    safe(() => lib.heif_image_handle_get_number_of_auxiliary_images(handle)) ??
      0,
  );
  pushAlways(
    entries,
    "source.depth_image_count",
    safe(() => lib.heif_image_handle_get_number_of_depth_images(handle)) ?? 0,
  );
  pushAlways(
    entries,
    "source.region_item_count",
    safe(() => lib.heif_image_handle_get_number_of_region_items(handle)) ?? 0,
  );
  pushAlways(
    entries,
    "source.has_depth_image",
    Boolean(safe(() => lib.heif_image_handle_has_depth_image(handle))),
  );
  pushAlways(
    entries,
    "source.has_camera_intrinsic_matrix",
    Boolean(safe(() => lib.heif_image_handle_has_camera_intrinsic_matrix(handle))),
  );
  pushAlways(
    entries,
    "source.has_camera_extrinsic_matrix",
    Boolean(safe(() => lib.heif_image_handle_has_camera_extrinsic_matrix(handle))),
  );

  const par = safe(() => lib.heif_image_handle_get_pixel_aspect_ratio(handle));
  if (par?.numerator !== undefined && par?.denominator !== undefined) {
    push(
      entries,
      "source.pixel_aspect_ratio",
      `${par.numerator}:${par.denominator}`,
    );
  }

  const tiling = safe(() => lib.heif_image_handle_get_image_tiling(handle));
  if (tiling?.rows !== undefined) {
    push(
      entries,
      "source.image_tiling",
      `${tiling.columns}×${tiling.rows} tiles, ${tiling.tile_width}×${tiling.tile_height}px`,
    );
  }

  const cll = safe(() => lib.heif_image_handle_get_content_light_level(handle));
  if (cll?.max_content_light_level !== undefined) {
    push(entries, "source.hdr.max_content_light_level", cll.max_content_light_level);
    push(
      entries,
      "source.hdr.max_pic_average_light_level",
      cll.max_pic_average_light_level,
    );
  }

  extractMetadataBlocks(lib, handle, entries);
  extractDecodeProbe(lib, handle, entries);

  return entries;
}
