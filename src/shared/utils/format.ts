// Display helpers shared by every screen (Indonesian formatting, like the prototype).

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
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    ...(withYear || !sameYear ? { year: "numeric" } : {}),
  });
}

/** "Hari ini", "Besok", "3 hari lagi", "Kemarin", "2 hari lalu". */
export function relativeDays(daysUntil: number | null | undefined): string {
  if (daysUntil === null || daysUntil === undefined) return "";
  if (daysUntil === 0) return "Hari ini";
  if (daysUntil === 1) return "Besok";
  if (daysUntil === -1) return "Kemarin";
  return daysUntil > 0 ? `${daysUntil} hari lagi` : `${-daysUntil} hari lalu`;
}

/** "Baru saja", "5 mnt lalu", "3 jam lalu", "12 Des". */
export function timeAgo(iso: string): string {
  const diff = (Date.now() - new Date(iso).getTime()) / 60_000;
  if (diff < 1) return "Baru saja";
  if (diff < 60) return `${Math.floor(diff)} mnt lalu`;
  if (diff < 60 * 24) return `${Math.floor(diff / 60)} jam lalu`;
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
  });
}

export const monthName = (day: string) =>
  dayDate(day).toLocaleDateString("id-ID", { month: "long" });

export const percent = (part: string | number, whole: string | number) => {
  const w = Number(whole);
  return w > 0
    ? Math.min(100, Math.max(0, Math.round((Number(part) / w) * 100)))
    : 0;
};
