import type { BuyCategory } from "../buy-items/buy-items.types";
import type { EventCategory } from "../events/events.types";
import type { NoteTone } from "../notes/notes.types";
import type { Priority } from "../tasks/tasks.types";

/* Labels, colours and icons for Life's fixed choices. */

export const PRIORITY: Record<Priority, [label: string, color: string]> = {
  high: ["Important", "var(--color-terra)"],
  medium: ["Medium", "var(--color-gold)"],
  low: ["Relaxed", "var(--color-sage)"],
};

export const BUY_CATEGORIES: [BuyCategory, string][] = [
  ["groceries", "Groceries"],
  ["household", "Household"],
  ["restock", "Restock"],
  ["other", "Other"],
];

export const EVENT_CATEGORIES: Record<
  EventCategory,
  [label: string, icon: string]
> = {
  anniversary: ["Anniversary", "confetti"],
  date: ["Date", "heart"],
  family: ["Family", "users-three"],
  health: ["Health", "first-aid"],
  home: ["Home", "house"],
  money: ["Money", "wallet"],
  bills: ["Bills", "receipt"],
  other: ["Other", "calendar-blank"],
};

export const NOTE_TONES: Record<NoteTone, [label: string, bg: string]> = {
  // Follows the chosen theme colour, so it is called "Default" rather than a colour name.
  sage: ["Default", "var(--color-mint)"],
  gold: ["Gold", "var(--color-butter)"],
  rain: ["Rain", "color-mix(in srgb, #5B6F8A 16%, var(--color-surf))"],
  clay: ["Clay", "var(--color-blush)"],
};
