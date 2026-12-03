"use client";
import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";

/**
 * Refreshes whole modules after a write: every query whose key starts with one of `modules`, plus
 * Home (it summarises every module). Cheap and safe, so writes never need to know which lists
 * they touched.
 */
export function useRefresh(modules: readonly string[]) {
  const qc = useQueryClient();
  const key = modules.join("|");
  return useCallback(() => {
    for (const m of new Set([...key.split("|"), "home"]))
      if (m) void qc.invalidateQueries({ queryKey: [m] });
  }, [qc, key]);
}
