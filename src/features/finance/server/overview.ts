import "server-only";
import { and, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { addMonthsToMonth, firstDayOfMonth } from "@/server/date-core";
import { listMemberIds } from "@/server/households";
import { fromCents, sumMoney, toCents } from "@/server/money-core";
import { forHousehold } from "@/server/soft-delete";
import { occurrenceIn } from "../bills-core";
import { financeAccounts as a, financePockets as p, financeTransactions as t } from "../schema";
import { listIncomeRows, receiptsFor } from "./income";
import type { Viewer } from "./resources";

/**
 * [start, end) of a calendar month in the caller's time zone, as SQL timestamptz expressions
 * (Postgres resolves the zone, DST included).
 */
export const monthBounds = (month: string, tz: string) => ({
  start: sql`(${firstDayOfMonth(month)}::timestamp at time zone ${tz})`,
  end: sql`(${firstDayOfMonth(addMonthsToMonth(month, 1))}::timestamp at time zone ${tz})`,
});

type Money = string;
interface CurrencyOverview {
  currency: string;
  income: { expected: Money; received: Money; allowancesExpected: Money; allowancesReceived: Money };
  /** Spending for the household this month: from shared accounts plus each member's "help" from a private account. */
  household: { spent: Money; fromSharedAccounts: Money; helpByMember: { userId: string; displayName: string | null; amount: Money }[] };
  /** The caller's own personal spending (another member's personal spending is never revealed). */
  mine: { personalSpent: Money; helpedHousehold: Money };
}

/**
 * "Our money" for one month. What another member does with a private account is only visible as one
 * number: how much of it went to household spending. Personal spending stays theirs.
 */
export async function financeOverview(v: Viewer, month: string, tz: string, today: string) {
  const { start, end } = monthBounds(month, tz);
  const hid = v.householdId;

  const spending = await db
    .select({
      currency: a.currency,
      isPrivate: a.isPrivate,
      ownerUserId: a.ownerUserId,
      scope: t.scope,
      createdBy: t.createdBy,
      total: sql<string>`sum(${t.amount})::text`,
    })
    .from(t)
    .innerJoin(a, eq(a.id, t.accountId))
    .where(
      and(
        eq(t.householdId, hid), isNull(t.deletedAt), eq(t.status, "completed"), eq(t.type, "expense"),
        sql`${t.occurredAt} >= ${start} and ${t.occurredAt} < ${end}`,
      ),
    )
    .groupBy(a.currency, a.isPrivate, a.ownerUserId, t.scope, t.createdBy);

  const plans = await listIncomeRows(v);
  const planCurrency = plans.length
    ? await db
        .select({ id: a.id, currency: a.currency })
        .from(a)
        .where(forHousehold(a, hid))
    : [];
  const currencyOf = new Map(planCurrency.map((x) => [x.id, x.currency]));
  const receipts = await receiptsFor(hid, plans.map((pl) => pl.id), month, month);

  const memberIds = await listMemberIds(hid);
  const names = memberIds.length
    ? await db.select({ id: profiles.id, displayName: profiles.displayName }).from(profiles).where(sql`${profiles.id} in ${memberIds}`)
    : [];
  const nameOf = (id: string) => names.find((n) => n.id === id)?.displayName ?? null;

  const buckets = new Map<string, { expected: Money[]; received: Money[]; allowExp: Money[]; allowRec: Money[]; shared: Money[]; help: Map<string, Money[]>; personal: Money[]; myHelp: Money[] }>();
  const bucket = (c: string) => {
    let b = buckets.get(c);
    if (!b) buckets.set(c, (b = { expected: [], received: [], allowExp: [], allowRec: [], shared: [], help: new Map(), personal: [], myHelp: [] }));
    return b;
  };

  for (const s of spending) {
    const b = bucket(s.currency);
    if (!s.isPrivate) {
      // Shared account: household spending, unless someone marked it personal (only the caller's own show).
      if (s.scope === "household") b.shared.push(s.total);
      else if (s.createdBy === v.userId) b.personal.push(s.total);
      continue;
    }
    const owner = s.ownerUserId!;
    if (s.scope === "household") {
      const list = b.help.get(owner) ?? [];
      list.push(s.total);
      b.help.set(owner, list);
      if (owner === v.userId) b.myHelp.push(s.total);
    } else if (owner === v.userId) {
      b.personal.push(s.total);
    }
  }

  for (const plan of plans) {
    const c = currencyOf.get(plan.accountId) ?? "IDR";
    const b = bucket(c);
    const due = occurrenceIn(plan, month);
    const got = receipts.find((r) => r.planId === plan.id);
    if (plan.fromAccountId) {
      if (due) b.allowExp.push(plan.amount);
      if (got) b.allowRec.push(got.amount);
    } else {
      if (due) b.expected.push(plan.amount);
      if (got) b.received.push(got.amount);
    }
  }

  // Household budget: the monthly budgets of shared pockets (pockets have no currency: the household's main one).
  const [budget] = await db
    .select({ total: sql<string>`coalesce(sum(${p.monthlyBudget}), 0)::text` })
    .from(p)
    .where(and(forHousehold(p, hid), eq(p.isPrivate, false)));
  const [main] = await db
    .select({ currency: a.currency })
    .from(a)
    .where(and(forHousehold(a, hid), eq(a.isPrivate, false), eq(a.isArchived, false)))
    .groupBy(a.currency)
    .orderBy(sql`count(*) desc`, a.currency)
    .limit(1);
  const mainCurrency = main?.currency ?? [...buckets.keys()][0] ?? "IDR";
  bucket(mainCurrency);

  const currencies: CurrencyOverview[] = [...buckets.entries()].map(([currency, b]) => {
    const helpByMember = [...b.help.entries()].map(([userId, xs]) => ({ userId, displayName: nameOf(userId), amount: sumMoney(xs) }));
    const fromSharedAccounts = sumMoney(b.shared);
    return {
      currency,
      income: { expected: sumMoney(b.expected), received: sumMoney(b.received), allowancesExpected: sumMoney(b.allowExp), allowancesReceived: sumMoney(b.allowRec) },
      household: { spent: sumMoney([fromSharedAccounts, ...helpByMember.map((h) => h.amount)]), fromSharedAccounts, helpByMember },
      mine: { personalSpent: sumMoney(b.personal), helpedHousehold: sumMoney(b.myHelp) },
    };
  });

  const householdBudget = budget?.total ?? "0.00";
  const mainRow = currencies.find((c) => c.currency === mainCurrency)!;
  const budgetLeft = fromCents(toCents(householdBudget) - toCents(mainRow.household.spent));
  return {
    month, today, mainCurrency,
    budget: { currency: mainCurrency, amount: sumMoney([householdBudget]), spent: mainRow.household.spent, left: budgetLeft },
    currencies,
  };
}
