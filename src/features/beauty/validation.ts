import { z } from "zod";
import { dateOnly, iconSlug, id, nonEmpty, nonNegativeMoney } from "@/server/validation";

/** Shelf category (a row of beauty_categories); null = uncategorized. */
const categoryId = id.nullable();
const quantity = z.number().int().min(0).max(999);
const brand = z.string().trim().min(1).max(80);
const name = z.string().trim().min(1).max(120);
const note = z.string().trim().max(1000);
const percent = z.number().int().min(0).max(100);
const pao = z.number().int().min(1).max(60);

export const storeCreate = z.object({
  name: z.string().trim().min(1).max(80),
  kind: z.enum(["official_online", "beauty_retailer", "local_drugstore", "marketplace", "other"]).default("other"),
  platform: z.string().trim().max(120).nullable().optional(),
  note: note.nullable().optional(),
});
export const storeUpdate = nonEmpty({
  name: z.string().trim().min(1).max(80),
  kind: z.enum(["official_online", "beauty_retailer", "local_drugstore", "marketplace", "other"]),
  platform: z.string().trim().max(120).nullable(),
  note: note.nullable(),
});

export const categoryCreate = z.object({
  name: z.string().trim().min(1).max(60),
  iconSlug: iconSlug.nullable().optional(),
  sortOrder: z.number().int().min(0).max(10_000).optional(),
});
export const categoryUpdate = nonEmpty({
  name: z.string().trim().min(1).max(60), iconSlug: iconSlug.nullable(), sortOrder: z.number().int().min(0).max(10_000),
});

export const productCreate = z.object({
  brand, name,
  categoryId: categoryId.optional(),
  quantity: quantity.default(1),
  remainingPercent: percent.default(100),
  isBackup: z.boolean().default(false),
  openedOn: dateOnly.nullable().optional(),
  paoMonths: pao.nullable().optional(),
  expiresOn: dateOnly.nullable().optional(),
  price: nonNegativeMoney.nullable().optional(),
  storeId: id.nullable().optional(),
  note: note.nullable().optional(),
});
export const productUpdate = nonEmpty({
  brand, name, categoryId, quantity, remainingPercent: percent, isBackup: z.boolean(),
  openedOn: dateOnly.nullable(), paoMonths: pao.nullable(), expiresOn: dateOnly.nullable(), price: nonNegativeMoney.nullable(),
  storeId: id.nullable(), note: note.nullable(),
});
export const productQuery = z.object({
  categoryId: id.optional(),
  status: z.enum(["in_use", "low_stock", "backup_ready", "out_of_stock"]).optional(),
  /** Only products whose effective expiry is on or before this date ("expiring by"). */
  expiresBy: dateOnly.optional(),
});

export const wishlistCreate = z.object({
  brand, name,
  categoryId: categoryId.optional(),
  priority: z.enum(["restock_soon", "high", "want"]).default("want"),
  estimatedPrice: nonNegativeMoney.nullable().optional(),
  storeId: id.nullable().optional(),
  note: note.nullable().optional(),
});
export const wishlistUpdate = nonEmpty({
  brand, name, categoryId,
  priority: z.enum(["restock_soon", "high", "want"]),
  estimatedPrice: nonNegativeMoney.nullable(), storeId: id.nullable(), note: note.nullable(),
});

/** `on` is the client's local calendar date; without it the database's (UTC) date is used. */
export const useBody = z.object({ percent: z.number().int().min(1).max(100).default(15), on: dateOnly.optional() });
export const refillBody = z.object({ on: dateOnly.optional() });
export const moveToShelfBody = z.object({
  isBackup: z.boolean().default(true),
  paoMonths: pao.nullable().optional(),
  quantity: z.number().int().min(1).max(999).default(1),
  expiresOn: dateOnly.nullable().optional(),
});
/** "-1" / "Restock +1": atomic stock change. Restocking a used-up or low product also starts a fresh container. */
export const stockBody = z.object({ delta: z.number().int().min(-99).max(99).refine((n) => n !== 0, "delta cannot be 0") });
