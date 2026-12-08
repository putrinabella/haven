import { sql } from "drizzle-orm";
import {
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { activeOnly, baseColumns, money } from "../../db/columns";
import { householdOwned, households } from "../../db/schema";

export const beautyCategory = pgEnum("beauty_category", [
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

export const beautyUnitStatus = pgEnum("beauty_unit_status", [
  "backup",
  "opened",
  "finished",
  "expired",
  "discarded",
]);

export const beautyPriority = pgEnum("beauty_priority", [
  "restock_soon",
  "high",
  "want",
]);

/**
 * Brands group the shelf (no stores: where to buy is a brand's optional link). Names are unique per
 * household, ignoring case, so "Wardah" and "wardah" are one brand.
 */
export const beautyBrands = pgTable(
  "beauty_brands",
  {
    ...baseColumns(),
    ...householdOwned(),
    name: varchar("name", { length: 80 }).notNull(),
    /** Optional purchase link: the brand's official store or a product page. */
    storeUrl: text("store_url"),
  },
  (t) => [
    uniqueIndex("beauty_brands_household_name_uq")
      .on(t.householdId, sql`lower(${t.name})`)
      .where(activeOnly(t)),
  ],
);

/**
 * The household's own categories, beside the built-in ones. A product or wishlist item in one keeps
 * `category` = "other", so it falls back there if the category is deleted. Names are unique per
 * household, ignoring case.
 */
export const beautyCategories = pgTable(
  "beauty_categories",
  {
    ...baseColumns(),
    ...householdOwned(),
    name: varchar("name", { length: 40 }).notNull(),
    iconSlug: varchar("icon_slug", { length: 40 }),
  },
  (t) => [
    uniqueIndex("beauty_categories_household_name_uq")
      .on(t.householdId, sql`lower(${t.name})`)
      .where(activeOnly(t)),
  ],
);

/** Built-in categories the household never uses: left out of the category picker. */
export const beautyHiddenCategories = pgTable(
  "beauty_hidden_categories",
  {
    householdId: uuid("household_id")
      .references(() => households.id, { onDelete: "cascade" })
      .notNull(),
    category: beautyCategory("category").notNull(),
  },
  (t) => [primaryKey({ columns: [t.householdId, t.category] })],
);

export const beautyProducts = pgTable(
  "beauty_products",
  {
    ...baseColumns(),
    ...householdOwned(),
    barcode: varchar("barcode", { length: 64 }),
    brandId: uuid("brand_id")
      .references(() => beautyBrands.id)
      .notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    category: beautyCategory("category").notNull(),
    customCategoryId: uuid("custom_category_id").references(
      () => beautyCategories.id,
    ),
    defaultPaoMonths: integer("default_pao_months"),
    defaultPrice: money("default_price"),
    rating: integer("rating"),
    minStock: integer("min_stock").default(1).notNull(),
    note: text("note"),
  },
  (t) => [
    index("beauty_products_household_category_idx").on(
      t.householdId,
      t.category,
    ),
    index("beauty_products_household_barcode_idx").on(t.householdId, t.barcode),
    index("beauty_products_brand_idx").on(t.brandId),
    check(
      "beauty_products_default_pao_range",
      sql`${t.defaultPaoMonths} IS NULL OR ${t.defaultPaoMonths} BETWEEN 1 AND 60`,
    ),
    check(
      "beauty_products_rating_range",
      sql`${t.rating} IS NULL OR ${t.rating} BETWEEN 1 AND 5`,
    ),
    check("beauty_products_min_stock_nonneg", sql`${t.minStock} >= 0`),
  ],
);

export const beautyProductUnits = pgTable(
  "beauty_product_units",
  {
    ...baseColumns(),
    ...householdOwned(),
    productId: uuid("product_id")
      .references(() => beautyProducts.id, { onDelete: "cascade" })
      .notNull(),
    status: beautyUnitStatus("status").default("backup").notNull(),
    purchaseDate: date("purchase_date"),
    expiryDate: date("expiry_date"),
    openedDate: date("opened_date"),
    paoMonths: integer("pao_months"),
    price: money("price"),
    /** Batch / lot number printed on the pack. */
    batch: varchar("batch", { length: 60 }),
    note: text("note"),
    /** The day it was used up, expired or thrown away (cost per month of use). */
    closedOn: date("closed_on"),
  },
  (t) => [
    index("beauty_product_units_product_idx").on(t.productId),
    index("beauty_product_units_household_status_idx").on(
      t.householdId,
      t.status,
    ),
    check(
      "beauty_product_units_pao_range",
      sql`${t.paoMonths} IS NULL OR ${t.paoMonths} BETWEEN 1 AND 60`,
    ),
  ],
);

export const beautyWishlist = pgTable(
  "beauty_wishlist",
  {
    ...baseColumns(),
    ...householdOwned(),
    barcode: varchar("barcode", { length: 64 }),
    brandId: uuid("brand_id")
      .references(() => beautyBrands.id)
      .notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    category: beautyCategory("category").notNull(),
    customCategoryId: uuid("custom_category_id").references(
      () => beautyCategories.id,
    ),
    priority: beautyPriority("priority").default("want").notNull(),
    estimatedPrice: money("estimated_price"),
    note: text("note"),
  },
  (t) => [index("beauty_wishlist_household_idx").on(t.householdId)],
);
