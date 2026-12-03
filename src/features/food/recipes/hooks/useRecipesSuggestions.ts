"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { useToday } from "@/shared/hooks/use-today";
import { recipesService } from "../recipes.service";

export function useRecipesSuggestions() {
  const { today, tz } = useToday();
  const params = { today, tz, limit: 3 };
  return useBaseAll({
    queryKey: queryKeys.food.recipes.custom("suggestions", params),
    fetcher: () => recipesService.suggestions(params),
  });
}
