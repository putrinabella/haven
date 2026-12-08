import "server-only";
import { and, asc, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import type { z } from "zod";
import { db } from "@/db";
import { recordActivity } from "@/server/activity";
import { assertOwnedRef, containsPattern, defineCrud } from "@/server/crud";
import { ConflictError, NotFoundError, ValidationError } from "@/server/errors";
import { sumMoney } from "@/server/money-core";
import { localDay } from "@/server/push-core";
import { forHousehold } from "@/server/soft-delete";
import { expenseInsert } from "@/features/finance/server/expense";
import { lifeBuyItems } from "@/features/life/schema";
import { costPerMonth } from "../beauty-core";
import {
  beautyBrands as b,
  beautyCategories as c,
  beautyProducts as p,
  beautyProductUnits as u,
  beautyWishlist as w,
} from "../schema";
import {
  addStockBody,
  brandCreate,
  haulBody,
  brandQuery,
  brandUpdate,
  category as builtInCategory,
  customCategoryCreate,
  customCategoryUpdate,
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
/**
 * The category key the API shows: the household category's id while it exists, else the built-in
 * category ("other" for items in a deleted household category).
 */
const categoryKeySql = (t: typeof p | typeof w) =>
  subquery(sql<string>`coalesce((select ${c.id}::text from ${c} where ${c.id} = ${t.customCategoryId} and ${c.deletedAt} is null), ${t.category}::text)`);
export const productCategorySql = categoryKeySql(p);
export const wishCategorySql = categoryKeySql(w);
const wishStoreUrlSql = subquery(sql<string | null>`(select ${b.storeUrl} from ${b} where ${b.id} = ${w.brandId})`);

export const productColumns = () => ({
  id: p.id,
  barcode: p.barcode,
  brandId: p.brandId,
  brand: productBrandSql,
  /** The brand's purchase link, if it has one. */
  brandStoreUrl: productStoreUrlSql,
  name: p.name,
  /** A built-in category ("serum") or the id of one of the household's own. */
  category: productCategorySql,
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
  closedOn: u.closedOn,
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

const BUILT_IN: ReadonlySet<string> = new Set(builtInCategory.options);
type CategoryCols = { category: z.infer<typeof builtInCategory>; customCategoryId: string | null };

/**
 * `category` is a built-in category or the id of one of the household's own; the row stores the
 * latter as `customCategoryId` with `category` "other" (where it falls back if that one is deleted).
 */
async function categoryToCols(ctx: Ctx, input: Row): Promise<CategoryCols | undefined> {
  const v = input.category;
  if (typeof v !== "string") return undefined;
  if (BUILT_IN.has(v)) return { category: v as CategoryCols["category"], customCategoryId: null };
  const [row] = await db
    .select({ id: c.id })
    .from(c)
    .where(and(forHousehold(c, ctx.householdId), eq(c.id, v)))
    .limit(1);
  if (!row) throw new ValidationError("Invalid reference", { category: ["Category not found in this household"] });
  return { category: "other", customCategoryId: v };
}

/** `brand` (a name) becomes `brandId`; `stock` is handled by the caller. */
const brandToId = async (ctx: Ctx, input: Row) =>
  typeof input.brand === "string" ? { brandId: await resolveBrand(ctx, input.brand) } : undefined;
/** Brand name to id, category key to its columns. */
const brandAndCategory = async (ctx: Ctx, input: Row) => ({ ...(await brandToId(ctx, input)), ...(await categoryToCols(ctx, input)) });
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
  trash: { title: () => subquery(sql<string>`coalesce((select ${b.name} from ${b} where ${b.id} = ${p.brandId}) || ' ', '') || ${p.name}`) },
  columns: productColumns,
  create: productCreate,
  update: productUpdate,
  query: productQuery,
  paginate: true,
  filter: (q) =>
    and(
      productSearch(q.search),
      q.category ? sql`${productCategorySql} = ${q.category}` : undefined,
      q.barcode ? eq(p.barcode, q.barcode) : undefined,
      q.brandId ? eq(p.brandId, q.brandId) : undefined,
      q.lowStock ? sql`${isLowStockSql} = true` : undefined,
    ),
  orderBy: () => [asc(p.category), sql`lower(${productBrandSql})`, asc(p.name)],
  check: brandAndCategory,
  toRow: withoutBrand,
  activity: { iconSlug: "sparkle", created: (r) => `New product: ${r.name}` },
});

type StockInput = Partial<z.infer<typeof addStockBody>>;
type ProductInput = Omit<z.infer<typeof haulBody>["create"][number], "stock"> & { stock?: StockInput };
type Batch = Parameters<typeof db.batch>[0];
type Op = Batch[number];

/** One write, or several that must all happen or none (neon-http has no interactive transactions). */
async function runAll(ops: Op[]) {
  if (ops.length === 1) await ops[0];
  else if (ops.length) await db.batch(ops as unknown as Batch);
}

/** `quantity` units of a product; empty fields fall back to the product's defaults. */
function unitRows(ctx: Ctx, product: { id: string; defaultPaoMonths: number | null; defaultPrice: string | null }, stock: StockInput) {
  const status = stock.status ?? "backup";
  return Array.from({ length: stock.quantity ?? 1 }, () => ({
    id: crypto.randomUUID(),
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

/** What the units cost together (null prices count as nothing). */
const unitsTotal = (rows: { price: string | null }[]) => sumMoney(rows.map((r) => r.price));

async function productOut(ctx: Ctx, id: string) {
  const [row] = await db
    .select(productColumns())
    .from(p)
    .where(and(forHousehold(p, ctx.householdId), eq(p.id, id)))
    .limit(1);
  if (!row) throw new NotFoundError("Product not found");
  return row;
}

/** One shelf entry per barcode: a second "new product" for it would split its stock in two. */
async function assertNewBarcodes(ctx: Ctx, codes: (string | null | undefined)[]) {
  const list = codes.filter((c): c is string => !!c);
  if (new Set(list).size !== list.length)
    throw new ValidationError("The same barcode is in the list twice", { create: ["Duplicate barcode"] });
  if (!list.length) return;
  const [taken] = await db
    .select({ name: p.name })
    .from(p)
    .where(and(forHousehold(p, ctx.householdId), inArray(p.barcode, list)))
    .limit(1);
  if (taken)
    throw new ConflictError(`${taken.name} already has this barcode. Add stock to it instead.`);
}

/** The inserts for a new product (its brand found or created by name) and its first stock. */
async function productInserts(ctx: Ctx, input: ProductInput) {
  const brandId = await resolveBrand(ctx, input.brand);
  const cat = (await categoryToCols(ctx, input))!;
  const id = crypto.randomUUID();
  const values = { ...(withoutBrand(input) as Omit<ProductInput, "brand" | "stock">), ...cat, id, brandId, householdId: ctx.householdId, createdBy: ctx.userId };
  const units = input.stock
    ? unitRows(ctx, { id, defaultPaoMonths: input.defaultPaoMonths ?? null, defaultPrice: input.defaultPrice ?? null }, input.stock)
    : [];
  const ops: Op[] = [db.insert(p).values(values)];
  if (units.length) ops.push(db.insert(u).values(units));
  return { id, ops, units };
}

/** The Finance expense for a purchase, dated the day it was bought (or today where the user is). */
const purchaseExpense = (
  ctx: Ctx,
  input: { expense?: z.infer<typeof addStockBody>["expense"]; tz: string },
  amount: string,
  description: string,
  day: string | null | undefined,
) => {
  if (!input.expense) return null;
  if (!/[1-9]/.test(amount))
    throw new ValidationError("A price is needed to record the expense", { price: ["A price is needed to record the expense"] });
  return expenseInsert(ctx, input.expense, amount, description, day ?? localDay(new Date(), input.tz), input.tz);
};

/**
 * "Create new product": the product (its brand found or created by name) and, with `stock`, its first
 * units, written together so a failure leaves nothing half made. With `expense`, also the Finance expense.
 */
export async function createProduct(ctx: Ctx, input: z.infer<typeof productCreate>) {
  await assertNewBarcodes(ctx, [input.barcode]);
  const made = await productInserts(ctx, input);
  const tx = await purchaseExpense(ctx, input, unitsTotal(made.units), `Beauty: ${input.brand} ${input.name}`, input.stock?.purchaseDate);
  await runAll(tx ? [...made.ops, tx.op] : made.ops);
  const out = await productOut(ctx, made.id);
  await recordActivity(ctx, {
    kind: "beauty.products.created",
    title: `New product: ${out.name}`,
    iconSlug: "sparkle",
    entityType: "beauty.products",
    entityId: made.id,
  });
  return { ...out, transactionId: tx?.id ?? null };
}

/** "Add stock" to an existing product: `quantity` new units (and the expense, if asked). */
export async function addStock(ctx: Ctx, productId: string, stock: z.infer<typeof addStockBody>) {
  const [product] = await db
    .select({ id: p.id, name: p.name, brand: productBrandSql, defaultPaoMonths: p.defaultPaoMonths, defaultPrice: p.defaultPrice })
    .from(p)
    .where(and(forHousehold(p, ctx.householdId), eq(p.id, productId)))
    .limit(1);
  if (!product) throw new NotFoundError("Product not found");
  const rows = unitRows(ctx, product, stock);
  const tx = await purchaseExpense(ctx, stock, unitsTotal(rows), `Beauty: ${product.brand} ${product.name}`, stock.purchaseDate);
  await runAll(tx ? [db.insert(u).values(rows), tx.op] : [db.insert(u).values(rows)]);
  const units = await db
    .select(unitColumns())
    .from(u)
    .where(inArray(u.id, rows.map((r) => r.id)));
  return { product: await productOut(ctx, product.id), units, unit: units[0], transactionId: tx?.id ?? null };
}

/**
 * A haul (several scans, saved at once): stock for products on the shelf and new products with their
 * first stock, all or nothing. With `expense`, one Finance expense for everything that has a price
 * (a product's default price when the haul gives none).
 */
export async function addHaul(ctx: Ctx, body: z.infer<typeof haulBody>) {
  const purchaseDate = body.purchaseDate ?? null;
  const ids = [...new Set(body.restock.map((r) => r.productId))];
  const known = ids.length
    ? await db
        .select({ id: p.id, defaultPaoMonths: p.defaultPaoMonths, defaultPrice: p.defaultPrice })
        .from(p)
        .where(and(forHousehold(p, ctx.householdId), inArray(p.id, ids)))
    : [];
  if (known.length !== ids.length) throw new NotFoundError("Product not found");
  await assertNewBarcodes(ctx, body.create.map((c) => c.barcode));

  const ops: Op[] = [];
  const rows: { price: string | null }[] = [];
  for (const r of body.restock) {
    const product = known.find((k) => k.id === r.productId)!;
    const units = unitRows(ctx, product, { quantity: r.quantity, purchaseDate });
    ops.push(db.insert(u).values(units));
    rows.push(...units);
  }
  // One at a time: two new products of a new brand must find the brand the first one made.
  for (const c of body.create) {
    const made = await productInserts(ctx, { ...c, stock: { ...c.stock, purchaseDate: c.stock.purchaseDate ?? purchaseDate } });
    ops.push(...made.ops);
    rows.push(...made.units);
  }
  const count = rows.length;
  const tx = await purchaseExpense(ctx, body, unitsTotal(rows), count === 1 ? "Beauty haul: 1 item" : `Beauty haul: ${count} items`, purchaseDate);
  if (tx) ops.push(tx.op);
  await runAll(ops);
  await recordActivity(ctx, {
    kind: "beauty.haul",
    title: count === 1 ? "Added 1 beauty item" : `Added ${count} beauty items`,
    iconSlug: "sparkle",
    entityType: "beauty.products",
  });
  return { units: count, created: body.create.length, restocked: body.restock.length, transactionId: tx?.id ?? null };
}

/**
 * Puts a product on the household's buy list (Life), unless it is already there and not bought yet.
 * `added` tells the two apart.
 */
export async function addToBuyList(ctx: Ctx, productId: string) {
  const [product] = await db
    .select({ name: p.name, brand: productBrandSql, defaultPrice: p.defaultPrice })
    .from(p)
    .where(and(forHousehold(p, ctx.householdId), eq(p.id, productId)))
    .limit(1);
  if (!product) throw new NotFoundError("Product not found");
  const name = `${product.brand} ${product.name}`.slice(0, 120);
  const [open] = await db
    .select({ id: lifeBuyItems.id })
    .from(lifeBuyItems)
    .where(
      and(
        forHousehold(lifeBuyItems, ctx.householdId),
        sql`lower(${lifeBuyItems.name}) = lower(${name})`,
        sql`${lifeBuyItems.checkedAt} is null`,
      ),
    )
    .limit(1);
  if (open) return { added: false, id: open.id, name };
  const [row] = await db
    .insert(lifeBuyItems)
    .values({ householdId: ctx.householdId, createdBy: ctx.userId, name, category: "restock", estimatedPrice: product.defaultPrice })
    .returning({ id: lifeBuyItems.id });
  await recordActivity(ctx, {
    kind: "life.buyItems.created",
    title: `Added to the buy list: ${name}`,
    iconSlug: "basket",
    entityType: "life.buyItems",
    entityId: row.id,
  });
  return { added: true, id: row.id, name };
}

const SPEND_MONTHS = 6;
/** "2026-12" for the month `back` months before the one `today` is in. */
const monthOf = (today: string, back = 0) => {
  const [y, m] = today.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 - back, 1));
  return d.toISOString().slice(0, 7);
};

/**
 * Beauty spending: what bottles cost by the month they were bought (the last six months, oldest first),
 * and what each product costs per month of use, from its used-up bottles (most expensive first).
 */
export async function beautySpend(ctx: Ctx, today: string) {
  const first = `${monthOf(today, SPEND_MONTHS - 1)}-01`;
  const boughtOn = sql`coalesce(${u.purchaseDate}, (${u.createdAt})::date)`;
  const byMonth = await db
    .select({ month: sql<string>`to_char(${boughtOn}, 'YYYY-MM')`, total: sql<string>`sum(${u.price})::text` })
    .from(u)
    .where(and(forHousehold(u, ctx.householdId), sql`${u.price} is not null`, sql`${boughtOn} between ${first}::date and ${today}::date`))
    .groupBy(sql`1`);
  const months = Array.from({ length: SPEND_MONTHS }, (_, i) => {
    const month = monthOf(today, SPEND_MONTHS - 1 - i);
    return { month, total: byMonth.find((r) => r.month === month)?.total ?? "0" };
  });

  const used = await db
    .select({ productId: u.productId, price: u.price, openedDate: u.openedDate, closedOn: u.closedOn })
    .from(u)
    .where(and(forHousehold(u, ctx.householdId), eq(u.status, "finished"), sql`${u.closedOn} is not null`));
  const productIds = [...new Set(used.map((r) => r.productId))];
  const names = productIds.length
    ? await db
        .select({ id: p.id, name: p.name, brand: productBrandSql })
        .from(p)
        .where(and(forHousehold(p, ctx.householdId), inArray(p.id, productIds)))
    : [];
  const perProduct = names
    .map((n) => ({ productId: n.id, name: n.name, brand: n.brand, ...costPerMonth(used.filter((r) => r.productId === n.id)) }))
    .filter((r): r is typeof r & { perMonth: number; bottles: number } => typeof r.perMonth === "number")
    .sort((a, b) => b.perMonth - a.perMonth);

  return {
    months,
    thisMonth: months[months.length - 1].total,
    total: sumMoney(months.map((m) => m.total)),
    costPerMonth: perProduct,
  };
}

const CLOSED = new Set(["finished", "expired", "discarded"]);

export const productUnits = defineCrud({
  name: "beauty.productUnits",
  label: "Product unit",
  table: u,
  trash: { title: () => subquery(sql<string>`(select ${p.name} from ${p} where ${p.id} = ${u.productId})`), amount: () => u.price },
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
    // Closing a bottle dates it (cost per month of use); reopening clears the date.
    if (typeof input.status !== "string" || "closedOn" in input) return;
    return { closedOn: CLOSED.has(input.status) ? sql`current_date` : null };
  },
});

export const wishlist = defineCrud({
  name: "beauty.wishlist",
  label: "Wishlist item",
  table: w,
  trash: { title: () => w.name },
  columns: () => ({
    id: w.id,
    barcode: w.barcode,
    brandId: w.brandId,
    brand: wishBrandSql,
    brandStoreUrl: wishStoreUrlSql,
    name: w.name,
    category: wishCategorySql,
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
  check: brandAndCategory,
  toRow: withoutBrand,
});

/**
 * The household's own categories. Deleting one moves its products and wishlist items to "Other"
 * (they keep the link, so restoring it from the trash brings them back).
 */
export const customCategories = defineCrud({
  name: "beauty.categories",
  label: "Category",
  table: c,
  trash: { title: () => c.name },
  columns: () => ({
    id: c.id,
    name: c.name,
    iconSlug: c.iconSlug,
  }),
  create: customCategoryCreate,
  update: customCategoryUpdate,
  orderBy: () => [sql`lower(${c.name})`],
  conflictMessage: "A category with that name already exists",
});

const inUse = (table: typeof p | typeof w) =>
  subquery(sql<number>`(select count(*)::int from ${table} where ${table.brandId} = ${b.id} and ${table.deletedAt} is null)`);

export const brands = defineCrud({
  name: "beauty.brands",
  label: "Brand",
  table: b,
  trash: { title: () => b.name },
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

