"use client";
import { useApi, useCrud } from "@/shared/hooks/use-resource";
import { useToday } from "@/shared/hooks/use-today";

/* Client types and hooks for /api/v1/finance/* (shapes from src/features/finance/server). */

type Money = string;
export type DueStatus =
  "paid" | "overdue" | "due_today" | "due_soon" | "upcoming";

export interface Account {
  id: string;
  name: string;
  type: "cash" | "bank" | "ewallet" | "credit_card" | "investment";
  openingBalance: Money;
  balance: Money;
  currency: string;
  color: string | null;
  iconSlug: string | null;
  isArchived: boolean;
  ownerUserId: string | null;
  isPrivate: boolean;
}
export interface Pocket {
  id: string;
  name: string;
  monthlyBudget: Money | null;
  color: string | null;
  iconSlug: string | null;
  sortOrder: number;
  ownerUserId: string | null;
  isPrivate: boolean;
}
export interface Category {
  id: string;
  name: string;
  type: "income" | "expense";
  parentId: string | null;
  color: string | null;
  iconSlug: string | null;
}
export interface Transaction {
  id: string;
  accountId: string;
  pocketId: string | null;
  categoryId: string;
  type: "income" | "expense";
  status: "pending" | "completed" | "cancelled";
  scope: "household" | "personal";
  amount: Money;
  description: string | null;
  occurredAt: string;
  createdBy: string;
}
export interface Transfer {
  id: string;
  fromAccountId: string;
  toAccountId: string;
  amount: Money;
  description: string | null;
  occurredAt: string;
}
export interface Goal {
  id: string;
  name: string;
  description: string | null;
  targetAmount: Money;
  savedAmount: Money;
  targetDate: string | null;
  isCompleted: boolean;
  color: string | null;
  iconSlug: string | null;
  accountId: string | null;
}
export interface Summary {
  totals: { income: Money; expense: Money; net: Money };
  accounts: Pick<Account, "id" | "name" | "type" | "currency" | "balance">[];
  pockets: (Pick<
    Pocket,
    "id" | "name" | "monthlyBudget" | "color" | "iconSlug"
  > & { spent: Money })[];
  expenseByCategory: {
    categoryId: string;
    name: string;
    color: string | null;
    iconSlug: string | null;
    total: Money;
  }[];
}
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
export interface IncomePlan {
  id: string;
  name: string;
  kind: "salary" | "allowance" | "bonus" | "other";
  receiverUserId: string;
  amount: Money;
  dayOfMonth: number;
  startsOn: string;
  endsOn: string | null;
  accountId: string;
  fromAccountId: string | null;
  categoryId: string | null;
  savePercent: number | null;
  isPrivate: boolean;
  note: string | null;
  thisMonth: {
    period: string;
    expectedOn: string;
    status: DueStatus;
    daysUntil: number;
    receipt: { id: string; amount: Money; receivedOn: string } | null;
  } | null;
  nextExpected: {
    period: string;
    expectedOn: string;
    status: DueStatus;
    daysUntil: number;
  } | null;
}
export interface MoneyOverview {
  month: string;
  mainCurrency: string;
  budget: { currency: string; amount: Money; spent: Money; left: Money };
  currencies: {
    currency: string;
    income: {
      expected: Money;
      received: Money;
      allowancesExpected: Money;
      allowancesReceived: Money;
    };
    household: {
      spent: Money;
      fromSharedAccounts: Money;
      helpByMember: {
        userId: string;
        displayName: string | null;
        amount: Money;
      }[];
    };
    mine: { personalSpent: Money; helpedHousehold: Money };
  }[];
}
export interface Chore {
  id: string;
  name: string;
  points: number;
  everyDays: number;
  turnUserId: string | null;
  iconSlug: string | null;
  lastDoneOn: string | null;
  lastDoneBy: string | null;
  isDue: boolean;
  nextDueOn: string;
  daysUntilDue: number;
}
export interface ChoreDone {
  id: string;
  choreId: string;
  choreName: string;
  doneBy: string;
  doneByName: string | null;
  doneOn: string;
  points: number;
}
export interface ChoreBalance {
  total: number;
  members: { userId: string; points: number; share: number }[];
  isBalanced: boolean;
  suggestedNext: string | null;
}
export interface Paged<T> {
  items: T[];
  meta: { total: number; page: number; size: number; totalPages?: number };
}

const F = "finance";

/** [start, end) of a calendar month on the device clock, as ISO timestamps. */
export function monthRange(month: string) {
  const [y, m] = month.split("-").map(Number) as [number, number];
  return {
    from: new Date(y, m - 1, 1).toISOString(),
    to: new Date(y, m, 1).toISOString(),
  };
}

export const useAccounts = () =>
  useApi<Account[]>([F, "accounts"], "/finance/accounts");
export const usePockets = () =>
  useApi<Pocket[]>([F, "pockets"], "/finance/pockets");
export const useCategories = () =>
  useApi<Category[]>([F, "categories"], "/finance/categories");
export const useGoals = () =>
  useApi<Goal[]>([F, "goals"], "/finance/goals", { includeCompleted: "true" });

export function useSummary(month: string) {
  return useApi<Summary>([F, "summary"], "/finance/summary", monthRange(month));
}

export function useTransactions(params: Record<string, unknown>) {
  return useApi<Paged<Transaction>>(
    [F, "transactions"],
    "/finance/transactions",
    params,
    {
      keepPrevious: true,
    },
  );
}

export function useBills(month?: string) {
  const { today, tz } = useToday();
  return useApi<BillList>([F, "bills"], "/finance/bills", {
    today,
    tz,
    ...(month ? { month } : {}),
  });
}

export function useIncomePlans() {
  const { today, tz } = useToday();
  return useApi<IncomePlan[]>([F, "income"], "/finance/income-plans", {
    today,
    tz,
  });
}

export function useMoneyOverview() {
  const { today, tz } = useToday();
  return useApi<MoneyOverview>([F, "overview"], "/finance/overview", {
    today,
    tz,
  });
}

export function useChores() {
  const { today, tz } = useToday();
  return useApi<Chore[]>(["life", "chores"], "/life/chores", { today, tz });
}

export function useChoreBalance(from: string, to: string) {
  return useApi<ChoreBalance>(
    ["life", "chores", "balance"],
    "/life/chores/balance",
    { from, to },
  );
}

export const useChoreHistory = () =>
  useApi<ChoreDone[]>(["life", "chores", "history"], "/life/chores/history", {
    limit: 15,
  });

/** Writes refresh finance and life (chores live under /life). */
export const useFinanceCrud = (path: string) =>
  useCrud(path, ["finance", "life"]);

export const ACCOUNT_TYPES = [
  { value: "cash", label: "Tunai" },
  { value: "bank", label: "Bank" },
  { value: "ewallet", label: "E-wallet" },
  { value: "credit_card", label: "Kartu kredit" },
  { value: "investment", label: "Investasi" },
];

export const DUE_TONE: Record<DueStatus, [label: string, cls: string]> = {
  paid: ["Lunas", "bg-sage/60 text-forest"],
  overdue: ["Terlambat", "bg-blush text-terra"],
  due_today: ["Hari ini", "bg-blush text-terra"],
  due_soon: ["Segera", "bg-butter text-gold-ink"],
  upcoming: ["Nanti", "bg-line text-slate"],
};
