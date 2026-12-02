import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { occurrenceIn } from "@/features/finance/bills-core";
import { financeBillPayments as bp, financeTransactions as t } from "@/features/finance/schema";
import { describeBill, listBillRows, paymentsFor } from "@/features/finance/server/bills";
import { validateTransactionRefs } from "@/features/finance/server/resources";
import { billPayBody } from "@/features/finance/validation";
import { recordActivity } from "@/server/activity";
import { addMonthsToMonth, monthOf, zonedDayToInstant } from "@/server/date-core";
import { isUniqueViolation } from "@/server/db-errors";
import { ConflictError, NotFoundError, ValidationError } from "@/server/errors";
import { created, defineRoute } from "@/server/route";
import { forHousehold } from "@/server/soft-delete";
import { idParam } from "@/server/validation";

/**
 * "Mark as paid". Settles `period` (default: the oldest unpaid month) and, unless recordTransaction is
 * false, records the expense in the bill's pocket and category from the chosen account. Payment and
 * expense are one batch; the unique (bill, period) index makes paying the same month twice a 409.
 */
export const POST = defineRoute(
  { name: "finance.bills.pay", auth: "household", params: idParam, body: billPayBody },
  async ({ household, params, body }) => {
    const [bill] = await listBillRows(household.householdId, [params.id]);
    if (!bill) throw new NotFoundError("Bill not found");
    const now = monthOf(body.today);
    const history = await paymentsFor(household.householdId, [bill.id], addMonthsToMonth(now, -24), addMonthsToMonth(now, 12));

    const period = body.period ?? describeBill(bill, history, body.today, now).nextDue?.period;
    if (!period) throw new ConflictError("Nothing to pay: recent months are all settled");
    if (!occurrenceIn(bill, period)) throw new ValidationError("Invalid period", { period: ["The bill is not active in that month"] });
    if (history.some((p) => p.period === period)) throw new ConflictError("That month is already paid");

    const amount = body.amount ?? bill.amount;
    const paidOn = body.paidOn ?? body.today;
    const transactionId = body.recordTransaction ? crypto.randomUUID() : null;
    const ops = [];
    if (transactionId) {
      const accountId = body.accountId ?? bill.accountId;
      const categoryId = body.categoryId ?? bill.categoryId;
      const errors: Record<string, string[]> = {};
      if (!accountId) errors.accountId = ["Choose the account it was paid from"];
      if (!categoryId) errors.categoryId = ["Choose an expense category (or set one on the bill)"];
      if (Object.keys(errors).length) throw new ValidationError("Missing payment details", errors);
      await validateTransactionRefs(household, { accountId: accountId!, pocketId: bill.pocketId, categoryId: categoryId!, type: "expense" });
      ops.push(
        db.insert(t).values({
          id: transactionId, householdId: household.householdId, createdBy: household.userId, accountId: accountId!,
          pocketId: bill.pocketId, categoryId: categoryId!, type: "expense", amount, scope: "household",
          description: bill.name, occurredAt: zonedDayToInstant(paidOn, body.tz),
        }),
      );
    }
    const paymentId = crypto.randomUUID();
    ops.push(
      db.insert(bp).values({ id: paymentId, householdId: household.householdId, createdBy: household.userId, billId: bill.id, period, amount, paidOn, transactionId }),
    );
    try {
      await db.batch(ops as never);
    } catch (e) {
      if (isUniqueViolation(e)) throw new ConflictError("That month is already paid");
      throw e;
    }
    await recordActivity(household, { kind: "finance.bills.paid", title: `${bill.name} paid`, iconSlug: "check", entityType: "finance.bills", entityId: bill.id });
    const [payment] = await db
      .select({ id: bp.id, billId: bp.billId, period: bp.period, amount: bp.amount, paidOn: bp.paidOn, transactionId: bp.transactionId })
      .from(bp)
      .where(and(forHousehold(bp, household.householdId), eq(bp.id, paymentId)));
    return created(payment);
  },
);
