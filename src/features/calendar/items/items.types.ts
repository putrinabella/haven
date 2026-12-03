import type { Phase } from "@/features/cycle/today/today.types";

/** Which module a calendar entry comes from (the colour key and filters). */
export type Layer =
  | "events"
  | "memories"
  | "food"
  | "meals"
  | "pantry"
  | "beauty"
  | "bills"
  | "income"
  | "money"
  | "goals"
  | "tasks"
  | "chores"
  | "assets"
  | "cycle"
  | "intimacy";

/** One dated thing from any module, as GET /calendar returns it. */
export interface CalendarItem {
  date: string;
  layer: Layer;
  type: string;
  id: string | null;
  title: string;
  amount?: string;
  total?: string;
  currency?: string;
  count?: number;
  paid?: boolean;
  received?: boolean;
  done?: boolean;
  yearsSince?: number | null;
  /* cycle days */
  cycleDay?: number;
  phase?: Phase;
  isPeriod?: boolean;
  isFertile?: boolean;
  isProjected?: boolean;
}
