declare module "libheif-js/wasm-bundle" {
  export interface HeifImage {
    handle: unknown;
    get_width(): number;
    get_height(): number;
    display(
      imageData:
        | ImageData
        | { data: Uint8ClampedArray; width: number; height: number },
      callback: (displayData: ImageData | null) => void,
    ): void;
  }

  export class HeifDecoder {
    decode(buffer: ArrayBuffer | Uint8Array): HeifImage[];
  }

  export type HeifMetadataFilter = "Exif" | "mime" | "uri" | null;

  export type LibheifEnumTable = Record<string, { value: number }>;

  export interface LibheifModule {
    HeifDecoder: typeof HeifDecoder;
    HEAPU8: Uint8Array;
    heif_image_handle_is_primary_image: (handle: unknown) => number;
    heif_image_handle_get_number_of_metadata_blocks: (
      handle: unknown,
      filter: HeifMetadataFilter,
    ) => number;
    heif_image_handle_get_list_of_metadata_block_IDs: (
      handle: unknown,
      filter: HeifMetadataFilter,
    ) => unknown[];
    heif_image_handle_get_metadata_size: (
      handle: unknown,
      id: unknown,
    ) => number;
    heif_image_handle_get_metadata: (
      handle: unknown,
      id: unknown,
      data: Uint8Array,
    ) => void;
    heif_image_handle_get_raw_color_profile_size: (handle: unknown) => number;
    heif_image_handle_get_raw_color_profile: (
      handle: unknown,
      data: Uint8Array,
    ) => void;
    heif_image_handle_get_color_profile_type: (handle: unknown) => number;
    heif_nclx_color_profile_alloc: () => number;
    heif_image_handle_get_nclx_color_profile: (
      handle: unknown,
      ptr: number,
    ) => void;
    heif_nclx_color_profile_free: (ptr: number) => void;
    heif_image_handle_get_metadata_type: (
      handle: unknown,
      id: unknown,
    ) => string | number | boolean | null | undefined;
    heif_image_handle_get_metadata_content_type: (
      handle: unknown,
      id: unknown,
    ) => string | number | boolean | null | undefined;
    heif_image_handle_get_metadata_item_uri_type: (
      handle: unknown,
      id: unknown,
    ) => string | number | boolean | null | undefined;
    heif_js_decode_image2: (
      handle: unknown,
      colorspace: unknown,
      chroma: unknown,
    ) => {
      code?: unknown;
      colorspace?: { value?: number };
      chroma?: { value?: number };
      width?: number;
      height?: number;
      channels?: Array<{
        width?: number;
        height?: number;
        stride?: number;
        bits_per_pixel?: number;
        id?: { value?: number };
      }>;
      image?: unknown;
    };
    heif_image_release: (image: unknown) => void;
    heif_image_handle_get_item_id: (handle: unknown) => number;
    heif_image_handle_get_width: (handle: unknown) => number;
    heif_image_handle_get_height: (handle: unknown) => number;
    heif_image_handle_get_ispe_width: (handle: unknown) => number;
    heif_image_handle_get_ispe_height: (handle: unknown) => number;
    heif_image_handle_has_alpha_channel: (handle: unknown) => number;
    heif_image_handle_is_premultiplied_alpha: (handle: unknown) => number;
    heif_image_handle_get_number_of_thumbnails: (handle: unknown) => number;
    heif_image_handle_get_number_of_auxiliary_images: (handle: unknown) => number;
    heif_image_handle_get_number_of_depth_images: (handle: unknown) => number;
    heif_image_handle_get_number_of_region_items: (handle: unknown) => number;
    heif_image_handle_has_depth_image: (handle: unknown) => number;
    heif_image_handle_has_camera_intrinsic_matrix: (handle: unknown) => number;
    heif_image_handle_has_camera_extrinsic_matrix: (handle: unknown) => number;
    heif_image_handle_get_pixel_aspect_ratio: (handle: unknown) => {
      numerator?: number;
      denominator?: number;
    };
    heif_image_handle_get_image_tiling: (handle: unknown) => {
      rows?: number;
      columns?: number;
      tile_width?: number;
      tile_height?: number;
    };
    heif_image_handle_get_content_light_level: (handle: unknown) => {
      max_content_light_level?: number;
      max_pic_average_light_level?: number;
    };
    heif_get_version: () => string;
    heif_js_check_filetype: (bytes: Uint8Array) => { value?: number };
    heif_read_main_brand: (bytes: Uint8Array) => number;
    heif_list_compatible_brands: (bytes: Uint8Array) => number[];
    heif_get_file_mime_type: (bytes: Uint8Array) => string;
    heif_context_alloc: () => unknown;
    heif_context_read_from_memory: (
      ctx: unknown,
      bytes: Uint8Array,
    ) => { code?: { value?: number }; message?: string };
    heif_context_get_number_of_top_level_images: (ctx: unknown) => number;
    heif_js_context_get_list_of_top_level_image_IDs: (ctx: unknown) => number[];
    heif_context_get_number_of_items: (ctx: unknown) => number;
    heif_context_get_list_of_item_IDs: (ctx: unknown) => number[];
    heif_context_free: (ctx: unknown) => void;
    heif_colorspace_RGB: unknown;
    heif_chroma_interleaved_RGBA: unknown;
    heif_colorspace: LibheifEnumTable;
    heif_chroma: LibheifEnumTable;
    heif_filetype_result: LibheifEnumTable;
  }

  const libheif: LibheifModule;

  export default libheif;
}
