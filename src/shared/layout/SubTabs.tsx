"use client";
import { t } from "@/shared/i18n";
import { useEffect, useRef, useState } from "react";
import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import { parseAsString, useQueryState } from "nuqs";
import { SUB_TABS, TAB_ALIASES } from "./nav";

/** The active sub tab of a screen, kept in `?tab=` so it survives reloads and can be linked to. */
export function useSubTab(section: keyof typeof SUB_TABS | string) {
  const tabs = SUB_TABS[section] ?? [];
  const [raw, setTab] = useQueryState(
    "tab",
    parseAsString.withDefault(tabs[0]?.[0] ?? ""),
  );
  const wanted = TAB_ALIASES[section]?.[raw] ?? raw;
  const tab = tabs.some(([v]) => v === wanted) ? wanted : (tabs[0]?.[0] ?? "");
  return [tab, setTab] as const;
}

/** The chip row under the header (sticky, scrolls sideways on phones). */
export function SubTabs({ section }: { section: string }) {
  const tabs = SUB_TABS[section] ?? [];
  const [tab, setTab] = useSubTab(section);
  const row = useRef<HTMLDivElement>(null);
  // Which sides have more tabs hidden off screen: shown as a fade with an arrow.
  const [more, setMore] = useState({ left: false, right: false });

  const measure = () => {
    const el = row.current;
    if (!el) return;
    const left = el.scrollLeft > 4;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setMore((m) =>
      m.left === left && m.right === right ? m : { left, right },
    );
  };

  useEffect(() => {
    row.current
      ?.querySelector('[aria-selected="true"]')
      ?.scrollIntoView({ inline: "center", block: "nearest" });
    measure();
  }, [tab]);

  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const nudge = (dir: 1 | -1) =>
    row.current?.scrollBy({
      left: dir * row.current.clientWidth * 0.6,
      behavior: "smooth",
    });

  if (!tabs.length) return null;
  // Up to four tabs share the row's width on phones, so all of them stay in view.
  const few = tabs.length <= 4;
  return (
    <div
      id="hv-subnav"
      className="sticky z-20 -mx-5 mb-3 bg-ivory/95 backdrop-blur md:-mx-8"
      style={{ top: "calc(env(safe-area-inset-top, 0px) + 70px)" }}
    >
      <div
        ref={row}
        role="tablist"
        onScroll={measure}
        className={`hs flex border-b border-line/60 px-5 py-2 md:gap-2 md:px-8 ${few ? "gap-1.5" : "gap-2"}`}
      >
        {tabs.map(([value, label]) => {
          const on = value === tab;
          return (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setTab(value)}
              className={`tap rounded-full border py-2 text-sm font-bold whitespace-nowrap ${few ? "min-w-fit flex-1 px-3 md:flex-none md:px-4" : "flex-none px-4"} ${on ? "border-forest bg-forest text-white" : "border-line bg-surf text-slate"}`}
            >
              {t(label)}
            </button>
          );
        })}
      </div>
      {more.left && <Hint side="left" onClick={() => nudge(-1)} />}
      {more.right && <Hint side="right" onClick={() => nudge(1)} />}
    </div>
  );
}

/** Fade over the row's edge with an arrow: "there are more tabs this way". */
function Hint({
  side,
  onClick,
}: {
  side: "left" | "right";
  onClick: () => void;
}) {
  const Icon = side === "left" ? CaretLeftIcon : CaretRightIcon;
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-hidden="true"
      onClick={onClick}
      className={`absolute inset-y-0 flex w-12 items-center from-ivory via-ivory/90 to-transparent text-slate ${side === "left" ? "left-0 justify-start bg-linear-to-r pl-1.5" : "right-0 justify-end bg-linear-to-l pr-1.5"}`}
    >
      <Icon className="h-4 w-4" weight="bold" />
    </button>
  );
}
