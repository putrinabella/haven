import { sql } from "drizzle-orm";
import { check, date, index, integer, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";
// Relative imports on purpose: drizzle-kit loads this file itself and does not resolve the "@/" alias.
import { activeOnly, baseColumns } from "../../db/columns";
import { householdOwned, households } from "../../db/schema";

/**
 * Cycle tracking for ONE member of the household (the "subject"). It is the most private data in Haven:
 *  - the subject decides with `partnerAccess` whether other members see only the partner guide and
 *    reminders ("guide_only") or everything ("full");
 *  - day logs (mood, symptoms) and intimacy logs are never written to the shared activity feed.
 * Predictions are derived on every read (src/features/cycle/cycle-core.ts), never stored.
 */
export const cycleGoal = pgEnum("cycle_goal", ["conceive", "avoid", "track"]);
export const cyclePartnerAccess = pgEnum("cycle_partner_access", ["guide_only", "full"]);
export const cycleFlow = pgEnum("cycle_flow", ["spotting", "light", "medium", "heavy"]);
export const cycleMood = pgEnum("cycle_mood", ["happy", "calm", "sensitive", "irritable", "sad", "anxious"]);
export const cycleProtection = pgEnum("cycle_protection", ["not_recorded", "protected", "unprotected"]);

export const cycleProfiles = pgTable(
  "cycle_profiles",
  {
    ...baseColumns(),
    ...householdOwned(),
    /** Auth user id of the member whose cycle this is. Only they change settings and logs. */
    subjectUserId: text("subject_user_id").notNull(),
    cycleLength: integer("cycle_length").default(28).notNull(),
    periodLength: integer("period_length").default(5).notNull(),
    lutealLength: integer("luteal_length").default(14).notNull(),
    headsUpDays: integer("heads_up_days").default(3).notNull(),
    goal: cycleGoal("goal").default("track").notNull(),
    partnerAccess: cyclePartnerAccess("partner_access").default("guide_only").notNull(),
    /** Predicted period date the last partner heads-up was sent for (one heads-up per cycle). */
    headsUpSentFor: date("heads_up_sent_for"),
  },
  (t) => [
    // One tracked cycle per household.
    uniqueIndex("cycle_profiles_household_uq").on(t.householdId).where(activeOnly(t)),
    check("cycle_profiles_cycle_length", sql`${t.cycleLength} BETWEEN 21 AND 45`),
    check("cycle_profiles_period_length", sql`${t.periodLength} BETWEEN 2 AND 10`),
    check("cycle_profiles_luteal_length", sql`${t.lutealLength} BETWEEN 10 AND 16`),
    check("cycle_profiles_heads_up", sql`${t.headsUpDays} BETWEEN 1 AND 7`),
  ],
);

/** Logged periods. Cycle lengths and the average come from the gaps between their start dates. */
export const cyclePeriods = pgTable(
  "cycle_periods",
  {
    ...baseColumns(),
    ...householdOwned(),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => cycleProfiles.id),
    startedOn: date("started_on").notNull(),
    endedOn: date("ended_on"),
    note: text("note"),
  },
  (t) => [
    uniqueIndex("cycle_periods_profile_start_uq").on(t.profileId, t.startedOn).where(activeOnly(t)),
    check("cycle_periods_end_after_start", sql`${t.endedOn} IS NULL OR ${t.endedOn} >= ${t.startedOn}`),
  ],
);

/** One row per day: flow, mood, symptoms. */
export const cycleDayLogs = pgTable(
  "cycle_day_logs",
  {
    ...baseColumns(),
    ...householdOwned(),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => cycleProfiles.id),
    loggedOn: date("logged_on").notNull(),
    flow: cycleFlow("flow"),
    mood: cycleMood("mood"),
    /** Symptom keys (validated in the API): cramps, bloating, headache, ... */
    symptoms: text("symptoms").array().default(sql`'{}'::text[]`).notNull(),
    note: text("note"),
  },
  (t) => [uniqueIndex("cycle_day_logs_profile_day_uq").on(t.profileId, t.loggedOn).where(activeOnly(t))],
);

export const cycleIntimacyLogs = pgTable(
  "cycle_intimacy_logs",
  {
    ...baseColumns(),
    ...householdOwned(),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => cycleProfiles.id),
    occurredOn: date("occurred_on").notNull(),
    protection: cycleProtection("protection").default("not_recorded").notNull(),
    note: varchar("note", { length: 300 }),
  },
  (t) => [index("cycle_intimacy_profile_date_idx").on(t.profileId, t.occurredOn)],
);

/**
 * The partner's gentle-mode checklist, per cycle (`cycleKey` = the period date it prepares for), so it
 * resets every cycle. A checkbox, not content: unchecking deletes the row.
 */
export const cycleCareChecks = pgTable(
  "cycle_care_checks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    profileId: uuid("profile_id")
      .notNull()
      .references(() => cycleProfiles.id, { onDelete: "cascade" }),
    cycleKey: date("cycle_key").notNull(),
    item: varchar("item", { length: 40 }).notNull(),
    checkedBy: text("checked_by").notNull(),
    checkedAt: timestamp("checked_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [uniqueIndex("cycle_care_checks_uq").on(t.profileId, t.cycleKey, t.item)],
);
