import { getRecipe } from "@/features/food/server/recipes";
import { recipeQuery } from "@/features/food/validation";
import { addToBuyList } from "@/features/life/server/buy-list";
import { recordActivity } from "@/server/activity";
import { defineRoute } from "@/server/route";
import { idParam } from "@/server/validation";

/**
 * "Send missing to Buy List": adds the recipe's ingredients to the buy list as groceries. With ?today,
 * ingredients the pantry already has are left out. Items already on the list (not checked off) are
 * skipped, so sending twice is safe.
 */
export const POST = defineRoute(
  { name: "food.recipes.sendToBuyList", auth: "household", params: idParam, query: recipeQuery },
  async ({ household, params, query }) => {
    const recipe = await getRecipe(household.householdId, params.id, query.today);
    const wanted = recipe.ingredients.filter((g) => !("inPantry" in g && g.inPantry));
    const res = await addToBuyList(household, wanted);
    if (res.added.length) {
      await recordActivity(household, { kind: "food.recipes.sentToBuyList", title: `${res.added.length} ingredients of ${recipe.name} to the buy list`, iconSlug: "shopping-cart" });
    }
    return { added: res.added.length, skipped: recipe.ingredients.length - res.added.length, items: res.added };
  },
);
