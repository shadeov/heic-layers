export function canvasColorSpace(): string | undefined {
  if (typeof document === "undefined") {
    return undefined;
  }
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return undefined;
  }
  return ctx.getContextAttributes()?.colorSpace ?? "srgb";
}
