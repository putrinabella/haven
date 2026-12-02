// Recurring monthly bills and income: due dates and status. Pure, unit-tested.
import { addMonthsToMonth, dayInMonth, diffDays, monthOf } from "../../server/date-core.ts";

export type DueStatus = "paid" | "overdue" | "due_today" | "due_soon" | "upcoming";

export interface Recurring {
  /** 1-31; clamped to the month's last day. */
  dayOfMonth: number;
  /** No occurrence is due before this date (the bill was added mid-month, or starts later). */
  startsOn: string;
  /** Optional last date (a loan that ends). */
  endsOn?: string | null;
}

/** The due date in `month` ("YYYY-MM"), or null when the item is not active then. */
export function occurrenceIn(item: Recurring, month: string): string | null {
  const due = dayInMonth(month, item.dayOfMonth);
  if (due < item.startsOn) return null;
  if (item.endsOn && due > item.endsOn) return null;
  return due;
}

/** "Due soon" window, in days. */
export const DUE_SOON_DAYS = 7;

export function dueStatus(dueOn: string, today: string, paid: boolean): { status: DueStatus; daysUntil: number } {
  const daysUntil = diffDays(today, dueOn);
  if (paid) return { status: "paid", daysUntil };
  if (daysUntil < 0) return { status: "overdue", daysUntil };
  if (daysUntil === 0) return { status: "due_today", daysUntil };
  if (daysUntil <= DUE_SOON_DAYS) return { status: "due_soon", daysUntil };
  return { status: "upcoming", daysUntil };
}

/**
 * The oldest unpaid occurrence from two months back to next month: what "mark as paid" settles by default,
 * and what an overdue bill shows. Null when everything in that window is paid (or not active).
 */
export function nextUnpaid(item: Recurring, paidPeriods: ReadonlySet<string>, today: string): { period: string; dueOn: string } | null {
  const now = monthOf(today);
  for (let k = -2; k <= 1; k++) {
    const period = addMonthsToMonth(now, k);
    const dueOn = occurrenceIn(item, period);
    if (dueOn && !paidPeriods.has(period)) return { period, dueOn };
  }
  return null;
}
