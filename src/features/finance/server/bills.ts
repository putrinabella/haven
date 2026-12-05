import "server-only";
import { and, asc, gte, inArray, lte } from "drizzle-orm";
import { db } from "@/db";
import { defineCrud } from "@/server/crud";
import { addMonthsToMonth, monthOf } from "@/server/date-core";
import { ValidationError } from "@/server/errors";
import { sumMoney } from "@/server/money-core";
import { forHousehold } from "@/server/soft-delete";
import { assertMember } from "@/server/households";
import { dueStatus, nextUnpaid, occurrenceIn } from "../bills-core";
import { financeBillPayments as bp, financeBills as b } from "../schema";
import { billCreate, billUpdate } from "../validation";
import { requireAccount, requireCategory, requirePocket, type Viewer } from "./resources";

export const billColumns = () => ({
  id: b.id, name: b.name, amount: b.amount, dayOfMonth: b.dayOfMonth, startsOn: b.startsOn, endsOn: b.endsOn,
  responsibleUserId: b.responsibleUserId, pocketId: b.pocketId, categoryId: b.categoryId, accountId: b.accountId,
  iconSlug: b.iconSlug, note: b.note, createdAt: b.createdAt,
});

/** References in a bill body must be this household's (and visible to the caller); the category must be an expense one. */
async function checkBillRefs(v: Viewer, input: Record<string, unknown>) {
  await assertMember(v.householdId, input.responsibleUserId, "responsibleUserId");
  if (typeof input.pocketId === "string") await requirePocket(v, input.pocketId, "pocketId");
  if (typeof input.accountId === "string") await requireAccount(v, input.accountId, "accountId");
  if (typeof input.categoryId === "string") {
    const c = await requireCategory(v.householdId, input.categoryId, "categoryId");
    if (c.type !== "expense") throw new ValidationError("Invalid reference", { categoryId: ["A bill needs an expense category"] });
  }
}

/** Create, get, update, delete. The list (with this month's status) is hand written. */
export const bills = defineCrud({
  name: "finance.bills",
  label: "Bill",
  table: b,
  trash: { title: () => b.name, amount: () => b.amount },
  columns: billColumns,
  create: billCreate,
  update: billUpdate,
  orderBy: () => [asc(b.dayOfMonth), asc(b.name)],
  check: (ctx, input) => checkBillRefs(ctx, input),
  activity: { iconSlug: "receipt", created: (r) => `New recurring bill: ${r.name}` },
});

type BillRow = Awaited<ReturnType<typeof listBillRows>>[number];
export type PaymentRow = Awaited<ReturnType<typeof paymentsFor>>[number];

export const listBillRows = (householdId: string, ids?: string[]) =>
  db
    .select(billColumns())
    .from(b)
    .where(and(forHousehold(b, householdId), ids ? inArray(b.id, ids) : undefined))
    .orderBy(asc(b.dayOfMonth), asc(b.name))
    .limit(500);

export const paymentsFor = (householdId: string, billIds: string[], fromPeriod: string, toPeriod: string) =>
  billIds.length
    ? db
        .select({ id: bp.id, billId: bp.billId, period: bp.period, amount: bp.amount, paidOn: bp.paidOn, transactionId: bp.transactionId, paidBy: bp.createdBy })
        .from(bp)
        .where(and(forHousehold(bp, householdId), inArray(bp.billId, billIds), gte(bp.period, fromPeriod), lte(bp.period, toPeriod)))
    : Promise.resolve([]);

/** Payment window that covers "this month" and the overdue look-back of nextUnpaid. */
export const paymentWindow = (today: string, month: string) => {
  const now = monthOf(today);
  const lo = [addMonthsToMonth(now, -2), month].sort()[0]!;
  const hi = [addMonthsToMonth(now, 1), month].sort()[1]!;
  return { from: lo, to: hi };
};

/** A bill as the app shows it: this month's occurrence and payment, and the oldest unpaid occurrence. */
export function describeBill(bill: BillRow, payments: PaymentRow[], today: string, month: string) {
  const mine = payments.filter((p) => p.billId === bill.id);
  const paid = new Set(mine.map((p) => p.period));
  const dueOn = occurrenceIn(bill, month);
  const payment = mine.find((p) => p.period === month) ?? null;
  const next = nextUnpaid(bill, paid, today);
  return {
    ...bill,
    thisMonth: dueOn ? { period: month, dueOn, payment, ...dueStatus(dueOn, today, !!payment) } : null,
    nextDue: next ? { ...next, ...dueStatus(next.dueOn, today, false) } : null,
  };
}

export type DescribedBill = ReturnType<typeof describeBill>;

/** Totals for a month: what is due, what is paid (actual paid amounts), what remains. Exact decimal math. */
export function billTotals(described: DescribedBill[]) {
  const active = described.filter((x) => x.thisMonth);
  const due = sumMoney(active.map((x) => x.amount));
  const paid = sumMoney(active.map((x) => x.thisMonth!.payment?.amount ?? null));
  const unpaid = sumMoney(active.filter((x) => !x.thisMonth!.payment).map((x) => x.amount));
  const pct = Number(due) > 0 ? Math.min(100, Math.round((Number(paid) / Number(due)) * 100)) : 0;
  return { due, paid, remaining: unpaid, paidPercent: pct, count: active.length, paidCount: active.filter((x) => x.thisMonth!.payment).length };
}
