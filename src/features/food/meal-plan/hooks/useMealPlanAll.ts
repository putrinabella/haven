"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { useToday } from "@/shared/hooks/use-today";
import { mealPlanService } from "../meal-plan.service";

export function useMealPlanAll(from: string, to: string) {
  const { today } = useToday();
  return useBaseAll({
    queryKey: queryKeys.food.mealPlan.list({ from, to, today }),
    fetcher: () => mealPlanService.get({ from, to, today }),
    keepPrevious: true,
  });
}
