// Household assets: label codes, warranty and service schedule. Pure, unit-tested.
import { addMonths, diffDays } from "../../server/date-core.ts";

/** Printed on QR labels. Numbers are never reused within a household, so an old label never opens a new item. */
export const formatAssetCode = (n: number): string => `HAV-${String(n).padStart(4, "0")}`;

/** Accepts "HAV-0003", "hav3", "3" or a scanned URL ending in "#HAV-0003". */
export function parseAssetCode(input: string): number | null {
  const m = /HAV-?(\d{1,6})\b/i.exec(input) ?? /^\s*(\d{1,6})\s*$/.exec(input);
  if (!m) return null;
  const n = Number(m[1]);
  return n > 0 ? n : null;
}

export type WarrantyStatus = "none" | "active" | "expiring" | "expired";
export const WARRANTY_SOON_DAYS = 30;

export function warranty(purchasedOn: string, warrantyMonths: number | null, today: string) {
  if (!warrantyMonths) return { status: "none" as WarrantyStatus, endsOn: null, daysLeft: null };
  const endsOn = addMonths(purchasedOn, warrantyMonths);
  const daysLeft = diffDays(today, endsOn);
  const status: WarrantyStatus = daysLeft < 0 ? "expired" : daysLeft <= WARRANTY_SOON_DAYS ? "expiring" : "active";
  return { status, endsOn, daysLeft };
}

/** Next routine service: interval after the last service, or after purchase when never serviced. */
export function nextService(purchasedOn: string, intervalMonths: number | null, lastServicedOn: string | null, today: string) {
  if (!intervalMonths) return { nextServiceOn: null, daysUntilService: null };
  const nextServiceOn = addMonths(lastServicedOn ?? purchasedOn, intervalMonths);
  return { nextServiceOn, daysUntilService: diffDays(today, nextServiceOn) };
}
