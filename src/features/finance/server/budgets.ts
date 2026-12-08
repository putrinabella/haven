import "server-only";
import { and, asc, eq, gte, isNotNull, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { forHousehold } from "@/server/soft-delete";
import { budgetStatus } from "../budget-core";
import { financeCategories as c, financeTransactions as tx } from "../schema";
import { visibleTransaction } from "./resources";
import { subquery } from "@/server/sql-core";

/**
 * Expense categories that have a monthly budget, with what was spent in [from, to) by transactions the
 * member can see. Shared by GET /finance/summary and the "budget" reminders.
 */
export async function categoryBudgets(householdId: string, userId: string, from: Date, to: Date) {
  const spent = subquery(sql<string>`coalesce((
    select sum(${tx.amount}) from ${tx}
    where ${tx.categoryId} = ${c.id}
      and ${and(
        forHousehold(tx, householdId),
        visibleTransaction(userId),
        eq(tx.type, "expense"),
        eq(tx.status, "completed"),
        gte(tx.occurredAt, from),
        lt(tx.occurredAt, to),
      )}
  ), 0)::text`);
  const rows = await db
    .select({
      categoryId: c.id,
      name: c.name,
      color: c.color,
      iconSlug: c.iconSlug,
      budget: c.monthlyBudget,
      spent,
    })
    .from(c)
    .where(and(forHousehold(c, householdId), eq(c.type, "expense"), isNotNull(c.monthlyBudget)))
    .orderBy(asc(c.name));
  return rows.map((r) => ({ ...r, budget: r.budget!, ...budgetStatus(r.spent, r.budget!) }));
}
