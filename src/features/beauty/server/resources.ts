import "server-only";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { assertOwnedRef, defineCrud } from "@/server/crud";
import { ConflictError } from "@/server/errors";
import { forHousehold } from "@/server/soft-delete";
import {
  beautyProducts as p,
  beautyProductUnits as u,
  beautyStores as s,
  beautyWishlist as w,
} from "../schema";
import {
  productCreate,
  productQuery,
  productUpdate,
  storeCreate,
  storeUpdate,
  unitCreate,
  unitQuery,
  unitUpdate,
  wishlistCreate,
  wishlistUpdate,
} from "../validation";

const openedCountSql = sql<number>`(select count(*)::int from ${u} where ${u.productId} = ${p.id} and ${u.status} = 'opened' and ${u.deletedAt} is null)`;
export const backupCountSql = sql<number>`(select count(*)::int from ${u} where ${u.productId} = ${p.id} and ${u.status} = 'backup' and ${u.deletedAt} is null)`;
const isLowStockSql = sql<boolean>`(${backupCountSql} < ${p.minStock})`;

export const productColumns = () => ({
  id: p.id,
  barcode: p.barcode,
  brand: p.brand,
  name: p.name,
  category: p.category,
  defaultPaoMonths: p.defaultPaoMonths,
  defaultPrice: p.defaultPrice,
  rating: p.rating,
  storeId: p.storeId,
  minStock: p.minStock,
  note: p.note,
  openedCount: openedCountSql,
  backupCount: backupCountSql,
  isLowStock: isLowStockSql,
  createdAt: p.createdAt,
});

export const unitColumns = () => ({
  id: u.id,
  productId: u.productId,
  status: u.status,
  purchaseDate: u.purchaseDate,
  expiryDate: u.expiryDate,
  openedDate: u.openedDate,
  paoMonths: u.paoMonths,
  /** Expiry date from openedDate + paoMonths; null until the unit is opened. */
  paoExpiresOn: sql<
    string | null
  >`(${u.openedDate} + make_interval(months => ${u.paoMonths}))::date`,
  price: u.price,
  storeId: u.storeId,
  createdAt: u.createdAt,
});

const storeRef = (householdId: string, v: unknown) =>
  assertOwnedRef(
    s,
    householdId,
    v as string | null | undefined,
    "storeId",
    "Store",
  );

const productRef = (householdId: string, v: unknown) =>
  assertOwnedRef(
    p,
    householdId,
    v as string | null | undefined,
    "productId",
    "Product",
  );

export const products = defineCrud({
  name: "beauty.products",
  label: "Product",
  table: p,
  columns: productColumns,
  create: productCreate,
  update: productUpdate,
  query: productQuery,
  paginate: true,
  searchableColumns: () => [p.brand, p.name, p.barcode],
  filter: (q) =>
    and(
      q.category ? eq(p.category, q.category) : undefined,
      q.barcode ? eq(p.barcode, q.barcode) : undefined,
      q.lowStock ? sql`${isLowStockSql} = true` : undefined,
    ),
  orderBy: () => [asc(p.category), asc(p.brand), asc(p.name)],
  check: ({ householdId }, input) => storeRef(householdId, input.storeId),
  activity: { iconSlug: "sparkle", created: (r) => `New product: ${r.name}` },
});

export const productUnits = defineCrud({
  name: "beauty.productUnits",
  label: "Product unit",
  table: u,
  columns: unitColumns,
  create: unitCreate,
  update: unitUpdate,
  query: unitQuery,
  filter: (q) =>
    and(
      q.productId ? eq(u.productId, q.productId) : undefined,
      q.status ? eq(u.status, q.status) : undefined,
    ),
  orderBy: () => [
    sql`array_position(array['opened','backup','finished','expired','discarded'], ${u.status}::text)`,
    desc(u.openedDate),
    desc(u.createdAt),
  ],
  check: async ({ householdId }, input) => {
    await productRef(householdId, input.productId);
    await storeRef(householdId, input.storeId);
  },
});

export const wishlist = defineCrud({
  name: "beauty.wishlist",
  label: "Wishlist item",
  table: w,
  columns: () => ({
    id: w.id,
    barcode: w.barcode,
    brand: w.brand,
    name: w.name,
    category: w.category,
    priority: w.priority,
    estimatedPrice: w.estimatedPrice,
    storeId: w.storeId,
    note: w.note,
    createdAt: w.createdAt,
  }),
  create: wishlistCreate,
  update: wishlistUpdate,
  searchableColumns: () => [w.brand, w.name, w.barcode],
  // restock_soon first, then high, then want
  orderBy: () => [
    sql`array_position(array['restock_soon','high','want'], ${w.priority}::text)`,
    asc(w.brand),
    asc(w.name),
  ],
  check: ({ householdId }, input) => storeRef(householdId, input.storeId),
});

export const stores = defineCrud({
  name: "beauty.stores",
  label: "Store",
  table: s,
  columns: () => ({
    id: s.id,
    name: s.name,
    kind: s.kind,
    platform: s.platform,
    note: s.note,
    productCount: sql<number>`(select count(*)::int from ${p} where ${p.storeId} = ${s.id} and ${p.deletedAt} is null)`,
    wishlistCount: sql<number>`(select count(*)::int from ${w} where ${w.storeId} = ${s.id} and ${w.deletedAt} is null)`,
  }),
  create: storeCreate,
  update: storeUpdate,
  searchableColumns: () => [s.name, s.platform],
  orderBy: () => [asc(s.name)],
  conflictMessage: "A store with that name already exists",
  canDelete: async ({ householdId }, id) => {
    const [prod] = await db
      .select({ x: p.id })
      .from(p)
      .where(and(forHousehold(p, householdId), eq(p.storeId, id)))
      .limit(1);
    const [unit] = await db
      .select({ x: u.id })
      .from(u)
      .where(and(forHousehold(u, householdId), eq(u.storeId, id)))
      .limit(1);
    const [wish] = await db
      .select({ x: w.id })
      .from(w)
      .where(and(forHousehold(w, householdId), eq(w.storeId, id)))
      .limit(1);
    if (prod || unit || wish) {
      throw new ConflictError(
        "This store is linked to products, units, or wishlist items. Unlink them first.",
      );
    }
  },
});
