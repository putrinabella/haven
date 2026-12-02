import "server-only";
import { and, asc, eq, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { defineCrud, assertOwnedRef } from "@/server/crud";
import { ConflictError } from "@/server/errors";
import { forHousehold } from "@/server/soft-delete";
import { beautyCategories as c, beautyProducts as p, beautyStores as s, beautyWishlist as w } from "../schema";
import {
  categoryCreate, categoryUpdate, productCreate, productQuery, productUpdate, storeCreate, storeUpdate, wishlistCreate, wishlistUpdate,
} from "../validation";

/**
 * backup_ready (unopened spare) / out_of_stock (quantity 0) / low_stock (25% or less left) / in_use.
 * Derived, so it can never go stale.
 */
export const productStatus = sql<"in_use" | "low_stock" | "backup_ready" | "out_of_stock">`case
  when ${p.quantity} = 0 then 'out_of_stock' when ${p.isBackup} then 'backup_ready'
  when ${p.remainingPercent} <= 25 then 'low_stock' else 'in_use' end`;

/** Expiry from opened date + PAO; null until the product is opened. */
const paoExpiresOn = sql<string | null>`(${p.openedOn} + make_interval(months => ${p.paoMonths}))::date`;
/** The earlier of the printed expiry and the PAO date (least() ignores nulls). */
export const effectiveExpiresOn = sql<string | null>`least(${p.expiresOn}, ${paoExpiresOn})`;

export const productColumns = () => ({
  id: p.id, brand: p.brand, name: p.name, categoryId: p.categoryId, categoryName: sql<string | null>`(select ${c.name} from ${c} where ${c.id} = ${p.categoryId})`,
  quantity: p.quantity, remainingPercent: p.remainingPercent, isBackup: p.isBackup, status: productStatus,
  openedOn: p.openedOn, paoMonths: p.paoMonths, paoExpiresOn, expiresOn: p.expiresOn, effectiveExpiresOn,
  price: p.price, storeId: p.storeId, note: p.note, createdAt: p.createdAt,
});

const storeRef = (householdId: string, v: unknown) =>
  assertOwnedRef(s, householdId, v as string | null | undefined, "storeId", "Store");
const categoryRef = (householdId: string, v: unknown) =>
  assertOwnedRef(c, householdId, v as string | null | undefined, "categoryId", "Category");

export const products = defineCrud({
  name: "beauty.products",
  label: "Product",
  table: p,
  columns: productColumns,
  create: productCreate,
  update: productUpdate,
  query: productQuery,
  filter: (q) =>
    and(
      q.categoryId ? eq(p.categoryId, q.categoryId) : undefined,
      q.status ? sql`${productStatus} = ${q.status}` : undefined,
      q.expiresBy ? lte(effectiveExpiresOn, q.expiresBy) : undefined,
    ),
  orderBy: () => [sql`${productStatus} = 'out_of_stock'`, asc(p.brand), asc(p.name)],
  check: async ({ householdId }, input) => {
    await storeRef(householdId, input.storeId);
    await categoryRef(householdId, input.categoryId);
  },
  activity: { iconSlug: "sparkle", created: (r) => `New product: ${r.name}` },
});

export const wishlist = defineCrud({
  name: "beauty.wishlist",
  label: "Wishlist item",
  table: w,
  columns: () => ({
    id: w.id, brand: w.brand, name: w.name, categoryId: w.categoryId, priority: w.priority,
    estimatedPrice: w.estimatedPrice, storeId: w.storeId, note: w.note, createdAt: w.createdAt,
  }),
  create: wishlistCreate,
  update: wishlistUpdate,
  // restock_soon first, then high, then want
  orderBy: () => [sql`array_position(array['restock_soon','high','want'], ${w.priority}::text)`, asc(w.brand), asc(w.name)],
  check: async ({ householdId }, input) => {
    await storeRef(householdId, input.storeId);
    await categoryRef(householdId, input.categoryId);
  },
});

export const stores = defineCrud({
  name: "beauty.stores",
  label: "Store",
  table: s,
  columns: () => ({
    id: s.id, name: s.name, kind: s.kind, platform: s.platform, note: s.note,
    productCount: sql<number>`(select count(*)::int from ${p} where ${p.storeId} = ${s.id} and ${p.deletedAt} is null)`,
    wishlistCount: sql<number>`(select count(*)::int from ${w} where ${w.storeId} = ${s.id} and ${w.deletedAt} is null)`,
  }),
  create: storeCreate,
  update: storeUpdate,
  orderBy: () => [asc(s.name)],
  conflictMessage: "A store with that name already exists",
  canDelete: async ({ householdId }, id) => {
    const [prod] = await db.select({ x: p.id }).from(p).where(and(forHousehold(p, householdId), eq(p.storeId, id))).limit(1);
    const [wish] = await db.select({ x: w.id }).from(w).where(and(forHousehold(w, householdId), eq(w.storeId, id))).limit(1);
    if (prod || wish) throw new ConflictError("This store is linked to products or wishlist items. Unlink them first.");
  },
});

export const categories = defineCrud({
  name: "beauty.categories",
  label: "Category",
  table: c,
  columns: () => ({
    id: c.id, name: c.name, iconSlug: c.iconSlug, sortOrder: c.sortOrder,
    productCount: sql<number>`(select count(*)::int from ${p} where ${p.categoryId} = ${c.id} and ${p.deletedAt} is null)`,
    lowStockCount: sql<number>`(select count(*)::int from ${p} where ${p.categoryId} = ${c.id} and ${p.deletedAt} is null
      and not ${p.isBackup} and (${p.remainingPercent} <= 25 or ${p.quantity} = 0))`,
  }),
  create: categoryCreate,
  update: categoryUpdate,
  orderBy: () => [asc(c.sortOrder), asc(c.name)],
  conflictMessage: "A category with that name already exists",
  canDelete: async ({ householdId }, id) => {
    const [prod] = await db.select({ x: p.id }).from(p).where(and(forHousehold(p, householdId), eq(p.categoryId, id))).limit(1);
    const [wish] = await db.select({ x: w.id }).from(w).where(and(forHousehold(w, householdId), eq(w.categoryId, id))).limit(1);
    if (prod || wish) throw new ConflictError("This category still has products or wishlist items. Move them first.");
  },
});
