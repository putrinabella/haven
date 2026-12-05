import "server-only";
import { and, asc, count, desc, eq, gt, ilike, inArray, isNotNull, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { addToBuyList } from "@/features/life/server/buy-list";
import { recordActivity } from "@/server/activity";
import { containsPattern, MAX_TRASH_ROWS, UNDO_WINDOW_MS } from "@/server/crud";
import { ConflictError, NotFoundError } from "@/server/errors";
import { isForeignKeyViolation } from "@/server/purge-core";
import { created, defineRoute, noContent, paginated } from "@/server/route";
import { forHousehold, restoreValues, softDeleteValues } from "@/server/soft-delete";
import { idParam } from "@/server/validation";
import { inPantry, scoreRecipe, type PantryLike } from "../food-core";
import {
  foodPantryItems as pa,
  foodRecipeIngredients as ing,
  foodRecipes as r,
} from "../schema";
import {
  recipeCreate,
  recipeGetQuery,
  recipeQuery,
  recipeUpdate,
  suggestionsQuery,
} from "../validation";
import { subquery } from "@/server/sql-core";

export const recipeColumns = () => ({
  id: r.id,
  name: r.name,
  prepMinutes: r.prepMinutes,
  difficulty: r.difficulty,
  instructions: r.instructions,
  photoUrl: r.photoUrl,
  ingredientCount: subquery(sql<number>`(select count(*)::int from ${ing} where ${ing.recipeId} = ${r.id})`),
  createdAt: r.createdAt,
});

export const loadPantry = (householdId: string): Promise<PantryLike[]> =>
  db
    .select({ name: pa.name, expiresOn: pa.expiresOn })
    .from(pa)
    .where(forHousehold(pa, householdId));

/**
 * A recipe with its ordered ingredients. With `today`, each ingredient says whether the pantry has it
 * (unexpired), and the recipe carries missingCount. The lookup is household scoped: foreign ids are a 404.
 */
export async function getRecipe(
  householdId: string,
  id: string,
  today?: string,
) {
  const [recipe] = await db
    .select(recipeColumns())
    .from(r)
    .where(and(forHousehold(r, householdId), eq(r.id, id)))
    .limit(1);
  if (!recipe) throw new NotFoundError("Recipe not found");

  const ingredients = await db
    .select({
      id: ing.id,
      position: ing.position,
      name: ing.name,
      quantity: ing.quantity,
    })
    .from(ing)
    .where(eq(ing.recipeId, id))
    .orderBy(asc(ing.position));

  if (!today) return { ...recipe, ingredients };
  const pantry = await loadPantry(householdId);
  const withStock = ingredients.map((g) => ({
    ...g,
    inPantry: inPantry(g.name, pantry, today),
  }));
  return {
    ...recipe,
    ingredients: withStock,
    missingCount: withStock.filter((g) => !g.inPantry).length,
  };
}

/** Every recipe of the household with its ingredient names (for scoring and the meal plan). */
export async function recipesWithIngredients(
  householdId: string,
  ids?: string[],
) {
  const recipes = await db
    .select({
      id: r.id,
      name: r.name,
      prepMinutes: r.prepMinutes,
      difficulty: r.difficulty,
    })
    .from(r)
    .where(
      and(
        forHousehold(r, householdId),
        ids ? (ids.length ? inArray(r.id, ids) : sql`false`) : undefined,
      ),
    )
    .orderBy(asc(r.name))
    .limit(500);
  if (!recipes.length) return [];
  const rows = await db
    .select({ recipeId: ing.recipeId, name: ing.name, quantity: ing.quantity })
    .from(ing)
    .where(
      inArray(
        ing.recipeId,
        recipes.map((x) => x.id),
      ),
    )
    .orderBy(asc(ing.recipeId), asc(ing.position));
  const by = new Map<string, { name: string; quantity: string | null }[]>();
  for (const row of rows) {
    const list = by.get(row.recipeId) ?? [];
    list.push({ name: row.name, quantity: row.quantity });
    by.set(row.recipeId, list);
  }
  return recipes.map((x) => ({ ...x, ingredients: by.get(x.id) ?? [] }));
}

export type RecipeWithIngredients = Awaited<
  ReturnType<typeof recipesWithIngredients>
>[number];

/** Recipes ranked for tonight: rescue expiring pantry food first, then the least shopping. */
export function rankRecipes(
  recipes: RecipeWithIngredients[],
  pantry: PantryLike[],
  today: string,
) {
  return recipes
    .map((x) => {
      const s = scoreRecipe(
        x.ingredients.map((g) => g.name),
        x.prepMinutes,
        pantry,
        today,
      );
      return {
        id: x.id,
        name: x.name,
        prepMinutes: x.prepMinutes,
        difficulty: x.difficulty,
        ...s,
        missingCount: s.missing.length,
      };
    })
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
}

const ingredientRows = (
  recipeId: string,
  items: { name: string; quantity?: string | null }[],
) =>
  items.map((g, i) => ({
    recipeId,
    position: i,
    name: g.name,
    quantity: g.quantity ?? null,
  }));

/*
 * Recipes have child rows (ingredients), so they are not a plain defineCrud resource: every write of a
 * recipe and its ingredients is one atomic batch. Same shape as a CRUD resource for the route files.
 */
export const recipes = {
  collection: {
    /** Paginated, `search` and `difficulty` filters. With `today` each recipe also gets missingCount. */
    GET: defineRoute(
      { name: "food.recipes.list", auth: "household", query: recipeQuery },
      async ({ household, query }) => {
        const search = query.search?.trim();
        const where = and(
          forHousehold(r, household.householdId),
          query.difficulty ? eq(r.difficulty, query.difficulty) : undefined,
          search
            ? or(
                ilike(r.name, containsPattern(search)),
                ilike(r.instructions, containsPattern(search)),
              )
            : undefined,
        );
        const { page, size } = query;
        const [total] = await db.select({ n: count() }).from(r).where(where);
        const items = await db
          .select(recipeColumns())
          .from(r)
          .where(where)
          .orderBy(asc(r.name))
          .limit(size)
          .offset((page - 1) * size);
        if (!query.today) return paginated(items, total?.n ?? 0, page, size);

        const ranked = rankRecipes(
          await recipesWithIngredients(
            household.householdId,
            items.map((x) => x.id),
          ),
          await loadPantry(household.householdId),
          query.today,
        );
        const missing = new Map(ranked.map((x) => [x.id, x.missingCount]));
        return paginated(
          items.map((x) => ({ ...x, missingCount: missing.get(x.id) ?? 0 })),
          total?.n ?? 0,
          page,
          size,
        );
      },
    ),

    /** Creates the recipe and its ingredients in one atomic batch. */
    POST: defineRoute(
      { name: "food.recipes.create", auth: "household", body: recipeCreate },
      async ({ household, body }) => {
        const id = crypto.randomUUID();
        await db.batch([
          db.insert(r).values({
            id,
            householdId: household.householdId,
            createdBy: household.userId,
            name: body.name,
            prepMinutes: body.prepMinutes ?? null,
            difficulty: body.difficulty,
            instructions: body.instructions ?? null,
            photoUrl: body.photoUrl ?? null,
          }),
          ...(body.ingredients.length
            ? [db.insert(ing).values(ingredientRows(id, body.ingredients))]
            : []),
        ] as never);
        await recordActivity(household, {
          kind: "food.recipes.created",
          title: `New recipe: ${body.name}`,
          iconSlug: "cooking-pot",
          entityType: "food.recipes",
          entityId: id,
        });
        return created(await getRecipe(household.householdId, id));
      },
    ),
  },

  item: {
    /** With `today` each ingredient says whether the pantry has it, and the recipe carries missingCount. */
    GET: defineRoute(
      {
        name: "food.recipes.get",
        auth: "household",
        params: idParam,
        query: recipeGetQuery,
      },
      ({ household, params, query }) =>
        getRecipe(household.householdId, params.id, query.today),
    ),

    /** If `ingredients` is sent it REPLACES the list (delete + insert in one atomic batch). */
    PATCH: defineRoute(
      {
        name: "food.recipes.update",
        auth: "household",
        params: idParam,
        body: recipeUpdate,
      },
      async ({ household, params, body }) => {
        await getRecipe(household.householdId, params.id); // 404 before any write
        const { ingredients, ...fields } = body;
        await db.batch([
          db
            .update(r)
            .set({ ...fields, updatedAt: new Date() })
            .where(
              and(forHousehold(r, household.householdId), eq(r.id, params.id)),
            ),
          ...(ingredients
            ? [
                db.delete(ing).where(eq(ing.recipeId, params.id)),
                ...(ingredients.length
                  ? [
                      db
                        .insert(ing)
                        .values(ingredientRows(params.id, ingredients)),
                    ]
                  : []),
              ]
            : []),
        ] as never);
        return getRecipe(household.householdId, params.id);
      },
    ),

    DELETE: defineRoute(
      { name: "food.recipes.delete", auth: "household", params: idParam },
      async ({ household, params }) => {
        await getRecipe(household.householdId, params.id);
        await db
          .update(r)
          .set(softDeleteValues(household))
          .where(
            and(forHousehold(r, household.householdId), eq(r.id, params.id)),
          );
        return noContent();
      },
    ),
  },

  /**
   * Undo a delete from the last few minutes (ingredients were never deleted with it). From the trash
   * page `anyAge` brings back an older delete too.
   */
  async restore(ctx: { householdId: string; userId: string }, id: string, opts: { anyAge?: boolean } = {}) {
    const rows = await db
      .update(r)
      .set(restoreValues())
      .where(
        and(
          eq(r.householdId, ctx.householdId),
          eq(r.id, id),
          isNotNull(r.deletedAt),
          opts.anyAge ? undefined : gt(r.deletedAt, new Date(Date.now() - UNDO_WINDOW_MS)),
        ),
      )
      .returning({ id: r.id });
    if (!rows.length) throw new NotFoundError("Recipe not found in the trash");
    return getRecipe(ctx.householdId, id);
  },

  /** Recipes in the trash, newest first. */
  trashed(ctx: { householdId: string; userId: string }, limit = MAX_TRASH_ROWS) {
    return db
      .select({ id: r.id, title: r.name, amount: sql<string | null>`null`, deletedAt: r.deletedAt, deletedBy: r.deletedBy })
      .from(r)
      .where(and(eq(r.householdId, ctx.householdId), isNotNull(r.deletedAt)))
      .orderBy(desc(r.deletedAt))
      .limit(limit) as Promise<{ id: string; title: string | null; amount: string | null; deletedAt: Date; deletedBy: string | null }[]>;
  },

  /** Erases a recipe in the trash for good (its ingredients go with it). 409 while a meal plan uses it. */
  async purgeOne(ctx: { householdId: string; userId: string }, id: string) {
    try {
      const rows = await db
        .delete(r)
        .where(and(eq(r.householdId, ctx.householdId), eq(r.id, id), isNotNull(r.deletedAt)))
        .returning({ id: r.id });
      if (!rows.length) throw new NotFoundError("Recipe not found in the trash");
    } catch (e) {
      if (!isForeignKeyViolation(e)) throw e;
      throw new ConflictError("Something else still uses this recipe. Restore or delete that first.");
    }
  },

  /**
   * "Send missing to Buy List": adds the recipe's ingredients as groceries. With ?today, ingredients the
   * pantry already has are left out. Items already on the list (not checked off) are skipped, so sending
   * twice is safe.
   */
  sendToBuyList: {
    POST: defineRoute(
      {
        name: "food.recipes.sendToBuyList",
        auth: "household",
        params: idParam,
        query: recipeGetQuery,
      },
      async ({ household, params, query }) => {
        const recipe = await getRecipe(
          household.householdId,
          params.id,
          query.today,
        );
        const wanted = recipe.ingredients.filter(
          (g) => !("inPantry" in g && g.inPantry),
        );
        const res = await addToBuyList(household, wanted);
        if (res.added.length) {
          await recordActivity(household, {
            kind: "food.recipes.sentToBuyList",
            title: `${res.added.length} ingredients of ${recipe.name} to the buy list`,
            iconSlug: "shopping-cart",
          });
        }
        return {
          added: res.added.length,
          skipped: recipe.ingredients.length - res.added.length,
          items: res.added,
        };
      },
    ),
  },

  /**
   * "What should we cook?": recipes ranked by what the pantry has, favouring ones that use up food about
   * to expire (`useSoon`), then the ones needing the least shopping (`missing`).
   */
  suggestions: {
    GET: defineRoute(
      {
        name: "food.recipes.suggestions",
        auth: "household",
        query: suggestionsQuery,
      },
      async ({ household, query }) => {
        const ranked = rankRecipes(
          await recipesWithIngredients(household.householdId),
          await loadPantry(household.householdId),
          query.today,
        );
        return ranked.slice(0, query.limit);
      },
    ),
  },
};
