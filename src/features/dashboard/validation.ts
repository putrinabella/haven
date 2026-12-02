import { z } from "zod";
import { dateOnly, dayRange, timeZone, todayQuery } from "../../server/validation";

export const CALENDAR_LAYERS = [
  "events", "memories", "food", "meals", "pantry", "beauty", "bills", "income", "money", "goals", "tasks", "chores", "assets", "cycle", "intimacy",
] as const;
export type CalendarLayer = (typeof CALENDAR_LAYERS)[number];

/** `layers=events,bills,cycle` (comma separated); omitted = every layer. */
const layers = z
  .string()
  .max(300)
  .transform((s) => s.split(",").map((x) => x.trim()).filter(Boolean))
  .pipe(z.array(z.enum(CALENDAR_LAYERS)).min(1));

export const calendarQuery = dayRange(62).and(z.object({ tz: timeZone.default("UTC"), today: dateOnly.optional(), layers: layers.optional() }));
export const todayParams = z.object({ ...todayQuery });
export const searchQuery = z.object({ q: z.string().trim().min(2).max(80), limit: z.coerce.number().int().min(1).max(20).default(5) });
