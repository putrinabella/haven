import { beautySpend } from "@/features/beauty/server/resources";
import { spendQuery } from "@/features/beauty/validation";
import { defineRoute } from "@/server/route";

/** Monthly beauty spending and cost per month of use. */
export const GET = defineRoute(
  { name: "beauty.spend", auth: "household", query: spendQuery },
  async ({ household, query }) => beautySpend(household, query.today),
);
