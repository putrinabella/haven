"use client";
import { t } from "@/shared/i18n";
import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { useDebounce } from "@/shared/hooks/use-debounce";
import { api } from "@/shared/service/api";
import { Sheet } from "./Sheet";

interface SearchHit {
  type: string;
  id: string;
  title: string;
  subtitle: string | null;
}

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
  "life.chores": ["Chores", "/finance?tab=chores"],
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
  const { data, isFetching } = useQuery({
    queryKey: ["search", term],
    queryFn: () => api.get<{ hits: SearchHit[] }>("/search", { q: term }),
    enabled: open && term.length >= 2,
  });
  return (
    <Sheet open={open} onClose={onClose} title="Search">
      <label className="flex items-center gap-2 rounded-2xl border border-line bg-surf px-3.5 py-3 focus-within:border-forest">
        <MagnifyingGlassIcon className="h-5 w-5 text-slate" />
        <input
          id="global-search"
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("Transactions, recipes, products, notes…")}
          className="w-full bg-transparent text-sm outline-none"
        />
      </label>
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
          const [label, href] = TYPE_LINK[h.type] ?? ["", "/"];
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
                <span className="rounded-full bg-sage/50 px-2 py-1 text-[11px] font-bold text-forest">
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
