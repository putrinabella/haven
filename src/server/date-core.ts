// Pure calendar-date math on "YYYY-MM-DD" strings (no framework imports, no time zones).
// Every "what day is it" decision is made by the client and sent as a date string; these helpers only
// count days, so they never shift a date across midnight the way Date + local time can.

const DAY_MS = 86_400_000;
const DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_RE = /^(\d{4})-(\d{2})$/;

/** Days since 1970-01-01 for a calendar date. Throws on a malformed or impossible date. */
export function toDayNumber(day: string): number {
  const m = DAY_RE.exec(day);
  if (!m) throw new Error(`Invalid date: ${day}`);
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = Date.UTC(y, mo - 1, d);
  const back = new Date(t);
  if (back.getUTCFullYear() !== y || back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d) {
    throw new Error(`Invalid date: ${day}`);
  }
  return Math.round(t / DAY_MS);
}

export function fromDayNumber(n: number): string {
  return new Date(n * DAY_MS).toISOString().slice(0, 10);
}

export const addDays = (day: string, n: number): string => fromDayNumber(toDayNumber(day) + n);

/** b - a in whole days (positive when b is later). */
export const diffDays = (a: string, b: string): number => toDayNumber(b) - toDayNumber(a);

export const isValidDay = (day: string): boolean => {
  try {
    toDayNumber(day);
    return true;
  } catch {
    return false;
  }
};

export const daysInMonth = (year: number, month1: number): number => new Date(Date.UTC(year, month1, 0)).getUTCDate();

/** "2026-12" for a date. */
export const monthOf = (day: string): string => day.slice(0, 7);

export function parseMonth(month: string): { year: number; month: number } {
  const m = MONTH_RE.exec(month);
  if (!m || Number(m[2]) < 1 || Number(m[2]) > 12) throw new Error(`Invalid month: ${month}`);
  return { year: Number(m[1]), month: Number(m[2]) };
}

export const formatMonth = (year: number, month1: number): string => {
  const d = new Date(Date.UTC(year, month1 - 1, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
};

/** Shifts a "YYYY-MM" by n months. */
export const addMonthsToMonth = (month: string, n: number): string => {
  const { year, month: m } = parseMonth(month);
  return formatMonth(year, m + n);
};

export const firstDayOfMonth = (month: string): string => `${month}-01`;

export const lastDayOfMonth = (month: string): string => {
  const { year, month: m } = parseMonth(month);
  return `${month}-${String(daysInMonth(year, m)).padStart(2, "0")}`;
};

/**
 * The date a monthly item falls on in a given month. A day past the month's end is clamped:
 * a bill due "every 31st" is due on Feb 28 (or 29).
 */
export function dayInMonth(month: string, dayOfMonth: number): string {
  const { year, month: m } = parseMonth(month);
  const d = Math.min(Math.max(1, Math.trunc(dayOfMonth)), daysInMonth(year, m));
  return `${month}-${String(d).padStart(2, "0")}`;
}

/** Adds calendar months to a date, clamping the day (Jan 31 + 1 month = Feb 28/29). */
export function addMonths(day: string, n: number): string {
  const target = addMonthsToMonth(monthOf(day), n);
  return dayInMonth(target, Number(day.slice(8, 10)));
}

/** Next yearly occurrence of a date on or after `today` (anniversaries, birthdays). Feb 29 falls back to Feb 28. */
export function nextAnnual(day: string, today: string): string {
  const md = day.slice(5);
  const year = Number(today.slice(0, 4));
  for (const y of [year, year + 1]) {
    const month = `${y}-${md.slice(0, 2)}`;
    const candidate = dayInMonth(month, Number(md.slice(3, 5)));
    if (candidate >= today) return candidate;
  }
  return dayInMonth(`${year + 2}-${md.slice(0, 2)}`, Number(md.slice(3, 5)));
}

/** Every date in [from, to] inclusive. */
export function eachDay(from: string, to: string): string[] {
  const a = toDayNumber(from);
  const b = toDayNumber(to);
  const out: string[] = [];
  for (let n = a; n <= b; n++) out.push(fromDayNumber(n));
  return out;
}

/**
 * The instant of `hour`:00 local time on `day` in an IANA time zone (noon by default: safely inside the day
 * even across DST changes). Used to store a calendar date chosen by the user into a timestamp column.
 */
export function zonedDayToInstant(day: string, timeZone: string, hour = 12): Date {
  const guess = toDayNumber(day) * DAY_MS + hour * 3_600_000;
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(new Date(guess));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return new Date(guess - (asUtc - guess));
}

/**
 * Occurrences of a yearly date (birthday, anniversary) within [from, to], never before the original date.
 * Feb 29 falls on Feb 28 in other years.
 */
export function annualIn(day: string, from: string, to: string): string[] {
  const out: string[] = [];
  const md = day.slice(5);
  for (let y = Number(from.slice(0, 4)); y <= Number(to.slice(0, 4)); y++) {
    const d = dayInMonth(`${y}-${md.slice(0, 2)}`, Number(md.slice(3, 5)));
    if (d >= from && d <= to && d >= day) out.push(d);
  }
  return out;
}
