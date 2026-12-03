"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { goalsService } from "../goals.service";

export function useGoalsAll() {
  return useBaseAll({
    queryKey: queryKeys.finance.goals.list({ includeCompleted: "true" }),
    fetcher: () => goalsService.getAll({ includeCompleted: "true" }),
  });
}
