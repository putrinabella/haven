import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { foodMealPlans as mp, foodRecipes as r } from "@/features/food/schema";
import { mealPlanRange, missingAcross } from "@/features/food/server/meal-plan";
import { mealPlanDelete, mealPlanRange as rangeQuery, mealPlanSet } from "@/features/food/validation";
import { recordActivity } from "@/server/activity";
import { assertOwnedRef } from "@/server/crud";
import { defineRoute, noContent } from "@/server/route";
import { forHousehold, softDeleteValues } from "@/server/soft-delete";

/** The plan for [from, to] plus the distinct ingredients still missing from the pantry for it. */
export const GET = defineRoute({ name: "food.mealPlan.list", auth: "household", query: rangeQuery }, async ({ household, query }) => {
  const meals = await mealPlanRange(household.householdId, query.from, query.to, query.today);
  const missing = missingAcross(meals);
  return {
    from: query.from,
    to: query.to,
    meals: meals.map(withoutItems),
    missingIngredients: missing.map((g) => g.name),
  };
});

/**
 * Sets the meal for a date and slot (replaces what was there). One live row per date and slot: the old one
 * is soft deleted and the new one inserted in one batch, so the plan never shows two dinners.
 */
export const PUT = defineRoute({ name: "food.mealPlan.set", auth: "household", body: mealPlanSet }, async ({ household, body }) => {
  await assertOwnedRef(r, household.householdId, body.recipeId, "recipeId", "Recipe");
  const id = crypto.randomUUID();
  await db.batch([
    db
      .update(mp)
      .set(softDeleteValues(household))
      .where(and(forHousehold(mp, household.householdId), eq(mp.plannedOn, body.plannedOn), eq(mp.slot, body.slot))),
    db.insert(mp).values({
      id, householdId: household.householdId, createdBy: household.userId, plannedOn: body.plannedOn, slot: body.slot,
      recipeId: body.recipeId ?? null, note: body.note ?? null,
    }),
  ]);
  if (body.recipeId) {
    const [rec] = await db.select({ name: r.name }).from(r).where(eq(r.id, body.recipeId));
    await recordActivity(household, { kind: "food.mealPlan.set", title: `Menu ${body.plannedOn}: ${rec?.name ?? "recipe"}`, iconSlug: "cooking-pot", entityType: "food.mealPlan", entityId: id });
  }
  const [meal] = await mealPlanRange(household.householdId, body.plannedOn, body.plannedOn, body.plannedOn).then((x) => x.filter((m) => m.slot === body.slot));
  return withoutItems(meal!);
});

/** Clears a date and slot. */
export const DELETE = defineRoute(
  { name: "food.mealPlan.clear", auth: "household", query: mealPlanDelete },
  async ({ household, query }) => {
    await db
      .update(mp)
      .set(softDeleteValues(household))
      .where(and(forHousehold(mp, household.householdId), eq(mp.plannedOn, query.plannedOn), eq(mp.slot, query.slot)));
    return noContent();
  },
);

/** The API returns ingredient names (`missing`); the full rows are internal. */
function withoutItems<T extends { missingItems: unknown }>(m: T): Omit<T, "missingItems"> {
  const out: Partial<T> = { ...m };
  delete out.missingItems;
  return out as Omit<T, "missingItems">;
}
