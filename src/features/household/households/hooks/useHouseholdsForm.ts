"use client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getLang } from "@/shared/i18n";
import { householdsService } from "../households.service";

/** Creates a household, makes it the active one and fills in the starter data, then refetches everything. */
export function useHouseholdsForm() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (name: string) => {
      const h = await householdsService.create(name);
      await householdsService.setActive(h.id);
      await householdsService.seedDefaults({
        language: getLang(),
        currency: "IDR",
      });
      return h;
    },
    onSuccess: () => qc.invalidateQueries(),
  });
}
