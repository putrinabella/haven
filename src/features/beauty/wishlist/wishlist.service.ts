import { createCrudService } from "@/shared/service/createCrudService";
import type { WishItem } from "./wishlist.types";

const crud = createCrudService<WishItem>("/beauty/wishlist");

/** REST client for /beauty/wishlist. */
export const wishlistService = {
  ...crud,
  /** Bought it: moves the item to the shelf as a backup unit. */
  purchase: (id: string) =>
    crud.action("POST", `/${encodeURIComponent(id)}/move-to-shelf`, {
      status: "backup",
    }),
};
