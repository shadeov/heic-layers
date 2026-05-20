const activeUrls = new Set<string>();

/** Register and return a blob URL for PNG bytes (caller stores only the short URL string). */
export function createPreviewUrlFromPngBytes(bytes: Uint8Array): string {
  const blob = new Blob([new Uint8Array(bytes)], { type: "image/png" });
  const url = URL.createObjectURL(blob);
  activeUrls.add(url);
  return url;
}

export function revokePreviewUrl(url: string | undefined): void {
  if (!url || !activeUrls.has(url)) {
    return;
  }
  activeUrls.delete(url);
  URL.revokeObjectURL(url);
}

export function revokeAllPreviewUrls(): void {
  for (const url of activeUrls) {
    URL.revokeObjectURL(url);
  }
  activeUrls.clear();
}
