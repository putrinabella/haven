import type { BeautyCategory } from "../categories/categories.types";

export interface WishItem {
  id: string;
  barcode: string | null;
  brand: string;
  name: string;
  category: BeautyCategory;
  priority: "restock_soon" | "high" | "want";
  estimatedPrice: string | null;
  storeId: string | null;
  note: string | null;
}
