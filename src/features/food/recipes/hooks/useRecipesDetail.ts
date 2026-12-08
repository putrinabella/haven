"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseDetail } from "@/shared/hooks/core/use-base-detail";
import { useToday } from "@/shared/hooks/use-today";
import { recipesService } from "../recipes.service";

/** Loads only while `id` is set (the sheet is open). */
export function useRecipesDetail(id: string | undefined) {
  const { today } = useToday();
  return useBaseDetail({
    id,
    queryKey: queryKeys.food.recipes.detail(id ?? ""),
    fetcher: (recipeId) => recipesService.detail(recipeId, today),
  });
}
