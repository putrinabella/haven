"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { useToday } from "@/shared/hooks/use-today";
import { recipesService } from "../recipes.service";

/** Loads only while `id` is set (the sheet is open). */
export function useRecipesDetail(id: string | undefined) {
  const { today } = useToday();
  return useBaseAll({
    queryKey: queryKeys.food.recipes.detail(id ?? ""),
    fetcher: () => recipesService.detail(id!, today),
    enabled: !!id,
  });
}
