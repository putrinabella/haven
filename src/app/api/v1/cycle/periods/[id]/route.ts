import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { cyclePeriods as cp } from "@/features/cycle/schema";
import { cycleAccess, requireSubject } from "@/features/cycle/server/access";
import { periodUpdate } from "@/features/cycle/validation";
import { isUniqueViolation } from "@/server/db-errors";
import { ConflictError, NotFoundError, ValidationError } from "@/server/errors";
import { defineRoute, noContent } from "@/server/route";
import { forHousehold, softDeleteValues } from "@/server/soft-delete";
import { idParam } from "@/server/validation";

const cols = { id: cp.id, startedOn: cp.startedOn, endedOn: cp.endedOn, note: cp.note };

async function find(householdId: string, profileId: string, id: string) {
  const [row] = await db.select(cols).from(cp).where(and(forHousehold(cp, householdId), eq(cp.profileId, profileId), eq(cp.id, id))).limit(1);
  if (!row) throw new NotFoundError("Period not found");
  return row;
}

/** Edit a period ("period ended" = set endedOn). Tracked member only. */
export const PATCH = defineRoute({ name: "cycle.periods.update", auth: "household", params: idParam, body: periodUpdate }, async ({ household, params, body }) => {
  const a = await cycleAccess(household);
  requireSubject(a);
  const current = await find(household.householdId, a.profile.id, params.id);
  const merged = { ...current, ...body };
  if (merged.endedOn && merged.endedOn < merged.startedOn) throw new ValidationError("Invalid period", { endedOn: ["Ends before it starts"] });
  try {
    await db.update(cp).set(body).where(and(forHousehold(cp, household.householdId), eq(cp.id, params.id)));
  } catch (e) {
    if (isUniqueViolation(e)) throw new ConflictError("A period starting that day is already logged");
    throw e;
  }
  return find(household.householdId, a.profile.id, params.id);
});

export const DELETE = defineRoute({ name: "cycle.periods.delete", auth: "household", params: idParam }, async ({ household, params }) => {
  const a = await cycleAccess(household);
  requireSubject(a);
  await find(household.householdId, a.profile.id, params.id);
  await db.update(cp).set(softDeleteValues(household)).where(and(forHousehold(cp, household.householdId), eq(cp.id, params.id)));
  return noContent();
});
