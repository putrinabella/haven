type Money = string;

export interface Transfer {
  id: string;
  fromAccountId: string;
  toAccountId: string;
  amount: Money;
  description: string | null;
  occurredAt: string;
}
