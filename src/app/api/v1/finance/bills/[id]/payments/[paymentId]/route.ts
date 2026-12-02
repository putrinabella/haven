import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { financeBillPayments as bp, financeTransactions as t } from "@/features/finance/schema";
import { paymentParams } from "@/features/finance/validation";
import { NotFoundError } from "@/server/errors";
import { defineRoute, noContent } from "@/server/route";
import { forHousehold, softDeleteValues } from "@/server/soft-delete";

/** Undo "mark as paid": the payment and the expense it recorded are removed together. */
export const DELETE = defineRoute({ name: "finance.bills.payments.delete", auth: "household", params: paymentParams }, async ({ household, params }) => {
  const [payment] = await db
    .select({ id: bp.id, transactionId: bp.transactionId })
    .from(bp)
    .where(and(forHousehold(bp, household.householdId), eq(bp.id, params.paymentId), eq(bp.billId, params.id)))
    .limit(1);
  if (!payment) throw new NotFoundError("Payment not found");
  const gone = softDeleteValues(household);
  await db.batch([
    db.update(bp).set(gone).where(and(forHousehold(bp, household.householdId), eq(bp.id, payment.id))),
    ...(payment.transactionId
      ? [db.update(t).set(gone).where(and(forHousehold(t, household.householdId), eq(t.id, payment.transactionId)))]
      : []),
  ] as never);
  return noContent();
});
