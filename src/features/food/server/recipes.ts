import "server-only";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { NotFoundError } from "@/server/errors";
import { forHousehold } from "@/server/soft-delete";
import { inPantry, scoreRecipe, type PantryLike } from "../food-core";
import { foodPantryItems as pa, foodRecipeIngredients as ing, foodRecipes as r } from "../schema";

export const recipeColumns = () => ({
  id: r.id, name: r.name, prepMinutes: r.prepMinutes, difficulty: r.difficulty, instructions: r.instructions,
  ingredientCount: sql<number>`(select count(*)::int from ${ing} where ${ing.recipeId} = ${r.id})`,
  createdAt: r.createdAt,
});

export const loadPantry = (householdId: string): Promise<PantryLike[]> =>
  db.select({ name: pa.name, expiresOn: pa.expiresOn }).from(pa).where(forHousehold(pa, householdId));

/**
 * A recipe with its ordered ingredients. With `today`, each ingredient says whether the pantry has it
 * (unexpired), and the recipe carries missingCount. The lookup is household scoped: foreign ids are a 404.
 */
export async function getRecipe(householdId: string, id: string, today?: string) {
  const [recipe] = await db.select(recipeColumns()).from(r).where(and(forHousehold(r, householdId), eq(r.id, id))).limit(1);
  if (!recipe) throw new NotFoundError("Recipe not found");
  const ingredients = await db
    .select({ id: ing.id, name: ing.name, quantity: ing.quantity })
    .from(ing)
    .where(eq(ing.recipeId, id))
    .orderBy(asc(ing.position));
  if (!today) return { ...recipe, ingredients };
  const pantry = await loadPantry(householdId);
  const withStock = ingredients.map((g) => ({ ...g, inPantry: inPantry(g.name, pantry, today) }));
  return { ...recipe, ingredients: withStock, missingCount: withStock.filter((g) => !g.inPantry).length };
}

/** Every recipe of the household with its ingredient names (for scoring and the meal plan). */
export async function recipesWithIngredients(householdId: string, ids?: string[]) {
  const recipes = await db
    .select({ id: r.id, name: r.name, prepMinutes: r.prepMinutes, difficulty: r.difficulty })
    .from(r)
    .where(and(forHousehold(r, householdId), ids ? (ids.length ? inArray(r.id, ids) : sql`false`) : undefined))
    .orderBy(asc(r.name))
    .limit(500);
  if (!recipes.length) return [];
  const rows = await db
    .select({ recipeId: ing.recipeId, name: ing.name, quantity: ing.quantity })
    .from(ing)
    .where(inArray(ing.recipeId, recipes.map((x) => x.id)))
    .orderBy(asc(ing.recipeId), asc(ing.position));
  const by = new Map<string, { name: string; quantity: string | null }[]>();
  for (const row of rows) {
    const list = by.get(row.recipeId) ?? [];
    list.push({ name: row.name, quantity: row.quantity });
    by.set(row.recipeId, list);
  }
  return recipes.map((x) => ({ ...x, ingredients: by.get(x.id) ?? [] }));
}

export type RecipeWithIngredients = Awaited<ReturnType<typeof recipesWithIngredients>>[number];

/** Recipes ranked for tonight: rescue expiring pantry food first, then the least shopping. */
export function rankRecipes(recipes: RecipeWithIngredients[], pantry: PantryLike[], today: string) {
  return recipes
    .map((x) => {
      const s = scoreRecipe(x.ingredients.map((g) => g.name), x.prepMinutes, pantry, today);
      return { id: x.id, name: x.name, prepMinutes: x.prepMinutes, difficulty: x.difficulty, ...s, missingCount: s.missing.length };
    })
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
}
