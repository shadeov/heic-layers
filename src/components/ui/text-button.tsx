import type { ButtonHTMLAttributes, ReactNode } from "react";

const baseClassName = [
  "group inline-flex shrink-0 items-center gap-1 rounded-md px-2.5 py-1",
  "text-[10px] font-medium text-zinc-600 dark:text-zinc-400",
  "transition-all duration-200 ease-out",
  "hover:bg-zinc-200/90 hover:text-zinc-900 hover:shadow-sm",
  "dark:hover:bg-zinc-700/90 dark:hover:text-zinc-100",
  "active:scale-[0.97] active:shadow-none",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400/50 focus-visible:ring-offset-1",
  "dark:focus-visible:ring-zinc-500/50 dark:focus-visible:ring-offset-zinc-900",
  "motion-reduce:transition-none motion-reduce:active:scale-100",
].join(" ");

const activeClassName = [
  "bg-zinc-200/80 text-zinc-900 shadow-sm",
  "dark:bg-zinc-700/80 dark:text-zinc-100",
].join(" ");

type TextButtonProps = Readonly<
  ButtonHTMLAttributes<HTMLButtonElement> & {
    active?: boolean;
    chevron?: boolean;
    expanded?: boolean;
    children: ReactNode;
  }
>;

function Chevron({ expanded }: Readonly<{ expanded?: boolean }>) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 16 16"
      fill="none"
      className={[
        "size-3 text-zinc-400 transition-transform duration-200 ease-out",
        "group-hover:text-zinc-600 dark:group-hover:text-zinc-300",
        expanded ? "rotate-180" : "rotate-0",
        "motion-reduce:transition-none",
      ].join(" ")}
    >
      <path
        d="M4 6l4 4 4-4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function TextButton({
  active,
  chevron,
  expanded,
  className,
  children,
  ...props
}: TextButtonProps) {
  return (
    <button
      type="button"
      className={[baseClassName, active ? activeClassName : "", className]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      <span className="transition-colors duration-200">{children}</span>
      {chevron ? <Chevron expanded={expanded} /> : null}
    </button>
  );
}
