"use client";
import { useBaseAction } from "@/shared/hooks/core/use-base-action";
import { mealPlanService } from "../meal-plan.service";

export const useMealPlanSet = () =>
  useBaseAction({
    mutationFn: (body: Parameters<typeof mealPlanService.set>[0]) =>
      mealPlanService.set(body),
    refresh: ["food", "life"],
    message: "Dish saved",
  });
