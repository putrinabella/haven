import type { BeautyCategory } from "../categories/categories.types";

export interface WishItem {
  id: string;
  barcode: string | null;
  brandId: string;
  brand: string;
  brandStoreUrl: string | null;
  name: string;
  category: BeautyCategory;
  priority: "restock_soon" | "high" | "want";
  estimatedPrice: string | null;
  note: string | null;
}
