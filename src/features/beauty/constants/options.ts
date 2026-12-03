import type { Option } from "@/shared/ui/form";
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
export const categoryOptions: Option[] = (
  Object.keys(CATEGORIES) as BeautyCategory[]
).map((c) => ({
  value: c,
  label: CATEGORIES[c][0],
}));

export const STORE_KINDS: Option[] = [
  { value: "official_online", label: "Official store online" },
  { value: "beauty_retailer", label: "Beauty retailer" },
  { value: "local_drugstore", label: "Local shop / pharmacy" },
  { value: "marketplace", label: "Marketplace" },
  { value: "other", label: "Other" },
];

export const PRIORITY: Record<
  WishItem["priority"],
  [label: string, cls: string]
> = {
  restock_soon: ["Restock", "bg-butter text-gold-ink"],
  high: ["High", "bg-blush text-terra"],
  want: ["Want", "bg-sage/50 text-forest"],
};
