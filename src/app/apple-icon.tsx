import { APPLE_ICON_SIZE, renderAppIcon } from "@/lib/app-icon-image";

export const size = {
  width: APPLE_ICON_SIZE,
  height: APPLE_ICON_SIZE,
};

export const contentType = "image/png";

export default function AppleIcon() {
  return renderAppIcon(APPLE_ICON_SIZE);
}
