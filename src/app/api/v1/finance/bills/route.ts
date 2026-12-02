import { bills, billTotals, describeBill, listBillRows, paymentsFor, paymentWindow } from "@/features/finance/server/bills";
import { billListQuery } from "@/features/finance/validation";
import { monthOf } from "@/server/date-core";
import { defineRoute } from "@/server/route";

/**
 * Recurring bills for `month` (default: the month of `today`): each with this month's due date and payment
 * and its oldest unpaid occurrence (`nextDue`: overdue ones show up here), sorted most urgent first, plus
 * the month's totals.
 */
export const GET = defineRoute({ name: "finance.bills.list", auth: "household", query: billListQuery }, async ({ household, query }) => {
  const month = query.month ?? monthOf(query.today);
  const rows = await listBillRows(household.householdId);
  const win = paymentWindow(query.today, month);
  const payments = await paymentsFor(household.householdId, rows.map((r) => r.id), win.from, win.to);
  const described = rows.map((r) => describeBill(r, payments, query.today, month));
  const urgency = (x: (typeof described)[number]) => x.nextDue?.daysUntil ?? Number.MAX_SAFE_INTEGER;
  described.sort((a, b) => urgency(a) - urgency(b) || a.name.localeCompare(b.name));
  return { month, totals: billTotals(described), bills: described };
});

export const { POST } = bills.collection;
