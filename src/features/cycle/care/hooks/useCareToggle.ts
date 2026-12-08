"use client";
import { useBaseAction } from "@/shared/hooks/core/use-base-action";
import { careService } from "../care.service";
import type { CareItem } from "../care.types";

/** Ticks a care item; a sweet toast only when it gets checked. */
export const useCareToggle = () =>
  useBaseAction({
    mutationFn: ({
      item,
      cycleKey,
      checked,
    }: {
      item: CareItem;
      cycleKey: string;
      checked: boolean;
    }) => careService.check(item, { cycleKey, checked }),
    refresh: ["cycle", "calendar"],
    message: (_, { checked }) => (checked ? "So sweet 💚" : null),
  });
