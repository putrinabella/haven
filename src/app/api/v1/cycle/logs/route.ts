import { and, asc, eq, gte, lte } from "drizzle-orm";
import { db } from "@/db";
import { cycleDayLogs as l } from "@/features/cycle/schema";
import { cycleAccess, requireFull } from "@/features/cycle/server/access";
import { range } from "@/features/cycle/validation";
import { defineRoute } from "@/server/route";
import { forHousehold } from "@/server/soft-delete";

/** Daily logs (flow, mood, symptoms) in [from, to]. */
export const GET = defineRoute({ name: "cycle.logs.list", auth: "household", query: range }, async ({ household, query }) => {
  const a = await cycleAccess(household);
  requireFull(a);
  return db
    .select({ loggedOn: l.loggedOn, flow: l.flow, mood: l.mood, symptoms: l.symptoms, note: l.note, updatedAt: l.updatedAt })
    .from(l)
    .where(and(forHousehold(l, household.householdId), eq(l.profileId, a.profile.id), gte(l.loggedOn, query.from), lte(l.loggedOn, query.to)))
    .orderBy(asc(l.loggedOn));
});
