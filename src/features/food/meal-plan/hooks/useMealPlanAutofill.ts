"use client";
import { useBaseAction } from "@/shared/hooks/core/use-base-action";
import { mealPlanService } from "../meal-plan.service";

export const useMealPlanAutofill = () =>
  useBaseAction({
    mutationFn: (body: Parameters<typeof mealPlanService.autofill>[0]) =>
      mealPlanService.autofill(body),
    refresh: ["food", "life"],
    message: "This week's menu is filled",
  });
