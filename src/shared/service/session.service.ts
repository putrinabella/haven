import type { Look } from "../theme/look";
import type { Lang } from "../i18n";
import type { Household, Me, Reminder } from "../types/session";
import { resourceClient } from "./resourceClient";

/** REST client for the signed-in session: the account, its households and today's reminders. */
export const sessionService = {
  me: () => resourceClient.get<Me>("/me"),
  households: () => resourceClient.get<Household[]>("/households"),
  reminders: (params: { today: string; tz: string }) =>
    resourceClient.get<Reminder[]>("/reminders", params),
  /** The nickname set in Settings → Profile (shares its cache with the profile card). */
  profile: () =>
    resourceClient.get<{ displayName: string | null }>("/me/profile"),
  /** The saved look and language, so they follow the account to a new device. */
  look: () => resourceClient.get<Look & { language?: Lang }>("/me/settings"),
};
