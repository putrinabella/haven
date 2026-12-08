"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { useToday } from "@/shared/hooks/use-today";
import { recipesService } from "../recipes.service";

export function useRecipesAll() {
  const { today } = useToday();
  return useBaseAll({
    queryKey: queryKeys.food.recipes.list({ today }),
    fetcher: () => recipesService.list(today),
  });
}
