import { db } from "@/db";
import { getRecipe } from "@/features/food/server/recipes";
import { lifeBuyItems } from "@/features/life/schema";
import { created, defineRoute } from "@/server/route";
import { idParam } from "@/server/validation";

export const POST = defineRoute(
  {
    name: "food.recipes.sendToBuyList",
    auth: "household",
    params: idParam,
  },
  async ({ household, params }) => {
    const recipe = await getRecipe(household.householdId, params.id);

    if (recipe.ingredients.length === 0) {
      return created({ recipeId: recipe.id, count: 0, items: [] });
    }

    const rows = recipe.ingredients.map((item) => ({
      id: crypto.randomUUID(),
      householdId: household.householdId,
      createdBy: household.userId,
      name: item.name,
      category: "groceries" as const,
      quantity: item.quantity ?? null,
    }));

    await db.insert(lifeBuyItems).values(rows);

    return created({
      recipeId: recipe.id,
      count: rows.length,
      items: rows,
    });
  },
);
