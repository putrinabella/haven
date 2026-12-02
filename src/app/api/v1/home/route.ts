import { and, desc, eq, isNull, or } from "drizzle-orm";
import { db } from "@/db";
import { activityLog, profiles } from "@/db/schema";
import { buildReminders } from "@/features/dashboard/server/reminders";
import { beautyAlerts, billsFor, cycleSummary, eventsIn, mealsIn, openTasks } from "@/features/dashboard/server/sources";
import { todayParams } from "@/features/dashboard/validation";
import { financeAccounts as a } from "@/features/finance/schema";
import { financeOverview } from "@/features/finance/server/overview";
import { accountBalance, visibleAccount } from "@/features/finance/server/resources";
import { lifeEvents } from "@/features/life/schema";
import { addDays, monthOf, nextAnnual, diffDays } from "@/server/date-core";
import { sumMoney } from "@/server/money-core";
import { defineRoute } from "@/server/route";
import { forHousehold } from "@/server/soft-delete";

/**
 * Everything the Home tab shows in one request. Each block follows its module's privacy rules
 * (private accounts, private income, cycle access).
 */
export const GET = defineRoute({ name: "home", auth: "household", query: todayParams }, async ({ household, query }) => {
  const { today, tz } = query;
  const hid = household.householdId;
  const month = monthOf(today);

  const [balances, overview, anniversaries, tasks, beauty, cycle, meals, bills, reminders, activity] = await Promise.all([
    db
      .select({ currency: a.currency, balance: accountBalance })
      .from(a)
      .where(and(forHousehold(a, hid), eq(a.isArchived, false), visibleAccount(household.userId))),
    financeOverview(household, month, tz, today),
    db
      .select({ id: lifeEvents.id, title: lifeEvents.title, startsAt: lifeEvents.startsAt })
      .from(lifeEvents)
      .where(and(forHousehold(lifeEvents, hid), eq(lifeEvents.repeatsYearly, true), eq(lifeEvents.category, "anniversary")))
      .limit(50),
    openTasks(hid, 5),
    beautyAlerts(hid, addDays(today, 30)),
    cycleSummary(household, today),
    mealsIn(hid, today, today),
    billsFor(hid, today),
    buildReminders(household, today, tz),
    db
      .select({ id: activityLog.id, kind: activityLog.kind, title: activityLog.title, iconSlug: activityLog.iconSlug, actorId: activityLog.actorId, actorName: profiles.displayName, createdAt: activityLog.createdAt })
      .from(activityLog)
      .leftJoin(profiles, eq(profiles.id, activityLog.actorId))
      .where(and(eq(activityLog.householdId, hid), or(isNull(activityLog.visibleTo), eq(activityLog.visibleTo, household.userId))))
      .orderBy(desc(activityLog.createdAt))
      .limit(5),
  ]);

  const byCurrency = new Map<string, string[]>();
  for (const b of balances) byCurrency.set(b.currency, [...(byCurrency.get(b.currency) ?? []), b.balance]);
  const netWorth = [...byCurrency].map(([currency, xs]) => ({ currency, balance: sumMoney(xs) })).sort((x, y) => x.currency.localeCompare(y.currency));

  // Anniversaries are stored as a yearly event; the local date comes from the client's zone.
  const local = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
  const nextAnniversary = anniversaries
    .map((e) => {
      const since = local(e.startsAt);
      const on = nextAnnual(since, today);
      return { id: e.id, title: e.title, since, on, daysUntil: diffDays(today, on), years: Number(on.slice(0, 4)) - Number(since.slice(0, 4)) };
    })
    .sort((x, y) => x.daysUntil - y.daysUntil)[0] ?? null;

  const upcomingEvents = (await eventsIn(hid, today, addDays(today, 7), tz)).slice(0, 5).map((e) => ({ id: e.id, title: e.title, date: e.date, category: e.category }));
  const main = overview.currencies.find((c) => c.currency === overview.mainCurrency)!;

  return {
    today,
    netWorth,
    budget: overview.budget,
    money: { currency: main.currency, incomeExpected: main.income.expected, incomeReceived: main.income.received, householdSpent: main.household.spent, mySpent: main.mine.personalSpent },
    nextAnniversary,
    upcomingEvents,
    tasks,
    beauty: { lowCount: beauty.low.length, expiringCount: beauty.expiring.length, low: beauty.low.slice(0, 5) },
    cycle: cycle ? { role: cycle.access.role, forecast: cycle.forecast } : null,
    dinner: meals.find((m) => m.slot === "dinner") ?? null,
    meals,
    bills: bills
      .filter((b) => b.nextDue)
      .sort((x, y) => x.nextDue!.dueOn.localeCompare(y.nextDue!.dueOn))
      .slice(0, 3)
      .map((b) => ({ id: b.id, name: b.name, amount: b.amount, iconSlug: b.iconSlug, ...b.nextDue })),
    reminders: { count: reminders.length, urgent: reminders.filter((r) => r.severity === "high").length, top: reminders.slice(0, 5) },
    activity,
  };
});
