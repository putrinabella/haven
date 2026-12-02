import { and, desc, eq, gte, lte } from "drizzle-orm";
import { db } from "@/db";
import { cycleIntimacyLogs as i } from "@/features/cycle/schema";
import { cycleAccess, requireFull } from "@/features/cycle/server/access";
import { intimacyCreate, range } from "@/features/cycle/validation";
import { created, defineRoute } from "@/server/route";
import { forHousehold } from "@/server/soft-delete";

const cols = { id: i.id, occurredOn: i.occurredOn, protection: i.protection, note: i.note, createdBy: i.createdBy, createdAt: i.createdAt };

/** The couple's private log. Needs full access; never in the activity feed. */
export const GET = defineRoute({ name: "cycle.intimacy.list", auth: "household", query: range }, async ({ household, query }) => {
  const a = await cycleAccess(household);
  requireFull(a);
  return db
    .select(cols)
    .from(i)
    .where(and(forHousehold(i, household.householdId), eq(i.profileId, a.profile.id), gte(i.occurredOn, query.from), lte(i.occurredOn, query.to)))
    .orderBy(desc(i.occurredOn), desc(i.createdAt));
});

export const POST = defineRoute({ name: "cycle.intimacy.create", auth: "household", body: intimacyCreate }, async ({ household, body }) => {
  const a = await cycleAccess(household);
  requireFull(a);
  const [row] = await db
    .insert(i)
    .values({ ...body, householdId: household.householdId, createdBy: household.userId, profileId: a.profile.id })
    .returning(cols);
  return created(row);
});
