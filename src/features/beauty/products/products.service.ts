import { createCrudService } from "@/shared/service/createCrudService";
import type { Paginated } from "@/shared/types/common";
import type { Product, StockInput } from "./products.types";

const crud = createCrudService<Product>("/beauty/products");

/** REST client for /beauty/products. */
export const productsService = {
  ...crud,
  /** Adds `quantity` backup units to a product the household already has. */
  addStock: (id: string, body: StockInput) =>
    crud.action("POST", `/${encodeURIComponent(id)}/refill`, body),
  /** Opens one backup unit (the one that expires first). */
  openBackup: (id: string, openedDate: string) =>
    crud.action("POST", `/${encodeURIComponent(id)}/use`, { openedDate }),
  /** The product with this barcode, or null when the household doesn't have it yet. */
  findByBarcode: async (barcode: string) =>
    (await crud.getAll<Paginated<Product>>({ barcode, size: 1 })).items[0] ??
    null,
};
