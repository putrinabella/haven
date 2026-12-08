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

/** A product's category: a built-in one ("serum") or the id of one of the household's own. */
export type CategoryKey = BeautyCategory | (string & {});

/** One of the household's own categories. */
export interface CustomCategory {
  id: string;
  name: string;
  iconSlug: string | null;
}

/** GET /beauty/categories: every category, built-in or the household's own (`id` set). */
export interface CategoryCount {
  category: CategoryKey;
  id: string | null;
  name: string | null;
  iconSlug: string | null;
  count: number;
  lowStock: number;
  /** A built-in category the household left out of the picker. */
  hidden: boolean;
}
