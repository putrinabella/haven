import { createCrudService } from "@/shared/service/createCrudService";
import type { Product } from "./products.types";

const crud = createCrudService<Product>("/beauty/products");

/** REST client for /beauty/products. */
export const productsService = {
  ...crud,
  /** Adds a new unit (a backup, or opened right away). */
  refill: (
    id: string,
    body: { status: "backup" | "opened"; purchaseDate: string },
  ) => crud.action("POST", `/${encodeURIComponent(id)}/refill`, body),
  /** Opens one backup unit. */
  openBackup: (id: string, openedDate: string) =>
    crud.action("POST", `/${encodeURIComponent(id)}/use`, { openedDate }),
};
