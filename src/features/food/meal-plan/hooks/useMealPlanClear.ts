"use client";
import { useBaseAction } from "@/shared/hooks/core/use-base-action";
import { mealPlanService } from "../meal-plan.service";

export const useMealPlanClear = () =>
  useBaseAction({
    mutationFn: ({
      plannedOn,
      slot,
    }: {
      plannedOn: string;
      slot: "breakfast" | "lunch" | "dinner";
    }) => mealPlanService.clear(plannedOn, slot),
    refresh: ["food", "life"],
    message: "Dish removed",
  });
