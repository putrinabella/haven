import "server-only";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { defineCrud } from "@/server/crud";
import { NotFoundError } from "@/server/errors";
import { forHousehold } from "@/server/soft-delete";
import { choreSchedule } from "../chores-core";
import { lifeChoreCompletions as cc, lifeChores as ch } from "../schema";
import { choreCreate, choreUpdate } from "../validation";
import { assertMember } from "@/server/households";
import { subquery } from "@/server/sql-core";

const lastDone = subquery(sql<string | null>`(select max(${cc.doneOn})::text from ${cc} where ${cc.choreId} = ${ch.id} and ${cc.deletedAt} is null)`);
const lastDoneBy = subquery(sql<string | null>`(select ${cc.doneBy} from ${cc} where ${cc.choreId} = ${ch.id} and ${cc.deletedAt} is null
  order by ${cc.doneOn} desc, ${cc.createdAt} desc limit 1)`);

export const choreColumns = () => ({
  id: ch.id, name: ch.name, everyDays: ch.everyDays, takeTurns: ch.takeTurns, turnUserId: ch.turnUserId, iconSlug: ch.iconSlug,
  lastDoneOn: lastDone, lastDoneBy, createdAt: ch.createdAt,
});

type ChoreRow = Awaited<ReturnType<typeof listChoreRows>>[number];

export const listChoreRows = (householdId: string) =>
  db.select(choreColumns()).from(ch).where(forHousehold(ch, householdId)).orderBy(asc(ch.name)).limit(500);

/** Adds isDue / nextDueOn / daysUntilDue for the client's `today`. */
export const withSchedule = (row: ChoreRow, today: string) => ({ ...row, ...choreSchedule(row.everyDays, row.lastDoneOn, today) });

export async function getChore(householdId: string, id: string) {
  const [row] = await db.select(choreColumns()).from(ch).where(and(forHousehold(ch, householdId), eq(ch.id, id))).limit(1);
  if (!row) throw new NotFoundError("Chore not found");
  return row;
}

/** Create, get, update and delete go through the factory; the list is hand written (it needs `today`). */
export const chores = defineCrud({
  name: "life.chores",
  label: "Chore",
  table: ch,
  trash: { title: () => ch.name },
  columns: choreColumns,
  create: choreCreate,
  update: choreUpdate,
  orderBy: () => [asc(ch.name)],
  check: async ({ householdId }, input) => {
    await assertMember(householdId, input.turnUserId, "turnUserId");
    // "Either of us": nobody's turn.
    if (input.takeTurns === false) return { turnUserId: null };
  },
});

export const completionColumns = {
  id: cc.id, choreId: cc.choreId, choreName: ch.name, doneBy: cc.doneBy, doneByName: profiles.displayName,
  doneOn: cc.doneOn, thankedAt: cc.thankedAt, thankedBy: cc.thankedBy, createdAt: cc.createdAt,
};

export const recentCompletions = (householdId: string, limit: number) =>
  db
    .select(completionColumns)
    .from(cc)
    .innerJoin(ch, eq(ch.id, cc.choreId))
    .leftJoin(profiles, eq(profiles.id, cc.doneBy))
    .where(forHousehold(cc, householdId))
    .orderBy(desc(cc.doneOn), desc(cc.createdAt))
    .limit(limit);
