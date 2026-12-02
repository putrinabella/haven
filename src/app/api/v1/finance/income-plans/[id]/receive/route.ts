import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { occurrenceIn } from "@/features/finance/bills-core";
import { financeAccounts as a, financeIncomeReceipts as rc, financeTransactions as t, financeTransfers as tr } from "@/features/finance/schema";
import { describeIncome, listIncomeRows, receiptsFor } from "@/features/finance/server/income";
import { incomeReceiveBody } from "@/features/finance/validation";
import { recordActivity } from "@/server/activity";
import { addMonthsToMonth, monthOf, zonedDayToInstant } from "@/server/date-core";
import { isUniqueViolation } from "@/server/db-errors";
import { ConflictError, NotFoundError, ValidationError } from "@/server/errors";
import { created, defineRoute } from "@/server/route";
import { forHousehold } from "@/server/soft-delete";
import { idParam } from "@/server/validation";

/**
 * "Mark as received" (default: the oldest month not received yet). Records the money: a transfer from the
 * source account for an allowance, otherwise an income transaction. Receipt and money are one batch.
 * The accounts were checked against the plan's author when it was saved; the plan itself must be visible.
 */
export const POST = defineRoute(
  { name: "finance.incomePlans.receive", auth: "household", params: idParam, body: incomeReceiveBody },
  async ({ household, params, body }) => {
    const [plan] = await listIncomeRows(household, [params.id]);
    if (!plan) throw new NotFoundError("Income plan not found");
    const now = monthOf(body.today);
    const history = await receiptsFor(household.householdId, [plan.id], addMonthsToMonth(now, -24), addMonthsToMonth(now, 12));
    const period = body.period ?? describeIncome(plan, history, body.today, now).nextExpected?.period;
    if (!period) throw new ConflictError("Nothing to receive: recent months are all marked received");
    if (!occurrenceIn(plan, period)) throw new ValidationError("Invalid period", { period: ["The plan is not active in that month"] });
    if (history.some((r) => r.period === period)) throw new ConflictError("That month is already marked received");

    const accounts = await db
      .select({ id: a.id, isArchived: a.isArchived })
      .from(a)
      .where(and(forHousehold(a, household.householdId)));
    const live = (id: string | null) => !!id && accounts.some((x) => x.id === id && !x.isArchived);
    if (!live(plan.accountId) || (plan.fromAccountId && !live(plan.fromAccountId))) {
      throw new ConflictError("An account of this plan was archived or deleted. Edit the plan first.");
    }

    const amount = body.amount ?? plan.amount;
    const receivedOn = body.receivedOn ?? body.today;
    const occurredAt = zonedDayToInstant(receivedOn, body.tz);
    const base = { householdId: household.householdId, createdBy: household.userId };
    const transactionId = plan.fromAccountId ? null : crypto.randomUUID();
    const transferId = plan.fromAccountId ? crypto.randomUUID() : null;
    const ops = [
      transferId
        ? db.insert(tr).values({ ...base, id: transferId, fromAccountId: plan.fromAccountId!, toAccountId: plan.accountId, amount, description: plan.name, occurredAt })
        : db.insert(t).values({
            ...base, id: transactionId!, accountId: plan.accountId, categoryId: plan.categoryId!, type: "income", amount,
            scope: plan.isPrivate ? "personal" : "household", description: plan.name, occurredAt,
          }),
      db.insert(rc).values({ ...base, planId: plan.id, period, amount, receivedOn, transactionId, transferId }),
    ];
    try {
      await db.batch(ops as never);
    } catch (e) {
      if (isUniqueViolation(e)) throw new ConflictError("That month is already marked received");
      throw e;
    }
    await recordActivity(household, {
      kind: "finance.income.received", title: `${plan.name} received`, iconSlug: "arrow-down-left",
      entityType: "finance.incomePlans", entityId: plan.id, visibleTo: plan.isPrivate ? plan.receiverUserId : null,
    });
    const [receipt] = await db
      .select({ id: rc.id, planId: rc.planId, period: rc.period, amount: rc.amount, receivedOn: rc.receivedOn, transactionId: rc.transactionId, transferId: rc.transferId })
      .from(rc)
      .where(and(forHousehold(rc, household.householdId), eq(rc.planId, plan.id), eq(rc.period, period)));
    return created(receipt);
  },
);
