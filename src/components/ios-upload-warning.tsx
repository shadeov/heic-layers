import { IOS_PHOTO_LIBRARY_WARNING } from "@/lib/heic-file-picker";

/** Visible on touch iOS via `.ios-only` in globals.css — works before JS hydrates. */
export function IosUploadWarning() {
  return (
    <div
      role="alert"
      className="ios-only rounded-lg border border-amber-300/80 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/80 dark:text-amber-100"
    >
      <p className="font-medium">iPhone / iPad</p>
      <p className="mt-1 text-amber-900/90 dark:text-amber-100/90">
        {IOS_PHOTO_LIBRARY_WARNING}
      </p>
    </div>
  );
}
