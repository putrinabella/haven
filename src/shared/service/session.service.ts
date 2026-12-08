import type { Look } from "../theme/look";
import type { Lang } from "../i18n";
import type { Household, Me, Reminder, ReminderState } from "../types/session";
import { resourceClient } from "./resourceClient";

/** REST client for the signed-in session: the account, its households and today's reminders. */
export const sessionService = {
  me: () => resourceClient.get<Me>("/me"),
  households: () => resourceClient.get<Household[]>("/households"),
  reminders: (params: { today: string; tz: string }) =>
    resourceClient.get<Reminder[]>("/reminders", params),
  /** Marks bell reminders for the signed-in member. */
  markReminders: (keys: string[], state: ReminderState) =>
    resourceClient.send<{ count: number }>("POST", "/reminders/state", {
      keys,
      state,
    }),
  /** The nickname set in Settings → Profile (shares its cache with the profile card). */
  profile: () =>
    resourceClient.get<{ displayName: string | null }>("/me/profile"),
  /** The saved look and language, so they follow the account to a new device. */
  look: () => resourceClient.get<Look & { language?: Lang }>("/me/settings"),
};
