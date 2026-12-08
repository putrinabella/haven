"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { buyItemsService } from "../buy-items.service";

export function useBuyItemsAll() {
  return useBaseAll({
    queryKey: queryKeys.life.buyItems.list(),
    fetcher: () => buyItemsService.getAll(),
    // Polled while open, so a tick at the store shows up on the other phone almost at once.
    live: 4000,
  });
}
