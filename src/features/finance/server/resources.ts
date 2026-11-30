import "server-only";
import { and, asc, desc, eq, gte, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { assertOwnedRef, defineCrud } from "@/server/crud";
import { ConflictError, NotFoundError, ValidationError } from "@/server/errors";
import { forHousehold } from "@/server/soft-delete";
import {
  financeAccounts,
  financeCategories,
  financeGoalContributions as gc,
  financeGoals,
  financePockets,
  financeTransactions as tx,
  financeTransfers as tr,
} from "../schema";
import {
  accountCreate,
  accountQuery,
  accountUpdate,
  categoryCreate,
  categoryQuery,
  categoryUpdate,
  goalCreate,
  goalQuery,
  goalUpdate,
  pocketCreate,
  pocketQuery,
  pocketUpdate,
  transactionCreate,
  transactionQuery,
  transactionUpdate,
  transferCreate,
  transferQuery,
} from "../validation";

/* ---- derived money expressions ---- */

const completedTxForAccount = (accountIdCol: unknown) =>
  sql`${tx.accountId} = ${accountIdCol} and ${tx.deletedAt} is null and ${tx.status} = 'completed'`;

/** opening balance + completed income - completed expense + incoming transfers - outgoing transfers */
export const accountBalance = sql<string>`(
  ${financeAccounts.openingBalance}
  + coalesce((
      select sum(case when ${tx.type} = 'income' then ${tx.amount} else -${tx.amount} end)
      from ${tx}
      where ${completedTxForAccount(financeAccounts.id)}
    ), 0)
  + coalesce((
      select sum(${tr.amount})
      from ${tr}
      where ${tr.toAccountId} = ${financeAccounts.id} and ${tr.deletedAt} is null
    ), 0)
  - coalesce((
      select sum(${tr.amount})
      from ${tr}
      where ${tr.fromAccountId} = ${financeAccounts.id} and ${tr.deletedAt} is null
    ), 0)
)`;

/** Completed expenses charged to a pocket within [from, to). */
export const pocketSpent = (from: Date, to: Date) => sql<string>`coalesce((
  select sum(${tx.amount})
  from ${tx}
  where ${tx.pocketId} = ${financePockets.id}
    and ${tx.deletedAt} is null
    and ${tx.status} = 'completed'
    and ${tx.type} = 'expense'
    and ${tx.occurredAt} >= ${from.toISOString()}::timestamptz
    and ${tx.occurredAt} < ${to.toISOString()}::timestamptz
), 0)`;

/** Saved so far = sum of non-deleted contributions. */
export const goalSaved = sql<string>`coalesce((
  select sum(${gc.amount})
  from ${gc}
  where ${gc.goalId} = ${financeGoals.id} and ${gc.deletedAt} is null
), 0)`;

/* ---- ownership & dependency helpers ---- */

const missing = (label: string, field?: string) =>
  field
    ? new ValidationError("Invalid reference", {
        [field]: [`${label} not found in this household`],
      })
    : new NotFoundError(`${label} not found`);

export async function requireAccount(
  householdId: string,
  id: string,
  field?: string,
) {
  const [row] = await db
    .select()
    .from(financeAccounts)
    .where(
      and(
        forHousehold(financeAccounts, householdId),
        eq(financeAccounts.id, id),
      ),
    )
    .limit(1);
  if (!row) throw missing("Account", field);
  return row;
}

export async function requirePocket(
  householdId: string,
  id: string,
  field?: string,
) {
  const [row] = await db
    .select()
    .from(financePockets)
    .where(
      and(forHousehold(financePockets, householdId), eq(financePockets.id, id)),
    )
    .limit(1);
  if (!row) throw missing("Pocket", field);
  return row;
}

export async function requireCategory(
  householdId: string,
  id: string,
  field?: string,
) {
  const [row] = await db
    .select()
    .from(financeCategories)
    .where(
      and(
        forHousehold(financeCategories, householdId),
        eq(financeCategories.id, id),
      ),
    )
    .limit(1);
  if (!row) throw missing("Category", field);
  return row;
}

export async function requireGoal(householdId: string, id: string) {
  const [row] = await db
    .select()
    .from(financeGoals)
    .where(
      and(forHousehold(financeGoals, householdId), eq(financeGoals.id, id)),
    )
    .limit(1);
  if (!row) throw new NotFoundError("Goal not found");
  return row;
}

export async function savedFor(goalId: string): Promise<string> {
  const [r] = await db
    .select({ saved: goalSaved })
    .from(financeGoals)
    .where(eq(financeGoals.id, goalId));
  return r?.saved ?? "0";
}

export async function validateTransactionRefs(
  householdId: string,
  v: {
    accountId?: string;
    pocketId?: string | null;
    categoryId?: string;
    type?: "income" | "expense";
  },
) {
  const categoryType = v.type;

  if (v.accountId) {
    const account = await requireAccount(householdId, v.accountId, "accountId");
    if (account.isArchived) {
      throw new ValidationError("Invalid reference", {
        accountId: ["Account is archived"],
      });
    }
  }

  if (v.pocketId) {
    await requirePocket(householdId, v.pocketId, "pocketId");
  }

  if (v.categoryId) {
    const category = await requireCategory(
      householdId,
      v.categoryId,
      "categoryId",
    );
    if (categoryType && category.type !== categoryType) {
      throw new ValidationError("Invalid reference", {
        categoryId: [`Category is for ${category.type}, not ${categoryType}`],
      });
    }
  }
}

export async function assertAccountUnused(householdId: string, id: string) {
  const [hasTx] = await db
    .select({ x: tx.id })
    .from(tx)
    .where(and(forHousehold(tx, householdId), eq(tx.accountId, id)))
    .limit(1);
  const [hasTr] = await db
    .select({ x: tr.id })
    .from(tr)
    .where(
      and(
        forHousehold(tr, householdId),
        sql`(${tr.fromAccountId} = ${id} or ${tr.toAccountId} = ${id})`,
      ),
    )
    .limit(1);
  if (hasTx || hasTr) {
    throw new ConflictError(
      "This account has transactions or transfers. Archive it instead of deleting it.",
    );
  }
}

export async function assertPocketUnused(householdId: string, id: string) {
  const [hasTx] = await db
    .select({ x: tx.id })
    .from(tx)
    .where(and(forHousehold(tx, householdId), eq(tx.pocketId, id)))
    .limit(1);
  if (hasTx) {
    throw new ConflictError(
      "This pocket still has transactions. Move or delete them first.",
    );
  }
}

export async function assertCategoryUnused(householdId: string, id: string) {
  const [hasTx] = await db
    .select({ x: tx.id })
    .from(tx)
    .where(and(forHousehold(tx, householdId), eq(tx.categoryId, id)))
    .limit(1);
  const [hasChild] = await db
    .select({ x: financeCategories.id })
    .from(financeCategories)
    .where(
      and(
        forHousehold(financeCategories, householdId),
        eq(financeCategories.parentId, id),
      ),
    )
    .limit(1);
  if (hasTx || hasChild) {
    throw new ConflictError(
      "This category is in use (transactions or sub-categories). Move or delete them first.",
    );
  }
}

/* ---- CRUD resources ---- */

export const accounts = defineCrud({
  name: "finance.accounts",
  label: "Account",
  table: financeAccounts,
  columns: () => ({
    id: financeAccounts.id,
    name: financeAccounts.name,
    type: financeAccounts.type,
    openingBalance: financeAccounts.openingBalance,
    balance: accountBalance,
    currency: financeAccounts.currency,
    color: financeAccounts.color,
    iconSlug: financeAccounts.iconSlug,
    isArchived: financeAccounts.isArchived,
    createdAt: financeAccounts.createdAt,
  }),
  create: accountCreate,
  update: accountUpdate,
  query: accountQuery,
  searchableColumns: () => [financeAccounts.name],
  filter: (q) =>
    and(
      q.type ? eq(financeAccounts.type, q.type) : undefined,
      q.includeArchived ? undefined : eq(financeAccounts.isArchived, false),
    ),
  orderBy: () => [asc(financeAccounts.name)],
  conflictMessage: "An account with that name already exists",
  canDelete: ({ householdId }, id) => assertAccountUnused(householdId, id),
});

export const pockets = defineCrud({
  name: "finance.pockets",
  label: "Pocket",
  table: financePockets,
  columns: () => ({
    id: financePockets.id,
    name: financePockets.name,
    monthlyBudget: financePockets.monthlyBudget,
    color: financePockets.color,
    iconSlug: financePockets.iconSlug,
    sortOrder: financePockets.sortOrder,
    createdAt: financePockets.createdAt,
  }),
  create: pocketCreate,
  update: pocketUpdate,
  query: pocketQuery,
  searchableColumns: () => [financePockets.name],
  orderBy: () => [asc(financePockets.sortOrder), asc(financePockets.name)],
  conflictMessage: "A pocket with that name already exists",
  canDelete: ({ householdId }, id) => assertPocketUnused(householdId, id),
});

export const categories = defineCrud({
  name: "finance.categories",
  label: "Category",
  table: financeCategories,
  columns: () => ({
    id: financeCategories.id,
    name: financeCategories.name,
    type: financeCategories.type,
    parentId: financeCategories.parentId,
    color: financeCategories.color,
    iconSlug: financeCategories.iconSlug,
    createdAt: financeCategories.createdAt,
  }),
  create: categoryCreate,
  update: categoryUpdate,
  query: categoryQuery,
  searchableColumns: () => [financeCategories.name],
  filter: (q) => (q.type ? eq(financeCategories.type, q.type) : undefined),
  orderBy: () => [asc(financeCategories.type), asc(financeCategories.name)],
  conflictMessage: "A category with that name already exists",
  check: async ({ householdId }, input) => {
    await assertOwnedRef(
      financeCategories,
      householdId,
      input.parentId as string | null | undefined,
      "parentId",
      "Parent category",
    );
  },
  canDelete: ({ householdId }, id) => assertCategoryUnused(householdId, id),
});

export const transactions = defineCrud({
  name: "finance.transactions",
  label: "Transaction",
  table: tx,
  columns: () => ({
    id: tx.id,
    accountId: tx.accountId,
    pocketId: tx.pocketId,
    categoryId: tx.categoryId,
    type: tx.type,
    status: tx.status,
    amount: tx.amount,
    description: tx.description,
    occurredAt: tx.occurredAt,
    createdAt: tx.createdAt,
  }),
  create: transactionCreate,
  update: transactionUpdate,
  query: transactionQuery,
  paginate: true,
  searchableColumns: () => [tx.description],
  filter: (q) =>
    and(
      q.accountId ? eq(tx.accountId, q.accountId) : undefined,
      q.pocketId ? eq(tx.pocketId, q.pocketId) : undefined,
      q.categoryId ? eq(tx.categoryId, q.categoryId) : undefined,
      q.type ? eq(tx.type, q.type) : undefined,
      q.status ? eq(tx.status, q.status) : undefined,
      q.from ? gte(tx.occurredAt, new Date(q.from)) : undefined,
      q.to ? lt(tx.occurredAt, new Date(q.to)) : undefined,
    ),
  orderBy: () => [desc(tx.occurredAt), desc(tx.createdAt)],
  check: async ({ householdId }, input) => {
    await validateTransactionRefs(householdId, {
      accountId: input.accountId as string | undefined,
      pocketId: input.pocketId as string | null | undefined,
      categoryId: input.categoryId as string | undefined,
      type: input.type as "income" | "expense" | undefined,
    });
  },
});

export const transfers = defineCrud({
  name: "finance.transfers",
  label: "Transfer",
  table: tr,
  columns: () => ({
    id: tr.id,
    fromAccountId: tr.fromAccountId,
    toAccountId: tr.toAccountId,
    amount: tr.amount,
    description: tr.description,
    occurredAt: tr.occurredAt,
    createdAt: tr.createdAt,
  }),
  create: transferCreate,
  update: transferCreate,
  query: transferQuery,
  paginate: true,
  searchableColumns: () => [tr.description],
  filter: (q) =>
    q.accountId
      ? sql`(${tr.fromAccountId} = ${q.accountId} or ${tr.toAccountId} = ${q.accountId})`
      : undefined,
  orderBy: () => [desc(tr.occurredAt), desc(tr.createdAt)],
  check: async ({ householdId }, input) => {
    const fromId = input.fromAccountId as string | undefined;
    const toId = input.toAccountId as string | undefined;
    if (fromId && toId && fromId === toId) {
      throw new ValidationError("Invalid transfer", {
        toAccountId: [
          "Destination account must be different from source account",
        ],
      });
    }
    if (fromId) {
      const fromAcc = await requireAccount(
        householdId,
        fromId,
        "fromAccountId",
      );
      if (fromAcc.isArchived) {
        throw new ValidationError("Invalid reference", {
          fromAccountId: ["Source account is archived"],
        });
      }
    }
    if (toId) {
      const toAcc = await requireAccount(householdId, toId, "toAccountId");
      if (toAcc.isArchived) {
        throw new ValidationError("Invalid reference", {
          toAccountId: ["Destination account is archived"],
        });
      }
    }
  },
});

export const goals = defineCrud({
  name: "finance.goals",
  label: "Goal",
  table: financeGoals,
  columns: () => ({
    id: financeGoals.id,
    name: financeGoals.name,
    description: financeGoals.description,
    targetAmount: financeGoals.targetAmount,
    savedAmount: goalSaved,
    targetDate: financeGoals.targetDate,
    isCompleted: financeGoals.isCompleted,
    color: financeGoals.color,
    iconSlug: financeGoals.iconSlug,
    accountId: financeGoals.accountId,
    createdAt: financeGoals.createdAt,
  }),
  create: goalCreate,
  update: goalUpdate,
  query: goalQuery,
  searchableColumns: () => [financeGoals.name, financeGoals.description],
  filter: (q) =>
    q.includeCompleted ? undefined : eq(financeGoals.isCompleted, false),
  orderBy: () => [asc(financeGoals.isCompleted), asc(financeGoals.name)],
  conflictMessage: "A goal with that name already exists",
  check: async ({ householdId }, input) => {
    await assertOwnedRef(
      financeAccounts,
      householdId,
      input.accountId as string | null | undefined,
      "accountId",
      "Account",
    );
  },
});
