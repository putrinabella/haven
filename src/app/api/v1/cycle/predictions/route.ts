import { cycleAccess, loadPeriods, predictDays } from "@/features/cycle/server/access";
import { predictionRange } from "@/features/cycle/validation";
import { defineRoute } from "@/server/route";

/** Day-by-day phase for a calendar range (max 120 days). Fertility fields only for full access. */
export const GET = defineRoute({ name: "cycle.predictions", auth: "household", query: predictionRange }, async ({ household, query }) => {
  const a = await cycleAccess(household);
  const periods = await loadPeriods(household.householdId, a.profile.id);
  return { from: query.from, to: query.to, days: predictDays(a, periods, query.from, query.to) };
});
