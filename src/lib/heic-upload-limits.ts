/** Maximum HEIC/HEIF upload size (browser decode keeps full file + per-layer PNG in memory). */
export const MAX_HEIC_FILE_BYTES = 100 * 1024 * 1024;

export function formatMaxHeicFileSize(): string {
  const mb = MAX_HEIC_FILE_BYTES / (1024 * 1024);
  return `${mb} MB`;
}

export function heicFileTooLarge(file: File): boolean {
  return file.size > MAX_HEIC_FILE_BYTES;
}

export function heicFileTooLargeMessage(file: File): string {
  const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
  return `File is too large (${sizeMb} MB). Maximum size is ${formatMaxHeicFileSize()}.`;
}
