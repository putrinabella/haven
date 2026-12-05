import "server-only";
import { and, asc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { recordActivity } from "@/server/activity";
import { defineCrud } from "@/server/crud";
import { zonedDayToInstant } from "@/server/date-core";
import { ValidationError } from "@/server/errors";
import { forHousehold } from "@/server/soft-delete";
import { monthsDue } from "../recurring-core";
import { financeAccounts as acc, financeRecurring as r, financeTransactions as tx } from "../schema";
import { recurringCreate, recurringUpdate } from "../validation";
import { accountIsVisible, validateTransactionRefs } from "./resources";

const columns = () => ({
  id: r.id, name: r.name, accountId: r.accountId, pocketId: r.pocketId, categoryId: r.categoryId, type: r.type,
  scope: r.scope, amount: r.amount, description: r.description, dayOfMonth: r.dayOfMonth, startsOn: r.startsOn,
  endsOn: r.endsOn, isActive: r.isActive, createdAt: r.createdAt,
});

/** Rent, subscriptions, salary: a transaction posted automatically on the same day every month. */
export const recurring = defineCrud({
  name: "finance.recurring",
  label: "Recurring transaction",
  table: r,
  trash: { title: () => r.name, amount: () => r.amount },
  columns,
  create: recurringCreate,
  update: recurringUpdate,
  orderBy: () => [asc(r.dayOfMonth), asc(r.name)],
  // Same rules as a transaction: the account must be visible to the caller, the category must match the type.
  visible: (userId) => accountIsVisible(r.accountId, userId),
  check: async (ctx, input, current) => {
    const v = { ...current, ...input } as Parameters<typeof validateTransactionRefs>[1] & {
      startsOn: string;
      endsOn?: string | null;
    };
    await validateTransactionRefs(ctx, v);
    if (v.endsOn && v.endsOn < v.startsOn)
      throw new ValidationError("Invalid dates", { endsOn: ["Must be on or after the start date"] });
  },
  activity: { iconSlug: "repeat", created: (row) => `New recurring: ${row.name}` },
});

/**
 * Posts every due month of the household's active recurring transactions (catching up a few months at most).
 * Safe to run any number of times: a unique index allows one post per rule and month, so repeats insert
 * nothing, and a post the user deleted is not re-created. Returns how many transactions were added.
 */
export async function postRecurring(householdId: string, today: string, tz: string): Promise<number> {
  const rules = await db
    .select({ ...columns(), createdBy: r.createdBy })
    .from(r)
    .innerJoin(acc, eq(acc.id, r.accountId))
    .where(
      and(
        forHousehold(r, householdId),
        eq(r.isActive, true),
        isNull(acc.deletedAt),
        eq(acc.isArchived, false),
      ),
    );
  let posted = 0;
  for (const rule of rules) {
    for (const { month, dueOn } of monthsDue(rule, today)) {
      const rows = await db
        .insert(tx)
        .values({
          householdId,
          createdBy: rule.createdBy,
          accountId: rule.accountId,
          pocketId: rule.pocketId,
          categoryId: rule.categoryId,
          type: rule.type,
          scope: rule.scope,
          amount: rule.amount,
          description: rule.description || rule.name,
          occurredAt: zonedDayToInstant(dueOn, tz),
          recurringId: rule.id,
          recurringMonth: month,
        })
        .onConflictDoNothing()
        .returning({ id: tx.id });
      if (!rows.length) continue;
      posted++;
      await recordActivity(
        { householdId, userId: rule.createdBy },
        { kind: "finance.recurring.posted", title: `Auto: ${rule.name}`, iconSlug: "repeat", entityType: "finance.transactions", entityId: rows[0]!.id },
      );
    }
  }
  return posted;
}

/** The daily job: every household with an active rule, using the UTC date (the app also posts on open). */
export async function postAllRecurring(now = new Date()): Promise<number> {
  const today = now.toISOString().slice(0, 10);
  const households = await db
    .selectDistinct({ householdId: r.householdId })
    .from(r)
    .where(and(isNull(r.deletedAt), eq(r.isActive, true)));
  let total = 0;
  for (const h of households) {
    try {
      total += await postRecurring(h.householdId, today, "UTC");
    } catch (e) {
      console.error("[recurring] household failed", h.householdId, e);
    }
  }
  return total;
}
