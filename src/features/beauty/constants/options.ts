import type { BeautyCategory } from "../categories/categories.types";
import type { WishItem } from "../wishlist/wishlist.types";

export const CATEGORIES: Record<BeautyCategory, [label: string, icon: string]> =
  {
    cleanser: ["Cleanser", "drop"],
    toner: ["Toner", "flask"],
    serum: ["Serum", "eyedropper"],
    moisturizer: ["Moisturizer", "jar"],
    sunscreen: ["Sunscreen", "sun"],
    makeup: ["Makeup", "paint-brush"],
    haircare: ["Haircare", "hair-dryer"],
    bodycare: ["Bodycare", "hand-soap"],
    fragrance: ["Fragrance", "sparkle"],
    tools: ["Tools", "scissors"],
    other: ["Other", "package"],
  };
/** Icons offered for the household's own categories. */
export const CATEGORY_ICONS = [
  "sparkle",
  "drop",
  "flask",
  "eyedropper",
  "jar",
  "spray-bottle",
  "sun",
  "paint-brush",
  "mask-happy",
  "hair-dryer",
  "hand-soap",
  "shower",
  "bathtub",
  "tooth",
  "scissors",
  "sunglasses",
  "diamond",
  "flower",
  "flower-lotus",
  "leaf",
  "heart",
  "star",
  "moon",
  "pill",
  "bandaids",
  "baby",
  "paw-print",
  "gift",
  "package",
];

export const PRIORITY: Record<
  WishItem["priority"],
  [label: string, cls: string]
> = {
  restock_soon: ["Restock", "bg-butter text-gold-ink"],
  high: ["High", "bg-blush text-terra"],
  want: ["Want", "bg-sage/50 text-forest"],
};
