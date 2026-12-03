type Money = string;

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
