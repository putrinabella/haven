"use client";
import { useBaseAction } from "@/shared/hooks/core/use-base-action";
import { t } from "@/shared/i18n";
import { pantryService } from "../pantry.service";
import type { PantryItem } from "../pantry.types";

export const usePantryUsedUp = () =>
  useBaseAction({
    mutationFn: (item: PantryItem) => pantryService.usedUp(item.id, true),
    refresh: ["food", "life"],
    message: (_, item) =>
      t("{name} used up, added to the Buy List", { name: item.name }),
  });
