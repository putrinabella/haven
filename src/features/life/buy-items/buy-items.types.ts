export type BuyCategory = "groceries" | "household" | "restock" | "other";

export interface BuyItem {
  id: string;
  name: string;
  category: BuyCategory;
  quantity: string | null;
  estimatedPrice: string | null;
  checkedAt: string | null;
  checkedBy: string | null;
}
