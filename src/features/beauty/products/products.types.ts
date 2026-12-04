import type { BeautyCategory } from "../categories/categories.types";

export interface Product {
  id: string;
  barcode: string | null;
  brandId: string;
  brand: string;
  /** The brand's purchase link, if it has one. */
  brandStoreUrl: string | null;
  name: string;
  category: BeautyCategory;
  defaultPaoMonths: number | null;
  defaultPrice: string | null;
  rating: number | null;
  minStock: number;
  note: string | null;
  openedCount: number;
  backupCount: number;
  isLowStock: boolean;
}

/** Units bought together ("add stock", or a new product's first stock). */
export interface StockInput {
  quantity: number;
  purchaseDate?: string | null;
  expiryDate?: string | null;
  paoMonths?: number | null;
  price?: string | null;
  batch?: string | null;
  note?: string | null;
}
