"use client";
import { useBaseAction } from "@/shared/hooks/core/use-base-action";
import { recipesService } from "../recipes.service";

export const useRecipesSendToBuyList = () =>
  useBaseAction({
    mutationFn: ({ id, today }: { id: string; today: string }) =>
      recipesService.sendToBuyList(id, today),
    refresh: ["food", "life"],
    message: "Ingredients added to the Buy List",
  });
