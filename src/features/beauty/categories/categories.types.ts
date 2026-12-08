export type BeautyCategory =
  | "cleanser"
  | "toner"
  | "serum"
  | "moisturizer"
  | "sunscreen"
  | "makeup"
  | "haircare"
  | "bodycare"
  | "fragrance"
  | "tools"
  | "other";

export interface CategoryCount {
  category: BeautyCategory;
  count: number;
  lowStock: number;
}
