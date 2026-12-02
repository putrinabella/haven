import { financeOverview } from "@/features/finance/server/overview";
import { overviewQuery } from "@/features/finance/validation";
import { monthOf } from "@/server/date-core";
import { defineRoute } from "@/server/route";

/**
 * "Our money" for a month (default: the month of `today`): expected vs received income, household
 * spending (shared accounts + each member's contribution from a private account) against the shared
 * pocket budgets, and the caller's own personal spending.
 */
export const GET = defineRoute({ name: "finance.overview", auth: "household", query: overviewQuery }, ({ household, query }) =>
  financeOverview(household, query.month ?? monthOf(query.today), query.tz, query.today),
);
