import { buildReminders } from "@/features/dashboard/server/reminders";
import { todayParams } from "@/features/dashboard/validation";
import { defineRoute } from "@/server/route";

/** The caller's reminders for `today` (period, bills, expiring products, events, chores, ...), soonest first. */
export const GET = defineRoute({ name: "reminders", auth: "household", query: todayParams }, ({ household, query }) =>
  buildReminders(household, query.today, query.tz),
);
