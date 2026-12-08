import { createCrudService } from "@/shared/service/createCrudService";
import type { Paginated } from "@/shared/types/common";
import type {
  BarcodeLookup,
  BeautySpend,
  HaulInput,
  HaulResult,
  Product,
  StockInput,
} from "./products.types";

const crud = createCrudService<Product>("/beauty/products");
/** Beauty endpoints that are not one resource (lookup, haul, spend). */
const beauty = createCrudService<never>("/beauty");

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
  /** What a scanned barcode is: on the shelf, on the wishlist, or in Open Beauty Facts. */
  lookup: (barcode: string) =>
    beauty.get<BarcodeLookup>("/lookup", { barcode }),
  /** Everything from one shopping trip, saved at once. */
  saveHaul: (body: HaulInput) =>
    beauty.action<HaulResult>("POST", "/haul", body),
  /** Puts the product on the buy list; `added` is false when it is already there. */
  toBuyList: (id: string) =>
    crud.action<{ added: boolean; id: string; name: string }>(
      "POST",
      `/${encodeURIComponent(id)}/buy-list`,
    ),
  spend: (today: string) => beauty.get<BeautySpend>("/spend", { today }),
};
