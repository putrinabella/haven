import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { beautyHiddenCategories as h } from "@/features/beauty/schema";
import { hideCategoryBody } from "@/features/beauty/validation";
import { defineRoute } from "@/server/route";

/**
 * Hides a built-in category from the household's category picker, or shows it again. Products already
 * in it keep it; it only stops being offered.
 */
export const PUT = defineRoute({ name: "beauty.categories.hidden", auth: "household", body: hideCategoryBody }, async ({ household, body }) => {
  const householdId = household.householdId;
  if (body.hidden) await db.insert(h).values({ householdId, category: body.category }).onConflictDoNothing();
  else await db.delete(h).where(and(eq(h.householdId, householdId), eq(h.category, body.category)));
  return { category: body.category, hidden: body.hidden };
});
