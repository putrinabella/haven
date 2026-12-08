import type { Lang } from "@/shared/i18n";
import type { Look } from "@/shared/theme/look";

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

/** What PATCH /me/settings takes: any part, and only the reminder switches that changed. */
export type SettingsPatch = Omit<Partial<Settings>, "reminders"> & {
  reminders?: Partial<Record<ReminderKind, boolean>>;
};
