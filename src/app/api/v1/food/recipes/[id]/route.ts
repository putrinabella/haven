import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  foodRecipeIngredients as ing,
  foodRecipes as r,
} from "@/features/food/schema";
import { getRecipe } from "@/features/food/server/recipes";
import { recipeUpdate } from "@/features/food/validation";
import { NotFoundError } from "@/server/errors";
import { defineRoute, noContent } from "@/server/route";
import { forHousehold, softDeleteValues } from "@/server/soft-delete";
import { idParam } from "@/server/validation";

export const GET = defineRoute(
  { name: "food.recipes.get", auth: "household", params: idParam },
  async ({ household, params }) => {
    return getRecipe(household.householdId, params.id);
  },
);

export const PATCH = defineRoute(
  {
    name: "food.recipes.update",
    auth: "household",
    params: idParam,
    body: recipeUpdate,
  },
  async ({ household, params, body }) => {
    await getRecipe(household.householdId, params.id);

    const patchData: Partial<typeof r.$inferInsert> = {};
    if (body.name !== undefined) patchData.name = body.name;
    if (body.prepMinutes !== undefined)
      patchData.prepMinutes = body.prepMinutes;
    if (body.difficulty !== undefined) patchData.difficulty = body.difficulty;
    if (body.instructions !== undefined)
      patchData.instructions = body.instructions;

    if (Object.keys(patchData).length > 0) {
      await db
        .update(r)
        .set(patchData)
        .where(
          and(forHousehold(r, household.householdId), eq(r.id, params.id)),
        );
    }

    if (body.ingredients !== undefined) {
      await db.delete(ing).where(eq(ing.recipeId, params.id));
      if (body.ingredients.length > 0) {
        await db.insert(ing).values(
          body.ingredients.map((item, idx) => ({
            id: crypto.randomUUID(),
            recipeId: params.id,
            position: idx,
            name: item.name,
            quantity: item.quantity ?? null,
          })),
        );
      }
    }

    return getRecipe(household.householdId, params.id);
  },
);

export const DELETE = defineRoute(
  { name: "food.recipes.delete", auth: "household", params: idParam },
  async ({ household, params }) => {
    const [deleted] = await db
      .update(r)
      .set(softDeleteValues(household))
      .where(and(forHousehold(r, household.householdId), eq(r.id, params.id)))
      .returning({ id: r.id });

    if (!deleted) throw new NotFoundError("Recipe not found");
    return noContent();
  },
);
