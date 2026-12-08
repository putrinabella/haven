"use client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { householdsService } from "../households.service";

/** Switches the household the whole app works on, then refetches everything. */
export function useHouseholdsSwitch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: householdsService.setActive,
    onSuccess: () => qc.invalidateQueries(),
  });
}
