import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { lifeChoreCompletions as cc } from "@/features/life/schema";
import { NotFoundError } from "@/server/errors";
import { defineRoute, noContent } from "@/server/route";
import { forHousehold, softDeleteValues } from "@/server/soft-delete";
import { idParam } from "@/server/validation";

/** Undo a "done" (tapped by mistake). The turn is not rotated back: set it on the chore if needed. */
export const DELETE = defineRoute({ name: "life.chores.completions.delete", auth: "household", params: idParam }, async ({ household, params }) => {
  const rows = await db
    .update(cc)
    .set(softDeleteValues(household))
    .where(and(forHousehold(cc, household.householdId), eq(cc.id, params.id)))
    .returning({ id: cc.id });
  if (!rows.length) throw new NotFoundError("Chore entry not found");
  return noContent();
});
