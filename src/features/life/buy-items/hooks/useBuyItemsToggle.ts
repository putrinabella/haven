"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseOptimistic } from "@/shared/hooks/core/use-base-optimistic";
import { buyItemsService } from "../buy-items.service";
import type { BuyItem } from "../buy-items.types";

/** Tick an item on and off instantly (the list is shared live with the partner). */
export const useBuyItemsToggle = () =>
  useBaseOptimistic<BuyItem>({
    queryKey: queryKeys.life.buyItems.list(),
    update: buyItemsService.update,
    refresh: ["life", "food"],
  });
