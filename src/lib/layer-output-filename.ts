const INVALID_FILENAME_CHARS = /[/\\:*?"<>|]/g;

/** Strip directory and the last extension from an upload name. */
export function stripFileExtension(fileName: string): string {
  const base = fileName.replace(/^.*[/\\]/, "");
  const dot = base.lastIndexOf(".");
  if (dot <= 0) {
    return base;
  }
  return base.slice(0, dot);
}

function sanitizeFileBase(name: string): string {
  const trimmed = name.trim().replace(INVALID_FILENAME_CHARS, "_");
  return trimmed || "heic";
}

/** e.g. `vacation.heic` + layer 0 → `vacation-layer0.png` */
export function buildLayerOutputFileName(
  inputFileName: string,
  layerIndex: number,
  format = "png",
): string {
  const base = sanitizeFileBase(stripFileExtension(inputFileName));
  return `${base}-layer${layerIndex}.${format}`;
}
