"use client";
import { useBaseAction } from "@/shared/hooks/core/use-base-action";
import { mealPlanService } from "../meal-plan.service";

export const useMealPlanSendToBuyList = () =>
  useBaseAction({
    mutationFn: (week: Parameters<typeof mealPlanService.sendToBuyList>[0]) =>
      mealPlanService.sendToBuyList(week),
    refresh: ["food", "life"],
    message: "Ingredients added to the Buy List",
  });
