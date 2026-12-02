import { sql } from "drizzle-orm";
import { check, date, index, integer, pgEnum, pgTable, text, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";
// Relative imports on purpose: drizzle-kit loads this file itself and does not resolve the "@/" alias.
import { baseColumns, money } from "../../db/columns";
import { householdOwned } from "../../db/schema";
import { financeTransactions } from "../finance/schema";

export const assetCategory = pgEnum("asset_category", ["electronics", "kitchen", "gadget", "furniture", "vehicle", "other"]);
export const assetServiceKind = pgEnum("asset_service_kind", ["routine", "repair", "part_replacement", "cleaning", "other"]);

/**
 * Things the household owns (TV, fridge, AC), with warranty and service schedule. Each gets a label code
 * HAV-0001 for its printed QR sticker. Warranty end and next service are derived (assets-core.ts).
 */
export const assets = pgTable(
  "assets",
  {
    ...baseColumns(),
    ...householdOwned(),
    /** Label number. Unique per household INCLUDING deleted rows, so a printed label is never reused. */
    codeNumber: integer("code_number").notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    brandModel: varchar("brand_model", { length: 120 }),
    category: assetCategory("category").default("other").notNull(),
    location: varchar("location", { length: 80 }),
    purchasedOn: date("purchased_on").notNull(),
    price: money("price"),
    store: varchar("store", { length: 120 }),
    warrantyMonths: integer("warranty_months"),
    serialNumber: varchar("serial_number", { length: 80 }),
    serviceIntervalMonths: integer("service_interval_months"),
    note: text("note"),
    /** https URL only. */
    photoUrl: text("photo_url"),
  },
  (t) => [
    uniqueIndex("assets_household_code_uq").on(t.householdId, t.codeNumber),
    index("assets_household_category_idx").on(t.householdId, t.category),
    check("assets_price_nonneg", sql`${t.price} IS NULL OR ${t.price} >= 0`),
    check("assets_warranty_range", sql`${t.warrantyMonths} IS NULL OR ${t.warrantyMonths} BETWEEN 0 AND 240`),
    check("assets_service_range", sql`${t.serviceIntervalMonths} IS NULL OR ${t.serviceIntervalMonths} BETWEEN 0 AND 120`),
  ],
);

export const assetServices = pgTable(
  "asset_services",
  {
    ...baseColumns(),
    ...householdOwned(),
    assetId: uuid("asset_id")
      .notNull()
      .references(() => assets.id),
    kind: assetServiceKind("kind").default("routine").notNull(),
    servicedOn: date("serviced_on").notNull(),
    cost: money("cost"),
    provider: varchar("provider", { length: 120 }),
    note: text("note"),
    /** The expense recorded for it, if the user chose to. */
    transactionId: uuid("transaction_id").references(() => financeTransactions.id),
  },
  (t) => [
    index("asset_services_asset_idx").on(t.assetId, t.servicedOn),
    check("asset_services_cost_nonneg", sql`${t.cost} IS NULL OR ${t.cost} >= 0`),
  ],
);
