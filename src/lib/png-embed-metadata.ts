import {
  buildExifChunkData,
  buildIccpChunkData,
  insertPngChunksAfterIhdr,
} from "@/lib/png-bytes";

export async function embedPngMetadata(
  png: Uint8Array,
  options: {
    iccProfile?: Uint8Array;
    exifBlock?: Uint8Array;
  },
): Promise<Uint8Array> {
  const chunks: { type: string; data: Uint8Array }[] = [];

  if (options.exifBlock?.length) {
    chunks.push({
      type: "eXIf",
      data: buildExifChunkData(options.exifBlock),
    });
  }

  if (options.iccProfile?.length) {
    chunks.push({
      type: "iCCP",
      data: await buildIccpChunkData(options.iccProfile),
    });
  }

  if (chunks.length === 0) {
    return png;
  }

  return insertPngChunksAfterIhdr(png, chunks);
}
