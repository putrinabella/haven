"use client";
import { t } from "@/shared/i18n";
import { useEffect, useRef } from "react";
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

  useEffect(() => {
    row.current
      ?.querySelector('[aria-selected="true"]')
      ?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [tab]);

  if (!tabs.length) return null;
  return (
    <div
      id="hv-subnav"
      className="sticky z-20 -mx-5 mb-3 bg-ivory/95 backdrop-blur md:-mx-8"
      style={{ top: "calc(env(safe-area-inset-top, 0px) + 70px)" }}
    >
      <div
        ref={row}
        role="tablist"
        className="hs flex gap-2 border-b border-line/60 px-5 py-2 md:px-8"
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
              className={`tap flex-none rounded-full border px-4 py-2 text-sm font-bold ${on ? "border-forest bg-forest text-white" : "border-line bg-surf text-slate"}`}
            >
              {t(label)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
