import { createCrudService } from "@/shared/service/createCrudService";
import type { PantryItem } from "./pantry.types";

const crud = createCrudService<PantryItem>("/food/pantry");

/** REST client for /food/pantry. */
export const pantryService = {
  ...crud,
  /** Removes the item from the pantry, optionally adding it to the buy list. */
  usedUp: (id: string, addToBuyList: boolean) =>
    crud.action("POST", `/${encodeURIComponent(id)}/used-up`, { addToBuyList }),
};
