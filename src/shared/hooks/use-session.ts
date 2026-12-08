"use client";
import { queryKeys } from "@/lib/queryKeys";
import { sessionService } from "../service/session.service";
import type { Household, Me } from "../types/session";
import { useBaseAll } from "./core/use-base-all";
import { useToday } from "./use-today";

export type { Household, Me, Reminder } from "../types/session";

const LONG = 10 * 60_000;

export const useMe = () =>
  useBaseAll({
    queryKey: queryKeys.session.me.all,
    fetcher: sessionService.me,
    staleTime: LONG,
  });

export const useHouseholds = () =>
  useBaseAll({
    queryKey: queryKeys.session.households.all,
    fetcher: sessionService.households,
    staleTime: LONG,
  });

/** The bell badge and the reminders sheet share this query. */
export function useReminders() {
  const { today, tz } = useToday();
  // Reminders belong to a household: a brand-new account has none yet (the API answers 409).
  const { data: households } = useHouseholds();
  return useBaseAll({
    queryKey: queryKeys.session.reminders.list({ today }),
    fetcher: () => sessionService.reminders({ today, tz }),
    enabled: Boolean(households?.length),
  });
}

export const activeHousehold = (list?: Household[]) =>
  list?.find((h) => h.isActive) ?? list?.[0];

/**
 * First name for greetings ("Hi, Putri"): the first word of the nickname set in Settings → Profile,
 * else of the account name. Shares its cache with the Settings profile card, so a rename shows up
 * in the header at once.
 */
export function useFirstName() {
  const { data: me } = useMe();
  const { data: profile } = useBaseAll({
    queryKey: queryKeys.settings.profile.all,
    fetcher: sessionService.profile,
    staleTime: LONG,
  });
  return profile?.displayName?.trim().split(/\s+/)[0] || firstName(me);
}

export const firstName = (me?: Me | null) =>
  (me?.name || me?.email || "").split(/[\s@]/)[0] || "kamu";
