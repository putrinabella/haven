import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { householdMembers } from "@/db/schema";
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

/*
 * Derived money. In a sql`` template, `${table.column}` renders fully qualified ("table"."column"),
 * which is what makes these correlated subqueries safe (the Drizzle query builder omits the qualifier
 * for single-table selects). Only completed, non-deleted transactions count.
 */
const completedTx = (accountId: unknown) =>
  sql`${tx.accountId} = ${accountId} and ${tx.deletedAt} is null and ${tx.status} = 'completed'`;

/** opening balance + income - expense + transfers in - transfers out. numeric arithmetic, exact. */
export const accountBalance = sql<string>`(
  ${financeAccounts.openingBalance}
  + coalesce((select sum(case when ${tx.type} = 'income' then ${tx.amount} else -${tx.amount} end)
              from ${tx} where ${completedTx(financeAccounts.id)}), 0)
  + coalesce((select sum(${tr.amount}) from ${tr}
              where ${tr.toAccountId} = ${financeAccounts.id} and ${tr.deletedAt} is null), 0)
  - coalesce((select sum(${tr.amount}) from ${tr}
              where ${tr.fromAccountId} = ${financeAccounts.id} and ${tr.deletedAt} is null), 0)
)`;

/** Completed expenses charged to a pocket within [from, to). */
export const pocketSpent = (from: Date, to: Date) => sql<string>`coalesce((
  select sum(${tx.amount}) from ${tx}
  where ${tx.pocketId} = ${financePockets.id} and ${tx.deletedAt} is null
    and ${tx.status} = 'completed' and ${tx.type} = 'expense'
    and ${tx.occurredAt} >= ${from.toISOString()}::timestamptz and ${tx.occurredAt} < ${to.toISOString()}::timestamptz
), 0)`;

/* ---- privacy: a private account or pocket is visible to its owner only ---- */

/** Who is looking: every finance read is scoped by household AND filtered by what this member may see. */
export interface Viewer {
  householdId: string;
  userId: string;
}

export const visibleAccount = (userId: string, t: typeof financeAccounts = financeAccounts) =>
  sql`(not ${t.isPrivate} or ${t.ownerUserId} = ${userId})`;
export const visiblePocket = (userId: string, t: typeof financePockets = financePockets) =>
  sql`(not ${t.isPrivate} or ${t.ownerUserId} = ${userId})`;

/* ---- ownership guards: a foreign key proves a row exists, not that it belongs to THIS household ---- */

export async function requireAccount(v: Viewer, id: string, field?: string) {
  const [row] = await db
    .select()
    .from(financeAccounts)
    .where(and(forHousehold(financeAccounts, v.householdId), eq(financeAccounts.id, id), visibleAccount(v.userId)))
    .limit(1);
  if (!row) throw missing("Account", field);
  return row;
}
export async function requirePocket(v: Viewer, id: string, field?: string) {
  const [row] = await db
    .select()
    .from(financePockets)
    .where(and(forHousehold(financePockets, v.householdId), eq(financePockets.id, id), visiblePocket(v.userId)))
    .limit(1);
  if (!row) throw missing("Pocket", field);
  return row;
}
export async function requireCategory(householdId: string, id: string, field?: string) {
  const [row] = await db
    .select()
    .from(financeCategories)
    .where(and(forHousehold(financeCategories, householdId), eq(financeCategories.id, id)))
    .limit(1);
  if (!row) throw missing("Category", field);
  return row;
}

/**
 * Privacy rules for an account or pocket write. A private item always belongs to the member making it
 * private (you cannot hide something on someone else's behalf); an owner must be a household member.
 * Returns the owner to store.
 */
export async function resolveOwnership(
  v: Viewer,
  input: { ownerUserId?: string | null; isPrivate?: boolean },
  current?: { ownerUserId: string | null; isPrivate: boolean },
): Promise<{ ownerUserId?: string | null }> {
  const isPrivate = input.isPrivate ?? current?.isPrivate ?? false;
  let owner = input.ownerUserId === undefined ? current?.ownerUserId ?? null : input.ownerUserId;
  if (isPrivate) {
    if (owner && owner !== v.userId) throw new ValidationError("Invalid owner", { ownerUserId: ["A private item belongs to whoever makes it private"] });
    owner = v.userId;
  } else if (owner) {
    const [m] = await db
      .select({ u: householdMembers.userId })
      .from(householdMembers)
      .where(and(eq(householdMembers.householdId, v.householdId), eq(householdMembers.userId, owner)))
      .limit(1);
    if (!m) throw new ValidationError("Invalid owner", { ownerUserId: ["Not a member of this household"] });
  }
  return input.ownerUserId === undefined && input.isPrivate === undefined ? {} : { ownerUserId: owner };
}

/** A reference inside a request body is a validation problem (422); an id in the URL is a plain 404. */
const missing = (label: string, field?: string) =>
  field ? new ValidationError("Invalid reference", { [field]: [`${label} not found in this household`] }) : new NotFoundError(`${label} not found`);

/** Shared by create and update so the rules cannot diverge. */
export async function validateTransactionRefs(
  viewer: Viewer,
  v: { accountId: string; pocketId?: string | null; categoryId: string; type: "income" | "expense" },
) {
  const account = await requireAccount(viewer, v.accountId, "accountId");
  if (account.isArchived) throw new ValidationError("Invalid reference", { accountId: ["Account is archived"] });
  if (v.pocketId) await requirePocket(viewer, v.pocketId, "pocketId");
  const category = await requireCategory(viewer.householdId, v.categoryId, "categoryId");
  if (category.type !== v.type) {
    throw new ValidationError("Invalid reference", { categoryId: [`Category is for ${category.type}, not ${v.type}`] });
  }
  return { account, category };
}

/* ---- "in use" checks: soft delete would otherwise leave live rows pointing at hidden ones ---- */

const exists = async (q: Promise<unknown[]>) => (await q).length > 0;

export async function assertAccountUnused(householdId: string, id: string) {
  const used =
    (await exists(db.select({ x: tx.id }).from(tx).where(and(forHousehold(tx, householdId), eq(tx.accountId, id))).limit(1))) ||
    (await exists(
      db
        .select({ x: tr.id })
        .from(tr)
        .where(and(forHousehold(tr, householdId), sql`(${tr.fromAccountId} = ${id} or ${tr.toAccountId} = ${id})`))
        .limit(1),
    ));
  if (used) throw new ConflictError("This account has transactions. Archive it instead of deleting it.");
}
export async function assertPocketUnused(householdId: string, id: string) {
  if (await exists(db.select({ x: tx.id }).from(tx).where(and(forHousehold(tx, householdId), eq(tx.pocketId, id))).limit(1))) {
    throw new ConflictError("This pocket still has transactions. Move or delete them first.");
  }
}
export async function assertCategoryUnused(householdId: string, id: string) {
  const c = financeCategories;
  if (
    (await exists(db.select({ x: tx.id }).from(tx).where(and(forHousehold(tx, householdId), eq(tx.categoryId, id))).limit(1))) ||
    (await exists(db.select({ x: c.id }).from(c).where(and(forHousehold(c, householdId), eq(c.parentId, id))).limit(1)))
  ) {
    throw new ConflictError("This category is in use (transactions or sub-categories). Move or delete them first.");
  }
}


/* ---- savings goals: progress is derived from contributions, never stored ---- */

export const goalSaved = sql<string>`coalesce((
  select sum(${gc.amount}) from ${gc}
  where ${gc.goalId} = ${financeGoals.id} and ${gc.deletedAt} is null
), 0)`;

export async function requireGoal(householdId: string, id: string) {
  const [row] = await db
    .select()
    .from(financeGoals)
    .where(and(forHousehold(financeGoals, householdId), eq(financeGoals.id, id)))
    .limit(1);
  if (!row) throw new NotFoundError("Goal not found");
  return row;
}

export async function savedFor(goalId: string): Promise<string> {
  const [r] = await db.select({ saved: goalSaved }).from(financeGoals).where(eq(financeGoals.id, goalId));
  return r?.saved ?? "0";
}
