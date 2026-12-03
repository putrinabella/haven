import type { Account } from "../accounts/accounts.types";
import type { Pocket } from "../pockets/pockets.types";

type Money = string;

export interface Budget {
  categoryId: string;
  name: string;
  color: string | null;
  iconSlug: string | null;
  budget: Money;
  spent: Money;
  pct: number;
  level: "ok" | "warn" | "over";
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
  budgets: Budget[];
}
