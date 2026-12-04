"use client";
import { useAccountsAll } from "@/features/finance/accounts/hooks/useAccountsAll";
import { useCategoriesAll } from "@/features/finance/categories/hooks/useCategoriesAll";
import { useToday } from "@/shared/hooks/use-today";
import type { Option, Values } from "@/shared/ui/form";
import type { ExpenseTarget } from "../products.types";

const KEY = "haven-beauty-expense";
type Last = { on: boolean; accountId?: string; categoryId?: string };

// This device's last choice, so the next purchase needs no picking. A convenience: lost is fine.
const readLast = (): Last => {
  try {
    return { on: false, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return { on: false };
  }
};
const saveLast = (last: Last) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(last));
  } catch {
    /* storage blocked */
  }
};

// A category that sounds like beauty or self care, in English or Indonesian.
const BEAUTYISH =
  /beauty|kecantikan|skincare|perawatan|self|personal|pribadi|cosmetic|kosmetik/i;

export interface ExpenseChoices {
  accounts: Option[];
  categories: Option[];
  /** Form values to start from: the last choice on this device, else a beauty-like category. */
  initial: () => Values;
  /** The API's `expense` and `tz` from form values (nothing when the toggle is off), remembered. */
  pick: (v: Values) => { expense?: ExpenseTarget; tz?: string };
}

/** Accounts and expense categories for "Record it as an expense" in Beauty forms. */
export function useExpenseChoices(): ExpenseChoices {
  const { tz } = useToday();
  const accountRows = useAccountsAll().data ?? [];
  const categoryRows = useCategoriesAll().data ?? [];
  const accounts = accountRows
    .filter((a) => !a.isArchived)
    .map((a) => ({ value: a.id, label: a.name }));
  const categories = categoryRows
    .filter((c) => c.type === "expense")
    .map((c) => ({ value: c.id, label: c.name }));
  const has = (list: Option[], id?: string) =>
    !!id && list.some((o) => o.value === id);

  return {
    accounts,
    categories,
    initial: () => {
      const last = readLast();
      return {
        recordExpense: last.on && accounts.length > 0,
        accountId: has(accounts, last.accountId)
          ? last.accountId
          : accounts[0]?.value,
        categoryId: has(categories, last.categoryId)
          ? last.categoryId
          : (categories.find((c) => BEAUTYISH.test(c.label)) ?? categories[0])
              ?.value,
      };
    },
    pick: (v) => {
      const on = !!v.recordExpense && !!v.accountId && !!v.categoryId;
      saveLast({
        on: !!v.recordExpense,
        accountId: (v.accountId as string) ?? undefined,
        categoryId: (v.categoryId as string) ?? undefined,
      });
      return on
        ? {
            expense: {
              accountId: v.accountId as string,
              categoryId: v.categoryId as string,
            },
            tz,
          }
        : {};
    },
  };
}
