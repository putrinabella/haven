"use client";
import { useBaseAction } from "@/shared/hooks/core/use-base-action";
import { t } from "@/shared/i18n";
import { productsService } from "../products.service";
import type { HaulInput } from "../products.types";

/** Saves a haul; refreshes Finance too when it recorded the expense. */
export const useHaulSave = () =>
  useBaseAction({
    mutationFn: (body: HaulInput) => productsService.saveHaul(body),
    refresh: ["beauty", "finance"],
    message: (r) =>
      t(
        r.units === 1
          ? "Added 1 item to the shelf"
          : "Added {n} items to the shelf",
        {
          n: r.units,
        },
      ),
  });
