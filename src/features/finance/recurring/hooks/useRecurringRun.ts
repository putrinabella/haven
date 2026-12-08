"use client";
import { useEffect } from "react";
import { useToday } from "@/shared/hooks/use-today";
import { useRefresh } from "@/shared/hooks/core/use-refresh";
import { recurringService } from "../recurring.service";

/**
 * Posts recurring transactions due by the device's today, once per app session and day. Called where
 * money is shown (Home, Finance) so an automatic post lands on its day in the user's own time zone.
 */
export function useRecurringRun() {
  const { today, tz } = useToday();
  const refresh = useRefresh(["finance"]);
  useEffect(() => {
    const key = `haven-recurring-run-${today}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {}
    recurringService
      .run({ today, tz })
      .then(({ posted }) => {
        if (posted) refresh();
      })
      .catch(() => {}); // the daily job posts it anyway
  }, [today, tz, refresh]);
}
