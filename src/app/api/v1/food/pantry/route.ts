import { and, asc, eq, ilike, sql } from "drizzle-orm";
import { db } from "@/db";
import { daysLeft } from "@/features/food/food-core";
import { foodPantryItems as pa } from "@/features/food/schema";
import { pantry, pantryColumns } from "@/features/food/server/resources";
import { pantryQuery } from "@/features/food/validation";
import { containsPattern } from "@/server/crud";
import { defineRoute } from "@/server/route";
import { forHousehold } from "@/server/soft-delete";

/**
 * The pantry, soonest to expire first, with daysLeft for the client's `today` and a status:
 * expired / use_soon (today to 3 days) / ok / no_date. `summary.useSoon` counts what to cook first.
 */
export const GET = defineRoute({ name: "food.pantry.list", auth: "household", query: pantryQuery }, async ({ household, query }) => {
  const rows = await db
    .select(pantryColumns())
    .from(pa)
    .where(
      and(
        forHousehold(pa, household.householdId),
        query.category ? eq(pa.category, query.category) : undefined,
        query.search ? ilike(pa.name, containsPattern(query.search)) : undefined,
      ),
    )
    .orderBy(sql`${pa.expiresOn} asc nulls last`, asc(pa.name))
    .limit(500);
  const items = rows.map((x) => {
    const d = daysLeft(x, query.today);
    const status = d === null ? "no_date" : d < 0 ? "expired" : d <= 3 ? "use_soon" : "ok";
    return { ...x, daysLeft: d, status };
  });
  return {
    items,
    summary: {
      total: items.length,
      useSoon: items.filter((x) => x.status === "use_soon").length,
      expired: items.filter((x) => x.status === "expired").length,
    },
  };
});

export const { POST } = pantry.collection;
