"use client";

import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import { t } from "@/shared/i18n";

/** Page numbers with « / » and "Showing 11–20 of 57". Shows nothing for a single page. */
export default function Pagination({
  page,
  lastPage,
  onPageChange,
  perPage = 10,
  total = 0,
}: {
  page: number;
  lastPage: number;
  onPageChange: (page: number) => void;
  perPage?: number;
  total?: number;
}) {
  if (lastPage <= 1) return null;

  const from = (page - 1) * perPage + 1;
  const to = Math.min(page * perPage, total);
  const pages: (number | "…")[] = [];
  for (let p = 1; p <= lastPage; p++) {
    if (p === 1 || p === lastPage || Math.abs(p - page) <= 1) pages.push(p);
    else if (pages.at(-1) !== "…") pages.push("…");
  }
  const cell =
    "tap grid h-9 min-w-9 place-items-center rounded-full px-2 text-sm font-bold disabled:opacity-40";

  return (
    <nav
      aria-label={t("Pages")}
      className="mt-4 flex flex-col items-center justify-between gap-3 md:flex-row"
    >
      {total > 0 && (
        <p className="text-xs text-slate">
          {t("Showing {from}–{to} of {total}", { from, to, total })}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label={t("Previous page")}
          className={`${cell} border border-line bg-surf text-slate`}
        >
          <CaretLeftIcon size={16} />
        </button>
        {pages.map((p, i) =>
          p === "…" ? (
            <span key={`gap-${i}`} className="px-1 text-slate">
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              aria-current={p === page ? "page" : undefined}
              className={`${cell} ${p === page ? "bg-forest text-white" : "border border-line bg-surf text-slate"}`}
            >
              {p}
            </button>
          ),
        )}
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= lastPage}
          aria-label={t("Next page")}
          className={`${cell} border border-line bg-surf text-slate`}
        >
          <CaretRightIcon size={16} />
        </button>
      </div>
    </nav>
  );
}
