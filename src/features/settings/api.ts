"use client";
import { useApi, useCrud } from "@/shared/hooks/use-resource";
import type { Lang } from "@/shared/i18n";
import type { Look } from "@/shared/theme/look";

/* Client types and hooks for /api/v1/me/profile and /api/v1/me/settings. */

export interface Profile {
  id: string;
  displayName: string | null;
  avatarUrl: string | null;
}
export type ReminderKind =
  | "period_heads_up"
  | "pms"
  | "fertile_window"
  | "beauty_expiry"
  | "events"
  | "bills"
  | "income"
  | "pantry"
  | "assets"
  | "chores"
  | "budget"
  | "partner_activity";
export interface Settings extends Look {
  notificationsEnabled: boolean;
  reminders: Record<ReminderKind, boolean>;
  language: Lang;
}

export const useProfile = () =>
  useApi<Profile>(["settings", "profile"], "/me/profile");
export const useSettings = () =>
  useApi<Settings>(["settings", "prefs"], "/me/settings");
/** Name changes show up in members, activity and Home, so refresh those too. */
export const useMeCrud = () =>
  useCrud("/me", [
    "settings",
    "household",
    "activity",
    "reminders",
    "life",
    "finance",
  ]);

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
