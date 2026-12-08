import { z } from "zod";
import {
  dateOnly,
  id,
  nonEmpty,
  nonNegativeMoney,
  pageQuery,
  queryBool,
  todayQuery,
} from "@/server/validation";
import { expenseTarget } from "../finance/validation";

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

/** A product's category: a built-in one ("serum") or the id of one of the household's own. */
export const categoryKey = z.union([category, id]);

/** The household's own categories. */
const categoryName = z.string().trim().min(1).max(40);
const iconSlug = z.string().trim().min(1).max(40).regex(/^[a-z0-9-]+$/);
export const customCategoryCreate = z.object({
  name: categoryName,
  iconSlug: iconSlug.nullable().optional(),
});
export const customCategoryUpdate = nonEmpty({
  name: categoryName,
  iconSlug: iconSlug.nullable(),
});

/** Hide a built-in category from the picker, or show it again. "other" is always there. */
export const hideCategoryBody = z.object({
  category: category.exclude(["other"]),
  hidden: z.boolean(),
});

export const unitStatus = z.enum([
  "backup",
  "opened",
  "finished",
  "expired",
  "discarded",
]);

export const wishlistPriority = z.enum(["restock_soon", "high", "want"]);

const barcode = z.string().trim().min(1).max(64);
const brand = z.string().trim().min(1).max(80);
const name = z.string().trim().min(1).max(120);
const note = z.string().trim().max(1000);
const pao = z.number().int().min(1).max(60);
const rating = z.number().int().min(1).max(5);
const minStock = z.number().int().min(0).max(99);

const storeUrl = z.url().startsWith("http").max(500);

export const brandCreate = z.object({
  name: brand,
  storeUrl: storeUrl.nullable().optional(),
});

export const brandUpdate = nonEmpty({
  name: brand,
  storeUrl: storeUrl.nullable(),
});

export const brandQuery = z.object({
  search: z.string().trim().max(80).optional(),
});

/** Units bought together: how many, and what is printed on them. Shared by "add stock" and a new product. */
const stockFields = {
  quantity: z.number().int().min(1).max(20).default(1),
  purchaseDate: dateOnly.nullable().optional(),
  expiryDate: dateOnly.nullable().optional(),
  paoMonths: pao.nullable().optional(),
  price: nonNegativeMoney.nullable().optional(),
  batch: z.string().trim().max(60).nullable().optional(),
  note: note.nullable().optional(),
};

/** Price of what was bought, for "also record it in Finance". */
const hasPrice = (v: unknown) => typeof v === "string" && /[1-9]/.test(v);
const needsPrice = { path: ["price"], message: "A price is needed to record the expense" };
/** "Also record it in Finance": where the money came from; `tz` dates it. */
const expenseFields = { expense: expenseTarget.optional(), tz: todayQuery.tz };

/** `brand` is a brand NAME: an existing brand of the household (any case) or a new one. */
const productFields = {
  barcode: barcode.nullable().optional(),
  brand,
  name,
  category: categoryKey,
  defaultPaoMonths: pao.nullable().optional(),
  defaultPrice: nonNegativeMoney.nullable().optional(),
  rating: rating.nullable().optional(),
  minStock: minStock.default(1),
  note: note.nullable().optional(),
  /** Stock on hand right away: `quantity` backup units. Omit for a product with no stock yet. */
  stock: z.object(stockFields).optional(),
};

export const productCreate = z
  .object({ ...productFields, ...expenseFields })
  .refine((v) => !v.expense || (v.stock && hasPrice(v.stock.price ?? v.defaultPrice)), needsPrice);

export const productUpdate = nonEmpty({
  barcode: barcode.nullable(),
  brand,
  name,
  category: categoryKey,
  defaultPaoMonths: pao.nullable(),
  defaultPrice: nonNegativeMoney.nullable(),
  rating: rating.nullable(),
  minStock,
  note: note.nullable(),
});

export const productQuery = z.object({
  ...pageQuery,
  search: z.string().trim().max(120).optional(),
  category: categoryKey.optional(),
  barcode: barcode.optional(),
  brandId: id.optional(),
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
  batch: z.string().trim().max(60).nullable().optional(),
  note: note.nullable().optional(),
});

export const unitUpdate = nonEmpty({
  status: unitStatus,
  purchaseDate: dateOnly.nullable(),
  expiryDate: dateOnly.nullable(),
  openedDate: dateOnly.nullable(),
  paoMonths: pao.nullable(),
  price: nonNegativeMoney.nullable(),
  batch: z.string().trim().max(60).nullable(),
  note: note.nullable(),
  closedOn: dateOnly.nullable(),
});

export const unitQuery = z.object({
  productId: id.optional(),
  status: unitStatus.optional(),
});

export const wishlistCreate = z.object({
  barcode: barcode.nullable().optional(),
  brand,
  name,
  category: categoryKey,
  priority: wishlistPriority.default("want"),
  estimatedPrice: nonNegativeMoney.nullable().optional(),
  note: note.nullable().optional(),
});

export const wishlistUpdate = nonEmpty({
  barcode: barcode.nullable(),
  brand,
  name,
  category: categoryKey,
  priority: wishlistPriority,
  estimatedPrice: nonNegativeMoney.nullable(),
  note: note.nullable(),
});

/** "Add stock" to an existing product: `quantity` new units (backups unless `status` says opened). */
export const addStockBody = z
  .object({
    ...stockFields,
    status: z.enum(["backup", "opened"]).default("backup"),
    openedDate: dateOnly.nullable().optional(),
    ...expenseFields,
  })
  .refine((v) => !v.expense || hasPrice(v.price), needsPrice);

/** Scan-to-open action: sets status to `opened` with the chosen `openedDate`. */
export const openUnitBody = z.object({
  openedDate: dateOnly,
  paoMonths: pao.nullable().optional(),
});

/** Mark an opened/backup unit as finished, expired, or discarded. */
export const closeUnitBody = z.object({
  status: z.enum(["finished", "expired", "discarded"]).default("finished"),
  /** Defaults to today. */
  closedOn: dateOnly.optional(),
});

/**
 * A haul, saved at once: more of products you have (`restock`) and products new to the shelf
 * (`create`, each with its first stock). With `expense`, one Finance expense for the total.
 */
export const haulBody = z
  .object({
    purchaseDate: dateOnly.nullable().optional(),
    restock: z
      .array(z.object({ productId: id, quantity: z.number().int().min(1).max(20) }))
      .max(50)
      .default([]),
    create: z
      .array(
        z.object({
          ...productFields,
          stock: z.object(stockFields),
        }),
      )
      .max(20)
      .default([]),
    ...expenseFields,
  })
  .refine((v) => v.restock.length + v.create.length > 0, { path: ["restock"], message: "Nothing to add" });

/** A scanned barcode to look up (wishlist, then Open Beauty Facts). */
export const lookupQuery = z.object({ barcode });

/** Spending is counted by month up to `today`. */
export const spendQuery = z.object(todayQuery);

/** Convert a wishlist item into a catalog product + initial unit. */
export const moveToShelfBody = z.object({
  barcode: barcode.nullable().optional(),
  status: z.enum(["backup", "opened"]).default("backup"),
  openedDate: dateOnly.nullable().optional(),
  paoMonths: pao.nullable().optional(),
  price: nonNegativeMoney.nullable().optional(),
  minStock: minStock.default(1),
});
