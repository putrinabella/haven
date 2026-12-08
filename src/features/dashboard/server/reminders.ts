import "server-only";
import type { ReminderPrefs } from "@/db/schema";
import { USE_SOON_DAYS } from "@/features/food/food-core";
import { categoryBudgets } from "@/features/finance/server/budgets";
import { addDays, addMonthsToMonth, diffDays, firstDayOfMonth, monthOf, zonedDayToInstant } from "@/server/date-core";
import { ensureSettings } from "@/server/households";
import {
  assetSchedule, beautyAlerts, billsFor, choresFor, cycleSummary, eventsIn, incomeFor, pantryExpiringBy,
} from "./sources";

export type ReminderKind = keyof Required<ReminderPrefs>;

export interface Reminder {
  /** Stable id of this reminder occurrence: `kind:entityId:date`. Read and cleared state is kept by it. */
  key: string;
  /** Preference key that switches this kind off (PATCH /me/settings `reminders`). */
  kind: ReminderKind;
  /** "high": today or overdue. "normal": coming up. */
  severity: "high" | "normal";
  date: string | null;
  daysUntil: number | null;
  title: string;
  entityType: string | null;
  entityId: string | null;
}

/** `kind:entityId:date`: the same thing on the same date is the same reminder, whatever its title says. */
export const reminderKey = (r: { kind: string; entityId: string | null; date: string | null }) =>
  `${r.kind}:${r.entityId ?? "-"}:${r.date ?? "-"}`;

/** How far ahead each kind looks. */
const AHEAD = { events: 7, bills: 7, income: 3, beauty: 30, assets: 30, service: 14 } as const;

/**
 * The caller's reminder list for `today`, soonest first. Kinds the member switched off in settings are
 * left out (missing preference = on). Titles are short English fallbacks; clients translate by `kind`.
 */
export async function buildReminders(ctx: { householdId: string; userId: string }, today: string, tz: string): Promise<Reminder[]> {
  const prefs = ((await ensureSettings(ctx.userId)).reminders ?? {}) as ReminderPrefs;
  const on = (k: ReminderKind) => prefs[k] !== false;
  const out: Reminder[] = [];
  const hid = ctx.householdId;
  const push = (r: Omit<Reminder, "severity" | "daysUntil" | "key"> & { daysUntil?: number | null }) => {
    const daysUntil = r.daysUntil ?? (r.date ? diffDays(today, r.date) : null);
    const key = reminderKey(r);
    out.push({ ...r, key, daysUntil, severity: daysUntil !== null && daysUntil <= 0 ? "high" : "normal" });
  };
  const jobs: Promise<void>[] = [];
  const job = (k: ReminderKind | ReminderKind[], fn: () => Promise<void>) => {
    if ((Array.isArray(k) ? k : [k]).some(on)) jobs.push(fn());
  };

  job(["period_heads_up", "pms", "fertile_window"], async () => {
    const c = await cycleSummary(ctx, today);
    const f = c?.raw;
    if (!c || !f) return;
    if (on("period_heads_up") && (f.isHeadsUp || f.today.isPeriod)) {
      push({
        kind: "period_heads_up", date: f.today.isPeriod ? today : f.nextPeriodOn,
        title: f.today.isPeriod ? "Period: gentle mode" : `Period expected in ${f.daysUntilNextPeriod} day(s)`, entityType: "cycle", entityId: null,
      });
    }
    if (on("pms") && f.today.isPms && !f.isHeadsUp) push({ kind: "pms", date: today, title: "PMS days", entityType: "cycle", entityId: null });
    if (on("fertile_window") && c.access.full && today >= f.fertileWindow.from && today <= f.fertileWindow.to) {
      push({ kind: "fertile_window", date: today, daysUntil: 0, title: "Fertile window", entityType: "cycle", entityId: null });
    }
  });

  job("events", async () => {
    for (const e of await eventsIn(hid, today, addDays(today, AHEAD.events), tz)) {
      push({ kind: "events", date: e.date, title: e.yearsSince ? `${e.title} (${e.yearsSince} yr)` : e.title, entityType: "life.events", entityId: e.id });
    }
  });

  job("bills", async () => {
    for (const b of await billsFor(hid, today)) {
      const n = b.nextDue;
      if (n && n.daysUntil <= AHEAD.bills) push({ kind: "bills", date: n.dueOn, title: `${b.name} due`, entityType: "finance.bills", entityId: b.id });
    }
  });

  job("income", async () => {
    for (const p of await incomeFor(ctx, today)) {
      const n = p.nextExpected;
      if (n && n.daysUntil <= AHEAD.income) push({ kind: "income", date: n.expectedOn, title: `${p.name} expected`, entityType: "finance.incomePlans", entityId: p.id });
    }
  });

  job("beauty_expiry", async () => {
    const { expiring } = await beautyAlerts(hid, addDays(today, AHEAD.beauty));
    for (const p of expiring) push({ kind: "beauty_expiry", date: p.effectiveExpiresOn, title: `${p.brand} ${p.name} expires`, entityType: "beauty.productUnits", entityId: p.id });
  });

  job("pantry", async () => {
    for (const p of await pantryExpiringBy(hid, null, addDays(today, USE_SOON_DAYS - 1))) {
      push({ kind: "pantry", date: p.expiresOn, title: p.expiresOn! < today ? `${p.name} expired` : `Use ${p.name} soon`, entityType: "food.pantry", entityId: p.id });
    }
  });

  job("assets", async () => {
    for (const x of await assetSchedule(hid, today)) {
      if (x.warranty.status === "expiring") push({ kind: "assets", date: x.warranty.endsOn, title: `${x.name} warranty ends`, entityType: "assets", entityId: x.id });
      if (x.daysUntilService !== null && x.daysUntilService <= AHEAD.service) {
        push({ kind: "assets", date: x.nextServiceOn, title: `${x.name} service due`, entityType: "assets", entityId: x.id });
      }
    }
  });

  job("chores", async () => {
    for (const c of await choresFor(hid, today)) {
      if (c.isDue && (c.turnUserId === null || c.turnUserId === ctx.userId)) {
        // An "either of us" chore (or one nobody's turn yet) is just due; otherwise it's yours.
        const title = c.turnUserId ? `${c.name}: your turn` : `${c.name} is due`;
        push({ kind: "chores", date: c.nextDueOn, title, entityType: "life.chores", entityId: c.id });
      }
    }
  });

  job("budget", async () => {
    const month = monthOf(today);
    const from = zonedDayToInstant(firstDayOfMonth(month), tz, 0);
    const to = zonedDayToInstant(firstDayOfMonth(addMonthsToMonth(month, 1)), tz, 0);
    for (const b of await categoryBudgets(hid, ctx.userId, from, to)) {
      if (b.level === "ok") continue;
      push({
        kind: "budget", date: today, daysUntil: b.level === "over" ? 0 : 1,
        title: b.level === "over" ? `${b.name}: over budget (${b.pct}%)` : `${b.name}: ${b.pct}% of budget used`,
        entityType: "finance.categories", entityId: b.categoryId,
      });
    }
  });

  await Promise.all(jobs);
  return out.sort((a, b) => (a.daysUntil ?? 999) - (b.daysUntil ?? 999) || a.kind.localeCompare(b.kind));
}
