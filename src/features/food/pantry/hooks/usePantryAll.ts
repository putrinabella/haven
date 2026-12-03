"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { useToday } from "@/shared/hooks/use-today";
import type { PantryList } from "../pantry.types";
import { pantryService } from "../pantry.service";

export function usePantryAll() {
  const { today, tz } = useToday();
  return useBaseAll({
    queryKey: queryKeys.food.pantry.list({ today, tz }),
    fetcher: () => pantryService.getAll<PantryList>({ today, tz }),
  });
}
