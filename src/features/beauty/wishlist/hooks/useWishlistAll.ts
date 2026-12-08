"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { wishlistService } from "../wishlist.service";

export function useWishlistAll() {
  return useBaseAll({
    queryKey: queryKeys.beauty.wishlist.list(),
    fetcher: () => wishlistService.getAll(),
  });
}
