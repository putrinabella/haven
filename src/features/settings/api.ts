"use client";
import { useApi, useCrud } from "@/shared/hooks/use-resource";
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
  | "chores";
export interface Settings extends Look {
  notificationsEnabled: boolean;
  reminders: Record<ReminderKind, boolean>;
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

/** Reminder kinds in the order shown, with Indonesian labels. */
export const REMINDERS: [ReminderKind, string, string][] = [
  ["bills", "Tagihan jatuh tempo", "receipt"],
  ["income", "Pemasukan yang ditunggu", "coins"],
  ["events", "Acara dan ulang tahun", "calendar-heart"],
  ["chores", "Giliran tugas rumah", "broom"],
  ["pantry", "Bahan pantry hampir kedaluwarsa", "basket"],
  ["beauty_expiry", "Produk kecantikan lewat masa pakai", "sparkle"],
  ["assets", "Servis dan garansi aset", "wrench"],
  ["period_heads_up", "Haid sebentar lagi", "drop"],
  ["pms", "Masa PMS", "moon"],
  ["fertile_window", "Masa subur", "plant"],
];
