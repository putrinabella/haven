"use client";
import { t, tx } from "@/shared/i18n";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  CheckIcon,
  PlusIcon,
  SlidersHorizontalIcon,
  StarIcon,
} from "@phosphor-icons/react";
import { inputClass } from "@/shared/components/FormInput";
import { isOfflineError, OFFLINE_MESSAGE } from "@/shared/service/apiFetch";
import ActionButton from "@/shared/components/ActionButton";
import IconRenderer from "@/shared/components/IconRenderer";
import { IndicatorEmpty } from "@/shared/components/IndicatorEmptyData";
import { IndicatorError } from "@/shared/components/IndicatorError";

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

/**
 * Empty list message. A sentence pair like "No bills yet. Electricity, Wi-Fi…" becomes a bold title
 * and a softer hint below it.
 */
export function Empty({ children }: { children: ReactNode }) {
  const text = tx(children);
  if (typeof text !== "string")
    return <IndicatorEmpty compact title={null} description={text} />;
  const cut = text.search(/[.!?]\s/);
  return cut < 0 ? (
    <IndicatorEmpty compact title={text} />
  ) : (
    <IndicatorEmpty
      compact
      title={text.slice(0, cut + 1)}
      description={text.slice(cut + 2)}
    />
  );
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
      className={`inline-flex flex-none items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${className}`}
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
  bg = "color-mix(in srgb, var(--color-sage) 50%, transparent)",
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
  href,
  children,
}: {
  label: string;
  /** Opens a form here, or `href` goes to a page instead. */
  onClick?: () => void;
  href?: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-3 flex gap-2">
      <ActionButton
        variant="dashed"
        size="lg"
        icon={PlusIcon}
        onClick={onClick}
        to={href}
        className="flex-1"
      >
        {t(label)}
      </ActionButton>
      {children}
    </div>
  );
}

/**
 * Type and tap + (or the keyboard's return key) to add: the fast path for lists (to-do, buy list). The sliders button opens the
 * full form, carrying over what was typed, for extras like a due date or price.
 */
export function QuickAdd({
  label,
  placeholder,
  onAdd,
  onDetails,
}: {
  /** Accessible name of the input, e.g. "Add a task". */
  label: string;
  placeholder: string;
  /** Saves the typed text; reject to keep the text so nothing is lost. */
  onAdd: (text: string) => Promise<unknown>;
  onDetails: (text: string) => void;
}) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const value = text.trim();
    if (!value || busy) return;
    setBusy(true);
    setFailed(null);
    try {
      await onAdd(value);
      setText("");
    } catch (err) {
      setFailed(
        isOfflineError(err)
          ? t(OFFLINE_MESSAGE)
          : t("Couldn't save. Try again."),
      );
    } finally {
      setBusy(false);
      // Stay in the box so several items can be added in a row.
      input.current?.focus();
    }
  };

  return (
    <form onSubmit={submit} className="mb-3">
      <div className="flex gap-2">
        <input
          ref={input}
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-label={t(label)}
          placeholder={t(placeholder)}
          // Return adds and keeps the keyboard up for the next item.
          enterKeyHint="enter"
          maxLength={200}
          className={`${inputClass} min-w-0 flex-1 py-3 text-base`}
        />
        <ActionButton
          type="submit"
          icon={PlusIcon}
          size="lg"
          loading={busy}
          disabled={!text.trim()}
          aria-label={t(label)}
        />
        <ActionButton
          variant="ghost"
          size="lg"
          icon={SlidersHorizontalIcon}
          onClick={() => onDetails(text.trim())}
          aria-label={t("Add with details")}
        />
      </div>
      {failed && (
        <p role="alert" className="mt-1.5 text-sm font-semibold text-terra">
          {failed}
        </p>
      )}
    </form>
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
    /** "paused": waiting for the network (offline). */
    fetchStatus?: string;
  };
  empty?: ReactNode;
  isEmpty?: (d: T) => boolean;
  rows?: number;
  children: (data: T) => ReactNode;
}) {
  if (query.isLoading) return <Loading rows={rows} />;
  // Offline and never loaded on this device: not an error, it loads once the connection is back.
  if (query.data === undefined && query.fetchStatus === "paused")
    return (
      <Empty>
        {t("Not saved on this phone yet. It loads once you're back online.")}
      </Empty>
    );
  if (query.isError || query.data === undefined)
    return <IndicatorError onRetry={() => void query.refetch()} />;
  const blank =
    isEmpty?.(query.data) ??
    (Array.isArray(query.data) && query.data.length === 0);
  if (blank && empty) return <Empty>{empty}</Empty>;
  return <>{children(query.data)}</>;
}

/** Status colours used across modules. */
export const tone = {
  ok: "bg-sage/60 text-forest",
  warn: "bg-butter text-gold-ink",
  bad: "bg-blush text-terra",
  muted: "bg-line text-slate",
  outline: "border border-line bg-ivory text-slate",
};
