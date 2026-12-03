export type PantryCategory =
  | "staples"
  | "protein"
  | "produce"
  | "seasoning"
  | "dairy"
  | "frozen"
  | "snacks"
  | "other";

export interface PantryItem {
  id: string;
  name: string;
  quantity: string | null;
  category: PantryCategory;
  expiresOn: string | null;
  note: string | null;
  daysLeft: number | null;
  status: "expired" | "use_soon" | "ok" | "no_date";
}

export interface PantryList {
  items: PantryItem[];
  summary: { total: number; useSoon: number; expired: number };
}
