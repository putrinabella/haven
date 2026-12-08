type Money = string;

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
