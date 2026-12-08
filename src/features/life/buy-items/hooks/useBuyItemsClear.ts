"use client";
import { useBaseAction } from "@/shared/hooks/core/use-base-action";
import { buyItemsService } from "../buy-items.service";

/** Removes every bought item from the list. */
export const useBuyItemsClear = () =>
  useBaseAction({
    mutationFn: async (ids: string[]) => {
      for (const id of ids) await buyItemsService.delete(id);
    },
    refresh: ["life", "food"],
    message: null,
  });
