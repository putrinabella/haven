import { and, eq, gte, lte } from "drizzle-orm";
import { db } from "@/db";
import { choreWeek } from "@/features/life/chores-core";
import { lifeChoreCompletions as cc, lifeChores as ch } from "@/features/life/schema";
import { listMemberIds } from "@/server/households";
import { defineRoute } from "@/server/route";
import { forHousehold } from "@/server/soft-delete";
import { dayRange } from "@/server/validation";

/** What got done in [from, to]: how many chores, and which ones each member did. No points. */
export const GET = defineRoute({ name: "life.chores.week", auth: "household", query: dayRange(366) }, async ({ household, query }) => {
  const done = await db
    .select({ doneBy: cc.doneBy, choreName: ch.name })
    .from(cc)
    .innerJoin(ch, eq(ch.id, cc.choreId))
    .where(and(forHousehold(cc, household.householdId), gte(cc.doneOn, query.from), lte(cc.doneOn, query.to)));
  return { from: query.from, to: query.to, ...choreWeek(await listMemberIds(household.householdId), done) };
});
