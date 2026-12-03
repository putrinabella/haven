"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { useToday } from "@/shared/hooks/use-today";
import { choresService } from "../chores.service";

export function useChoresAll() {
  const { today, tz } = useToday();
  return useBaseAll({
    queryKey: queryKeys.life.chores.list({ today, tz }),
    fetcher: () => choresService.getAll({ today, tz }),
  });
}
