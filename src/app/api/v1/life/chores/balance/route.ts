import { and, gte, lte } from "drizzle-orm";
import { db } from "@/db";
import { choreBalance } from "@/features/life/chores-core";
import { lifeChoreCompletions as cc } from "@/features/life/schema";
import { listMemberIds } from "@/server/households";
import { defineRoute } from "@/server/route";
import { forHousehold } from "@/server/soft-delete";
import { dayRange } from "@/server/validation";

/**
 * Who carried how much in [from, to] (weighted points), and who should take the next turn to even it out.
 * The home screen uses the last 7 days.
 */
export const GET = defineRoute({ name: "life.chores.balance", auth: "household", query: dayRange(366) }, async ({ household, query }) => {
  const done = await db
    .select({ doneBy: cc.doneBy, points: cc.points })
    .from(cc)
    .where(and(forHousehold(cc, household.householdId), gte(cc.doneOn, query.from), lte(cc.doneOn, query.to)));
  return { from: query.from, to: query.to, ...choreBalance(await listMemberIds(household.householdId), done) };
});
