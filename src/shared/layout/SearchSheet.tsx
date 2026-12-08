"use client";
import { t } from "@/shared/i18n";
import { useState } from "react";
import Link from "next/link";
import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { useDebounce } from "@/shared/hooks/use-debounce";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { searchService } from "@/shared/service/search.service";
import { Sheet } from "./Sheet";
import FormInput from "@/shared/components/FormInput";

const TYPE_LINK: Record<string, [label: string, href: string]> = {
  "finance.bills": ["Bills", "/finance?tab=bills"],
  "finance.incomePlans": ["Income", "/finance?tab=money"],
  "beauty.products": ["Beauty", "/beauty"],
  "beauty.wishlist": ["Wishlist", "/beauty?tab=wish"],
  "food.logs": ["Food Log", "/food"],
  "food.places": ["Places", "/food?tab=visit"],
  "food.recipes": ["Recipes", "/food?tab=recipes"],
  "food.pantry": ["Pantry", "/food?tab=pantry"],
  "life.tasks": ["To-do", "/life"],
  "life.buyItems": ["Buy List", "/life?tab=buy"],
  "life.chores": ["Chores", "/life?tab=chores"],
  "life.notes": ["Notes", "/life?tab=notes"],
  "life.events": ["Events", "/life?tab=events"],
  "life.memories": ["Memories", "/life?tab=mem"],
  assets: ["Assets", "/assets"],
};

export function SearchSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [q, setQ] = useState("");
  const term = useDebounce(q.trim(), 250);
  const { data, isFetching } = useBaseAll({
    queryKey: queryKeys.search.list({ q: term }),
    fetcher: () => searchService.find(term),
    enabled: open && term.length >= 2,
  });
  return (
    <Sheet open={open} onClose={onClose} title="Search">
      <FormInput
        id="global-search"
        label="Search"
        hideLabel
        type="search"
        icon={MagnifyingGlassIcon}
        autoFocus
        value={q}
        onChange={(v) => setQ(String(v ?? ""))}
        placeholder="Transactions, recipes, products, notes…"
      />
      <div className="mt-3 space-y-2">
        {term.length < 2 && (
          <p className="py-6 text-center text-sm text-slate">
            {t("Type at least 2 letters.")}
          </p>
        )}
        {term.length >= 2 && isFetching && !data && (
          <p className="py-6 text-center text-sm text-slate">
            {t("Searching…")}
          </p>
        )}
        {data && !data.hits.length && (
          <p className="py-6 text-center text-sm text-slate">
            {t("Nothing matches “{term}”.", { term })}
          </p>
        )}
        {data?.hits.map((h) => {
          const [label, listHref] = TYPE_LINK[h.type] ?? ["", "/"];
          // A note opens on its own page; everything else on its list.
          const href =
            h.type === "life.notes" ? `/life/notes/${h.id}` : listHref;
          return (
            <Link
              key={`${h.type}-${h.id}`}
              href={href}
              onClick={onClose}
              className="tap hv-card flex items-center gap-3 p-3"
            >
              <span className="min-w-0 flex-1">
                <b className="block truncate text-sm">{h.title}</b>
                {h.subtitle && (
                  <span className="block truncate text-xs text-slate">
                    {h.subtitle}
                  </span>
                )}
              </span>
              {label && (
                <span className="rounded-full bg-sage/50 px-2 py-1 text-xs font-bold text-forest">
                  {t(label)}
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </Sheet>
  );
}
