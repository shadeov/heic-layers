import {
  APP_ICON_SIZES,
  type AppIconSize,
  renderAppIcon,
} from "@/lib/app-icon-image";

const siteName = "HEIC Layer Preview";

function isAppIconSize(size: number): size is AppIconSize {
  return (APP_ICON_SIZES as readonly number[]).includes(size);
}

export function generateImageMetadata() {
  return APP_ICON_SIZES.map((size) => ({
    id: String(size),
    alt: siteName,
    contentType: "image/png",
    size: { width: size, height: size },
  }));
}

export default async function Icon({
  id,
}: {
  id: Promise<string | number>;
}) {
  const pixelSize = Number(await id);
  if (!isAppIconSize(pixelSize)) {
    throw new Error(`Unsupported icon size: ${pixelSize}`);
  }
  return renderAppIcon(pixelSize);
}
