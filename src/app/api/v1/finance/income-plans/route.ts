import { describeIncome, incomePlans, listIncomeRows, receiptsFor, receiptWindow } from "@/features/finance/server/income";
import { incomeListQuery } from "@/features/finance/validation";
import { monthOf } from "@/server/date-core";
import { defineRoute } from "@/server/route";

/**
 * Expected monthly income (salaries, allowances) visible to the caller, each with this month's receipt and
 * the oldest occurrence not yet marked received (`nextExpected`).
 */
export const GET = defineRoute({ name: "finance.incomePlans.list", auth: "household", query: incomeListQuery }, async ({ household, query }) => {
  const month = monthOf(query.today);
  const rows = await listIncomeRows(household);
  const win = receiptWindow(query.today, month);
  const receipts = await receiptsFor(household.householdId, rows.map((r) => r.id), win.from, win.to);
  return rows.map((r) => describeIncome(r, receipts, query.today, month));
});

export const { POST } = incomePlans.collection;
