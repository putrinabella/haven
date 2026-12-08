import type { Option } from "@/shared/ui/form";
import type { AssetCategory, WarrantyStatus } from "../assets/assets.types";

export const CATEGORIES: Record<AssetCategory, [label: string, icon: string]> =
  {
    electronics: ["Electronics", "television"],
    kitchen: ["Kitchen", "cooking-pot"],
    gadget: ["Gadget", "laptop"],
    furniture: ["Furniture", "armchair"],
    vehicle: ["Vehicle", "motorcycle"],
    other: ["Other", "package"],
  };
export const SERVICE_KINDS: Option[] = [
  { value: "routine", label: "Routine service" },
  { value: "repair", label: "Repair" },
  { value: "part_replacement", label: "Part replacement" },
  { value: "cleaning", label: "Cleaning" },
  { value: "other", label: "Other" },
];
export const WARRANTY_TONE: Record<
  WarrantyStatus,
  [label: string, cls: string]
> = {
  none: ["No warranty", "bg-line text-slate"],
  active: ["Warranty active", "bg-sage/60 text-forest"],
  expiring: ["Warranty ending soon", "bg-butter text-gold-ink"],
  expired: ["Warranty ended", "bg-blush text-terra"],
};
