import { createCrudService } from "@/shared/service/createCrudService";
import type { Paginated } from "@/shared/types/common";
import type { Recipe, RecipeDetail, Suggestion } from "./recipes.types";

const crud = createCrudService<Recipe>("/food/recipes");

/** REST client for /food/recipes. */
export const recipesService = {
  ...crud,
  list: (today: string) => crud.getAll<Paginated<Recipe>>({ today, size: 100 }),
  /** One recipe with its ingredients, each marked in the pantry or not. */
  detail: (id: string, today: string) =>
    crud.get<RecipeDetail>(`/${encodeURIComponent(id)}`, { today }),
  /** What to cook now: few missing ingredients, uses what expires soon. */
  suggestions: (params: { today: string; tz: string; limit: number }) =>
    crud.get<Suggestion[]>("/suggestions", params),
  sendToBuyList: (id: string, today: string) =>
    crud.action(
      "POST",
      `/${encodeURIComponent(id)}/send-to-buy-list?today=${today}`,
    ),
};
