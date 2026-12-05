import "server-only";
import { and, asc, gte, inArray, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { defineCrud } from "@/server/crud";
import { addMonthsToMonth, monthOf } from "@/server/date-core";
import { ValidationError } from "@/server/errors";
import { forHousehold } from "@/server/soft-delete";
import { assertMember } from "@/server/households";
import { dueStatus, nextUnpaid, occurrenceIn } from "../bills-core";
import { financeIncomePlans as ip, financeIncomeReceipts as rc } from "../schema";
import { incomePlanCreate, incomePlanUpdate } from "../validation";
import { requireAccount, requireCategory, type Viewer } from "./resources";

/** A private plan (a personal salary) is visible to its receiver only. */
export const visibleIncome = (userId: string) => sql`(not ${ip.isPrivate} or ${ip.receiverUserId} = ${userId})`;

export const incomeColumns = () => ({
  id: ip.id, name: ip.name, kind: ip.kind, receiverUserId: ip.receiverUserId, amount: ip.amount, dayOfMonth: ip.dayOfMonth,
  startsOn: ip.startsOn, endsOn: ip.endsOn, accountId: ip.accountId, fromAccountId: ip.fromAccountId, categoryId: ip.categoryId,
  savePercent: ip.savePercent, isPrivate: ip.isPrivate, note: ip.note, createdAt: ip.createdAt,
});

/**
 * Rules: the receiver is a member; a private plan is the caller's own; accounts must be visible to the
 * caller (so a partner cannot point income at an account they cannot see); an allowance moves money
 * between two different accounts of the same currency; otherwise the category is an income category.
 */
async function checkIncome(v: Viewer, input: Record<string, unknown>, current?: Record<string, unknown>) {
  const merged = { ...current, ...input } as Record<string, unknown>;
  await assertMember(v.householdId, input.receiverUserId, "receiverUserId");
  if (merged.isPrivate && merged.receiverUserId !== v.userId) {
    throw new ValidationError("Invalid plan", { isPrivate: ["Only the receiver can keep an income private"] });
  }
  const account = typeof input.accountId === "string" || !current ? await requireAccount(v, merged.accountId as string, "accountId") : null;
  if (typeof merged.fromAccountId === "string" && (input.fromAccountId !== undefined || input.accountId !== undefined)) {
    const from = await requireAccount(v, merged.fromAccountId, "fromAccountId");
    const dest = account ?? (await requireAccount(v, merged.accountId as string, "accountId"));
    if (from.id === dest.id) throw new ValidationError("Invalid plan", { fromAccountId: ["Choose two different accounts"] });
    if (from.currency !== dest.currency) throw new ValidationError("Invalid plan", { fromAccountId: ["Accounts use different currencies"] });
  }
  if (typeof input.categoryId === "string") {
    const c = await requireCategory(v.householdId, input.categoryId, "categoryId");
    if (c.type !== "income") throw new ValidationError("Invalid reference", { categoryId: ["Choose an income category"] });
  }
  if (!merged.fromAccountId && !merged.categoryId) {
    throw new ValidationError("Invalid plan", { categoryId: ["An income needs a category (or a source account for an allowance)"] });
  }
}

export const incomePlans = defineCrud({
  name: "finance.incomePlans",
  label: "Income plan",
  table: ip,
  trash: { title: () => ip.name, amount: () => ip.amount },
  columns: incomeColumns,
  create: incomePlanCreate,
  update: incomePlanUpdate,
  orderBy: () => [asc(ip.dayOfMonth), asc(ip.name)],
  visible: visibleIncome,
  check: (ctx, input, current) => checkIncome(ctx, input, current),
});

export type IncomeRow = Awaited<ReturnType<typeof listIncomeRows>>[number];

export const listIncomeRows = (v: Viewer, ids?: string[]) =>
  db
    .select(incomeColumns())
    .from(ip)
    .where(and(forHousehold(ip, v.householdId), visibleIncome(v.userId), ids ? inArray(ip.id, ids) : undefined))
    .orderBy(asc(ip.dayOfMonth), asc(ip.name))
    .limit(200);

export const receiptsFor = (householdId: string, planIds: string[], fromPeriod: string, toPeriod: string) =>
  planIds.length
    ? db
        .select({
          id: rc.id, planId: rc.planId, period: rc.period, amount: rc.amount, receivedOn: rc.receivedOn,
          transactionId: rc.transactionId, transferId: rc.transferId,
        })
        .from(rc)
        .where(and(forHousehold(rc, householdId), inArray(rc.planId, planIds), gte(rc.period, fromPeriod), lte(rc.period, toPeriod)))
    : Promise.resolve([]);

export type ReceiptRow = Awaited<ReturnType<typeof receiptsFor>>[number];

export function describeIncome(plan: IncomeRow, receipts: ReceiptRow[], today: string, month: string) {
  const mine = receipts.filter((r) => r.planId === plan.id);
  const got = new Set(mine.map((r) => r.period));
  const dueOn = occurrenceIn(plan, month);
  const receipt = mine.find((r) => r.period === month) ?? null;
  const next = nextUnpaid(plan, got, today);
  return {
    ...plan,
    thisMonth: dueOn ? { period: month, expectedOn: dueOn, receipt, ...dueStatus(dueOn, today, !!receipt) } : null,
    nextExpected: next ? { period: next.period, expectedOn: next.dueOn, ...dueStatus(next.dueOn, today, false) } : null,
  };
}

export const receiptWindow = (today: string, month: string) => {
  const now = monthOf(today);
  return { from: [addMonthsToMonth(now, -2), month].sort()[0]!, to: [addMonthsToMonth(now, 1), month].sort()[1]! };
};
