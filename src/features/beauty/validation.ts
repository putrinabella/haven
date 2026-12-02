import { z } from "zod";
import {
  dateOnly,
  id,
  nonEmpty,
  nonNegativeMoney,
  pageQuery,
  queryBool,
} from "@/server/validation";

export const category = z.enum([
  "cleanser",
  "toner",
  "serum",
  "moisturizer",
  "sunscreen",
  "makeup",
  "haircare",
  "bodycare",
  "fragrance",
  "tools",
  "other",
]);

export const unitStatus = z.enum([
  "backup",
  "opened",
  "finished",
  "expired",
  "discarded",
]);

export const storeKind = z.enum([
  "official_online",
  "beauty_retailer",
  "local_drugstore",
  "marketplace",
  "other",
]);

export const wishlistPriority = z.enum(["restock_soon", "high", "want"]);

const barcode = z.string().trim().min(1).max(64);
const brand = z.string().trim().min(1).max(80);
const name = z.string().trim().min(1).max(120);
const note = z.string().trim().max(1000);
const pao = z.number().int().min(1).max(60);
const rating = z.number().int().min(1).max(5);
const minStock = z.number().int().min(0).max(99);

export const storeCreate = z.object({
  name: z.string().trim().min(1).max(80),
  kind: storeKind.default("other"),
  platform: z.string().trim().max(120).nullable().optional(),
  note: note.nullable().optional(),
});

export const storeUpdate = nonEmpty({
  name: z.string().trim().min(1).max(80),
  kind: storeKind,
  platform: z.string().trim().max(120).nullable(),
  note: note.nullable(),
});

export const productCreate = z.object({
  barcode: barcode.nullable().optional(),
  brand,
  name,
  category,
  defaultPaoMonths: pao.nullable().optional(),
  defaultPrice: nonNegativeMoney.nullable().optional(),
  rating: rating.nullable().optional(),
  storeId: id.nullable().optional(),
  minStock: minStock.default(1),
  note: note.nullable().optional(),
});

export const productUpdate = nonEmpty({
  barcode: barcode.nullable(),
  brand,
  name,
  category,
  defaultPaoMonths: pao.nullable(),
  defaultPrice: nonNegativeMoney.nullable(),
  rating: rating.nullable(),
  storeId: id.nullable(),
  minStock,
  note: note.nullable(),
});

export const productQuery = z.object({
  ...pageQuery,
  search: z.string().trim().max(120).optional(),
  category: category.optional(),
  barcode: barcode.optional(),
  lowStock: queryBool.optional(),
});

export const unitCreate = z.object({
  productId: id,
  status: unitStatus.default("backup"),
  purchaseDate: dateOnly.nullable().optional(),
  expiryDate: dateOnly.nullable().optional(),
  openedDate: dateOnly.nullable().optional(),
  paoMonths: pao.nullable().optional(),
  price: nonNegativeMoney.nullable().optional(),
  storeId: id.nullable().optional(),
});

export const unitUpdate = nonEmpty({
  status: unitStatus,
  purchaseDate: dateOnly.nullable(),
  expiryDate: dateOnly.nullable(),
  openedDate: dateOnly.nullable(),
  paoMonths: pao.nullable(),
  price: nonNegativeMoney.nullable(),
  storeId: id.nullable(),
});

export const unitQuery = z.object({
  productId: id.optional(),
  status: unitStatus.optional(),
});

export const wishlistCreate = z.object({
  barcode: barcode.nullable().optional(),
  brand,
  name,
  category,
  priority: wishlistPriority.default("want"),
  estimatedPrice: nonNegativeMoney.nullable().optional(),
  storeId: id.nullable().optional(),
  note: note.nullable().optional(),
});

export const wishlistUpdate = nonEmpty({
  barcode: barcode.nullable(),
  brand,
  name,
  category,
  priority: wishlistPriority,
  estimatedPrice: nonNegativeMoney.nullable(),
  storeId: id.nullable(),
  note: note.nullable(),
});

/** Scan-to-open action: sets status to `opened` with the chosen `openedDate`. */
export const openUnitBody = z.object({
  openedDate: dateOnly,
  paoMonths: pao.nullable().optional(),
});

/** Mark an opened/backup unit as finished, expired, or discarded. */
export const closeUnitBody = z.object({
  status: z.enum(["finished", "expired", "discarded"]).default("finished"),
});

/** Convert a wishlist item into a catalog product + initial unit. */
export const moveToShelfBody = z.object({
  barcode: barcode.nullable().optional(),
  status: z.enum(["backup", "opened"]).default("backup"),
  openedDate: dateOnly.nullable().optional(),
  paoMonths: pao.nullable().optional(),
  price: nonNegativeMoney.nullable().optional(),
  minStock: minStock.default(1),
});
