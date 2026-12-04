import { and, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { loadPeriods, predictDays } from "@/features/cycle/server/access";
import { cycleIntimacyLogs } from "@/features/cycle/schema";
import { CALENDAR_LAYERS, calendarQuery, type CalendarLayer } from "@/features/dashboard/validation";
import {
  assetSchedule, beautyExpiriesIn, billOccurrences, choresFor, cycleSummary, eventsIn, foodLogsIn, goalsDueIn, incomeOccurrences,
  mealsIn, memoriesIn, pantryExpiringBy, tasksDueIn,
} from "@/features/dashboard/server/sources";
import { financeAccounts as a, financeTransactions as t } from "@/features/finance/schema";
import { visibleAccount } from "@/features/finance/server/resources";
import { addDays } from "@/server/date-core";
import { defineRoute } from "@/server/route";
import { forHousehold } from "@/server/soft-delete";

interface Item {
  date: string;
  layer: CalendarLayer;
  type: string;
  id: string | null;
  title: string;
  [extra: string]: unknown;
}

/**
 * Everything dated in [from, to] (max 62 days) across modules, as one flat list sorted by date, for the
 * Calendar tab. Pick layers with `?layers=`. `cycle` returns one entry per day (phase; fertility only with
 * full access); `intimacy` only with full access. Money is per-day totals of accounts the caller can see.
 */
export const GET = defineRoute({ name: "calendar", auth: "household", query: calendarQuery }, async ({ household, query }) => {
  const { from, to, tz } = query;
  const hid = household.householdId;
  const want = new Set<CalendarLayer>(query.layers ?? CALENDAR_LAYERS);
  const today = query.today ?? from;
  const items: Item[] = [];
  const jobs: Promise<void>[] = [];
  const add = (layer: CalendarLayer, fn: () => Promise<Item[]>) => {
    if (want.has(layer)) jobs.push(fn().then((xs) => void items.push(...xs)));
  };

  add("events", async () =>
    (await eventsIn(hid, from, to, tz)).map((e) => ({
      date: e.date, layer: "events", type: e.category, id: e.id, title: e.title, isAllDay: e.isAllDay, startsAt: e.startsAt, yearsSince: e.yearsSince,
    })),
  );
  add("memories", async () => (await memoriesIn(hid, from, to)).map((m) => ({ date: m.occurredOn, layer: "memories", type: "memory", id: m.id, title: m.title, iconSlug: m.iconSlug })));
  add("food", async () => (await foodLogsIn(hid, from, to)).map((f) => ({ date: f.eatenOn, layer: "food", type: f.kind, id: f.id, title: f.dishName, placeName: f.placeName, ratingHis: f.ratingHis, ratingHer: f.ratingHer })));
  add("meals", async () => (await mealsIn(hid, from, to)).map((m) => ({ date: m.plannedOn, layer: "meals", type: m.slot, id: m.id, title: m.recipeName ?? m.note ?? "", recipeId: m.recipeId })));
  add("pantry", async () => (await pantryExpiringBy(hid, from, to)).map((p) => ({ date: p.expiresOn!, layer: "pantry", type: "expires", id: p.id, title: p.name })));
  add("beauty", async () => (await beautyExpiriesIn(hid, from, to)).map((u) => ({ date: u.effectiveExpiresOn, layer: "beauty", type: "expires", id: u.id, productId: u.productId, title: `${u.brand} ${u.name}` })));
  add("bills", async () =>
    (await billOccurrences(hid, from, to)).map((o) => ({ date: o.dueOn, layer: "bills", type: o.paid ? "paid" : "due", id: o.bill.id, title: o.bill.name, amount: o.bill.amount, period: o.period, paid: o.paid })),
  );
  add("income", async () =>
    (await incomeOccurrences(household, from, to)).map((o) => ({
      date: o.expectedOn, layer: "income", type: o.plan.kind, id: o.plan.id, title: o.plan.name, amount: o.plan.amount, period: o.period, received: o.received,
    })),
  );
  add("goals", async () => (await goalsDueIn(hid, from, to)).map((g) => ({ date: g.targetDate!, layer: "goals", type: "target", id: g.id, title: g.name, targetAmount: g.targetAmount })));
  add("tasks", async () => (await tasksDueIn(hid, from, to)).map((x) => ({ date: x.dueOn!, layer: "tasks", type: x.priority, id: x.id, title: x.title, done: x.done })));
  add("chores", async () =>
    (await choresFor(hid, today))
      .filter((c) => c.nextDueOn >= from && c.nextDueOn <= to)
      .map((c) => ({ date: c.nextDueOn, layer: "chores", type: "due", id: c.id, title: c.name, turnUserId: c.turnUserId })),
  );
  add("assets", async () =>
    (await assetSchedule(hid, today)).flatMap((x) => [
      ...(x.warranty.endsOn && x.warranty.endsOn >= from && x.warranty.endsOn <= to
        ? [{ date: x.warranty.endsOn, layer: "assets" as const, type: "warranty_ends", id: x.id, title: `${x.name} warranty ends`, code: x.code }]
        : []),
      ...(x.nextServiceOn && x.nextServiceOn >= from && x.nextServiceOn <= to
        ? [{ date: x.nextServiceOn, layer: "assets" as const, type: "service_due", id: x.id, title: `${x.name} service`, code: x.code }]
        : []),
    ]),
  );
  add("money", async () => {
    const day = sql<string>`((${t.occurredAt} at time zone ${tz})::date)::text`;
    const rows = await db
      .select({ day, type: t.type, currency: a.currency, total: sql<string>`sum(${t.amount})::text`, count: sql<number>`count(*)::int` })
      .from(t)
      .innerJoin(a, eq(a.id, t.accountId))
      .where(
        and(
          eq(t.householdId, hid), isNull(t.deletedAt), eq(t.status, "completed"), visibleAccount(household.userId),
          sql`${t.occurredAt} >= (${from}::timestamp at time zone ${tz}) and ${t.occurredAt} < (${addDays(to, 1)}::timestamp at time zone ${tz})`,
        ),
      )
      // Group by the first column (the day), not by repeating `day`: it carries the time zone as a bound
      // parameter, and Postgres treats "$1" in SELECT and "$9" in GROUP BY as different expressions.
      .groupBy(sql`1`, t.type, a.currency);
    return rows.map((r) => ({ date: r.day, layer: "money", type: r.type, id: null, title: r.type, currency: r.currency, total: r.total, count: r.count }));
  });
  if (want.has("cycle") || want.has("intimacy")) {
    jobs.push(
      (async () => {
        const c = await cycleSummary(household, today);
        if (!c) return;
        if (want.has("cycle")) {
          const periods = await loadPeriods(hid, c.access.profile.id);
          for (const d of predictDays(c.access, periods, from, to)) {
            items.push({ ...d, date: d.date, layer: "cycle", type: d.phase, id: null, title: d.phase });
          }
        }
        if (want.has("intimacy") && c.access.full) {
          const rows = await db
            .select({ id: cycleIntimacyLogs.id, occurredOn: cycleIntimacyLogs.occurredOn, protection: cycleIntimacyLogs.protection })
            .from(cycleIntimacyLogs)
            .where(and(forHousehold(cycleIntimacyLogs, hid), eq(cycleIntimacyLogs.profileId, c.access.profile.id), sql`${cycleIntimacyLogs.occurredOn} between ${from} and ${to}`));
          for (const r of rows) items.push({ date: r.occurredOn, layer: "intimacy", type: r.protection, id: r.id, title: "intimacy" });
        }
      })(),
    );
  }

  await Promise.all(jobs);
  items.sort((x, y) => x.date.localeCompare(y.date) || x.layer.localeCompare(y.layer));
  return { from, to, layers: [...want], items };
});
