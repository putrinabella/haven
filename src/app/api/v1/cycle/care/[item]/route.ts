import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { cycleCareChecks as c } from "@/features/cycle/schema";
import { cycleAccess } from "@/features/cycle/server/access";
import { careParam, carePut } from "@/features/cycle/validation";
import { defineRoute } from "@/server/route";

/** Ticks or unticks one partner-checklist item for a cycle (`cycleKey` from GET /cycle/today). Any member. */
export const PUT = defineRoute({ name: "cycle.care.put", auth: "household", params: careParam, body: carePut }, async ({ household, params, body }) => {
  const a = await cycleAccess(household);
  const hid = household.householdId;
  if (body.checked) {
    await db
      .insert(c)
      .values({ householdId: hid, profileId: a.profile.id, cycleKey: body.cycleKey, item: params.item, checkedBy: household.userId })
      .onConflictDoNothing();
  } else {
    await db.delete(c).where(and(eq(c.householdId, hid), eq(c.profileId, a.profile.id), eq(c.cycleKey, body.cycleKey), eq(c.item, params.item)));
  }
  return { item: params.item, cycleKey: body.cycleKey, checked: body.checked };
});
