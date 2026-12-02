import { and, asc, desc, eq, gte, lt, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  financeAccounts,
  financeCategories,
  financePockets,
  financeTransactions as tx,
} from "@/features/finance/schema";
import {
  accountBalance,
  pocketSpent,
  visibleAccount,
  visiblePocket,
  visibleTransaction,
} from "@/features/finance/server/resources";
import { categoryBudgets } from "@/features/finance/server/budgets";
import { isoDate } from "@/features/finance/validation";
import { defineRoute } from "@/server/route";
import { forHousehold } from "@/server/soft-delete";

const summaryQuery = z
  .object({
    from: isoDate.optional(),
    to: isoDate.optional(),
  })
  .refine((v) => (!v.from && !v.to) || (Boolean(v.from) && Boolean(v.to)), {
    message: "Provide both `from` and `to`, or neither",
  })
  .refine((v) => !v.from || !v.to || v.from < v.to, {
    message: "`from` must be before `to`",
    path: ["from"],
  });

function defaultMonthRange(): { from: Date; to: Date } {
  const now = new Date();
  const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const to = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  return { from, to };
}

export const GET = defineRoute(
  { name: "finance.summary", auth: "household", query: summaryQuery },
  async ({ household, query }) => {
    const { from, to } =
      query.from && query.to
        ? { from: new Date(query.from), to: new Date(query.to) }
        : defaultMonthRange();

    const periodFilter = and(
      forHousehold(tx, household.householdId),
      visibleTransaction(household.userId),
      eq(tx.status, "completed"),
      gte(tx.occurredAt, from),
      lt(tx.occurredAt, to),
    );

    const [totalsRow] = await db
      .select({
        income: sql<string>`coalesce(sum(case when ${tx.type} = 'income' then ${tx.amount} else 0 end), 0)`,
        expense: sql<string>`coalesce(sum(case when ${tx.type} = 'expense' then ${tx.amount} else 0 end), 0)`,
        net: sql<string>`coalesce(sum(case when ${tx.type} = 'income' then ${tx.amount} else -${tx.amount} end), 0)`,
      })
      .from(tx)
      .where(periodFilter);

    const accountsList = await db
      .select({
        id: financeAccounts.id,
        name: financeAccounts.name,
        type: financeAccounts.type,
        currency: financeAccounts.currency,
        balance: accountBalance,
        isArchived: financeAccounts.isArchived,
      })
      .from(financeAccounts)
      .where(
        and(
          forHousehold(financeAccounts, household.householdId),
          eq(financeAccounts.isArchived, false),
          visibleAccount(household.userId),
        ),
      )
      .orderBy(asc(financeAccounts.name));

    const pocketsList = await db
      .select({
        id: financePockets.id,
        name: financePockets.name,
        monthlyBudget: financePockets.monthlyBudget,
        spent: pocketSpent(from, to),
        color: financePockets.color,
        iconSlug: financePockets.iconSlug,
      })
      .from(financePockets)
      .where(
        and(
          forHousehold(financePockets, household.householdId),
          visiblePocket(household.userId),
        ),
      )
      .orderBy(asc(financePockets.sortOrder), asc(financePockets.name));

    const expenseByCategory = await db
      .select({
        categoryId: financeCategories.id,
        name: financeCategories.name,
        color: financeCategories.color,
        iconSlug: financeCategories.iconSlug,
        total: sql<string>`coalesce(sum(${tx.amount}), 0)`,
      })
      .from(tx)
      .innerJoin(financeCategories, eq(tx.categoryId, financeCategories.id))
      .where(and(periodFilter, eq(tx.type, "expense")))
      .groupBy(
        financeCategories.id,
        financeCategories.name,
        financeCategories.color,
        financeCategories.iconSlug,
      )
      .orderBy(desc(sql`sum(${tx.amount})`));

    return {
      period: { from: from.toISOString(), to: to.toISOString() },
      totals: {
        income: totalsRow?.income ?? "0",
        expense: totalsRow?.expense ?? "0",
        net: totalsRow?.net ?? "0",
      },
      accounts: accountsList,
      pockets: pocketsList,
      expenseByCategory,
      /** Categories with a monthly budget: spent, pct and level ("ok" | "warn" from 80% | "over"). */
      budgets: await categoryBudgets(household.householdId, household.userId, from, to),
    };
  },
);
