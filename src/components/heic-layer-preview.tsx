"use client";

import { HeicUploadZone } from "@/components/heic-upload-zone";
import { IosUploadWarning } from "@/components/ios-upload-warning";
import { MetadataPanel } from "@/components/metadata-panel";
import type { DecodeHeicProgress } from "@/lib/decode-heic-layers";
import { useHeicPreview } from "@/hooks/use-heic-preview";

function progressLabel(progress: DecodeHeicProgress): string {
  switch (progress.phase) {
    case "loading":
      return "Loading decoder…";
    case "parsing":
      return "Parsing HEIC container…";
    case "rendering":
      return `Rendering layer ${progress.layerIndex + 1} of ${progress.totalLayers}…`;
    case "complete":
      return "Done";
    default: {
      const _exhaustive: never = progress.phase;
      return _exhaustive;
    }
  }
}

export function HeicLayerPreview() {
  const {
    inputRef,
    fileName,
    layers,
    error,
    checking,
    loading,
    progress,
    sourceSummary,
    outputSummary,
    onInputChange,
    onDrop,
  } = useHeicPreview();

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-6 py-12">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">
          HEIC layer preview
        </h1>
        <p className="max-w-2xl text-sm text-zinc-600 dark:text-zinc-400">
          Upload a HEIC/HEIF file to decode every image item in the container
        </p>
      </header>

      <IosUploadWarning />

      <HeicUploadZone
        inputRef={inputRef}
        onInputChange={onInputChange}
        onDrop={onDrop}
      />

      {checking && (
        <p
          className="text-sm text-zinc-600 dark:text-zinc-400"
          aria-live="polite"
        >
          Checking file…
        </p>
      )}

      {progress && (
        <div className="flex flex-col gap-2" aria-live="polite">
          <div className="flex items-center justify-between text-sm">
            <span className="text-zinc-700 dark:text-zinc-300">
              {progressLabel(progress)}
            </span>
            <span className="tabular-nums text-zinc-500">{progress.percent}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
            <div
              className="h-full rounded-full bg-zinc-900 transition-[width] duration-150 ease-out dark:bg-zinc-100"
              style={{ width: `${progress.percent}%` }}
            />
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-100"
        >
          <p className="font-medium">Could not use this file</p>
          <p className="mt-1">{error}</p>
        </div>
      )}

      {fileName && layers.length > 0 && !loading && (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          <span className="font-medium text-zinc-900 dark:text-zinc-100">
            {fileName}
          </span>
          {" — "}
          {layers.length} layer{layers.length === 1 ? "" : "s"}
        </p>
      )}

      {sourceSummary && sourceSummary.entries.length > 0 && (
        <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <MetadataPanel title="Source summary" metadata={sourceSummary} />
        </div>
      )}

      {outputSummary && outputSummary.entries.length > 0 && (
        <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <MetadataPanel title="Output summary" metadata={outputSummary} />
        </div>
      )}

      {layers.length > 0 && (
        <ul className="grid gap-6 lg:grid-cols-2">
          {layers.map((layer) => (
            <li
              key={layer.index}
              className="flex flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 px-3 py-2 text-xs font-medium text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
                <span>
                  Layer {layer.index + 1} · {layer.width}×{layer.height}
                  {layer.isPrimary && (
                    <span className="ml-2 rounded bg-zinc-200 px-1.5 py-0.5 text-[10px] uppercase dark:bg-zinc-700">
                      primary
                    </span>
                  )}
                </span>
                {layer.previewUrl ? (
                  <a
                    href={layer.previewUrl}
                    download={layer.downloadFileName}
                    title={layer.downloadFileName}
                    className="rounded-md px-2 py-1 text-[10px] font-medium text-zinc-700 underline-offset-2 transition-colors hover:bg-zinc-200/90 hover:text-zinc-900 hover:underline dark:text-zinc-300 dark:hover:bg-zinc-700/90 dark:hover:text-zinc-100"
                  >
                    Save PNG
                  </a>
                ) : null}
              </div>
              <div className="flex items-center justify-center bg-zinc-100 p-2 dark:bg-zinc-950">
                {layer.previewUrl ? (
                  // Blob URLs from decode; next/image does not apply.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={layer.previewUrl}
                    alt={`HEIC layer ${layer.index + 1}`}
                    className="max-h-64 w-auto max-w-full object-contain"
                  />
                ) : (
                  <p className="px-4 py-8 text-center text-xs text-zinc-500">
                    Preview unavailable after reload — upload the file again
                  </p>
                )}
              </div>
              <div className="border-t border-zinc-100 p-4 dark:border-zinc-800">
                <MetadataPanel title="All metadata" metadata={layer.metadata} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
