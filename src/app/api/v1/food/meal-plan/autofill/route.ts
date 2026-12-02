import { and, eq, gte, lte } from "drizzle-orm";
import { db } from "@/db";
import { foodMealPlans as mp } from "@/features/food/schema";
import { loadPantry, rankRecipes, recipesWithIngredients } from "@/features/food/server/recipes";
import { mealPlanAutofill } from "@/features/food/validation";
import { eachDay } from "@/server/date-core";
import { recordActivity } from "@/server/activity";
import { isUniqueViolation } from "@/server/db-errors";
import { ConflictError } from "@/server/errors";
import { defineRoute } from "@/server/route";
import { forHousehold } from "@/server/soft-delete";

/**
 * "Auto-fill": puts the best-scoring recipes (pantry first) on the EMPTY days of [from, to], each recipe at
 * most once in the range while there are enough recipes. Days that already have a meal are left alone.
 */
export const POST = defineRoute({ name: "food.mealPlan.autofill", auth: "household", body: mealPlanAutofill }, async ({ household, body }) => {
  const existing = await db
    .select({ plannedOn: mp.plannedOn, recipeId: mp.recipeId })
    .from(mp)
    .where(and(forHousehold(mp, household.householdId), eq(mp.slot, body.slot), gte(mp.plannedOn, body.from), lte(mp.plannedOn, body.to)));
  const taken = new Set(existing.map((x) => x.plannedOn));
  const used = new Set(existing.map((x) => x.recipeId).filter(Boolean));
  const ranked = rankRecipes(await recipesWithIngredients(household.householdId), await loadPantry(household.householdId), body.today);
  if (!ranked.length) return { filled: 0, days: [] };

  const values: (typeof mp.$inferInsert)[] = [];
  let i = 0;
  for (const day of eachDay(body.from, body.to)) {
    if (taken.has(day)) continue;
    const pick = ranked.find((x) => !used.has(x.id)) ?? ranked[i++ % ranked.length]!;
    used.add(pick.id);
    values.push({ householdId: household.householdId, createdBy: household.userId, plannedOn: day, slot: body.slot, recipeId: pick.id });
  }
  if (values.length) {
    try {
      await db.insert(mp).values(values);
    } catch (e) {
      if (isUniqueViolation(e)) throw new ConflictError("The plan changed meanwhile. Reload and try again.");
      throw e;
    }
    await recordActivity(household, { kind: "food.mealPlan.autofill", title: `${values.length} days of meals planned`, iconSlug: "shuffle" });
  }
  return { filled: values.length, days: values.map((v) => v.plannedOn) };
});
