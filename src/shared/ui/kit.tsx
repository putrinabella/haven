"use client";
import { t, tx } from "@/shared/i18n";
import type { ReactNode } from "react";
import {
  CheckIcon,
  PlusIcon,
  StarIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";
import IconRenderer from "@/shared/components/IconRenderer";

/* Small building blocks every screen uses, in the prototype's style. */

export function Section({
  title,
  action,
  className = "",
}: {
  title: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`mb-2.5 mt-6 flex items-center justify-between ${className}`}
    >
      <h2 className="text-base font-extrabold">{t(title)}</h2>
      {action}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-10 text-center text-sm text-slate">{tx(children)}</p>;
}

export function Chip({
  children,
  className = "bg-sage/50 text-forest",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex flex-none items-center whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold ${className}`}
    >
      {children}
    </span>
  );
}

/** Progress bar. `pct` 0..100; turns terracotta when `warn` is set. */
export function Bar({
  pct,
  color,
  className = "",
}: {
  pct: number;
  color?: string;
  className?: string;
}) {
  return (
    <div className={`bar ${className}`}>
      <i
        style={{
          width: `${Math.max(0, Math.min(100, pct))}%`,
          background: color ?? "var(--color-forest)",
        }}
      />
    </div>
  );
}

/** Rounded square with an icon (slug from the API or a fallback). */
export function IconTile({
  slug,
  fallback = "circle",
  bg = "rgba(199,214,189,.5)",
  fg = "var(--color-forest)",
  size = "md",
}: {
  slug?: string | null;
  fallback?: string;
  bg?: string;
  fg?: string;
  size?: "sm" | "md" | "lg";
}) {
  const box = { sm: "h-9 w-9", md: "h-10 w-10", lg: "h-11 w-11" }[size];
  return (
    <span
      className={`grid flex-none place-items-center rounded-2xl ${box}`}
      style={{ background: bg, color: fg }}
    >
      <IconRenderer name={slug || fallback} size={20} />
    </span>
  );
}

/** The dashed "+ Tambah ..." button at the top of a list (prototype's addBar). */
export function AddBar({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children?: ReactNode;
}) {
  return (
    <div className="mb-3 flex gap-2">
      <button
        type="button"
        onClick={onClick}
        className="tap flex flex-1 items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-sage bg-surf/60 py-3 text-sm font-bold text-forest"
      >
        <PlusIcon className="h-4 w-4" weight="bold" />
        {t(label)}
      </button>
      {children}
    </div>
  );
}

/** Round checkbox used by to-dos, buy list and ingredients. */
export function Check({ on }: { on: boolean }) {
  return (
    <span
      className="ck grid h-6 w-6 flex-none place-items-center rounded-full border-2 border-sage"
      data-on={on || undefined}
    >
      {on && <CheckIcon className="h-3.5 w-3.5" weight="bold" />}
    </span>
  );
}

export function Stars({
  value,
  onChange,
  size = "sm",
}: {
  value: number | null | undefined;
  onChange?: (v: number) => void;
  size?: "sm" | "lg";
}) {
  const cls = size === "lg" ? "h-8 w-8" : "h-3.5 w-3.5";
  return (
    <span className="inline-flex gap-0.5 text-gold">
      {[1, 2, 3, 4, 5].map((n) =>
        onChange ? (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            className="tap p-0.5"
            aria-label={t("{n} stars", { n })}
          >
            <StarIcon
              className={cls}
              weight={n <= (value ?? 0) ? "fill" : "regular"}
            />
          </button>
        ) : (
          <StarIcon
            key={n}
            className={cls}
            weight={n <= (value ?? 0) ? "fill" : "regular"}
          />
        ),
      )}
    </span>
  );
}

/** Two-option or few-option segmented filter (All / Income / Expense ...). */
export function Segments<T extends string>({
  value,
  options,
  onChange,
  className = "",
}: {
  value: T;
  options: [T, string][];
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div className={`hs mb-3 flex gap-2 ${className}`}>
      {options.map(([v, label]) => (
        <button
          key={v}
          type="button"
          onClick={() => onChange(v)}
          className={`tap flex-none rounded-full border px-4 py-2 text-sm font-bold ${v === value ? "border-forest bg-forest text-white" : "border-line bg-surf text-slate"}`}
        >
          {t(label)}
        </button>
      ))}
    </div>
  );
}

export function Loading({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="hv-card h-20 animate-pulse bg-surf/70" />
      ))}
    </div>
  );
}

export function ErrorCard({ onRetry }: { onRetry?: () => void }) {
  return (
    <div className="hv-card mt-2 flex flex-col items-center p-6 text-center">
      <WarningCircleIcon className="h-8 w-8 text-terra" />
      <p className="mt-2 font-bold">{t("Couldn't load data.")}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="tap mt-3 rounded-full bg-forest px-5 py-2.5 text-sm font-bold text-white"
        >
          {t("Try again")}
        </button>
      )}
    </div>
  );
}

/** Renders loading / error / empty states around a query's data. */
export function QueryView<T>({
  query,
  empty,
  isEmpty,
  children,
  rows,
}: {
  query: {
    data: T | undefined;
    isLoading: boolean;
    isError: boolean;
    refetch: () => unknown;
  };
  empty?: ReactNode;
  isEmpty?: (d: T) => boolean;
  rows?: number;
  children: (data: T) => ReactNode;
}) {
  if (query.isLoading) return <Loading rows={rows} />;
  if (query.isError || query.data === undefined)
    return <ErrorCard onRetry={() => query.refetch()} />;
  const blank =
    isEmpty?.(query.data) ??
    (Array.isArray(query.data) && query.data.length === 0);
  if (blank && empty) return <Empty>{empty}</Empty>;
  return <>{children(query.data)}</>;
}

/** Primary / secondary pill buttons. */
export const btn = {
  primary:
    "tap inline-flex items-center justify-center gap-1.5 rounded-full bg-forest px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60",
  soft: "tap inline-flex items-center justify-center gap-1.5 rounded-full bg-sage/60 px-4 py-2.5 text-sm font-bold text-forest disabled:opacity-60",
  ghost:
    "tap inline-flex items-center justify-center gap-1.5 rounded-full border border-line bg-surf px-4 py-2.5 text-sm font-bold text-slate disabled:opacity-60",
  danger:
    "tap inline-flex items-center justify-center gap-1.5 rounded-full bg-blush px-4 py-2.5 text-sm font-bold text-terra disabled:opacity-60",
};

/** Status colours used across modules. */
export const tone = {
  ok: "bg-sage/60 text-forest",
  warn: "bg-butter text-gold-ink",
  bad: "bg-blush text-terra",
  muted: "bg-line text-slate",
  outline: "border border-line bg-ivory text-slate",
};
