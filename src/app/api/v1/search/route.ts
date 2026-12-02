import { search } from "@/features/dashboard/server/search";
import { searchQuery } from "@/features/dashboard/validation";
import { defineRoute } from "@/server/route";

/** Search everything (`q`, at least 2 characters). Hits are grouped by `type`, at most `limit` per type. */
export const GET = defineRoute({ name: "search", auth: "household", query: searchQuery }, async ({ household, query }) => {
  const hits = await search(household, query.q, query.limit);
  return { q: query.q, count: hits.length, hits };
});
