import "server-only";
import { and, asc, eq, gte, inArray, isNull, lte, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { assets, assetServices } from "@/features/assets/schema";
import { formatAssetCode, nextService, warranty } from "@/features/assets/assets-core";
import { beautyProducts as bp, beautyProductUnits as bu } from "@/features/beauty/schema";
import { backupCountSql, productBrandSql } from "@/features/beauty/server/resources";
import { cycleAccess, forecastFor, shapeForecast } from "@/features/cycle/server/access";
import { occurrenceIn } from "@/features/finance/bills-core";
import { financeGoals } from "@/features/finance/schema";
import { describeBill, listBillRows, paymentsFor, paymentWindow } from "@/features/finance/server/bills";
import { describeIncome, listIncomeRows, receiptsFor, receiptWindow } from "@/features/finance/server/income";
import { foodLogs, foodMealPlans, foodPantryItems, foodRecipes } from "@/features/food/schema";
import { lifeEvents as ev, lifeMemories, lifeTasks } from "@/features/life/schema";
import { listChoreRows, withSchedule } from "@/features/life/server/chores";
import { annualIn, eachDay, monthOf } from "@/server/date-core";
import { NotFoundError } from "@/server/errors";
import { forHousehold } from "@/server/soft-delete";
import { subquery } from "@/server/sql-core";

/*
 * Read-only building blocks shared by the cross-module screens (home, calendar, reminders). Each one is
 * household scoped and applies the same privacy rules as its own module's API.
 */

type Ctx = { householdId: string; userId: string };

/** Months ("YYYY-MM") touched by [from, to]. */
export const monthsIn = (from: string, to: string) => [...new Set(eachDay(from, to).map(monthOf))];

/** Events whose local date falls in [from, to], yearly ones expanded to each occurrence. */
export async function eventsIn(householdId: string, from: string, to: string, tz: string) {
  const localDate = sql<string>`((${ev.startsAt} at time zone ${tz})::date)::text`;
  const rows = await db
    .select({ id: ev.id, title: ev.title, category: ev.category, isAllDay: ev.isAllDay, startsAt: ev.startsAt, repeatsYearly: ev.repeatsYearly, localDate })
    .from(ev)
    .where(and(forHousehold(ev, householdId), or(eq(ev.repeatsYearly, true), sql`${localDate} between ${from} and ${to}`)))
    .orderBy(asc(ev.startsAt))
    .limit(1000);
  return rows.flatMap((r) =>
    (r.repeatsYearly ? annualIn(r.localDate, from, to) : [r.localDate]).map((date) => ({
      ...r, date, yearsSince: r.repeatsYearly ? Number(date.slice(0, 4)) - Number(r.localDate.slice(0, 4)) : null,
    })),
  );
}

export async function billsFor(householdId: string, today: string, month = monthOf(today)) {
  const rows = await listBillRows(householdId);
  const win = paymentWindow(today, month);
  const payments = await paymentsFor(householdId, rows.map((r) => r.id), win.from, win.to);
  return rows.map((r) => describeBill(r, payments, today, month));
}

export async function incomeFor(ctx: Ctx, today: string, month = monthOf(today)) {
  const rows = await listIncomeRows(ctx);
  const win = receiptWindow(today, month);
  const receipts = await receiptsFor(ctx.householdId, rows.map((r) => r.id), win.from, win.to);
  return rows.map((r) => describeIncome(r, receipts, today, month));
}

/** Bill occurrences in [from, to], each with its paid state. */
export async function billOccurrences(householdId: string, from: string, to: string) {
  const rows = await listBillRows(householdId);
  const months = monthsIn(from, to);
  const payments = await paymentsFor(householdId, rows.map((r) => r.id), months[0]!, months.at(-1)!);
  return rows.flatMap((b) =>
    months
      .map((m) => ({ m, due: occurrenceIn(b, m) }))
      .filter((x): x is { m: string; due: string } => !!x.due && x.due >= from && x.due <= to)
      .map(({ m, due }) => ({ bill: b, period: m, dueOn: due, paid: payments.some((p) => p.billId === b.id && p.period === m) })),
  );
}

export async function incomeOccurrences(ctx: Ctx, from: string, to: string) {
  const rows = await listIncomeRows(ctx);
  const months = monthsIn(from, to);
  const receipts = await receiptsFor(ctx.householdId, rows.map((r) => r.id), months[0]!, months.at(-1)!);
  return rows.flatMap((p) =>
    months
      .map((m) => ({ m, due: occurrenceIn(p, m) }))
      .filter((x): x is { m: string; due: string } => !!x.due && x.due >= from && x.due <= to)
      .map(({ m, due }) => ({ plan: p, period: m, expectedOn: due, received: receipts.some((r) => r.planId === p.id && r.period === m) })),
  );
}

/** A unit's real expiry: the earlier of the printed date and opened date + PAO (either may be missing). */
const unitExpiresOn = sql<string | null>`least(${bu.expiryDate}, (${bu.openedDate} + make_interval(months => ${bu.paoMonths}))::date)`;

/** Units still in use or in stock, joined with their (live) product. */
const liveUnits = (householdId: string) =>
  and(forHousehold(bu, householdId), forHousehold(bp, householdId), inArray(bu.status, ["opened", "backup"]));

const unitExpiryColumns = {
  id: bu.id,
  productId: bp.id,
  brand: productBrandSql,
  name: bp.name,
  status: bu.status,
  effectiveExpiresOn: unitExpiresOn,
};

/** Opened or backup units expiring on or before `by`, and products whose backups fell below their minimum. */
export async function beautyAlerts(householdId: string, by: string) {
  const [expiring, low] = await Promise.all([
    db
      .select(unitExpiryColumns)
      .from(bu)
      .innerJoin(bp, eq(bp.id, bu.productId))
      .where(and(liveUnits(householdId), lte(unitExpiresOn, by)))
      .orderBy(asc(unitExpiresOn), asc(productBrandSql))
      .limit(100),
    db
      .select({ id: bp.id, brand: productBrandSql, name: bp.name, backupCount: backupCountSql, minStock: bp.minStock })
      .from(bp)
      .where(and(forHousehold(bp, householdId), sql`${backupCountSql} < ${bp.minStock}`))
      .orderBy(asc(productBrandSql), asc(bp.name))
      .limit(100),
  ]);
  return { expiring: expiring as (typeof expiring[number] & { effectiveExpiresOn: string })[], low };
}

export const beautyExpiriesIn = async (householdId: string, from: string, to: string) =>
  (await db
    .select(unitExpiryColumns)
    .from(bu)
    .innerJoin(bp, eq(bp.id, bu.productId))
    .where(and(liveUnits(householdId), gte(unitExpiresOn, from), lte(unitExpiresOn, to)))
    .limit(500)) as ({ id: string; productId: string; brand: string; name: string; effectiveExpiresOn: string })[];

export const pantryExpiringBy = (householdId: string, from: string | null, by: string) =>
  db
    .select({ id: foodPantryItems.id, name: foodPantryItems.name, expiresOn: foodPantryItems.expiresOn, quantity: foodPantryItems.quantity })
    .from(foodPantryItems)
    .where(and(forHousehold(foodPantryItems, householdId), from ? gte(foodPantryItems.expiresOn, from) : undefined, lte(foodPantryItems.expiresOn, by)))
    .orderBy(asc(foodPantryItems.expiresOn))
    .limit(200);

/** Every asset with its warranty and next service for `today`. */
export async function assetSchedule(householdId: string, today: string) {
  const last = subquery(sql<string | null>`(select max(${assetServices.servicedOn})::text from ${assetServices}
    where ${assetServices.assetId} = ${assets.id} and ${assetServices.deletedAt} is null)`);
  const rows = await db
    .select({ id: assets.id, codeNumber: assets.codeNumber, name: assets.name, purchasedOn: assets.purchasedOn, warrantyMonths: assets.warrantyMonths, serviceIntervalMonths: assets.serviceIntervalMonths, lastServicedOn: last })
    .from(assets)
    .where(forHousehold(assets, householdId))
    .limit(500);
  return rows.map((a) => ({
    id: a.id, code: formatAssetCode(a.codeNumber), name: a.name,
    warranty: warranty(a.purchasedOn, a.warrantyMonths, today),
    ...nextService(a.purchasedOn, a.serviceIntervalMonths, a.lastServicedOn, today),
  }));
}

export async function choresFor(householdId: string, today: string) {
  return (await listChoreRows(householdId)).map((c) => withSchedule(c, today));
}

/** The cycle summary as this member may see it, or null when tracking is not set up. */
export async function cycleSummary(ctx: Ctx, today: string) {
  try {
    const a = await cycleAccess(ctx);
    const { forecast } = await forecastFor(a, ctx.householdId, today);
    return { access: a, forecast: forecast ? shapeForecast(forecast, a.full) : null, raw: forecast };
  } catch (e) {
    if (e instanceof NotFoundError) return null;
    throw e;
  }
}

export const openTasks = (householdId: string, limit: number) =>
  db
    .select({ id: lifeTasks.id, title: lifeTasks.title, dueOn: lifeTasks.dueOn, priority: lifeTasks.priority, assignedTo: lifeTasks.assignedTo })
    .from(lifeTasks)
    .where(and(forHousehold(lifeTasks, householdId), isNull(lifeTasks.completedAt)))
    .orderBy(sql`${lifeTasks.dueOn} asc nulls last`, sql`array_position(array['high','medium','low'], ${lifeTasks.priority}::text)`, asc(lifeTasks.createdAt))
    .limit(limit);

export const tasksDueIn = (householdId: string, from: string, to: string) =>
  db
    .select({ id: lifeTasks.id, title: lifeTasks.title, dueOn: lifeTasks.dueOn, priority: lifeTasks.priority, done: sql<boolean>`${lifeTasks.completedAt} is not null` })
    .from(lifeTasks)
    .where(and(forHousehold(lifeTasks, householdId), gte(lifeTasks.dueOn, from), lte(lifeTasks.dueOn, to)))
    .limit(500);

export const memoriesIn = (householdId: string, from: string, to: string) =>
  db
    .select({ id: lifeMemories.id, title: lifeMemories.title, occurredOn: lifeMemories.occurredOn, iconSlug: lifeMemories.iconSlug })
    .from(lifeMemories)
    .where(and(forHousehold(lifeMemories, householdId), gte(lifeMemories.occurredOn, from), lte(lifeMemories.occurredOn, to)))
    .limit(500);

export const foodLogsIn = (householdId: string, from: string, to: string) =>
  db
    .select({ id: foodLogs.id, dishName: foodLogs.dishName, placeName: foodLogs.placeName, eatenOn: foodLogs.eatenOn, kind: foodLogs.kind, ratingHis: foodLogs.ratingHis, ratingHer: foodLogs.ratingHer })
    .from(foodLogs)
    .where(and(forHousehold(foodLogs, householdId), gte(foodLogs.eatenOn, from), lte(foodLogs.eatenOn, to)))
    .limit(500);

export const mealsIn = (householdId: string, from: string, to: string) =>
  db
    .select({ id: foodMealPlans.id, plannedOn: foodMealPlans.plannedOn, slot: foodMealPlans.slot, note: foodMealPlans.note, recipeId: foodMealPlans.recipeId, recipeName: foodRecipes.name })
    .from(foodMealPlans)
    .leftJoin(foodRecipes, eq(foodRecipes.id, foodMealPlans.recipeId))
    .where(and(forHousehold(foodMealPlans, householdId), gte(foodMealPlans.plannedOn, from), lte(foodMealPlans.plannedOn, to)))
    .orderBy(asc(foodMealPlans.plannedOn), asc(foodMealPlans.slot))
    .limit(500);

export const goalsDueIn = (householdId: string, from: string, to: string) =>
  db
    .select({ id: financeGoals.id, name: financeGoals.name, targetDate: financeGoals.targetDate, targetAmount: financeGoals.targetAmount })
    .from(financeGoals)
    .where(and(forHousehold(financeGoals, householdId), gte(financeGoals.targetDate, from), lte(financeGoals.targetDate, to)))
    .limit(200);
