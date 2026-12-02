import { recentCompletions } from "@/features/life/server/chores";
import { choreHistoryQuery } from "@/features/life/validation";
import { defineRoute } from "@/server/route";

/** Recently done chores, newest first. */
export const GET = defineRoute({ name: "life.chores.history", auth: "household", query: choreHistoryQuery }, ({ household, query }) =>
  recentCompletions(household.householdId, query.limit),
);
