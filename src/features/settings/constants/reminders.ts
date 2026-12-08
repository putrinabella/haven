import type { ReminderKind } from "../preferences/preferences.types";

/** Reminder kinds in the order shown (labels are translated where rendered). */
export const REMINDERS: [ReminderKind, string, string][] = [
  ["partner_activity", "Partner activity", "users"],
  ["bills", "Bills due", "receipt"],
  ["income", "Expected income", "coins"],
  ["budget", "Category budget at 80% and 100%", "chart-pie"],
  ["events", "Events and birthdays", "calendar-heart"],
  ["chores", "Chore turns", "broom"],
  ["pantry", "Pantry items about to expire", "basket"],
  ["beauty_expiry", "Beauty products past their use-by", "sparkle"],
  ["assets", "Asset service and warranty", "wrench"],
  ["period_heads_up", "Period coming soon", "drop"],
  ["pms", "PMS days", "moon"],
  ["fertile_window", "Fertile window", "plant"],
];
