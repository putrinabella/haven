import { asc } from "drizzle-orm";
import { db } from "@/db";
import { foodRecipeIngredients as ing, foodRecipes as r } from "@/features/food/schema";
import { getRecipe, loadPantry, rankRecipes, recipeColumns, recipesWithIngredients } from "@/features/food/server/recipes";
import { recipeCreate, recipeQuery } from "@/features/food/validation";
import { recordActivity } from "@/server/activity";
import { created, defineRoute } from "@/server/route";
import { forHousehold } from "@/server/soft-delete";

/** With ?today each recipe also carries missingCount (ingredients not in the pantry). */
export const GET = defineRoute({ name: "food.recipes.list", auth: "household", query: recipeQuery }, async ({ household, query }) => {
  const rows = await db.select(recipeColumns()).from(r).where(forHousehold(r, household.householdId)).orderBy(asc(r.name)).limit(500);
  if (!query.today) return rows;
  const ranked = rankRecipes(await recipesWithIngredients(household.householdId), await loadPantry(household.householdId), query.today);
  const missing = new Map(ranked.map((x) => [x.id, x.missingCount]));
  return rows.map((x) => ({ ...x, missingCount: missing.get(x.id) ?? 0 }));
});

/** Creates the recipe and its ingredients in one atomic batch. */
export const POST = defineRoute(
  { name: "food.recipes.create", auth: "household", body: recipeCreate },
  async ({ household, body }) => {
    const id = crypto.randomUUID();
    const ops = [
      db.insert(r).values({
        id, householdId: household.householdId, createdBy: household.userId, name: body.name,
        prepMinutes: body.prepMinutes ?? null, difficulty: body.difficulty, instructions: body.instructions ?? null,
      }),
      ...(body.ingredients.length
        ? [db.insert(ing).values(body.ingredients.map((g, i) => ({ recipeId: id, position: i, name: g.name, quantity: g.quantity ?? null })))]
        : []),
    ];
    await db.batch(ops as never); // db.batch wants a non-empty tuple type; ops always has the recipe insert
    await recordActivity(household, { kind: "food.recipes.created", title: `New recipe: ${body.name}`, iconSlug: "cooking-pot", entityType: "food.recipes", entityId: id });
    return created(await getRecipe(household.householdId, id));
  },
);
