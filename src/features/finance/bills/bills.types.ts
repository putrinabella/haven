type Money = string;

export type DueStatus =
  "paid" | "overdue" | "due_today" | "due_soon" | "upcoming";

export interface Bill {
  id: string;
  name: string;
  amount: Money;
  dayOfMonth: number;
  startsOn: string;
  endsOn: string | null;
  responsibleUserId: string | null;
  pocketId: string | null;
  categoryId: string | null;
  accountId: string | null;
  iconSlug: string | null;
  note: string | null;
  thisMonth: {
    period: string;
    dueOn: string;
    status: DueStatus;
    daysUntil: number;
    payment: {
      id: string;
      amount: Money;
      paidOn: string;
      paidBy: string;
    } | null;
  } | null;
  nextDue: {
    period: string;
    dueOn: string;
    status: DueStatus;
    daysUntil: number;
  } | null;
}

export interface BillList {
  month: string;
  totals: {
    due: Money;
    paid: Money;
    remaining: Money;
    paidPercent: number;
    count: number;
    paidCount: number;
  };
  bills: Bill[];
}
