import { count, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { beautyCategories as c, beautyHiddenCategories as h, beautyProducts as p } from "@/features/beauty/schema";
import { backupCountSql, customCategories, productCategorySql } from "@/features/beauty/server/resources";
import { category } from "@/features/beauty/validation";
import { defineRoute } from "@/server/route";
import { forHousehold } from "@/server/soft-delete";

/**
 * Every category with its product count and how many are low on stock: the built-in ones ("other"
 * last), then the household's own by name. A household category has `id`, `name` and `iconSlug`;
 * `hidden` marks a built-in one the household left out of the picker.
 */
export const GET = defineRoute({ name: "beauty.categories", auth: "household" }, async ({ household }) => {
  const [rows, own, hiddenRows] = await Promise.all([
    db
      .select({
        key: productCategorySql,
        n: count(),
        low: sql<number>`count(*) filter (where ${backupCountSql} < ${p.minStock})::int`,
      })
      .from(p)
      .where(forHousehold(p, household.householdId))
      .groupBy(sql`1`),
    db
      .select({ id: c.id, name: c.name, iconSlug: c.iconSlug })
      .from(c)
      .where(forHousehold(c, household.householdId))
      .orderBy(sql`lower(${c.name})`),
    db.select({ category: h.category }).from(h).where(eq(h.householdId, household.householdId)),
  ]);
  const hidden = new Set<string>(hiddenRows.map((r) => r.category));
  const by = new Map(rows.map((r) => [r.key, r]));
  const stats = (key: string) => ({ count: by.get(key)?.n ?? 0, lowStock: by.get(key)?.low ?? 0 });
  const builtIn = category.options.map((c) => ({ category: c, id: null, name: null, iconSlug: null, hidden: hidden.has(c), ...stats(c) }));
  const other = builtIn.pop()!;
  const custom = own.map((c) => ({ category: c.id, id: c.id, name: c.name, iconSlug: c.iconSlug, hidden: false, ...stats(c.id) }));
  return [...builtIn, ...custom, other];
});

/** A new household category. */
export const { POST } = customCategories.collection;
