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
  /** Record what it cost as a Finance expense (needs a price). */
  expense?: ExpenseTarget;
  tz?: string;
}

/** "Also record it in Finance": the account the money came from and its expense category. */
export interface ExpenseTarget {
  accountId: string;
  categoryId: string;
  scope?: "household" | "personal";
}

/** What a barcode lookup filled in for "New product" (any part may be missing). */
export interface ProductDraft {
  brand: string | null;
  name: string | null;
  category: BeautyCategory | null;
}

/** A scanned barcode: on the shelf, on the wishlist, in Open Beauty Facts, or unknown (source null). */
export type BarcodeLookup =
  | { source: "shelf"; productId: string; draft: null }
  | {
      source: "wishlist" | "openbeautyfacts";
      productId: null;
      draft: ProductDraft;
    }
  | { source: null; productId: null; draft: null };

/** A new product inside a haul, with its first stock. */
export interface NewProductInput {
  barcode?: string | null;
  brand: string;
  name: string;
  category: BeautyCategory;
  defaultPaoMonths?: number | null;
  defaultPrice?: string | null;
  minStock?: number;
  note?: string | null;
  stock: StockInput;
}

export interface HaulInput {
  purchaseDate?: string | null;
  restock: { productId: string; quantity: number }[];
  create: NewProductInput[];
  expense?: ExpenseTarget;
  tz?: string;
}

export interface HaulResult {
  units: number;
  created: number;
  restocked: number;
  transactionId: string | null;
}

export interface BeautySpend {
  /** The last six months, oldest first; "2026-12". */
  months: { month: string; total: string }[];
  thisMonth: string;
  total: string;
  /** From used-up bottles with a price; most expensive first. */
  costPerMonth: {
    productId: string;
    name: string;
    brand: string;
    perMonth: number;
    bottles: number;
  }[];
}
