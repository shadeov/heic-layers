/** Human-readable labels for metadata keys */

const LABELS: Record<string, string> = {
  // output
  "output.width": "Width (pixels)",
  "output.height": "Height (pixels)",
  "output.pixel_count": "Total pixels",
  "output.aspect_ratio": "Aspect ratio",
  "output.mime_type": "MIME type",
  "output.pixel_format": "Pixel format",
  "output.bits_per_pixel": "Bits per pixel",
  "output.bytes_per_pixel": "Bytes per pixel",
  "output.raw_rgba_size": "RGBA buffer size",
  "output.png_size": "PNG size (compressed)",
  "output.has_alpha_channel": "Alpha channel",
  "output.uses_transparency": "Uses transparency",
  "output.image_data.color_space": "Color space (ImageData)",
  "output.image_data.pixel_format": "Pixel format (ImageData)",
  "output.canvas.color_space": "Color space (canvas)",
  "output.png.valid_signature": "Valid PNG signature",
  "output.png.width": "PNG: width",
  "output.png.height": "PNG: height",
  "output.png.bit_depth": "PNG: bit depth",
  "output.png.color_type": "PNG: color type",
  "output.png.compression": "PNG: compression",
  "output.png.filter": "PNG: filter",
  "output.png.interlace": "PNG: interlace",
  "output.png.chunks": "PNG: chunk structure",
  "output.channel.r.min": "Red — minimum",
  "output.channel.r.max": "Red — maximum",
  "output.channel.r.avg": "Red — average",
  "output.channel.g.min": "Green — minimum",
  "output.channel.g.max": "Green — maximum",
  "output.channel.g.avg": "Green — average",
  "output.channel.b.min": "Blue — minimum",
  "output.channel.b.max": "Blue — maximum",
  "output.channel.b.avg": "Blue — average",
  "output.channel.a.min": "Alpha — minimum",
  "output.channel.a.max": "Alpha — maximum",
  "output.channel.a.avg": "Alpha — average",

  // source
  "source.layer_index": "Layer index",
  "source.is_primary": "Primary layer",
  "source.item_id": "Container item ID",
  "source.display_width": "Width (HEIC)",
  "source.display_height": "Height (HEIC)",
  "source.ispe_width": "ISPE: width",
  "source.ispe_height": "ISPE: height",
  "source.has_alpha_channel": "Alpha in source",
  "source.premultiplied_alpha": "Premultiplied alpha",
  "source.color_profile_type": "Color profile type",
  "source.decode.colorspace": "Decoder color space",
  "source.decode.chroma": "Chroma format",
  "source.decode.width": "Width after decode",
  "source.decode.height": "Height after decode",
  "source.thumbnail_count": "Thumbnails",
  "source.auxiliary_image_count": "Auxiliary images",
  "source.depth_image_count": "Depth images",
  "source.region_item_count": "Region items",
  "source.has_depth_image": "Has depth image",
  "source.has_camera_intrinsic_matrix": "Camera matrix (intrinsic)",
  "source.has_camera_extrinsic_matrix": "Camera matrix (extrinsic)",
  "source.metadata.Exif.count": "EXIF metadata blocks",
  "source.pixel_aspect_ratio": "Pixel aspect ratio",
  "source.image_tiling": "Image tiling",

  // container file
  "file.name": "File name",
  "file.size": "File size",
  "file.libheif_version": "libheif version",
  "file.heif_filetype": "HEIF file type",
  "file.main_brand": "Main brand",
  "file.compatible_brands": "Compatible brands",
  "file.mime_type": "MIME type",
  "file.top_level_image_count": "Top-level images",
  "file.top_level_image_ids": "Top-level image IDs",
  "file.item_count": "Items in container",
  "file.item_ids": "Item IDs",
  "file.read_error": "Read error",

  // decode summary
  "summary.decoded_layer_count": "Decoded layers",
  "summary.total_output_pixels": "Total output pixels",
  "summary.total_png_size": "Total PNG size",
  "summary.decoder": "Decoder",

  // exif / ICC from output PNG
  "output.exif.Make": "Camera make",
  "output.exif.Model": "Camera model",
  "output.exif.Software": "Software",
  "output.exif.DateTime": "Date taken",
  "output.exif.DateTimeOriginal": "Original date",
  "output.exif.DateTimeDigitized": "Digitized date",
  "output.exif.Orientation": "Orientation",
  "output.exif.ExposureTime": "Exposure time",
  "output.exif.FNumber": "Aperture (f/)",
  "output.exif.ISO": "ISO",
  "output.exif.FocalLength": "Focal length",
  "output.exif.FocalLengthIn35mmFormat": "35mm equivalent",
  "output.exif.LensModel": "Lens",
  "output.exif.Flash": "Flash",
  "output.exif.WhiteBalance": "White balance",
  "output.exif.ColorSpace": "Color space (EXIF)",
  "output.exif.PixelXDimension": "Width (EXIF)",
  "output.exif.PixelYDimension": "Height (EXIF)",
  "output.exif.GPSLatitude": "GPS: latitude",
  "output.exif.GPSLongitude": "GPS: longitude",
  "output.exif.GPSAltitude": "GPS: altitude",
  "output.icc.profile_description": "ICC: profile description",
  "output.icc.copyright": "ICC: copyright",
  "output.icc.color_space": "ICC: color space",
  "output.icc.profile_version": "ICC: profile version",
  "output.icc.size": "ICC: profile size",
  "output.icc.cmm": "ICC: CMM",
  "output.icc.pcs": "ICC: profile connection space",
  "output.icc.device_class": "ICC: device class",
  "output.icc.manufacturer": "ICC: manufacturer",
  "output.icc.model": "ICC: model",
  "output.icc.media_white_point": "ICC: media white point",
  "output.icc.red_colorant": "ICC: red colorant",
  "output.icc.green_colorant": "ICC: green colorant",
  "output.icc.blue_colorant": "ICC: blue colorant",
  "output.icc.chromatic_adaptation": "ICC: chromatic adaptation",
};

const GROUP_TITLES: Record<string, string> = {
  source: "Source (HEIC / libheif)",
  file: "Container file",
  output: "Decoded output (PNG)",
  "output.exif": "EXIF & capture (from output PNG)",
  "output.icc": "Color profile (ICC, from output PNG)",
  summary: "Decode totals",
};

export function metadataLabel(key: string): string {
  if (LABELS[key]) {
    return LABELS[key];
  }

  const decodeCh = /^source\.decode\.channel\[(\d+)\]\.(\w+)$/.exec(key);
  if (decodeCh) {
    const names = ["channel 0", "channel 1", "channel 2"];
    const fields: Record<string, string> = {
      width: "width",
      height: "height",
      stride: "stride",
      bits_per_pixel: "bits/pixel",
      id: "ID",
    };
    const channelIndex = decodeCh[1] ?? "";
    const channelName = names[Number(channelIndex)] ?? `channel ${channelIndex}`;
    const fieldKey = decodeCh[2] ?? "";
    const fieldName = fields[fieldKey] ?? fieldKey;
    return `${channelName}: ${fieldName}`;
  }

  if (key.startsWith("output.exif.")) {
    const tag = key.slice("output.exif.".length);
    if (/^\d+$/.test(tag)) {
      return "";
    }
    return `EXIF: ${tag}`;
  }

  if (key.startsWith("output.icc.")) {
    return `ICC: ${key.slice("output.icc.".length)}`;
  }

  const short = key.includes(".") ? key.slice(key.indexOf(".") + 1) : key;
  return short.replaceAll("_", " ");
}

export function metadataGroupTitle(group: string): string {
  return GROUP_TITLES[group] ?? group;
}

export function formatMetadataValue(key: string, value: string): string {
  if (value === "true") return "yes";
  if (value === "false") return "no";
  if (value === "interleaved_RGBA") return "RGBA (interleaved)";
  if (value === "not_present") return "not set";
  if (value === "srgb") return "sRGB";
  if (value === "rgba-unorm8") return "RGBA 8-bit normalized";

  if (key.includes("Orientation") && value === "1") return "normal";
  if (key.includes("FNumber") && !value.startsWith("f/")) return `f/${value}`;

  if (/^\d{4}-\d{2}-\d{2}T/.test(value)) {
    try {
      return new Date(value).toLocaleString("en-US", {
        dateStyle: "medium",
        timeStyle: "short",
      });
    } catch {
      return value;
    }
  }

  return value;
}
