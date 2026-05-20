import type { Metadata } from "@/lib/metadata";
import { parseMetadataForDisplay } from "@/lib/metadata/parse-metadata-display";
import {
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type TransitionEvent,
} from "react";
import { MetadataVisuals } from "@/components/metadata-visuals";
import { TextButton } from "@/components/ui/text-button";

type MetadataPanelProps = Readonly<{
  title: string;
  metadata: Metadata;
}>;

const CHANNEL_KEYS = new Set([
  "output.channel.r.min",
  "output.channel.r.max",
  "output.channel.r.avg",
  "output.channel.g.min",
  "output.channel.g.max",
  "output.channel.g.avg",
  "output.channel.b.min",
  "output.channel.b.max",
  "output.channel.b.avg",
  "output.channel.a.min",
  "output.channel.a.max",
  "output.channel.a.avg",
]);

const OVERVIEW_KEYS = new Set([
  "output.width",
  "output.height",
  "output.pixel_count",
  "output.aspect_ratio",
  "output.raw_rgba_size",
  "output.png_size",
  "output.mime_type",
]);

const transitionClass =
  "transition-[grid-template-rows,margin-top,opacity,gap] duration-300 ease-out motion-reduce:transition-none";

/** Animate open only when `openingRef` was set by the toggle handler (not on close). */
function useOpenAnimation(
  mounted: boolean,
  expanded: boolean,
  openingRef: { current: boolean },
  setExpanded: (value: boolean) => void,
) {
  useEffect(() => {
    if (!mounted || expanded || !openingRef.current) {
      return;
    }
    openingRef.current = false;
    const frame = requestAnimationFrame(() => {
      requestAnimationFrame(() => setExpanded(true));
    });
    return () => cancelAnimationFrame(frame);
  }, [mounted, expanded, openingRef, setExpanded]);
}

type CollapsibleSectionProps = Readonly<{
  mounted: boolean;
  expanded: boolean;
  spaced?: boolean;
  onTransitionEnd?: (event: TransitionEvent<HTMLDivElement>) => void;
  children: ReactNode;
}>;

function CollapsibleSection({
  mounted,
  expanded,
  spaced,
  onTransitionEnd,
  children,
}: CollapsibleSectionProps) {
  if (!mounted) {
    return null;
  }

  return (
    <div
      className={[
        "grid min-h-0",
        transitionClass,
        expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        spaced ? "mt-4" : "mt-0",
      ].join(" ")}
      aria-hidden={!expanded}
      onTransitionEnd={onTransitionEnd}
    >
      <div className="min-h-0 overflow-hidden">
        <div
          className={[
            transitionClass,
            expanded ? "opacity-100" : "pointer-events-none opacity-0",
          ].join(" ")}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

export function MetadataPanel({ title, metadata }: MetadataPanelProps) {
  const [overviewMounted, setOverviewMounted] = useState(false);
  const [overviewExpanded, setOverviewExpanded] = useState(false);
  const [tableMounted, setTableMounted] = useState(false);
  const [tableExpanded, setTableExpanded] = useState(false);

  const overviewOpeningRef = useRef(false);
  const tableOpeningRef = useRef(false);

  const { sections, visuals } = useMemo(
    () => parseMetadataForDisplay(metadata),
    [metadata],
  );

  const visibleCount = sections.reduce((n, s) => n + s.items.length, 0);

  const hasTableSections = sections.some((section) =>
    section.items.some(
      (item) =>
        !CHANNEL_KEYS.has(item.key) &&
        !(section.id === "output" && OVERVIEW_KEYS.has(item.key)),
    ),
  );

  const hasOverview = Boolean(visuals);
  const showBody = hasOverview || hasTableSections;
  const showContent = overviewMounted || tableMounted;
  const showHeaderGap = overviewMounted || tableMounted;
  const tableSpaced = overviewMounted && overviewExpanded && tableMounted && tableExpanded;

  useOpenAnimation(
    overviewMounted,
    overviewExpanded,
    overviewOpeningRef,
    setOverviewExpanded,
  );
  useOpenAnimation(tableMounted, tableExpanded, tableOpeningRef, setTableExpanded);

  const handleToggleOverview = () => {
    if (overviewMounted) {
      setOverviewExpanded(false);
      return;
    }
    overviewOpeningRef.current = true;
    setOverviewMounted(true);
    setOverviewExpanded(false);
  };

  const handleToggleTable = () => {
    if (tableMounted) {
      setTableExpanded(false);
      return;
    }
    tableOpeningRef.current = true;
    setTableMounted(true);
    setTableExpanded(false);
  };

  const handleOverviewTransitionEnd = (event: TransitionEvent<HTMLDivElement>) => {
    if (event.propertyName !== "grid-template-rows" || event.target !== event.currentTarget) {
      return;
    }
    if (!overviewExpanded) {
      setOverviewMounted(false);
    }
  };

  const handleTableTransitionEnd = (event: TransitionEvent<HTMLDivElement>) => {
    if (event.propertyName !== "grid-template-rows" || event.target !== event.currentTarget) {
      return;
    }
    if (!tableExpanded) {
      setTableMounted(false);
    }
  };

  if (visibleCount === 0) {
    return null;
  }

  return (
    <section
      className={[
        "flex flex-col",
        transitionClass,
        showHeaderGap ? "gap-4" : "gap-0",
      ].join(" ")}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
          {title}
          <span className="ml-2 font-normal text-zinc-400">
            ({visibleCount} fields)
          </span>
        </h3>
        {showBody && (
          <div className="flex flex-wrap items-center gap-2">
            {hasOverview && (
              <TextButton
                active={overviewMounted}
                chevron
                expanded={overviewMounted && overviewExpanded}
                onClick={handleToggleOverview}
                aria-expanded={overviewMounted && overviewExpanded}
              >
                {overviewMounted ? "Hide overview" : "Show overview"}
              </TextButton>
            )}
            {hasTableSections && (
              <TextButton
                active={tableMounted}
                chevron
                expanded={tableMounted && tableExpanded}
                onClick={handleToggleTable}
                aria-expanded={tableMounted && tableExpanded}
              >
                {tableMounted ? "Hide table" : "Show all fields"}
              </TextButton>
            )}
          </div>
        )}
      </div>

      {showBody && showContent && (
        <div className="flex flex-col">
          <CollapsibleSection
            mounted={overviewMounted}
            expanded={overviewExpanded}
            onTransitionEnd={handleOverviewTransitionEnd}
          >
            {visuals && <MetadataVisuals v={visuals} />}
          </CollapsibleSection>

          <CollapsibleSection
            mounted={tableMounted}
            expanded={tableExpanded}
            spaced={tableSpaced}
            onTransitionEnd={handleTableTransitionEnd}
          >
            <div className="flex flex-col gap-4">
              {sections.map((section) => {
                const items = section.items.filter(
                  (item) =>
                    !CHANNEL_KEYS.has(item.key) &&
                    !(
                      section.id === "output" &&
                      OVERVIEW_KEYS.has(item.key)
                    ),
                );
                if (items.length === 0) {
                  return null;
                }
                return (
                  <div key={section.id} className="flex flex-col gap-2">
                    <h4 className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                      {section.title}
                    </h4>
                    <dl className="grid gap-x-3 gap-y-2 text-xs sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
                      {items.map((item, index) => (
                        <Fragment key={`${item.key}-${index}`}>
                          <dt
                            className="text-zinc-600 dark:text-zinc-400"
                            title={item.key}
                          >
                            {item.label}
                          </dt>
                          <dd
                            className="break-all font-medium text-zinc-900 dark:text-zinc-100"
                            title={item.rawValue}
                          >
                            {item.value}
                          </dd>
                        </Fragment>
                      ))}
                    </dl>
                  </div>
                );
              })}
            </div>
          </CollapsibleSection>
        </div>
      )}
    </section>
  );
}
