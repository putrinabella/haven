import "server-only";
import { and, asc, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import type { z } from "zod";
import { db } from "@/db";
import { recordActivity } from "@/server/activity";
import { assertOwnedRef, containsPattern, defineCrud } from "@/server/crud";
import { ConflictError, NotFoundError } from "@/server/errors";
import { forHousehold } from "@/server/soft-delete";
import {
  beautyBrands as b,
  beautyProducts as p,
  beautyProductUnits as u,
  beautyWishlist as w,
} from "../schema";
import {
  addStockBody,
  brandCreate,
  brandQuery,
  brandUpdate,
  productCreate,
  productQuery,
  productUpdate,
  unitCreate,
  unitQuery,
  unitUpdate,
  wishlistCreate,
  wishlistUpdate,
} from "../validation";
import { subquery } from "@/server/sql-core";

type Ctx = { householdId: string; userId: string };
type Row = Record<string, unknown>;

const openedCountSql = subquery(sql<number>`(select count(*)::int from ${u} where ${u.productId} = ${p.id} and ${u.status} = 'opened' and ${u.deletedAt} is null)`);
export const backupCountSql = subquery(sql<number>`(select count(*)::int from ${u} where ${u.productId} = ${p.id} and ${u.status} = 'backup' and ${u.deletedAt} is null)`);
const isLowStockSql = sql<boolean>`(${backupCountSql} < ${p.minStock})`;
/** Brand name of a product (brands are never hard deleted, so it is always there). */
export const productBrandSql = subquery(sql<string>`(select ${b.name} from ${b} where ${b.id} = ${p.brandId})`);
const productStoreUrlSql = subquery(sql<string | null>`(select ${b.storeUrl} from ${b} where ${b.id} = ${p.brandId})`);
const wishBrandSql = subquery(sql<string>`(select ${b.name} from ${b} where ${b.id} = ${w.brandId})`);
const wishStoreUrlSql = subquery(sql<string | null>`(select ${b.storeUrl} from ${b} where ${b.id} = ${w.brandId})`);

export const productColumns = () => ({
  id: p.id,
  barcode: p.barcode,
  brandId: p.brandId,
  brand: productBrandSql,
  /** The brand's purchase link, if it has one. */
  brandStoreUrl: productStoreUrlSql,
  name: p.name,
  category: p.category,
  defaultPaoMonths: p.defaultPaoMonths,
  defaultPrice: p.defaultPrice,
  rating: p.rating,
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
  batch: u.batch,
  note: u.note,
  createdAt: u.createdAt,
});

/**
 * The household's brand with this name (ignoring case and outer spaces), created if there is none yet.
 * Typing a brand is enough: no separate "add brand" step before adding a product.
 */
export async function resolveBrand(ctx: Ctx, rawName: string): Promise<string> {
  const name = rawName.trim();
  const find = async () => {
    const [row] = await db
      .select({ id: b.id })
      .from(b)
      .where(and(forHousehold(b, ctx.householdId), sql`lower(${b.name}) = lower(${name})`))
      .limit(1);
    return row?.id;
  };
  const found = await find();
  if (found) return found;
  // A concurrent insert of the same name hits the unique index; the row it made is then the answer.
  await db
    .insert(b)
    .values({ householdId: ctx.householdId, createdBy: ctx.userId, name })
    .onConflictDoNothing();
  const made = await find();
  if (!made) throw new ConflictError("Couldn't save that brand. Try again.");
  return made;
}

/** `brand` (a name) becomes `brandId`; `stock` is handled by the caller. */
const brandToId = async (ctx: Ctx, input: Row) =>
  typeof input.brand === "string" ? { brandId: await resolveBrand(ctx, input.brand) } : undefined;
const withoutBrand = (input: Row) => {
  const rest = { ...input };
  delete rest.brand;
  delete rest.stock;
  return rest;
};

const productRef = (householdId: string, v: unknown) =>
  assertOwnedRef(
    p,
    householdId,
    v as string | null | undefined,
    "productId",
    "Product",
  );

/** Search by product name, barcode or brand name. */
const productSearch = (text: string | undefined) => {
  const q = text?.trim();
  if (!q) return undefined;
  const like = containsPattern(q);
  return or(
    ilike(p.name, like),
    ilike(p.barcode, like),
    sql`exists (select 1 from ${b} where ${b.id} = ${p.brandId} and ${b.name} ilike ${like})`,
  );
};

export const products = defineCrud({
  name: "beauty.products",
  label: "Product",
  table: p,
  columns: productColumns,
  create: productCreate,
  update: productUpdate,
  query: productQuery,
  paginate: true,
  filter: (q) =>
    and(
      productSearch(q.search),
      q.category ? eq(p.category, q.category) : undefined,
      q.barcode ? eq(p.barcode, q.barcode) : undefined,
      q.brandId ? eq(p.brandId, q.brandId) : undefined,
      q.lowStock ? sql`${isLowStockSql} = true` : undefined,
    ),
  orderBy: () => [asc(p.category), sql`lower(${productBrandSql})`, asc(p.name)],
  check: brandToId,
  toRow: withoutBrand,
  activity: { iconSlug: "sparkle", created: (r) => `New product: ${r.name}` },
});

type StockInput = Partial<z.infer<typeof addStockBody>>;

/** Inserts `quantity` units of a product; empty fields fall back to the product's defaults. */
function unitRows(ctx: Ctx, product: { id: string; defaultPaoMonths: number | null; defaultPrice: string | null }, stock: StockInput) {
  const status = stock.status ?? "backup";
  return Array.from({ length: stock.quantity ?? 1 }, () => ({
    householdId: ctx.householdId,
    createdBy: ctx.userId,
    productId: product.id,
    status,
    purchaseDate: stock.purchaseDate ?? null,
    expiryDate: stock.expiryDate ?? null,
    openedDate: status === "opened" ? (stock.openedDate ?? stock.purchaseDate ?? null) : null,
    paoMonths: stock.paoMonths ?? product.defaultPaoMonths ?? null,
    price: stock.price ?? product.defaultPrice ?? null,
    batch: stock.batch ?? null,
    note: stock.note ?? null,
  }));
}

async function productOut(ctx: Ctx, id: string) {
  const [row] = await db
    .select(productColumns())
    .from(p)
    .where(and(forHousehold(p, ctx.householdId), eq(p.id, id)))
    .limit(1);
  if (!row) throw new NotFoundError("Product not found");
  return row;
}

/**
 * "Create new product": the product (its brand found or created by name) and, with `stock`, its first
 * units, written together so a failure leaves nothing half made.
 */
export async function createProduct(ctx: Ctx, input: z.infer<typeof productCreate>) {
  const brandId = await resolveBrand(ctx, input.brand);
  const id = crypto.randomUUID();
  const values = { ...(withoutBrand(input) as Omit<typeof input, "brand" | "stock">), id, brandId, householdId: ctx.householdId, createdBy: ctx.userId };
  const units = input.stock
    ? unitRows(ctx, { id, defaultPaoMonths: input.defaultPaoMonths ?? null, defaultPrice: input.defaultPrice ?? null }, input.stock)
    : [];
  const main = db.insert(p).values(values);
  if (units.length) await db.batch([main, db.insert(u).values(units)]);
  else await main;
  const out = await productOut(ctx, id);
  await recordActivity(ctx, {
    kind: "beauty.products.created",
    title: `New product: ${out.name}`,
    iconSlug: "sparkle",
    entityType: "beauty.products",
    entityId: id,
  });
  return out;
}

/** "Add stock" to an existing product: `quantity` new units. Returns the product and the new units. */
export async function addStock(ctx: Ctx, productId: string, stock: z.infer<typeof addStockBody>) {
  const [product] = await db
    .select({ id: p.id, defaultPaoMonths: p.defaultPaoMonths, defaultPrice: p.defaultPrice })
    .from(p)
    .where(and(forHousehold(p, ctx.householdId), eq(p.id, productId)))
    .limit(1);
  if (!product) throw new NotFoundError("Product not found");
  const ids = await db.insert(u).values(unitRows(ctx, product, stock)).returning({ id: u.id });
  const units = await db
    .select(unitColumns())
    .from(u)
    .where(inArray(u.id, ids.map((r) => r.id)));
  return { product: await productOut(ctx, product.id), units, unit: units[0] };
}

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
  },
});

export const wishlist = defineCrud({
  name: "beauty.wishlist",
  label: "Wishlist item",
  table: w,
  columns: () => ({
    id: w.id,
    barcode: w.barcode,
    brandId: w.brandId,
    brand: wishBrandSql,
    brandStoreUrl: wishStoreUrlSql,
    name: w.name,
    category: w.category,
    priority: w.priority,
    estimatedPrice: w.estimatedPrice,
    note: w.note,
    createdAt: w.createdAt,
  }),
  create: wishlistCreate,
  update: wishlistUpdate,
  searchableColumns: () => [w.name, w.barcode],
  // restock_soon first, then high, then want
  orderBy: () => [
    sql`array_position(array['restock_soon','high','want'], ${w.priority}::text)`,
    sql`lower(${wishBrandSql})`,
    asc(w.name),
  ],
  check: brandToId,
  toRow: withoutBrand,
});

const inUse = (table: typeof p | typeof w) =>
  subquery(sql<number>`(select count(*)::int from ${table} where ${table.brandId} = ${b.id} and ${table.deletedAt} is null)`);

export const brands = defineCrud({
  name: "beauty.brands",
  label: "Brand",
  table: b,
  columns: () => ({
    id: b.id,
    name: b.name,
    storeUrl: b.storeUrl,
    productCount: inUse(p),
    wishlistCount: inUse(w),
  }),
  create: brandCreate,
  update: brandUpdate,
  query: brandQuery,
  searchableColumns: () => [b.name],
  orderBy: () => [sql`lower(${b.name})`],
  conflictMessage: "A brand with that name already exists",
  canDelete: async ({ householdId }, id) => {
    const [used] = await db
      .select({ x: sql`1` })
      .from(p)
      .where(and(forHousehold(p, householdId), eq(p.brandId, id)))
      .union(
        db
          .select({ x: sql`1` })
          .from(w)
          .where(and(forHousehold(w, householdId), eq(w.brandId, id))),
      )
      .limit(1);
    if (used)
      throw new ConflictError(
        "This brand still has products or wishlist items. Move or delete them first.",
      );
  },
});

