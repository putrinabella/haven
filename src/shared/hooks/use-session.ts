"use client";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/shared/service/api";
import { useToday } from "./use-today";

export interface Me {
  id: string;
  name: string | null;
  email: string;
}
export interface Household {
  id: string;
  name: string;
  role: "owner" | "admin" | "member";
  /** The household the app is working on now. */
  isActive: boolean;
}
export interface Reminder {
  kind: string;
  severity: "high" | "normal";
  date: string | null;
  daysUntil: number | null;
  title: string;
  entityType: string | null;
  entityId: string | null;
}

export const sessionKeys = {
  me: ["me"] as const,
  households: ["households"] as const,
  reminders: (today: string) => ["reminders", today] as const,
};

export const useMe = () =>
  useQuery({
    queryKey: sessionKeys.me,
    queryFn: () => api.get<Me>("/me"),
    staleTime: 10 * 60_000,
  });

export const useHouseholds = () =>
  useQuery({
    queryKey: sessionKeys.households,
    queryFn: () => api.get<Household[]>("/households"),
    staleTime: 10 * 60_000,
  });

/** The bell badge and the reminders sheet share this query. */
export function useReminders() {
  const { today, tz } = useToday();
  // Reminders belong to a household: a brand-new account has none yet (the API answers 409).
  const { data: households } = useHouseholds();
  return useQuery({
    queryKey: sessionKeys.reminders(today),
    queryFn: () => api.get<Reminder[]>("/reminders", { today, tz }),
    enabled: Boolean(households?.length),
  });
}

export const activeHousehold = (list?: Household[]) =>
  list?.find((h) => h.isActive) ?? list?.[0];

/** First name for greetings ("Hai, Putri"). */
/**
 * The first word of the nickname set in Settings → Profil, else of the account name. Shares its
 * cache with the Settings profile card, so a rename shows up in the header at once.
 */
export function useFirstName() {
  const { data: me } = useMe();
  const { data: profile } = useQuery({
    queryKey: ["settings", "profile"],
    queryFn: () => api.get<{ displayName: string | null }>("/me/profile"),
    staleTime: 10 * 60_000,
  });
  return profile?.displayName?.trim().split(/\s+/)[0] || firstName(me);
}

export const firstName = (me?: Me | null) =>
  (me?.name || me?.email || "").split(/[\s@]/)[0] || "kamu";
