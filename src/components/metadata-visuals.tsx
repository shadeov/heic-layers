import type { MetadataVisuals } from "@/lib/metadata/parse-metadata-display";

function formatBytes(n: number): string {
  if (n >= 1024 * 1024) {
    return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  }
  if (n >= 1024) {
    return `${(n / 1024).toFixed(1)} KB`;
  }
  return `${n} B`;
}

type ChannelBarProps = Readonly<{
  label: string;
  color: string;
  channel: { min: number; max: number; avg: number };
}>;

function ChannelBar({ label, color, channel }: ChannelBarProps) {
  const minPct = (channel.min / 255) * 100;
  const maxPct = (channel.max / 255) * 100;
  const avgPct = (channel.avg / 255) * 100;

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between text-[10px] text-zinc-500">
        <span className="font-medium" style={{ color }}>
          {label}
        </span>
        <span className="font-mono tabular-nums">
          {channel.min}–{channel.max} · μ {Math.round(channel.avg)}
        </span>
      </div>
      <div className="relative h-3 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
        <div
          className="absolute inset-y-0 rounded-full opacity-35"
          style={{
            left: `${minPct}%`,
            width: `${Math.max(maxPct - minPct, 1)}%`,
            backgroundColor: color,
          }}
        />
        <div
          className="absolute top-0 bottom-0 w-0.5 -translate-x-1/2 rounded-full bg-zinc-900 dark:bg-white"
          style={{ left: `${avgPct}%` }}
          title={`Average: ${Math.round(channel.avg)}`}
        />
      </div>
    </div>
  );
}

const IDAT_CHUNK_PATTERN = /IDAT×(\d+)/;

export function MetadataVisuals({ v }: Readonly<{ v: MetadataVisuals }>) {
  const { r, g, b } = v.avgColor;
  const compressionRatio =
    v.pngBytes > 0 ? (v.rawRgbaBytes / v.pngBytes).toFixed(1) : null;
  const megapixels = ((v.width * v.height) / 1_000_000).toFixed(1);
  const pngWidthPct = Math.max((v.pngBytes / v.rawRgbaBytes) * 100, 12);

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-zinc-200 bg-zinc-50/80 p-4 dark:border-zinc-700 dark:bg-zinc-800/40">
      <h4 className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
        Overview
      </h4>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex items-center gap-3">
          <div
            className="h-14 w-14 shrink-0 rounded-lg border border-zinc-300 shadow-inner dark:border-zinc-600"
            style={{ backgroundColor: `rgb(${r}, ${g}, ${b})` }}
            title={`Average color: rgb(${r}, ${g}, ${b})`}
          />
          <div className="min-w-0 text-xs">
            <p className="font-semibold text-zinc-800 dark:text-zinc-100">
              {v.width} × {v.height}
            </p>
            <p className="text-zinc-500">
              {megapixels} MP · {v.width === v.height ? "square" : "rectangle"}
            </p>
            {v.colorProfile && (
              <p className="mt-0.5 truncate text-zinc-600 dark:text-zinc-300">
                Profile: {v.colorProfile}
              </p>
            )}
            {v.colorSpace && (
              <p className="truncate text-zinc-500">
                Canvas: {v.colorSpace}
              </p>
            )}
          </div>
        </div>

        {(v.make || v.model || v.dateTime) && (
          <div className="text-xs text-zinc-600 dark:text-zinc-300">
            {v.make && (
              <p>
                <span className="text-zinc-500">Camera: </span>
                {[v.make, v.model].filter(Boolean).join(" ")}
              </p>
            )}
            {v.dateTime && (
              <p>
                <span className="text-zinc-500">Date: </span>
                {new Date(v.dateTime).toLocaleString("en-US", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </p>
            )}
            {(v.exposure || v.fNumber || v.iso) && (
              <p className="font-mono text-[11px]">
                {[v.exposure && `${v.exposure}s`, v.fNumber && `f/${v.fNumber}`, v.iso && `ISO ${v.iso}`, v.focalLength && `${v.focalLength}mm`]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            )}
          </div>
        )}
      </div>

      {v.gps && (
        <a
          href={`https://www.openstreetmap.org/?mlat=${v.gps.lat}&mlon=${v.gps.lng}#map=15/${v.gps.lat}/${v.gps.lng}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-md px-1 py-0.5 text-xs text-blue-600 transition-all duration-200 ease-out hover:bg-blue-50 hover:underline active:scale-[0.98] motion-reduce:transition-none dark:text-blue-400 dark:hover:bg-blue-950/50"
        >
          GPS: {v.gps.lat.toFixed(5)}, {v.gps.lng.toFixed(5)} — open on map
        </a>
      )}

      <div className="flex flex-col gap-2">
        <p className="text-[10px] font-medium uppercase tracking-wide text-zinc-500">
          Channel range (0–255)
        </p>
        <ChannelBar label="Red" color="#ef4444" channel={v.channels.r} />
        <ChannelBar label="Green" color="#22c55e" channel={v.channels.g} />
        <ChannelBar label="Blue" color="#3b82f6" channel={v.channels.b} />
        <ChannelBar label="Alpha" color="#71717a" channel={v.channels.a} />
      </div>

      {v.pngChunks && (
        <div className="flex flex-col gap-1">
          <p className="text-[10px] font-medium uppercase tracking-wide text-zinc-500">
            PNG structure
          </p>
          <div className="flex flex-wrap items-center gap-1 text-[10px]">
            {v.pngChunks.split(",").map((part, index) => {
              const chunk = part.trim();
              const idat = IDAT_CHUNK_PATTERN.exec(chunk);
              return (
                <span
                  key={`${chunk}-${index}`}
                  className="rounded border border-zinc-300 bg-white px-1.5 py-0.5 font-mono dark:border-zinc-600 dark:bg-zinc-900"
                >
                  {idat ? (
                    <>
                      IDAT{" "}
                      <span className="text-emerald-600 dark:text-emerald-400">
                        ×{idat[1]}
                      </span>
                    </>
                  ) : (
                    chunk
                  )}
                </span>
              );
            })}
          </div>
          <p className="text-[10px] text-zinc-500">
            Alpha: {v.hasAlpha ? "yes" : "no"} · Pixel transparency:{" "}
            {v.usesTransparency ? "yes" : "no"}
          </p>
        </div>
      )}

      {v.pngBytes > 0 && (
        <div className="flex flex-col gap-1.5">
          <p className="text-[10px] font-medium uppercase tracking-wide text-zinc-500">
            Data size
          </p>
          <div
            className="relative h-10 w-full overflow-hidden rounded-md text-[9px] font-medium text-white"
            title={`RGBA ${formatBytes(v.rawRgbaBytes)} · PNG ${formatBytes(v.pngBytes)}`}
          >
            <div className="absolute inset-0 flex items-center justify-end bg-amber-500/90 px-2">
              <span className="truncate">RGBA {formatBytes(v.rawRgbaBytes)}</span>
            </div>
            <div
              className="absolute inset-y-0 left-0 flex min-w-18 items-center justify-start border-r border-white/40 bg-emerald-600/95 px-2 shadow-sm"
              style={{ width: `${pngWidthPct}%` }}
            >
              <span className="truncate">PNG {formatBytes(v.pngBytes)}</span>
            </div>
          </div>
          {compressionRatio && (
            <p className="text-[10px] text-zinc-500">
              PNG ≈ {compressionRatio}× smaller than uncompressed RGBA
            </p>
          )}
        </div>
      )}
    </div>
  );
}
