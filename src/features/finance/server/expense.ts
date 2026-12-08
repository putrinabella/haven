import "server-only";
import { db } from "@/db";
import { zonedDayToInstant } from "@/server/date-core";
import { financeTransactions } from "../schema";
import { validateTransactionRefs, type Viewer } from "./resources";

/**
 * The insert of an expense transaction for "also record it in Finance" (assets, services, beauty stock), checked like any transaction.
 * Returned as a batch item plus its id so the caller can insert its own row in the same batch.
 */
export async function expenseInsert(
  v: Viewer,
  target: { accountId: string; categoryId: string; pocketId?: string | null; scope: "household" | "personal" },
  amount: string,
  description: string,
  day: string,
  tz: string,
) {
  await validateTransactionRefs(v, { ...target, type: "expense" });
  const id = crypto.randomUUID();
  const op = db.insert(financeTransactions).values({
    id, householdId: v.householdId, createdBy: v.userId, accountId: target.accountId, pocketId: target.pocketId ?? null,
    categoryId: target.categoryId, type: "expense", amount, scope: target.scope, description, occurredAt: zonedDayToInstant(day, tz),
  });
  return { id, op };
}
