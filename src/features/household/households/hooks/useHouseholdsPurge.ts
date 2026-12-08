"use client";
import { t } from "@/shared/i18n";
import { useBaseAction } from "@/shared/hooks/core/use-base-action";
import { householdsService } from "../households.service";

/** Empties the household's trash for good (owner only). */
export function useHouseholdsPurge() {
  return useBaseAction({
    mutationFn: householdsService.purgeDeleted,
    refresh: ["household"],
    message: (r) => {
      const n = Object.values(r.purged).reduce((a, b) => a + b, 0);
      return n
        ? t("Trash emptied: {n} items erased for good", { n })
        : t("The trash was already empty");
    },
  });
}
