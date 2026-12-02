import { sql } from "drizzle-orm";
import { boolean, check, date, index, integer, pgEnum, pgTable, text, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";
// Relative imports on purpose: drizzle-kit loads this file itself and does not resolve the "@/" alias.
import { activeOnly, baseColumns, money } from "../../db/columns";
import { householdOwned } from "../../db/schema";

export const beautyPriority = pgEnum("beauty_priority", ["restock_soon", "high", "want"]);
export const beautyStoreKind = pgEnum("beauty_store_kind", ["official_online", "beauty_retailer", "local_drugstore", "marketplace", "other"]);

/** Trusted places to buy from. */
export const beautyStores = pgTable(
  "beauty_stores",
  {
    ...baseColumns(),
    ...householdOwned(),
    name: varchar("name", { length: 80 }).notNull(),
    kind: beautyStoreKind("kind").default("other").notNull(),
    platform: varchar("platform", { length: 120 }),
    note: text("note"),
  },
  (t) => [uniqueIndex("beauty_stores_household_name_uq").on(t.householdId, t.name).where(activeOnly(t))],
);

/** Household-defined shelf categories ("Serum/Ampoule", "Body/Haircare"), each with an icon. */
export const beautyCategories = pgTable(
  "beauty_categories",
  {
    ...baseColumns(),
    ...householdOwned(),
    name: varchar("name", { length: 60 }).notNull(),
    iconSlug: varchar("icon_slug", { length: 40 }),
    sortOrder: integer("sort_order").default(0).notNull(),
  },
  (t) => [uniqueIndex("beauty_categories_household_name_uq").on(t.householdId, t.name).where(activeOnly(t))],
);

/** The vanity shelf. Status (in use / low stock / backup ready) and PAO expiry are derived, not stored. */
export const beautyProducts = pgTable(
  "beauty_products",
  {
    ...baseColumns(),
    ...householdOwned(),
    brand: varchar("brand", { length: 80 }).notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    categoryId: uuid("category_id").references(() => beautyCategories.id),
    /** Units on hand, including the one in use. 0 = used up (kept for history and restocking). */
    quantity: integer("quantity").default(1).notNull(),
    remainingPercent: integer("remaining_percent").default(100).notNull(),
    /** An unopened spare. */
    isBackup: boolean("is_backup").default(false).notNull(),
    /** First day of use; with paoMonths it gives the expiry (Period After Opening). */
    openedOn: date("opened_on"),
    paoMonths: integer("pao_months"),
    /** Printed expiry date (unopened). The effective expiry is the earlier of this and the PAO date. */
    expiresOn: date("expires_on"),
    price: money("price"),
    storeId: uuid("store_id").references(() => beautyStores.id),
    note: text("note"),
  },
  (t) => [
    index("beauty_products_household_category_idx").on(t.householdId, t.categoryId),
    check("beauty_products_quantity_nonneg", sql`${t.quantity} >= 0`),
    check("beauty_products_remaining_range", sql`${t.remainingPercent} BETWEEN 0 AND 100`),
    check("beauty_products_pao_range", sql`${t.paoMonths} IS NULL OR ${t.paoMonths} BETWEEN 1 AND 60`),
  ],
);

export const beautyWishlist = pgTable(
  "beauty_wishlist",
  {
    ...baseColumns(),
    ...householdOwned(),
    brand: varchar("brand", { length: 80 }).notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    categoryId: uuid("category_id").references(() => beautyCategories.id),
    priority: beautyPriority("priority").default("want").notNull(),
    estimatedPrice: money("estimated_price"),
    storeId: uuid("store_id").references(() => beautyStores.id),
    note: text("note"),
  },
  (t) => [index("beauty_wishlist_household_idx").on(t.householdId)],
);
