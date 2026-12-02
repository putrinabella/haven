/* Which months a recurring transaction should be posted for (pure, no I/O). */
import { addMonthsToMonth, dayInMonth, monthOf } from "../../server/date-core.ts";

export interface RecurringRule {
  dayOfMonth: number;
  startsOn: string;
  endsOn: string | null;
}

/** At most this many past months are caught up at once (e.g. after the app was not opened for a while). */
export const CATCH_UP_MONTHS = 3;

/**
 * Months (YYYY-MM) whose due date has arrived by `today`, newest last, within the rule's start and end
 * and at most CATCH_UP_MONTHS back. Posting is idempotent per month, so returning a month that was
 * already posted is harmless. Day 31 falls on the last day of shorter months.
 */
export function monthsDue(rule: RecurringRule, today: string): { month: string; dueOn: string }[] {
  const out: { month: string; dueOn: string }[] = [];
  for (let i = CATCH_UP_MONTHS - 1; i >= 0; i--) {
    const month = addMonthsToMonth(monthOf(today), -i);
    const dueOn = dayInMonth(month, rule.dayOfMonth);
    if (dueOn > today || dueOn < rule.startsOn) continue;
    if (rule.endsOn && dueOn > rule.endsOn) continue;
    out.push({ month, dueOn });
  }
  return out;
}
