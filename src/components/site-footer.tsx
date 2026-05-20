const authorUrl = "https://shadeov.me/";

const libheifJsUrl = "https://github.com/catdad-experiments/libheif-js";

const footerLinkClassName =
  "underline underline-offset-2 transition-colors hover:text-zinc-700 dark:hover:text-zinc-300";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-black">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-6 py-4 text-xs text-zinc-500 dark:text-zinc-400">
        <p>
          Decoding runs in the browser via{" "}
          <a
            href={libheifJsUrl}
            className={footerLinkClassName}
            target="_blank"
            rel="noopener noreferrer"
          >
            libheif-js
          </a>
        </p>
        <p>
          Made with{" "}
          <span aria-hidden className="text-red-500">
            ♥
          </span>{" "}
          by{" "}
          <a href={authorUrl} className={footerLinkClassName}>
            Shadeov
          </a>
        </p>
      </div>
    </footer>
  );
}
