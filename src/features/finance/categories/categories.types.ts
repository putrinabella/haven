type Money = string;

export interface Category {
  id: string;
  name: string;
  type: "income" | "expense";
  parentId: string | null;
  color: string | null;
  iconSlug: string | null;
  monthlyBudget: Money | null;
}
