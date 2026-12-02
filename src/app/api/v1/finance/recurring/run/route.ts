import { postRecurring } from "@/features/finance/server/recurring";
import { recurringRun } from "@/features/finance/validation";
import { defineRoute } from "@/server/route";

/**
 * Posts recurring transactions that are due by the client's `today`. The app calls it when Finance or
 * Home opens, so a post lands on its day in the user's own time zone; the daily job is the fallback.
 */
export const POST = defineRoute(
  { name: "finance.recurring.run", auth: "household", body: recurringRun },
  async ({ household, body }) => ({ posted: await postRecurring(household.householdId, body.today, body.tz) }),
);
