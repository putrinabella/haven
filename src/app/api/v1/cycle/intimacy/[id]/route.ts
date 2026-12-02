import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { cycleIntimacyLogs as i } from "@/features/cycle/schema";
import { cycleAccess, requireFull } from "@/features/cycle/server/access";
import { NotFoundError } from "@/server/errors";
import { defineRoute, noContent } from "@/server/route";
import { forHousehold, softDeleteValues } from "@/server/soft-delete";
import { idParam } from "@/server/validation";

export const DELETE = defineRoute({ name: "cycle.intimacy.delete", auth: "household", params: idParam }, async ({ household, params }) => {
  const a = await cycleAccess(household);
  requireFull(a);
  const where = and(forHousehold(i, household.householdId), eq(i.profileId, a.profile.id), eq(i.id, params.id));
  const [row] = await db.select({ id: i.id }).from(i).where(where).limit(1);
  if (!row) throw new NotFoundError("Entry not found");
  await db.update(i).set(softDeleteValues(household)).where(where);
  return noContent();
});
