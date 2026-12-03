type Money = string;

export interface Recurring {
  id: string;
  name: string;
  accountId: string;
  pocketId: string | null;
  categoryId: string;
  type: "income" | "expense";
  scope: "household" | "personal";
  amount: Money;
  description: string | null;
  dayOfMonth: number;
  startsOn: string;
  endsOn: string | null;
  isActive: boolean;
}
