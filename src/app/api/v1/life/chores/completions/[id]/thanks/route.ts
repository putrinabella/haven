import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { lifeChoreCompletions as cc, lifeChores as ch } from "@/features/life/schema";
import { recordActivity } from "@/server/activity";
import { ValidationError, NotFoundError } from "@/server/errors";
import { notifyUsers } from "@/server/push";
import { defineRoute } from "@/server/route";
import { forHousehold } from "@/server/soft-delete";
import { idParam } from "@/server/validation";

/**
 * Says thank you for a chore someone else did: marks it (once) and sends them a small notification.
 * Saying it again changes nothing and sends nothing.
 */
export const POST = defineRoute({ name: "life.chores.thanks", auth: "household", params: idParam }, async ({ household, params }) => {
  const [row] = await db
    .select({ id: cc.id, doneBy: cc.doneBy, thankedAt: cc.thankedAt, chore: ch.name })
    .from(cc)
    .innerJoin(ch, eq(ch.id, cc.choreId))
    .where(and(forHousehold(cc, household.householdId), eq(cc.id, params.id)))
    .limit(1);
  if (!row) throw new NotFoundError("Chore entry not found");
  if (row.doneBy === household.userId) throw new ValidationError("You can't thank yourself", { id: ["Done by you"] });
  if (row.thankedAt) return { id: row.id, thanked: true };

  const marked = await db
    .update(cc)
    .set({ thankedAt: new Date(), thankedBy: household.userId })
    .where(and(eq(cc.id, row.id), isNull(cc.thankedAt)))
    .returning({ id: cc.id });
  if (marked.length) {
    const [me] = await db.select({ name: profiles.displayName }).from(profiles).where(eq(profiles.id, household.userId)).limit(1);
    const who = me?.name?.trim() || "Your partner";
    await recordActivity(household, { kind: "life.chores.thanked", title: `Thank you for: ${row.chore}`, iconSlug: "heart", entityType: "life.chores" });
    await notifyUsers([row.doneBy], { title: `${who} says thank you`, body: `For: ${row.chore}`, url: "/life?tab=chores", tag: `thanks-${row.id}` });
  }
  return { id: row.id, thanked: true };
});
