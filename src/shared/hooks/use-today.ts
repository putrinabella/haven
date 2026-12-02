"use client";
import { useEffect, useState } from "react";

/** The device's calendar day and time zone: what every "today" endpoint expects. */
export interface Today {
  today: string;
  tz: string;
}

const read = (): Today => {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  return { today, tz };
};

/**
 * Today's date, refreshed when the app comes back to the foreground on a new day (an installed PWA can
 * stay open overnight). Stable between renders, so it is safe in query keys.
 */
export function useToday(): Today {
  const [value, setValue] = useState<Today>(read);
  useEffect(() => {
    const check = () => {
      const next = read();
      setValue((prev) =>
        prev.today === next.today && prev.tz === next.tz ? prev : next,
      );
    };
    document.addEventListener("visibilitychange", check);
    const timer = setInterval(check, 60_000);
    return () => {
      document.removeEventListener("visibilitychange", check);
      clearInterval(timer);
    };
  }, []);
  return value;
}
