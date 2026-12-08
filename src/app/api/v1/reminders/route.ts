import { withReadState } from "@/features/dashboard/server/reminder-reads";
import { buildReminders } from "@/features/dashboard/server/reminders";
import { todayParams } from "@/features/dashboard/validation";
import { defineRoute } from "@/server/route";

/**
 * The caller's bell for `today` (period, bills, expiring products, events, chores, ...), soonest first.
 * Each has `read` (false = counts on the badge); reminders the caller cleared are left out.
 */
export const GET = defineRoute({ name: "reminders", auth: "household", query: todayParams }, async ({ household, query }) =>
  withReadState(household, await buildReminders(household, query.today, query.tz)),
);
