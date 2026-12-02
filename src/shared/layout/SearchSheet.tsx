"use client";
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
  "finance.bills": ["Tagihan", "/finance?tab=bills"],
  "finance.incomePlans": ["Pemasukan", "/finance?tab=money"],
  "beauty.products": ["Beauty", "/beauty"],
  "beauty.wishlist": ["Wishlist", "/beauty?tab=wish"],
  "food.logs": ["Food log", "/food"],
  "food.places": ["Tempat", "/food?tab=visit"],
  "food.recipes": ["Resep", "/food?tab=recipes"],
  "food.pantry": ["Pantry", "/food?tab=pantry"],
  "life.tasks": ["To-do", "/life"],
  "life.buyItems": ["Buy list", "/life?tab=buy"],
  "life.chores": ["Tugas rumah", "/finance?tab=chores"],
  "life.notes": ["Catatan", "/life?tab=notes"],
  "life.events": ["Agenda", "/life?tab=events"],
  "life.memories": ["Kenangan", "/life?tab=mem"],
  assets: ["Aset", "/assets"],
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
    <Sheet open={open} onClose={onClose} title="Cari">
      <label className="flex items-center gap-2 rounded-2xl border border-line bg-surf px-3.5 py-3 focus-within:border-forest">
        <MagnifyingGlassIcon className="h-5 w-5 text-slate" />
        <input
          id="global-search"
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Transaksi, resep, produk, catatan…"
          className="w-full bg-transparent text-sm outline-none"
        />
      </label>
      <div className="mt-3 space-y-2">
        {term.length < 2 && (
          <p className="py-6 text-center text-sm text-slate">
            Ketik minimal 2 huruf.
          </p>
        )}
        {term.length >= 2 && isFetching && !data && (
          <p className="py-6 text-center text-sm text-slate">Mencari…</p>
        )}
        {data && !data.hits.length && (
          <p className="py-6 text-center text-sm text-slate">
            Tidak ada yang cocok dengan “{term}”.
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
                  {label}
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </Sheet>
  );
}
