/* Pure budget maths (no I/O), shared by the summary endpoint and the reminders. */
import { toCents } from "../../server/money-core.ts";

export type BudgetLevel = "ok" | "warn" | "over";

/** Warn from this share of the budget on. */
export const BUDGET_WARN_PCT = 80;

/** How much of a monthly budget is used: whole percent (rounded down) and a level for colours. */
export function budgetStatus(spent: string, budget: string): { pct: number; level: BudgetLevel } {
  const b = toCents(budget);
  const s = toCents(spent);
  if (b <= BigInt(0)) return { pct: 0, level: "ok" };
  const pct = Number((s * BigInt(100)) / b);
  return { pct, level: pct >= 100 ? "over" : pct >= BUDGET_WARN_PCT ? "warn" : "ok" };
}
