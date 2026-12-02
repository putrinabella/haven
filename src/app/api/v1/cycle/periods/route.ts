import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { cycleStats } from "@/features/cycle/cycle-core";
import { cyclePeriods } from "@/features/cycle/schema";
import { cycleAccess, loadPeriods, requireFull, requireSubject, settingsOf } from "@/features/cycle/server/access";
import { periodCreate } from "@/features/cycle/validation";
import { isUniqueViolation } from "@/server/db-errors";
import { ConflictError } from "@/server/errors";
import { created, defineRoute } from "@/server/route";
import { forHousehold } from "@/server/soft-delete";

/** Logged periods, newest first, with the stats derived from them. */
export const GET = defineRoute({ name: "cycle.periods.list", auth: "household" }, async ({ household }) => {
  const a = await cycleAccess(household);
  requireFull(a);
  const periods = await loadPeriods(household.householdId, a.profile.id);
  return { stats: cycleStats(periods, settingsOf(a.profile)), periods: [...periods].reverse() };
});

/** "Period started" (tracked member only). One period per start date. */
export const POST = defineRoute({ name: "cycle.periods.create", auth: "household", body: periodCreate }, async ({ household, body }) => {
  const a = await cycleAccess(household);
  requireSubject(a);
  const id = crypto.randomUUID();
  try {
    await db.insert(cyclePeriods).values({ ...body, id, profileId: a.profile.id, householdId: household.householdId, createdBy: household.userId });
  } catch (e) {
    if (isUniqueViolation(e)) throw new ConflictError("A period starting that day is already logged");
    throw e;
  }
  const [row] = await db
    .select({ id: cyclePeriods.id, startedOn: cyclePeriods.startedOn, endedOn: cyclePeriods.endedOn, note: cyclePeriods.note })
    .from(cyclePeriods)
    .where(and(forHousehold(cyclePeriods, household.householdId), eq(cyclePeriods.id, id)));
  return created(row);
});
