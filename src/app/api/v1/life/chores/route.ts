import { chores, listChoreRows, withSchedule } from "@/features/life/server/chores";
import { choreListQuery } from "@/features/life/validation";
import { defineRoute } from "@/server/route";

/** Chores with their schedule for the client's `today`: due ones first, then by next due date. */
export const GET = defineRoute({ name: "life.chores.list", auth: "household", query: choreListQuery }, async ({ household, query }) => {
  const rows = (await listChoreRows(household.householdId)).map((r) => withSchedule(r, query.today));
  return rows.sort((a, b) => Number(b.isDue) - Number(a.isDue) || a.nextDueOn.localeCompare(b.nextDueOn) || a.name.localeCompare(b.name));
});

export const { POST } = chores.collection;
