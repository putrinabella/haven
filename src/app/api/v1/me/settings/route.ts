import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { userSettings, type ReminderPrefs } from "@/db/schema";
import { ensureSettings } from "@/server/households";
import { defineRoute } from "@/server/route";

const REMINDER_KINDS = [
  "period_heads_up", "pms", "fertile_window", "beauty_expiry", "events", "bills", "income", "pantry", "assets", "chores",
  "budget", "partner_activity",
] as const;

const toDto = (s: typeof userSettings.$inferSelect) => ({
  theme: s.theme,
  stylePack: s.stylePack,
  accentTheme: s.accentTheme,
  language: s.language,
  dateFormat: s.dateFormat,
  notificationsEnabled: s.notificationsEnabled,
  // Every kind, explicit: a missing preference means "on".
  reminders: Object.fromEntries(REMINDER_KINDS.map((k) => [k, (s.reminders as ReminderPrefs)[k] !== false])) as Record<(typeof REMINDER_KINDS)[number], boolean>,
});

export const GET = defineRoute({ name: "me.settings.get" }, async ({ user }) => toDto(await ensureSettings(user.id)));

const patch = z
  .object({
    theme: z.enum(["system", "light", "dark"]),
    stylePack: z.enum(["minimal", "brutal", "glass", "swiss"]),
    accentTheme: z.string().regex(/^[a-z][a-z0-9-]{0,19}$/, "Lowercase palette name"),
    language: z.enum(["en", "id"]),
    dateFormat: z.string().regex(/^[dMyY\/\-. ]{1,30}$/).nullable(),
    notificationsEnabled: z.boolean(),
    /** Partial: only the kinds sent are changed. */
    reminders: z.partialRecord(z.enum(REMINDER_KINDS), z.boolean()),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, "Send at least one field");

export const PATCH = defineRoute({ name: "me.settings.update", body: patch }, async ({ user, body }) => {
  const current = await ensureSettings(user.id);
  const { reminders, ...rest } = body;
  const values = reminders ? { ...rest, reminders: { ...(current.reminders as ReminderPrefs), ...reminders } } : rest;
  const [row] = await db.update(userSettings).set(values).where(eq(userSettings.userId, user.id)).returning();
  return toDto(row!);
});
