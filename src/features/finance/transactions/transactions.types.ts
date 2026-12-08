type Money = string;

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
  /** Set when posted automatically by a recurring transaction. */
  recurringId: string | null;
  receiptUrl: string | null;
}
