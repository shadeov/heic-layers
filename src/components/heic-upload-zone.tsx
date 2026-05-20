"use client";

import { useAppleMobile } from "@/hooks/use-apple-mobile";
import { getHeicFileInputAccept } from "@/lib/heic-file-picker";
import { formatMaxHeicFileSize } from "@/lib/heic-upload-limits";
import { useId, type ChangeEvent, type DragEvent, type RefObject } from "react";

const fileInputClassName =
  "absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0";

type HeicUploadZoneProps = Readonly<{
  inputRef: RefObject<HTMLInputElement | null>;
  onInputChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onDrop: (event: DragEvent<HTMLLabelElement>) => void;
}>;

export function HeicUploadZone({
  inputRef,
  onInputChange,
  onDrop,
}: HeicUploadZoneProps) {
  const inputId = useId();
  const iosFilesInputId = useId();
  const appleMobile = useAppleMobile();

  return (
    <div className="flex flex-col gap-3">
      <label
        htmlFor={inputId}
        onDragOver={(event) => event.preventDefault()}
        onDrop={onDrop}
        className="relative flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-300 bg-zinc-50 px-6 py-10 text-center transition-all duration-200 ease-out hover:border-zinc-400 hover:bg-zinc-100 hover:shadow-md active:scale-[0.99] motion-reduce:transition-none motion-reduce:active:scale-100 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:border-zinc-500 dark:hover:bg-zinc-800"
      >
        <input
          id={inputId}
          ref={inputRef}
          type="file"
          accept={getHeicFileInputAccept()}
          className={fileInputClassName}
          onChange={onInputChange}
          aria-label="Upload HEIC or HEIF file"
        />
        <span className="pointer-events-none text-sm font-medium">
          {appleMobile
            ? "Tap to choose a HEIC file"
            : "Drop a HEIC file here or click to choose"}
        </span>
        <span className="pointer-events-none text-xs text-zinc-500">
          .heic, .heif · max {formatMaxHeicFileSize()}
        </span>
      </label>

      {appleMobile && (
        <label
          htmlFor={iosFilesInputId}
          className="relative flex cursor-pointer items-center justify-center rounded-lg border border-zinc-300 bg-zinc-100 px-4 py-3 text-center text-sm font-medium text-zinc-800 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-200"
        >
          <input
            id={iosFilesInputId}
            type="file"
            accept="*/*"
            className={fileInputClassName}
            onChange={onInputChange}
            aria-label="Browse all files and pick HEIC or HEIF"
          />
          <span className="pointer-events-none">
            Open from Files (Browse all file types)
          </span>
        </label>
      )}
    </div>
  );
}
