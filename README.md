# HEIC Layer Preview

Browser-based tool to decode every image layer in a HEIC/HEIF container, preview each layer, and inspect source/output metadata (EXIF, ICC, container info, pixel stats).

All decoding runs **in the browser** via [libheif-js](https://github.com/catdad-experiments/libheif-js). Files are never uploaded to a server.

## Requirements

- Node.js 20+
- A modern browser with WebAssembly and Canvas 2D

## Setup

```bash
npm install
cp .env.example .env.local
```

Edit `.env.local` and set your public URL before deploying:

```bash
NEXT_PUBLIC_SITE_URL=https://your-domain.com
```

This value is used for `metadataBase`, Open Graph, `robots.txt`, and `sitemap.xml`. Without it, production builds fall back to `http://localhost:3000`.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Development server at [http://localhost:3000](http://localhost:3000) |
| `npm run build` | Production build |
| `npm run start` | Serve production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript (`tsc --noEmit`) |

## Deploy

Works on any host that supports Next.js 16 (e.g. Vercel):

1. Set `NEXT_PUBLIC_SITE_URL` to your production origin.
2. Run `npm run build` (or let the platform build on deploy).
3. No secrets or database are required.

## Limits

- Maximum upload size: **100 MB** (see `src/lib/heic-upload-limits.ts`). Larger files are rejected before decode to avoid exhausting browser memory.
- Very large or multi-layer files may be slow; decoding blocks the main thread between UI yields.
- After a full page reload, blob preview URLs are gone; metadata from a previous session is not restored in production (dev-only HMR cache may keep metadata during hot reload).

## Manual test plan

1. Upload a single-layer `.heic` — preview and metadata panels appear.
2. Upload a multi-layer HEIF — all layers listed with progress bar.
3. Upload a file over 100 MB — clear error, no crash.
4. Upload a corrupt/non-HEIC file — error message shown.
5. Toggle overview/table sections in metadata panels.
6. Confirm `robots.txt` and `sitemap.xml` use your `NEXT_PUBLIC_SITE_URL` in production.
7. **iOS Safari**: tap the upload area → **Browse** → pick a `.heic` from **On My iPhone** or iCloud Drive → decode succeeds. Choosing from Photo Library may yield JPEG; the app should show a hint to use Browse instead.
8. **iOS Safari**: select the same `.heic` twice in a row — the second pick still triggers decode.

## Stack

- [Next.js](https://nextjs.org) 16 (App Router)
- React 19
- Tailwind CSS 4
- libheif-js (WASM), exifr
