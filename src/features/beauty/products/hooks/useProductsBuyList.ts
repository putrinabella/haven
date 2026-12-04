"use client";
import { useBaseAction } from "@/shared/hooks/core/use-base-action";
import { productsService } from "../products.service";

/** "Add to buy list" (Life), without a second entry while one is still unbought. */
export const useProductsBuyList = () =>
  useBaseAction({
    mutationFn: (id: string) => productsService.toBuyList(id),
    refresh: ["life"],
    message: (r) =>
      r.added ? "Added to the buy list" : "Already on the buy list",
  });
