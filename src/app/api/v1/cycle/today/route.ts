import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { CARE_ITEMS } from "@/features/cycle/cycle-core";
import { cycleCareChecks, cycleDayLogs } from "@/features/cycle/schema";
import { cycleAccess, forecastFor, profileDto, shapeForecast } from "@/features/cycle/server/access";
import { todayOnly } from "@/features/cycle/validation";
import { defineRoute } from "@/server/route";
import { forHousehold } from "@/server/soft-delete";

/**
 * The Cycle tab's header: today's phase, the next period, the partner-guide key and this cycle's care
 * checklist. `forecast` is null until a period is logged. Calendar estimates only, not contraception.
 */
export const GET = defineRoute({ name: "cycle.today", auth: "household", query: todayOnly }, async ({ household, query }) => {
  const a = await cycleAccess(household);
  const { forecast } = await forecastFor(a, household.householdId, query.today);
  const checks = forecast
    ? await db
        .select({ item: cycleCareChecks.item, checkedBy: cycleCareChecks.checkedBy, checkedAt: cycleCareChecks.checkedAt })
        .from(cycleCareChecks)
        .where(and(eq(cycleCareChecks.householdId, household.householdId), eq(cycleCareChecks.profileId, a.profile.id), eq(cycleCareChecks.cycleKey, forecast.careCycleKey)))
    : [];
  const [log] = a.full
    ? await db
        .select({ flow: cycleDayLogs.flow, mood: cycleDayLogs.mood, symptoms: cycleDayLogs.symptoms, note: cycleDayLogs.note })
        .from(cycleDayLogs)
        .where(and(forHousehold(cycleDayLogs, household.householdId), eq(cycleDayLogs.profileId, a.profile.id), eq(cycleDayLogs.loggedOn, query.today)))
        .limit(1)
    : [];
  return {
    profile: profileDto(a.profile, a.role),
    forecast: forecast ? shapeForecast(forecast, a.full) : null,
    care: forecast
      ? {
          cycleKey: forecast.careCycleKey,
          items: CARE_ITEMS.map((item) => {
            const c = checks.find((x) => x.item === item);
            return { item, checked: !!c, checkedBy: c?.checkedBy ?? null, checkedAt: c?.checkedAt ?? null };
          }),
        }
      : null,
    todayLog: a.full ? (log ?? null) : undefined,
    disclaimer: "Calendar estimate, not a medical device and not contraception.",
  };
});
