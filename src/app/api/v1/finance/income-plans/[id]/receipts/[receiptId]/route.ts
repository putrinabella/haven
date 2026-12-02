import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { financeIncomeReceipts as rc, financeTransactions as t, financeTransfers as tr } from "@/features/finance/schema";
import { listIncomeRows } from "@/features/finance/server/income";
import { receiptParams } from "@/features/finance/validation";
import { NotFoundError } from "@/server/errors";
import { defineRoute, noContent } from "@/server/route";
import { forHousehold, softDeleteValues } from "@/server/soft-delete";

/** Undo "mark as received": the receipt and the money it recorded are removed together. */
export const DELETE = defineRoute({ name: "finance.incomePlans.receipts.delete", auth: "household", params: receiptParams }, async ({ household, params }) => {
  const [plan] = await listIncomeRows(household, [params.id]); // visibility: a private plan's receipts are its receiver's
  if (!plan) throw new NotFoundError("Income plan not found");
  const [receipt] = await db
    .select({ id: rc.id, transactionId: rc.transactionId, transferId: rc.transferId })
    .from(rc)
    .where(and(forHousehold(rc, household.householdId), eq(rc.id, params.receiptId), eq(rc.planId, plan.id)))
    .limit(1);
  if (!receipt) throw new NotFoundError("Receipt not found");
  const gone = softDeleteValues(household);
  const hid = household.householdId;
  await db.batch([
    db.update(rc).set(gone).where(and(forHousehold(rc, hid), eq(rc.id, receipt.id))),
    ...(receipt.transactionId ? [db.update(t).set(gone).where(and(forHousehold(t, hid), eq(t.id, receipt.transactionId)))] : []),
    ...(receipt.transferId ? [db.update(tr).set(gone).where(and(forHousehold(tr, hid), eq(tr.id, receipt.transferId)))] : []),
  ] as never);
  return noContent();
});
