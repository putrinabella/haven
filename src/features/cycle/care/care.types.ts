export const CARE_ITEMS = [
  "comfort_snacks",
  "warm_compress",
  "pads_stock",
  "take_over_chores",
  "free_weekend",
  "sweet_message",
] as const;
export type CareItem = (typeof CARE_ITEMS)[number];

export interface CareList {
  cycleKey: string;
  items: { item: CareItem; checked: boolean; checkedBy: string | null }[];
}
