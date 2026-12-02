import "server-only";
import { and, asc, gte, lte } from "drizzle-orm";
import { db } from "@/db";
import { forHousehold } from "@/server/soft-delete";
import { inPantry, type PantryLike } from "../food-core";
import { foodMealPlans as mp } from "../schema";
import { loadPantry, recipesWithIngredients } from "./recipes";

/** Planned meals in [from, to], each with its recipe and the ingredients the pantry is missing on `today`. */
export async function mealPlanRange(householdId: string, from: string, to: string, today: string, pantry?: PantryLike[]) {
  const rows = await db
    .select({ id: mp.id, plannedOn: mp.plannedOn, slot: mp.slot, recipeId: mp.recipeId, note: mp.note })
    .from(mp)
    .where(and(forHousehold(mp, householdId), gte(mp.plannedOn, from), lte(mp.plannedOn, to)))
    .orderBy(asc(mp.plannedOn), asc(mp.slot));
  const ids = [...new Set(rows.map((x) => x.recipeId).filter((x): x is string => !!x))];
  const recipes = new Map((await recipesWithIngredients(householdId, ids)).map((x) => [x.id, x]));
  const stock = pantry ?? (await loadPantry(householdId));
  return rows.map((x) => {
    const recipe = x.recipeId ? recipes.get(x.recipeId) : undefined;
    const missing = recipe ? recipe.ingredients.filter((g) => !inPantry(g.name, stock, today)) : [];
    return {
      ...x,
      recipe: recipe ? { id: recipe.id, name: recipe.name, prepMinutes: recipe.prepMinutes, difficulty: recipe.difficulty } : null,
      missing: missing.map((g) => g.name),
      missingItems: missing,
    };
  });
}

/** Distinct missing ingredients across a range (what "send this week to the buy list" adds). */
export function missingAcross(meals: Awaited<ReturnType<typeof mealPlanRange>>) {
  const out: { name: string; quantity: string | null }[] = [];
  for (const m of meals) for (const g of m.missingItems) if (!out.some((o) => o.name.toLowerCase() === g.name.toLowerCase())) out.push(g);
  return out;
}
