import { sql } from "drizzle-orm";
import {
  boolean,
  char,
  check,
  date,
  foreignKey,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
// Relative imports on purpose: drizzle-kit loads this file itself and does not resolve the "@/" alias.
import { activeOnly, baseColumns, money } from "../../db/columns";
import { householdOwned } from "../../db/schema";

export const accountType = pgEnum("finance_account_type", [
  "cash",
  "bank",
  "ewallet",
  "credit_card",
  "investment",
]);

export const categoryType = pgEnum("finance_category_type", [
  "income",
  "expense",
]);

export const transactionStatus = pgEnum("finance_transaction_status", [
  "pending",
  "completed",
  "cancelled",
]);

/** Where money physically sits: wallet, bank account, e-wallet, or card. */
export const financeAccounts = pgTable(
  "finance_accounts",
  {
    ...baseColumns(),
    ...householdOwned(),
    name: varchar("name", { length: 80 }).notNull(),
    type: accountType("type").notNull(),
    /** Balance on the day the account was added to Haven (may be negative, e.g., credit card). */
    openingBalance: money("opening_balance").default("0").notNull(),
    currency: char("currency", { length: 3 }).default("IDR").notNull(),
    color: varchar("color", { length: 7 }),
    iconSlug: varchar("icon_slug", { length: 40 }),
    isArchived: boolean("is_archived").default(false).notNull(),
  },
  (t) => [
    uniqueIndex("finance_accounts_household_name_uq")
      .on(t.householdId, t.name)
      .where(activeOnly(t)),
    index("finance_accounts_household_idx").on(t.householdId),
  ],
);

/** Budget envelope for planned monthly spending (e.g., "Daily Household", "Bills"). */
export const financePockets = pgTable(
  "finance_pockets",
  {
    ...baseColumns(),
    ...householdOwned(),
    name: varchar("name", { length: 80 }).notNull(),
    /** Planned spend per month; null = tracked without a fixed cap. */
    monthlyBudget: money("monthly_budget"),
    color: varchar("color", { length: 7 }),
    iconSlug: varchar("icon_slug", { length: 40 }),
    sortOrder: integer("sort_order").default(0).notNull(),
  },
  (t) => [
    uniqueIndex("finance_pockets_household_name_uq")
      .on(t.householdId, t.name)
      .where(activeOnly(t)),
    index("finance_pockets_household_idx").on(t.householdId),
    check(
      "finance_pockets_budget_nonneg",
      sql`${t.monthlyBudget} IS NULL OR ${t.monthlyBudget} >= 0`,
    ),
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
    foreignKey({
      columns: [t.parentId],
      foreignColumns: [t.id],
      name: "finance_categories_parent_fk",
    }),
    uniqueIndex("finance_categories_household_type_name_uq")
      .on(t.householdId, t.type, t.name)
      .where(activeOnly(t)),
    index("finance_categories_household_idx").on(t.householdId),
  ],
);

export const financeTransactions = pgTable(
  "finance_transactions",
  {
    ...baseColumns(),
    ...householdOwned(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => financeAccounts.id),
    pocketId: uuid("pocket_id").references(() => financePockets.id),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => financeCategories.id),
    type: categoryType("type").notNull(),
    status: transactionStatus("status").default("completed").notNull(),
    /** Always positive; `type` determines inflow vs. outflow. */
    amount: money("amount").notNull(),
    description: text("description"),
    occurredAt: timestamp("occurred_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("finance_tx_household_date_idx").on(t.householdId, t.occurredAt),
    index("finance_tx_account_idx").on(t.accountId),
    index("finance_tx_pocket_idx").on(t.pocketId),
    index("finance_tx_category_idx").on(t.categoryId),
    check("finance_tx_amount_positive", sql`${t.amount} > 0`),
  ],
);

/** Money moved between two household accounts (neutral to income/expense). */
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
    occurredAt: timestamp("occurred_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("finance_transfers_household_date_idx").on(
      t.householdId,
      t.occurredAt,
    ),
    check("finance_transfers_amount_positive", sql`${t.amount} > 0`),
    check(
      "finance_transfers_distinct_accounts",
      sql`${t.fromAccountId} <> ${t.toAccountId}`,
    ),
  ],
);

/** Shared savings target; saved total is derived from contributions. */
export const financeGoals = pgTable(
  "finance_goals",
  {
    ...baseColumns(),
    ...householdOwned(),
    name: varchar("name", { length: 80 }).notNull(),
    description: text("description"),
    targetAmount: money("target_amount").notNull(),
    targetDate: date("target_date"),
    isCompleted: boolean("is_completed").default(false).notNull(),
    color: varchar("color", { length: 7 }),
    iconSlug: varchar("icon_slug", { length: 40 }),
    accountId: uuid("account_id").references(() => financeAccounts.id),
  },
  (t) => [
    uniqueIndex("finance_goals_household_name_uq")
      .on(t.householdId, t.name)
      .where(activeOnly(t)),
    check("finance_goals_target_positive", sql`${t.targetAmount} > 0`),
  ],
);

/** Saved so far = sum of contributions (negative amounts represent withdrawals). */
export const financeGoalContributions = pgTable(
  "finance_goal_contributions",
  {
    ...baseColumns(),
    ...householdOwned(),
    goalId: uuid("goal_id")
      .notNull()
      .references(() => financeGoals.id, { onDelete: "cascade" }),
    amount: money("amount").notNull(),
    note: text("note"),
    contributedAt: timestamp("contributed_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("finance_goal_contrib_goal_idx").on(t.goalId),
    check("finance_goal_contrib_nonzero", sql`${t.amount} <> 0`),
  ],
);
