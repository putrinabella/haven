import { sql } from "drizzle-orm";
import {
  boolean,
  char,
  check,
  foreignKey,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
  date,
} from "drizzle-orm/pg-core";
// Relative imports on purpose: drizzle-kit loads this file itself and does not resolve the "@/" alias.
import { activeOnly, baseColumns } from "../../db/columns";
import { householdOwned } from "../../db/schema";

/**
 * Finance tables. Conventions (see docs/architecture.md):
 *  - public schema with a `finance_` prefix (drizzle-kit only migrates `public` by default, and a prefix
 *    keeps tables of future modules, such as wishlist or buy list, easy to tell apart).
 *  - every table: UUID id, timestamps, soft delete (baseColumns) and household ownership (householdOwned).
 *  - money is numeric(15,2) and travels as a STRING (never a JS float).
 *  - balances are NEVER stored: they are derived from transactions and transfers, so they cannot drift.
 *  - unique names are partial indexes (activeOnly) so a soft-deleted row never blocks re-creating one.
 */
const money = (name: string) => numeric(name, { precision: 15, scale: 2 });

export const accountType = pgEnum("finance_account_type", ["cash", "bank", "ewallet", "credit_card", "investment"]);
export const categoryType = pgEnum("finance_category_type", ["income", "expense"]);
export const transactionStatus = pgEnum("finance_transaction_status", ["pending", "completed", "cancelled"]);
/** Who a spend is FOR: the household, or the person paying (their own treat). Independent of which account paid. */
export const transactionScope = pgEnum("finance_transaction_scope", ["household", "personal"]);
export const incomeKind = pgEnum("finance_income_kind", ["salary", "allowance", "bonus", "other"]);

/** Where money physically is: a wallet, a bank account, a card. */
export const financeAccounts = pgTable(
  "finance_accounts",
  {
    ...baseColumns(),
    ...householdOwned(),
    name: varchar("name", { length: 80 }).notNull(),
    type: accountType("type").notNull(),
    /** Balance on the day the account was added to Haven (may be negative, e.g. a credit card). */
    openingBalance: money("opening_balance").default("0").notNull(),
    currency: char("currency", { length: 3 }).default("IDR").notNull(),
    color: varchar("color", { length: 7 }),
    iconSlug: varchar("icon_slug", { length: 40 }),
    /** Hidden from pickers but history stays intact. Prefer this over deleting an account in use. */
    isArchived: boolean("is_archived").default(false).notNull(),
    /** Member the account belongs to (null = shared). Informational unless isPrivate. */
    ownerUserId: text("owner_user_id"),
    /** Only the owner sees it, its balance and its transactions (e.g. one partner's personal salary). */
    isPrivate: boolean("is_private").default(false).notNull(),
  },
  (t) => [
    uniqueIndex("finance_accounts_household_name_uq").on(t.householdId, t.name).where(activeOnly(t)),
    index("finance_accounts_household_idx").on(t.householdId),
    check("finance_accounts_private_has_owner", sql`NOT ${t.isPrivate} OR ${t.ownerUserId} IS NOT NULL`),
  ],
);

/** A budget envelope for planned spending ("Daily Household", "Date & Dining"). Not a place money lives. */
export const financePockets = pgTable(
  "finance_pockets",
  {
    ...baseColumns(),
    ...householdOwned(),
    name: varchar("name", { length: 80 }).notNull(),
    /** Planned spend per month; null = tracked without a budget. */
    monthlyBudget: money("monthly_budget"),
    color: varchar("color", { length: 7 }),
    iconSlug: varchar("icon_slug", { length: 40 }),
    sortOrder: integer("sort_order").default(0).notNull(),
    ownerUserId: text("owner_user_id"),
    /** A personal envelope (an allowance pocket): only the owner sees it and its spending. */
    isPrivate: boolean("is_private").default(false).notNull(),
  },
  (t) => [
    uniqueIndex("finance_pockets_household_name_uq").on(t.householdId, t.name).where(activeOnly(t)),
    index("finance_pockets_household_idx").on(t.householdId),
    check("finance_pockets_budget_nonneg", sql`${t.monthlyBudget} IS NULL OR ${t.monthlyBudget} >= 0`),
    check("finance_pockets_private_has_owner", sql`NOT ${t.isPrivate} OR ${t.ownerUserId} IS NOT NULL`),
  ],
);

export const financeCategories = pgTable(
  "finance_categories",
  {
    ...baseColumns(),
    ...householdOwned(),
    parentId: uuid("parent_id"),
    name: varchar("name", { length: 80 }).notNull(),
    type: categoryType("type").notNull(),
    color: varchar("color", { length: 7 }),
    iconSlug: varchar("icon_slug", { length: 40 }),
  },
  (t) => [
    foreignKey({ columns: [t.parentId], foreignColumns: [t.id], name: "finance_categories_parent_fk" }),
    uniqueIndex("finance_categories_household_type_name_uq").on(t.householdId, t.type, t.name).where(activeOnly(t)),
    index("finance_categories_household_idx").on(t.householdId),
  ],
);

export const financeTransactions = pgTable(
  "finance_transactions",
  {
    ...baseColumns(),
    ...householdOwned(), // createdBy = who recorded it
    accountId: uuid("account_id")
      .notNull()
      .references(() => financeAccounts.id),
    pocketId: uuid("pocket_id").references(() => financePockets.id),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => financeCategories.id),
    type: categoryType("type").notNull(),
    status: transactionStatus("status").default("completed").notNull(),
    scope: transactionScope("scope").default("household").notNull(),
    /** Always positive; `type` gives the direction. */
    amount: money("amount").notNull(),
    description: text("description"),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("finance_tx_household_date_idx").on(t.householdId, t.occurredAt),
    index("finance_tx_account_idx").on(t.accountId),
    index("finance_tx_pocket_idx").on(t.pocketId),
    index("finance_tx_category_idx").on(t.categoryId),
    check("finance_tx_amount_positive", sql`${t.amount} > 0`),
  ],
);

/** Money moved between two of the household's own accounts. Not income or expense. */
export const financeTransfers = pgTable(
  "finance_transfers",
  {
    ...baseColumns(),
    ...householdOwned(),
    fromAccountId: uuid("from_account_id")
      .notNull()
      .references(() => financeAccounts.id),
    toAccountId: uuid("to_account_id")
      .notNull()
      .references(() => financeAccounts.id),
    amount: money("amount").notNull(),
    description: text("description"),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [
    index("finance_transfers_household_date_idx").on(t.householdId, t.occurredAt),
    check("finance_transfers_amount_positive", sql`${t.amount} > 0`),
    check("finance_transfers_distinct_accounts", sql`${t.fromAccountId} <> ${t.toAccountId}`),
  ],
);

export const financeTags = pgTable(
  "finance_tags",
  {
    ...baseColumns(),
    ...householdOwned(),
    name: varchar("name", { length: 40 }).notNull(),
    color: varchar("color", { length: 7 }),
  },
  (t) => [uniqueIndex("finance_tags_household_name_uq").on(t.householdId, t.name).where(activeOnly(t))],
);

/** Pure link table: no soft delete of its own, it disappears with its transaction or tag. */
export const financeTransactionTags = pgTable(
  "finance_transaction_tags",
  {
    transactionId: uuid("transaction_id")
      .notNull()
      .references(() => financeTransactions.id, { onDelete: "cascade" }),
    tagId: uuid("tag_id")
      .notNull()
      .references(() => financeTags.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.transactionId, t.tagId] }), index("finance_tx_tags_tag_idx").on(t.tagId)],
);

/**
 * A shared savings target. Tracking only: contributions do not move money between accounts
 * (the real transfer is recorded separately), so a goal can never unbalance an account.
 */
export const financeGoals = pgTable(
  "finance_goals",
  {
    ...baseColumns(),
    ...householdOwned(),
    name: varchar("name", { length: 80 }).notNull(),
    description: text("description"),
    targetAmount: money("target_amount").notNull(),
    targetDate: date("target_date"),
    color: varchar("color", { length: 7 }),
    iconSlug: varchar("icon_slug", { length: 40 }),
    /** Where the saved money physically lives (informational; contributions never move money). */
    accountId: uuid("account_id").references(() => financeAccounts.id),
  },
  (t) => [
    uniqueIndex("finance_goals_household_name_uq").on(t.householdId, t.name).where(activeOnly(t)),
    check("finance_goals_target_positive", sql`${t.targetAmount} > 0`),
  ],
);

/** Saved so far = sum of contributions. Negative amounts are withdrawals. */
export const financeGoalContributions = pgTable(
  "finance_goal_contributions",
  {
    ...baseColumns(),
    ...householdOwned(),
    goalId: uuid("goal_id")
      .notNull()
      .references(() => financeGoals.id),
    amount: money("amount").notNull(),
    note: text("note"),
    contributedAt: timestamp("contributed_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("finance_goal_contrib_goal_idx").on(t.goalId), check("finance_goal_contrib_nonzero", sql`${t.amount} <> 0`)],
);

/**
 * A recurring monthly bill (internet, electricity token, an installment). Each month's settlement is a
 * payment row; paying can also record the expense transaction, so the bill and the ledger agree.
 */
export const financeBills = pgTable(
  "finance_bills",
  {
    ...baseColumns(),
    ...householdOwned(),
    name: varchar("name", { length: 80 }).notNull(),
    amount: money("amount").notNull(),
    /** 1-31, clamped to the month's last day. */
    dayOfMonth: integer("day_of_month").notNull(),
    startsOn: date("starts_on").notNull(),
    endsOn: date("ends_on"),
    /** Member responsible for paying (null = both / shared). */
    responsibleUserId: text("responsible_user_id"),
    pocketId: uuid("pocket_id").references(() => financePockets.id),
    categoryId: uuid("category_id").references(() => financeCategories.id),
    /** Default account to pay from. */
    accountId: uuid("account_id").references(() => financeAccounts.id),
    iconSlug: varchar("icon_slug", { length: 40 }),
    note: text("note"),
  },
  (t) => [
    index("finance_bills_household_idx").on(t.householdId),
    check("finance_bills_amount_positive", sql`${t.amount} > 0`),
    check("finance_bills_day_range", sql`${t.dayOfMonth} BETWEEN 1 AND 31`),
    check("finance_bills_end_after_start", sql`${t.endsOn} IS NULL OR ${t.endsOn} >= ${t.startsOn}`),
  ],
);

/** One per bill per month ("2026-12"). The partial unique index makes double-paying the same month impossible. */
export const financeBillPayments = pgTable(
  "finance_bill_payments",
  {
    ...baseColumns(),
    ...householdOwned(),
    billId: uuid("bill_id")
      .notNull()
      .references(() => financeBills.id),
    period: char("period", { length: 7 }).notNull(),
    amount: money("amount").notNull(),
    paidOn: date("paid_on").notNull(),
    /** The expense recorded for it, if any. Undoing the payment soft deletes it too. */
    transactionId: uuid("transaction_id").references(() => financeTransactions.id),
  },
  (t) => [
    uniqueIndex("finance_bill_payments_bill_period_uq").on(t.billId, t.period).where(activeOnly(t)),
    check("finance_bill_payments_amount_positive", sql`${t.amount} > 0`),
  ],
);

/**
 * Expected monthly income: a salary, an allowance from one partner to the other, a regular bonus.
 * Receiving it records the money: an income transaction, or (with fromAccountId) a transfer between the
 * household's own accounts, which is what an allowance is.
 */
export const financeIncomePlans = pgTable(
  "finance_income_plans",
  {
    ...baseColumns(),
    ...householdOwned(),
    name: varchar("name", { length: 80 }).notNull(),
    kind: incomeKind("kind").default("salary").notNull(),
    receiverUserId: text("receiver_user_id").notNull(),
    amount: money("amount").notNull(),
    dayOfMonth: integer("day_of_month").notNull(),
    startsOn: date("starts_on").notNull(),
    endsOn: date("ends_on"),
    /** Where the money lands. */
    accountId: uuid("account_id")
      .notNull()
      .references(() => financeAccounts.id),
    /** Set for an allowance: the money comes from another household account (recorded as a transfer). */
    fromAccountId: uuid("from_account_id").references(() => financeAccounts.id),
    /** Income category; required when there is no fromAccountId. */
    categoryId: uuid("category_id").references(() => financeCategories.id),
    /** Planned share to put into savings, 0-100. */
    savePercent: integer("save_percent"),
    /** Only the receiver sees it (a personal salary). */
    isPrivate: boolean("is_private").default(false).notNull(),
    note: text("note"),
  },
  (t) => [
    index("finance_income_plans_household_idx").on(t.householdId),
    check("finance_income_plans_amount_positive", sql`${t.amount} > 0`),
    check("finance_income_plans_day_range", sql`${t.dayOfMonth} BETWEEN 1 AND 31`),
    check("finance_income_plans_save_range", sql`${t.savePercent} IS NULL OR ${t.savePercent} BETWEEN 0 AND 100`),
    check("finance_income_plans_source", sql`${t.fromAccountId} IS NOT NULL OR ${t.categoryId} IS NOT NULL`),
  ],
);

export const financeIncomeReceipts = pgTable(
  "finance_income_receipts",
  {
    ...baseColumns(),
    ...householdOwned(),
    planId: uuid("plan_id")
      .notNull()
      .references(() => financeIncomePlans.id),
    period: char("period", { length: 7 }).notNull(),
    amount: money("amount").notNull(),
    receivedOn: date("received_on").notNull(),
    transactionId: uuid("transaction_id").references(() => financeTransactions.id),
    transferId: uuid("transfer_id").references(() => financeTransfers.id),
  },
  (t) => [
    uniqueIndex("finance_income_receipts_plan_period_uq").on(t.planId, t.period).where(activeOnly(t)),
    check("finance_income_receipts_amount_positive", sql`${t.amount} > 0`),
  ],
);
