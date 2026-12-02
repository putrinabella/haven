import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { cycleDayLogs as l } from "@/features/cycle/schema";
import { cycleAccess, requireSubject } from "@/features/cycle/server/access";
import { dayLogPut, dayParam } from "@/features/cycle/validation";
import { isUniqueViolation } from "@/server/db-errors";
import { defineRoute, noContent } from "@/server/route";
import { forHousehold, softDeleteValues } from "@/server/soft-delete";

const cols = { loggedOn: l.loggedOn, flow: l.flow, mood: l.mood, symptoms: l.symptoms, note: l.note, updatedAt: l.updatedAt };
const where = (hid: string, pid: string, date: string) => and(forHousehold(l, hid), eq(l.profileId, pid), eq(l.loggedOn, date));

/** Saves the day's log (fields not sent are kept). Tracked member only; never shown in the activity feed. */
export const PUT = defineRoute({ name: "cycle.logs.put", auth: "household", params: dayParam, body: dayLogPut }, async ({ household, params, body }) => {
  const a = await cycleAccess(household);
  requireSubject(a);
  const hid = household.householdId;
  const save = async () => {
    const [existing] = await db.select({ id: l.id }).from(l).where(where(hid, a.profile.id, params.date)).limit(1);
    if (existing) {
      if (Object.keys(body).length) await db.update(l).set(body).where(eq(l.id, existing.id));
    } else {
      await db.insert(l).values({ ...body, householdId: hid, createdBy: household.userId, profileId: a.profile.id, loggedOn: params.date });
    }
  };
  try {
    await save();
  } catch (e) {
    if (!isUniqueViolation(e)) throw e;
    await save(); // another tab created the row first: update it instead
  }
  const [row] = await db.select(cols).from(l).where(where(hid, a.profile.id, params.date));
  return row;
});

export const DELETE = defineRoute({ name: "cycle.logs.delete", auth: "household", params: dayParam }, async ({ household, params }) => {
  const a = await cycleAccess(household);
  requireSubject(a);
  await db.update(l).set(softDeleteValues(household)).where(where(household.householdId, a.profile.id, params.date));
  return noContent();
});
