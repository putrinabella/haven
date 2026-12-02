"use client";
import { useApi, useCrud } from "@/shared/hooks/use-resource";
import type { Field, Option } from "@/shared/ui/form";

/* Client types and hooks for /api/v1/beauty/* (shapes from src/features/beauty/server/resources.ts). */

export type BeautyCategory =
  | "cleanser"
  | "toner"
  | "serum"
  | "moisturizer"
  | "sunscreen"
  | "makeup"
  | "haircare"
  | "bodycare"
  | "fragrance"
  | "tools"
  | "other";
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
export interface Unit {
  id: string;
  productId: string;
  status: "backup" | "opened" | "finished" | "expired" | "discarded";
  purchaseDate: string | null;
  expiryDate: string | null;
  openedDate: string | null;
  paoMonths: number | null;
  paoExpiresOn: string | null;
  price: string | null;
  storeId: string | null;
}
export interface Store {
  id: string;
  name: string;
  kind:
    | "official_online"
    | "beauty_retailer"
    | "local_drugstore"
    | "marketplace"
    | "other";
  platform: string | null;
  note: string | null;
  productCount: number;
  wishlistCount: number;
}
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

const B = "beauty";
export const useProducts = () =>
  useApi<{ items: Product[]; meta: { total: number } }>(
    [B, "products"],
    "/beauty/products",
    { size: 100 },
  );
export const useOpenedUnits = () =>
  useApi<Unit[]>([B, "units"], "/beauty/units", { status: "opened" });
export const useCategories = () =>
  useApi<{ category: BeautyCategory; count: number; lowStock: number }[]>(
    [B, "categories"],
    "/beauty/categories",
  );
export const useStores = () => useApi<Store[]>([B, "stores"], "/beauty/stores");
export const useWishlist = () =>
  useApi<WishItem[]>([B, "wishlist"], "/beauty/wishlist");
export const useBeautyCrud = (path: string) => useCrud(path, [B]);

export const CATEGORIES: Record<BeautyCategory, [label: string, icon: string]> =
  {
    cleanser: ["Cleanser", "drop"],
    toner: ["Toner", "flask"],
    serum: ["Serum", "eyedropper"],
    moisturizer: ["Moisturizer", "jar"],
    sunscreen: ["Sunscreen", "sun"],
    makeup: ["Makeup", "paint-brush"],
    haircare: ["Haircare", "hair-dryer"],
    bodycare: ["Bodycare", "hand-soap"],
    fragrance: ["Fragrance", "sparkle"],
    tools: ["Tools", "scissors"],
    other: ["Lainnya", "package"],
  };
const categoryOptions: Option[] = (
  Object.keys(CATEGORIES) as BeautyCategory[]
).map((c) => ({
  value: c,
  label: CATEGORIES[c][0],
}));

export const STORE_KINDS: Option[] = [
  { value: "official_online", label: "Official store online" },
  { value: "beauty_retailer", label: "Beauty retailer" },
  { value: "local_drugstore", label: "Toko / apotek lokal" },
  { value: "marketplace", label: "Marketplace" },
  { value: "other", label: "Lainnya" },
];

export const PRIORITY: Record<
  WishItem["priority"],
  [label: string, cls: string]
> = {
  restock_soon: ["Restock", "bg-butter text-gold-ink"],
  high: ["High", "bg-blush text-terra"],
  want: ["Want", "bg-sage/50 text-forest"],
};

export const productFields = (stores: Option[]): Field[] => [
  { name: "brand", label: "Merek", required: true, half: true },
  { name: "name", label: "Nama produk", required: true, half: true },
  {
    name: "category",
    label: "Kategori",
    type: "select",
    required: true,
    options: categoryOptions,
  },
  {
    name: "defaultPaoMonths",
    label: "PAO (bulan)",
    type: "number",
    min: 1,
    max: 60,
    half: true,
    hint: "Masa pakai setelah dibuka.",
  },
  {
    name: "minStock",
    label: "Stok minimum",
    type: "number",
    min: 0,
    max: 99,
    half: true,
  },
  { name: "defaultPrice", label: "Harga", type: "money" },
  { name: "storeId", label: "Beli di", type: "select", options: stores },
  { name: "barcode", label: "Barcode" },
  { name: "note", label: "Catatan", type: "textarea" },
];

export const storeFields: Field[] = [
  { name: "name", label: "Nama toko", required: true },
  {
    name: "kind",
    label: "Jenis",
    type: "select",
    required: true,
    options: STORE_KINDS,
  },
  {
    name: "platform",
    label: "Platform / link",
    placeholder: "Shopee, Tokopedia…",
  },
  { name: "note", label: "Catatan", type: "textarea" },
];

export const wishFields = (stores: Option[]): Field[] => [
  { name: "brand", label: "Merek", required: true, half: true },
  { name: "name", label: "Nama produk", required: true, half: true },
  {
    name: "category",
    label: "Kategori",
    type: "select",
    required: true,
    options: categoryOptions,
    half: true,
  },
  {
    name: "priority",
    label: "Prioritas",
    type: "select",
    required: true,
    half: true,
    options: (Object.keys(PRIORITY) as WishItem["priority"][]).map((p) => ({
      value: p,
      label: PRIORITY[p][0],
    })),
  },
  { name: "estimatedPrice", label: "Perkiraan harga", type: "money" },
  { name: "storeId", label: "Beli di", type: "select", options: stores },
  { name: "note", label: "Catatan", type: "textarea" },
];
