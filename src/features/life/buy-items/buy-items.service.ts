import { createCrudService } from "@/shared/service/createCrudService";
import type { BuyItem } from "./buy-items.types";

/** REST client for /life/buy-items. */
export const buyItemsService = createCrudService<BuyItem>("/life/buy-items");
