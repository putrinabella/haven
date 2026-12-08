import "server-only";
import { and, asc, eq, gte, inArray, lt, sql, type SQL } from "drizzle-orm";
import type { AnyPgColumn, PgTable } from "drizzle-orm/pg-core";
import { db } from "@/db";
import { households, householdMembers, profiles } from "@/db/schema";
import { assets, assetServices } from "@/features/assets/schema";
import { brands, customCategories, products, productUnits, wishlist } from "@/features/beauty/server/resources";
import { cycleAccess } from "@/features/cycle/server/access";
import { cycleCareChecks, cycleDayLogs, cycleIntimacyLogs, cyclePeriods, cycleProfiles } from "@/features/cycle/schema";
import {
  financeAccounts as acc, financeBillPayments, financeCategories as cat, financeGoalContributions, financeIncomePlans,
  financeIncomeReceipts, financePockets as pk, financeTransactions as tx,
} from "@/features/finance/schema";
import { bills } from "@/features/finance/server/bills";
import { incomePlans, visibleIncome } from "@/features/finance/server/income";
import { recurring } from "@/features/finance/server/recurring";
import {
  accounts, categories, goals, pockets, transactions, transfers, visibleTransaction,
} from "@/features/finance/server/resources";
import { foodMealPlans, foodRecipeIngredients, foodRecipes } from "@/features/food/schema";
import { logs, pantry, places } from "@/features/food/server/resources";
import { lifeChoreCompletions } from "@/features/life/schema";
import { chores } from "@/features/life/server/chores";
import { buyItems, events, memories, notes, tasks } from "@/features/life/server/resources";
import { MAX_DUMP_ROWS } from "./crud";
import { localParts, toCsv } from "./csv-core";
import { forHousehold } from "./soft-delete";

type Ctx = { householdId: string; userId: string };
type Row = Record<string, unknown>;
type Scoped = PgTable & { householdId: AnyPgColumn; deletedAt: AnyPgColumn; id: AnyPgColumn };

/** Household bookkeeping columns: implied by the file, or audit data that is not the user's content. */
const HIDDEN = new Set(["householdId", "deletedAt", "deletedBy"]);
const strip = (rows: Row[]) =>
  rows.map((r) => Object.fromEntries(Object.entries(r).filter(([k]) => !HIDDEN.has(k))));

const live = (t: Scoped, householdId: string, extra?: SQL) =>
  db.select().from(t).where(and(forHousehold(t, householdId), extra)).orderBy(t.id).limit(MAX_DUMP_ROWS) as Promise<Row[]>;

/**
 * Everything the caller can see in the household, as JSON. The same privacy rules as the API apply:
 * a partner's private accounts, pockets and income (with their transactions and receipts) are left out,
 * and cycle data is included for the tracked member only.
 */
export async function householdBackup(ctx: Ctx) {
  const hid = ctx.householdId;
  const crud = {
    "finance.accounts": accounts, "finance.pockets": pockets, "finance.categories": categories,
    "finance.transactions": transactions, "finance.transfers": transfers, "finance.recurring": recurring,
    "finance.goals": goals, "finance.bills": bills, "finance.incomePlans": incomePlans,
    "food.places": places, "food.logs": logs, "food.pantry": pantry,
    "life.tasks": tasks, "life.buyItems": buyItems, "life.events": events, "life.notes": notes,
    "life.memories": memories, "life.chores": chores,
    "beauty.brands": brands, "beauty.products": products, "beauty.units": productUnits, "beauty.wishlist": wishlist, "beauty.categories": customCategories,
  } as const;

  const plansVisible = sql`exists (select 1 from ${financeIncomePlans} where ${financeIncomePlans.id} = ${financeIncomeReceipts.planId} and ${visibleIncome(ctx.userId)})`;
  const recipeIds = db.select({ id: foodRecipes.id }).from(foodRecipes).where(forHousehold(foodRecipes, hid));

  const extra: Record<string, Promise<Row[]>> = {
    "finance.goalContributions": live(financeGoalContributions, hid),
    "finance.billPayments": live(financeBillPayments, hid),
    "finance.incomeReceipts": live(financeIncomeReceipts, hid, plansVisible),
    "food.recipes": live(foodRecipes, hid),
    "food.recipeIngredients": db.select().from(foodRecipeIngredients)
      .where(inArray(foodRecipeIngredients.recipeId, recipeIds))
      .orderBy(asc(foodRecipeIngredients.recipeId), asc(foodRecipeIngredients.position)).limit(MAX_DUMP_ROWS) as Promise<Row[]>,
    "food.mealPlans": live(foodMealPlans, hid),
    "life.choreCompletions": live(lifeChoreCompletions, hid),
    "assets.assets": live(assets, hid),
    "assets.services": live(assetServices, hid),
  };

  const isSubject = await cycleAccess(ctx).then((a) => a.role === "subject", () => false);
  if (isSubject) {
    extra["cycle.profile"] = live(cycleProfiles, hid);
    extra["cycle.periods"] = live(cyclePeriods, hid);
    extra["cycle.dayLogs"] = live(cycleDayLogs, hid);
    extra["cycle.intimacyLogs"] = live(cycleIntimacyLogs, hid);
    extra["cycle.careChecks"] = db.select().from(cycleCareChecks)
      .where(inArray(cycleCareChecks.profileId, db.select({ id: cycleProfiles.id }).from(cycleProfiles).where(forHousehold(cycleProfiles, hid))))
      .limit(MAX_DUMP_ROWS) as Promise<Row[]>;
  }

  const jobs = [
    ...Object.entries(crud).map(([k, r]) => [k, r.dump(ctx)] as const),
    ...Object.entries(extra),
  ];
  const [[household], members, data] = await Promise.all([
    db.select({ id: households.id, name: households.name, createdAt: households.createdAt }).from(households).where(eq(households.id, hid)),
    db.select({ userId: householdMembers.userId, role: householdMembers.role, displayName: profiles.displayName })
      .from(householdMembers).leftJoin(profiles, eq(profiles.id, householdMembers.userId))
      .where(eq(householdMembers.householdId, hid)),
    Promise.all(jobs.map(async ([k, p]) => [k, strip(await p)] as const)),
  ]);

  return {
    format: "haven-backup",
    version: 1,
    exportedAt: new Date().toISOString(),
    exportedBy: ctx.userId,
    household,
    members,
    data: Object.fromEntries(data),
  };
}

export const TRANSACTION_CSV_HEADERS = [
  "date", "time", "type", "amount", "currency", "account", "category", "pocket", "scope", "status", "description", "recurring",
];

/** Visible transactions in [from, to) as CSV, newest first, dates in the caller's time zone. */
export async function transactionsCsv(ctx: Ctx, opts: { from?: Date; to?: Date; tz: string }) {
  const rows = await db
    .select({
      occurredAt: tx.occurredAt, type: tx.type, amount: tx.amount, currency: acc.currency, account: acc.name,
      category: cat.name, pocket: pk.name, scope: tx.scope, status: tx.status, description: tx.description,
      recurringId: tx.recurringId,
    })
    .from(tx)
    .innerJoin(acc, eq(acc.id, tx.accountId))
    .leftJoin(cat, eq(cat.id, tx.categoryId))
    .leftJoin(pk, eq(pk.id, tx.pocketId))
    .where(and(
      forHousehold(tx, ctx.householdId),
      visibleTransaction(ctx.userId),
      opts.from ? gte(tx.occurredAt, opts.from) : undefined,
      opts.to ? lt(tx.occurredAt, opts.to) : undefined,
    ))
    .orderBy(sql`${tx.occurredAt} desc`)
    .limit(MAX_DUMP_ROWS);

  return toCsv(TRANSACTION_CSV_HEADERS, rows.map((r) => {
    const { date, time } = localParts(r.occurredAt, opts.tz);
    return [date, time, r.type, r.amount, r.currency, r.account, r.category, r.pocket, r.scope, r.status, r.description, r.recurringId ? "yes" : ""];
  }));
}
