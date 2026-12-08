"use client";
import { useBaseAction } from "@/shared/hooks/core/use-base-action";
import { wishlistService } from "../wishlist.service";

export const useWishlistPurchase = () =>
  useBaseAction({
    mutationFn: (id: string) => wishlistService.purchase(id),
    refresh: ["beauty"],
    message: "Moved to Stock",
  });
