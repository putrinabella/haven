import "server-only";
import { and, asc, desc, eq, gte, isNotNull, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { assetServices } from "@/features/assets/schema";
import { assertOwnedRef, defineCrud } from "@/server/crud";
import { assertMember } from "@/server/households";
import { ConflictError, NotFoundError, ValidationError } from "@/server/errors";
import { forHousehold, restoreValues } from "@/server/soft-delete";
import {
  financeAccounts,
  financeBillPayments,
  financeCategories,
  financeGoalContributions as gc,
  financeGoals,
  financeIncomeReceipts,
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
import { subquery } from "@/server/sql-core";

/* ---- derived money expressions ---- */

const completedTxForAccount = (accountIdCol: unknown) =>
  sql`${tx.accountId} = ${accountIdCol} and ${tx.deletedAt} is null and ${tx.status} = 'completed'`;

/** opening balance + completed income - completed expense + incoming transfers - outgoing transfers */
export const accountBalance = subquery(sql<string>`(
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
)`);

/** Completed expenses charged to a pocket within [from, to). */
export const pocketSpent = (from: Date, to: Date) => subquery(sql<string>`coalesce((
  select sum(${tx.amount})
  from ${tx}
  where ${tx.pocketId} = ${financePockets.id}
    and ${tx.deletedAt} is null
    and ${tx.status} = 'completed'
    and ${tx.type} = 'expense'
    and ${tx.occurredAt} >= ${from.toISOString()}::timestamptz
    and ${tx.occurredAt} < ${to.toISOString()}::timestamptz
), 0)`);

/** Saved so far = sum of non-deleted contributions. */
export const goalSaved = subquery(sql<string>`coalesce((
  select sum(${gc.amount})
  from ${gc}
  where ${gc.goalId} = ${financeGoals.id} and ${gc.deletedAt} is null
), 0)`);

/* ---- privacy: a private account or pocket is visible to its owner only ---- */

/** Who is looking: every finance read is scoped by household AND filtered by what this member may see. */
export interface Viewer {
  householdId: string;
  userId: string;
}

export const visibleAccount = (
  userId: string,
  t: typeof financeAccounts = financeAccounts,
) => sql`(not ${t.isPrivate} or ${t.ownerUserId} = ${userId})`;

export const visiblePocket = (
  userId: string,
  t: typeof financePockets = financePockets,
) => sql`(not ${t.isPrivate} or ${t.ownerUserId} = ${userId})`;

/** True when the account with this id is visible (used by rows that point at an account). */
export const accountIsVisible = (accountIdCol: unknown, userId: string) =>
  sql`exists (select 1 from ${financeAccounts} where ${financeAccounts.id} = ${accountIdCol} and ${visibleAccount(userId)})`;

/** A transaction is visible when its account is. */
export const visibleTransaction = (userId: string) =>
  accountIsVisible(tx.accountId, userId);

/** A transfer is visible when either of its accounts is. */
export const visibleTransfer = (userId: string) =>
  sql`(${accountIsVisible(tr.fromAccountId, userId)} or ${accountIsVisible(tr.toAccountId, userId)})`;

/**
 * Privacy rules for an account or pocket write. A private item always belongs to the member making it
 * private (you cannot hide something on someone else's behalf); an owner must be a household member.
 * Returns the owner to store.
 */
export async function resolveOwnership(
  v: Viewer,
  input: { ownerUserId?: unknown; isPrivate?: unknown },
  current?: { ownerUserId?: unknown; isPrivate?: unknown },
): Promise<{ ownerUserId?: string | null }> {
  if (input.ownerUserId === undefined && input.isPrivate === undefined)
    return {};
  const isPrivate = Boolean(input.isPrivate ?? current?.isPrivate ?? false);
  let owner = (
    input.ownerUserId === undefined ? current?.ownerUserId : input.ownerUserId
  ) as string | null | undefined;
  if (isPrivate) {
    if (owner && owner !== v.userId) {
      throw new ValidationError("Invalid owner", {
        ownerUserId: ["A private item belongs to whoever makes it private"],
      });
    }
    owner = v.userId;
  } else if (owner) {
    await assertMember(v.householdId, owner, "ownerUserId");
  }
  return { ownerUserId: owner ?? null };
}

/* ---- ownership & dependency helpers ---- */

/** A reference inside a request body is a validation problem (422); an id in the URL is a plain 404. */
const missing = (label: string, field?: string) =>
  field
    ? new ValidationError("Invalid reference", {
        [field]: [`${label} not found in this household`],
      })
    : new NotFoundError(`${label} not found`);

export async function requireAccount(v: Viewer, id: string, field?: string) {
  const [row] = await db
    .select()
    .from(financeAccounts)
    .where(
      and(
        forHousehold(financeAccounts, v.householdId),
        eq(financeAccounts.id, id),
        visibleAccount(v.userId),
      ),
    )
    .limit(1);
  if (!row) throw missing("Account", field);
  return row;
}

export async function requirePocket(v: Viewer, id: string, field?: string) {
  const [row] = await db
    .select()
    .from(financePockets)
    .where(
      and(
        forHousehold(financePockets, v.householdId),
        eq(financePockets.id, id),
        visiblePocket(v.userId),
      ),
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

/** Shared by create and update (with the current row merged in) so the rules cannot diverge. */
export async function validateTransactionRefs(
  v: Viewer,
  t: {
    accountId: string;
    pocketId?: string | null;
    categoryId: string;
    type: "income" | "expense";
  },
) {
  const account = await requireAccount(v, t.accountId, "accountId");
  if (account.isArchived) {
    throw new ValidationError("Invalid reference", {
      accountId: ["Account is archived"],
    });
  }
  if (t.pocketId) await requirePocket(v, t.pocketId, "pocketId");
  const category = await requireCategory(
    v.householdId,
    t.categoryId,
    "categoryId",
  );
  if (category.type !== t.type) {
    throw new ValidationError("Invalid reference", {
      categoryId: [`Category is for ${category.type}, not ${t.type}`],
    });
  }
  return { account, category };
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
  trash: { title: () => financeAccounts.name },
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
    ownerUserId: financeAccounts.ownerUserId,
    isPrivate: financeAccounts.isPrivate,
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
  visible: (userId) => visibleAccount(userId),
  check: (ctx, input, current) => resolveOwnership(ctx, input, current),
  canDelete: ({ householdId }, id) => assertAccountUnused(householdId, id),
});

export const pockets = defineCrud({
  name: "finance.pockets",
  label: "Pocket",
  table: financePockets,
  trash: { title: () => financePockets.name },
  columns: () => ({
    id: financePockets.id,
    name: financePockets.name,
    monthlyBudget: financePockets.monthlyBudget,
    color: financePockets.color,
    iconSlug: financePockets.iconSlug,
    sortOrder: financePockets.sortOrder,
    ownerUserId: financePockets.ownerUserId,
    isPrivate: financePockets.isPrivate,
    createdAt: financePockets.createdAt,
  }),
  create: pocketCreate,
  update: pocketUpdate,
  query: pocketQuery,
  searchableColumns: () => [financePockets.name],
  orderBy: () => [asc(financePockets.sortOrder), asc(financePockets.name)],
  conflictMessage: "A pocket with that name already exists",
  visible: (userId) => visiblePocket(userId),
  check: (ctx, input, current) => resolveOwnership(ctx, input, current),
  canDelete: ({ householdId }, id) => assertPocketUnused(householdId, id),
});

export const categories = defineCrud({
  name: "finance.categories",
  label: "Category",
  table: financeCategories,
  trash: { title: () => financeCategories.name },
  columns: () => ({
    id: financeCategories.id,
    name: financeCategories.name,
    type: financeCategories.type,
    parentId: financeCategories.parentId,
    color: financeCategories.color,
    iconSlug: financeCategories.iconSlug,
    monthlyBudget: financeCategories.monthlyBudget,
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
  // Listed by its note, or its category when there is none.
  trash: {
    title: () => subquery(sql<string | null>`coalesce(nullif(${tx.description}, ''), (select ${financeCategories.name} from ${financeCategories} where ${financeCategories.id} = ${tx.categoryId}))`),
    amount: () => tx.amount,
  },
  // The bill payment or income receipt its delete took along still points at it.
  purgeDependents: (ctx, id) => [
    db.delete(financeBillPayments).where(and(eq(financeBillPayments.householdId, ctx.householdId), eq(financeBillPayments.transactionId, id), isNotNull(financeBillPayments.deletedAt))),
    db.delete(financeIncomeReceipts).where(and(eq(financeIncomeReceipts.householdId, ctx.householdId), eq(financeIncomeReceipts.transactionId, id), isNotNull(financeIncomeReceipts.deletedAt))),
  ],
  columns: () => ({
    id: tx.id,
    accountId: tx.accountId,
    pocketId: tx.pocketId,
    categoryId: tx.categoryId,
    type: tx.type,
    status: tx.status,
    scope: tx.scope,
    amount: tx.amount,
    description: tx.description,
    receiptUrl: tx.receiptUrl,
    occurredAt: tx.occurredAt,
    recurringId: tx.recurringId,
    createdBy: tx.createdBy,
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
      q.scope ? eq(tx.scope, q.scope) : undefined,
      q.from ? gte(tx.occurredAt, q.from) : undefined,
      q.to ? lt(tx.occurredAt, q.to) : undefined,
    ),
  orderBy: () => [desc(tx.occurredAt), desc(tx.createdAt)],
  visible: visibleTransaction,
  check: async (ctx, input, current) => {
    const t = { ...current, ...input } as Parameters<
      typeof validateTransactionRefs
    >[1];
    await validateTransactionRefs(ctx, t);
  },
  // A bill payment or income receipt recorded by this transaction is undone with it; an asset service
  // keeps its history and only stops pointing at the expense.
  cascade: (ctx, id, _row, gone) => {
    return [
      db
        .update(financeBillPayments)
        .set(gone)
        .where(
          and(
            forHousehold(financeBillPayments, ctx.householdId),
            eq(financeBillPayments.transactionId, id),
          ),
        ),
      db
        .update(financeIncomeReceipts)
        .set(gone)
        .where(
          and(
            forHousehold(financeIncomeReceipts, ctx.householdId),
            eq(financeIncomeReceipts.transactionId, id),
          ),
        ),
      db
        .update(assetServices)
        .set({ transactionId: null })
        .where(
          and(
            forHousehold(assetServices, ctx.householdId),
            eq(assetServices.transactionId, id),
          ),
        ),
    ];
  },
  // Undo brings the payment and receipt back; an asset service stays unlinked from the expense.
  uncascade: (ctx, id, at) => [
    db
      .update(financeBillPayments)
      .set(restoreValues())
      .where(
        and(
          eq(financeBillPayments.householdId, ctx.householdId),
          eq(financeBillPayments.transactionId, id),
          eq(financeBillPayments.deletedAt, at),
        ),
      ),
    db
      .update(financeIncomeReceipts)
      .set(restoreValues())
      .where(
        and(
          eq(financeIncomeReceipts.householdId, ctx.householdId),
          eq(financeIncomeReceipts.transactionId, id),
          eq(financeIncomeReceipts.deletedAt, at),
        ),
      ),
  ],
});

export const transfers = defineCrud({
  name: "finance.transfers",
  label: "Transfer",
  table: tr,
  trash: { title: () => tr.description, amount: () => tr.amount },
  // The allowance receipt its delete took along still points at it.
  purgeDependents: (ctx, id) => [
    db.delete(financeIncomeReceipts).where(and(eq(financeIncomeReceipts.householdId, ctx.householdId), eq(financeIncomeReceipts.transferId, id), isNotNull(financeIncomeReceipts.deletedAt))),
  ],
  columns: () => ({
    id: tr.id,
    fromAccountId: tr.fromAccountId,
    toAccountId: tr.toAccountId,
    amount: tr.amount,
    description: tr.description,
    occurredAt: tr.occurredAt,
    createdBy: tr.createdBy,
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
  visible: visibleTransfer,
  // Both accounts must be visible to whoever records the transfer, live, and in the same currency.
  check: async (ctx, input) => {
    const fromId = input.fromAccountId as string;
    const toId = input.toAccountId as string;
    if (fromId === toId) {
      throw new ValidationError("Invalid transfer", {
        toAccountId: [
          "Destination account must be different from source account",
        ],
      });
    }
    const from = await requireAccount(ctx, fromId, "fromAccountId");
    const to = await requireAccount(ctx, toId, "toAccountId");
    if (from.isArchived) {
      throw new ValidationError("Invalid reference", {
        fromAccountId: ["Source account is archived"],
      });
    }
    if (to.isArchived) {
      throw new ValidationError("Invalid reference", {
        toAccountId: ["Destination account is archived"],
      });
    }
    if (from.currency !== to.currency) {
      throw new ValidationError("Invalid transfer", {
        toAccountId: ["Accounts use different currencies"],
      });
    }
  },
  // An allowance receipt recorded by this transfer is undone with it.
  cascade: (ctx, id, _row, gone) => [
    db
      .update(financeIncomeReceipts)
      .set(gone)
      .where(
        and(
          forHousehold(financeIncomeReceipts, ctx.householdId),
          eq(financeIncomeReceipts.transferId, id),
        ),
      ),
  ],
  uncascade: (ctx, id, at) => [
    db
      .update(financeIncomeReceipts)
      .set(restoreValues())
      .where(
        and(
          eq(financeIncomeReceipts.householdId, ctx.householdId),
          eq(financeIncomeReceipts.transferId, id),
          eq(financeIncomeReceipts.deletedAt, at),
        ),
      ),
  ],
});

export const goals = defineCrud({
  name: "finance.goals",
  label: "Goal",
  table: financeGoals,
  trash: { title: () => financeGoals.name },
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
  check: async (ctx, input) => {
    if (typeof input.accountId === "string")
      await requireAccount(ctx, input.accountId, "accountId");
  },
});
