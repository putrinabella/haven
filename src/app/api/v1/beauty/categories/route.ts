import { count, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  beautyProducts as p,
  beautyProductUnits as u,
} from "@/features/beauty/schema";
import { defineRoute } from "@/server/route";
import { forHousehold } from "@/server/soft-delete";

const ALL = [
  "cleanser",
  "toner",
  "serum",
  "moisturizer",
  "sunscreen",
  "makeup",
  "haircare",
  "bodycare",
  "fragrance",
  "tools",
  "other",
] as const;

export const GET = defineRoute(
  { name: "beauty.categories", auth: "household" },
  async ({ household }) => {
    const backupCountExpr = sql<number>`(
      select count(*)::int
      from ${u}
      where ${u.productId} = ${p.id}
        and ${u.status} = 'backup'
        and ${u.deletedAt} is null
    )`;

    const rows = await db
      .select({
        category: p.category,
        n: count(),
        low: sql<number>`count(*) filter (where ${backupCountExpr} < ${p.minStock})::int`,
      })
      .from(p)
      .where(forHousehold(p, household.householdId))
      .groupBy(p.category);

    const by = new Map(rows.map((r) => [r.category, r]));
    return ALL.map((c) => ({
      category: c,
      count: by.get(c)?.n ?? 0,
      lowStock: by.get(c)?.low ?? 0,
    }));
  },
);
