import { dateLocale, t } from "@/shared/i18n";
// Display helpers shared by every screen. Money is always "Rp 1.250.000"; dates follow the language.

/** "Rp 1.250.000". Accepts the API's money strings ("1250000.00"). */
export function formatMoney(
  amount: string | number | null | undefined,
  currency = "IDR",
): string {
  const n = typeof amount === "string" ? Number(amount) : (amount ?? 0);
  try {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency,
      maximumFractionDigits: currency === "IDR" ? 0 : 2,
    })
      .format(Number.isFinite(n) ? n : 0)
      .replace(/ /g, " ");
  } catch {
    return `${currency} ${n}`;
  }
}

const dayDate = (day: string) => new Date(`${day}T00:00:00`);

/** "12 Des" (or "12 Des 2027" outside the current year). */
export function formatDay(day: string, withYear?: boolean): string {
  const d = dayDate(day);
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString(dateLocale(), {
    day: "numeric",
    month: "short",
    ...(withYear || !sameYear ? { year: "numeric" } : {}),
  });
}

/** "Today", "Tomorrow", "in 3 days", "Yesterday", "2 days ago". */
export function relativeDays(daysUntil: number | null | undefined): string {
  if (daysUntil === null || daysUntil === undefined) return "";
  if (daysUntil === 0) return t("Today");
  if (daysUntil === 1) return t("Tomorrow");
  if (daysUntil === -1) return t("Yesterday");
  return daysUntil > 0
    ? t("in {n} days", { n: daysUntil })
    : t("{n} days ago", { n: -daysUntil });
}

/** "Just now", "5 min ago", "3 h ago", "12 Dec". */
export function timeAgo(iso: string): string {
  const diff = (Date.now() - new Date(iso).getTime()) / 60_000;
  if (diff < 1) return t("Just now");
  if (diff < 60) return t("{n} min ago", { n: Math.floor(diff) });
  if (diff < 60 * 24) return t("{n} h ago", { n: Math.floor(diff / 60) });
  return new Date(iso).toLocaleDateString(dateLocale(), {
    day: "numeric",
    month: "short",
  });
}

export const monthName = (day: string) =>
  dayDate(day).toLocaleDateString(dateLocale(), { month: "long" });

export const percent = (part: string | number, whole: string | number) => {
  const w = Number(whole);
  return w > 0
    ? Math.min(100, Math.max(0, Math.round((Number(part) / w) * 100)))
    : 0;
};
