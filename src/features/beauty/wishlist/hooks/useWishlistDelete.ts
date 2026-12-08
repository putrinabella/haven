"use client";
import { useBaseDelete } from "@/shared/hooks/core/use-base-delete";
import { wishlistService } from "../wishlist.service";

/** Delete with "Undo" in the toast when the server can restore it. */
export const useWishlistDelete = () =>
  useBaseDelete({ service: wishlistService, refresh: ["beauty"] });
