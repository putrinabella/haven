import type { BeautyCategory } from "../categories/categories.types";

export interface Product {
  id: string;
  barcode: string | null;
  brand: string;
  name: string;
  category: BeautyCategory;
  defaultPaoMonths: number | null;
  defaultPrice: string | null;
  rating: number | null;
  storeId: string | null;
  minStock: number;
  note: string | null;
  openedCount: number;
  backupCount: number;
  isLowStock: boolean;
}
