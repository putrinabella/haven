import { and, asc, count, eq, ilike, or, type SQL } from "drizzle-orm";
import { db } from "@/db";
import {
  foodRecipeIngredients as ing,
  foodRecipes as r,
} from "@/features/food/schema";
import { getRecipe, recipeColumns } from "@/features/food/server/recipes";
import { recipeCreate, recipeQuery } from "@/features/food/validation";
import { created, defineRoute, paginated } from "@/server/route";
import { forHousehold } from "@/server/soft-delete";

export const GET = defineRoute(
  { name: "food.recipes.list", auth: "household", query: recipeQuery },
  async ({ household, query }) => {
    const filters: (SQL | undefined)[] = [
      forHousehold(r, household.householdId),
    ];

    if (query.difficulty) {
      filters.push(eq(r.difficulty, query.difficulty));
    }

    const search = query.search?.trim();
    if (search) {
      const pattern = `%${search}%`;
      const searchClause = or(
        ilike(r.name, pattern),
        ilike(r.instructions, pattern),
      );
      if (searchClause) {
        filters.push(searchClause);
      }
    }

    const activeFilters = filters.filter((f): f is SQL => Boolean(f));
    const whereClause = and(...activeFilters);
    const { page, size } = query;

    const [totalRow] = await db
      .select({ n: count() })
      .from(r)
      .where(whereClause);

    const items = await db
      .select(recipeColumns())
      .from(r)
      .where(whereClause)
      .orderBy(asc(r.name))
      .limit(size)
      .offset((page - 1) * size);

    return paginated(items, Number(totalRow?.n ?? 0), page, size);
  },
);

export const POST = defineRoute(
  { name: "food.recipes.create", auth: "household", body: recipeCreate },
  async ({ household, body }) => {
    const recipeId = crypto.randomUUID();

    await db.insert(r).values({
      id: recipeId,
      householdId: household.householdId,
      createdBy: household.userId,
      name: body.name,
      prepMinutes: body.prepMinutes ?? null,
      difficulty: body.difficulty,
      instructions: body.instructions ?? null,
    });

    if (body.ingredients.length > 0) {
      await db.insert(ing).values(
        body.ingredients.map((item, idx) => ({
          id: crypto.randomUUID(),
          recipeId,
          position: idx,
          name: item.name,
          quantity: item.quantity ?? null,
        })),
      );
    }

    const fullRecipe = await getRecipe(household.householdId, recipeId);
    return created(fullRecipe);
  },
);
