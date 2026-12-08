"use client";
import { useBaseForm } from "@/shared/hooks/core/use-base-form";
import { wishlistService } from "../wishlist.service";

/** Create / update for <FormSheet>; refreshes beauty and Home. */
export const useWishlistForm = () =>
  useBaseForm({ service: wishlistService, refresh: ["beauty"] });
