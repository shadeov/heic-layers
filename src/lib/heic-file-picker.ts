import { readAsciiFourCC } from "@/lib/metadata/utils";

const HEIC_EXTENSIONS = /\.(heic|heif)$/i;
const HEIC_MIME_TYPES = new Set(["image/heic", "image/heif"]);
const HEIC_FTYP_BRANDS = new Set([
  "heic",
  "heix",
  "hevc",
  "hevx",
  "heim",
  "heis",
  "hevm",
  "hevs",
  "mif1",
  "msf1",
]);

/** Shown above the upload zone on iPhone/iPad. */
export const IOS_PHOTO_LIBRARY_WARNING =
  "On iPhone, do not pick photos from the Photos app. iOS converts them to JPEG and this tool cannot decode them. Tap Browse, then open a .heic or .heif file from On My iPhone or iCloud Drive.";

/** iPhone, iPad, iPod, or iPadOS desktop UA (Macintosh + touch). */
export function isAppleMobile(): boolean {
  if (typeof navigator === "undefined") {
    return false;
  }
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua)) {
    return true;
  }
  return /Macintosh/i.test(ua) && navigator.maxTouchPoints > 1;
}

/**
 * iOS: extensions only — avoids Photo Library flow and HEIC→JPEG conversion.
 * Desktop: extensions + MIME for better OS file dialogs.
 */
export function getHeicFileInputAccept(): string {
  if (isAppleMobile()) {
    return ".heic,.heif";
  }
  return ".heic,.heif,image/heic,image/heif";
}

function hasHeicExtension(fileName: string): boolean {
  return HEIC_EXTENSIONS.test(fileName);
}

function hasHeicMimeType(mimeType: string): boolean {
  return HEIC_MIME_TYPES.has(mimeType.toLowerCase());
}

function readFtypBrand(header: Uint8Array): string | null {
  if (header.length < 12) {
    return null;
  }
  const boxType = readAsciiFourCC(header, 4);
  if (boxType !== "ftyp") {
    return null;
  }
  return readAsciiFourCC(header, 8)?.toLowerCase() ?? null;
}

/** True when the first bytes look like a HEIF/HEIC container (ftyp brand). */
export function isHeicContainerHeader(header: Uint8Array): boolean {
  const brand = readFtypBrand(header);
  return brand !== null && HEIC_FTYP_BRANDS.has(brand);
}

/** Read file header and check ftyp — iOS often omits extension and MIME. */
export async function sniffHeicFileHeader(file: File): Promise<boolean> {
  try {
    const header = new Uint8Array(await file.slice(0, 16).arrayBuffer());
    return isHeicContainerHeader(header);
  } catch (error) {
    console.debug("Failed to sniff HEIC file header", error);
    return false;
  }
}

/** True when the file looks like HEIC/HEIF by name or MIME. */
export function isLikelyHeicFile(file: File): boolean {
  if (hasHeicExtension(file.name)) {
    return true;
  }
  if (file.type && hasHeicMimeType(file.type)) {
    return true;
  }
  return false;
}

/** Name/MIME check, then container header sniff (for iOS Files without extension). */
export async function isAcceptedHeicFile(file: File): Promise<boolean> {
  if (isLikelyHeicFile(file)) {
    return true;
  }
  if (isLikelyIosPhotoLibraryJpeg(file)) {
    return false;
  }
  return sniffHeicFileHeader(file);
}

/** JPEG from iOS Photo Library after HEIC was transcoded. */
export function isLikelyIosPhotoLibraryJpeg(file: File): boolean {
  if (!isAppleMobile()) {
    return false;
  }
  const mime = file.type.toLowerCase();
  if (mime === "image/jpeg" || mime === "image/jpg") {
    return true;
  }
  return /\.jpe?g$/i.test(file.name);
}

function formatFileDescriptor(file: File): string {
  const parts: string[] = [];
  if (file.name) {
    parts.push(`“${file.name}”`);
  }
  if (file.type) {
    parts.push(`(${file.type})`);
  }
  return parts.length > 0 ? parts.join(" ") : "the selected item";
}

export function heicFileRejectedMessage(file: File): string {
  const descriptor = formatFileDescriptor(file);

  if (isLikelyIosPhotoLibraryJpeg(file)) {
    return (
      `${descriptor} is a JPEG, not an original HEIC file. On iPhone, photos chosen from the Photos app are converted to JPEG by the system and will not work here. ` +
      "Tap Browse → On My iPhone or iCloud Drive and select the actual .heic or .heif file."
    );
  }

  if (isAppleMobile()) {
    return (
      `${descriptor} is not a HEIC/HEIF file this app can read. Choose a file (not a photo from the gallery): tap Browse, then pick a .heic or .heif from Files. ` +
      "If the file is only in Photos, export or save it to Files first."
    );
  }

  return (
    `${descriptor} is not a HEIC/HEIF file. Choose a file with the .heic or .heif extension — not JPEG, PNG, or other image formats.`
  );
}
