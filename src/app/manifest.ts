import type { MetadataRoute } from "next";
import { APP_ICON_SIZES } from "@/lib/app-icon-image";

const siteName = "HEIC Layer Preview";
const siteDescription =
  "Preview every image layer in a HEIC/HEIF file and inspect metadata (EXIF, ICC, container) in your browser.";

/** Next.js serves each `generateImageMetadata` icon at `/icon/<id>`. */
function iconSrc(size: number) {
  return `/icon/${size}`;
}

export default function manifest(): MetadataRoute.Manifest {
  const pwaSizes = APP_ICON_SIZES.filter((s) => s >= 192);

  return {
    name: siteName,
    short_name: "HEIC Layers",
    description: siteDescription,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#171717",
    icons: [
      ...pwaSizes.map((size) => ({
        src: iconSrc(size),
        sizes: `${size}x${size}`,
        type: "image/png" as const,
      })),
      ...pwaSizes.map((size) => ({
        src: iconSrc(size),
        sizes: `${size}x${size}`,
        type: "image/png" as const,
        purpose: "maskable" as const,
      })),
    ],
  };
}
