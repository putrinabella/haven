import { loadPantry, rankRecipes, recipesWithIngredients } from "@/features/food/server/recipes";
import { suggestionsQuery } from "@/features/food/validation";
import { defineRoute } from "@/server/route";

/**
 * "What should we cook?": recipes ranked by what the pantry has, favouring ones that use up food about to
 * expire (`useSoon`), then the ones needing the least shopping (`missing`).
 */
export const GET = defineRoute({ name: "food.recipes.suggestions", auth: "household", query: suggestionsQuery }, async ({ household, query }) => {
  const ranked = rankRecipes(await recipesWithIngredients(household.householdId), await loadPantry(household.householdId), query.today);
  return ranked.slice(0, query.limit);
});
