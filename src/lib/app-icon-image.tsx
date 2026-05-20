import { ImageResponse } from "next/og";

const BACKGROUND = "#171717";
const FOREGROUND = "#ffffff";

/** Letter size relative to canvas edge (matches prior 512px “H” ratio). */
function letterFontSize(pixelSize: number): number {
  return Math.round(pixelSize * (220 / 512));
}

export function renderAppIcon(pixelSize: number) {
  return new ImageResponse(
    (
      <div
        style={{
          fontSize: letterFontSize(pixelSize),
          background: BACKGROUND,
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: FOREGROUND,
          fontWeight: 700,
          fontFamily: "system-ui, sans-serif",
        }}
      >
        H
      </div>
    ),
    {
      width: pixelSize,
      height: pixelSize,
    },
  );
}

/** Favicon + PWA raster sizes (see app-icons / Web App Manifest guides). */
export const APP_ICON_SIZES = [16, 32, 48, 192, 512] as const;

export type AppIconSize = (typeof APP_ICON_SIZES)[number];

export const APPLE_ICON_SIZE = 180;
