import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { nextTurn } from "@/features/life/chores-core";
import { lifeChoreCompletions as cc, lifeChores as ch } from "@/features/life/schema";
import { getChore, withSchedule } from "@/features/life/server/chores";
import { choreDoneBody } from "@/features/life/validation";
import { recordActivity } from "@/server/activity";
import { listMemberIds } from "@/server/households";
import { created, defineRoute } from "@/server/route";
import { forHousehold } from "@/server/soft-delete";
import { idParam } from "@/server/validation";

/**
 * The signed-in member did this chore on `doneOn`. Logs it and, for a chore you take turns on, passes the
 * turn to the next member. Both writes are one batch (one transaction on neon-http).
 */
export const POST = defineRoute(
  { name: "life.chores.done", auth: "household", params: idParam, body: choreDoneBody },
  async ({ household, params, body }) => {
    const chore = await getChore(household.householdId, params.id);
    const turn = chore.takeTurns ? nextTurn(await listMemberIds(household.householdId), household.userId) : null;
    await db.batch([
      db.insert(cc).values({
        householdId: household.householdId, createdBy: household.userId, choreId: chore.id,
        doneBy: household.userId, doneOn: body.doneOn, points: 1, // legacy column: chores are no longer weighted
      }),
      db.update(ch).set({ turnUserId: turn }).where(and(forHousehold(ch, household.householdId), eq(ch.id, chore.id))),
    ]);
    await recordActivity(household, { kind: "life.chores.done", title: `${chore.name} done`, iconSlug: "check", entityType: "life.chores", entityId: chore.id });
    return created(withSchedule(await getChore(household.householdId, chore.id), body.doneOn));
  },
);
