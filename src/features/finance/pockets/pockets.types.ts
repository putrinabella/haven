type Money = string;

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
