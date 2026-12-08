import { boolean, date, index, integer, jsonb, pgEnum, pgTable, primaryKey, serial, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { baseColumns } from "./columns";

export const notes = pgTable("notes", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  completed: boolean("completed").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

/**
 * Infrastructure table for Server Action rate limiting (fixed windows).
 * One row per (hashed subject + action, window). Old windows are purged opportunistically
 * by src/server/rate-limit.ts, so no cron is needed.
 */
export const rateLimits = pgTable(
  "rate_limits",
  {
    key: text("key").notNull(),
    windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
    count: integer("count").default(0).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.key, t.windowStart] }),
    index("rate_limits_window_start_idx").on(t.windowStart),
  ],
);

// ---------------------------------------------------------------------------------------------
// Tenancy: data is shared by HOUSEHOLD. A user can belong to several households (one active at
// a time); every domain table is owned by exactly one household via `householdOwned()`.
// `user_id` is plain text WITHOUT a foreign key: users live in Neon Auth's own schema, and a
// text column works whatever type its id has. Authorization is enforced in src/server/tenancy.ts.
// ---------------------------------------------------------------------------------------------

export const householdRole = pgEnum("household_role", ["owner", "admin", "member"]);

export const households = pgTable("households", {
  ...baseColumns(),
  name: text("name").notNull(),
  createdBy: text("created_by").notNull(),
});

/** Membership is access control, not user content: removing a member is a real delete. */
export const householdMembers = pgTable(
  "household_members",
  {
    householdId: uuid("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull(),
    role: householdRole("role").default("member").notNull(),
    joinedAt: timestamp("joined_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.householdId, t.userId] }), index("household_members_user_idx").on(t.userId)],
);

/**
 * Columns for any table whose rows belong to a household. Spread next to baseColumns():
 *   pgTable("things", { ...baseColumns(), ...householdOwned(), name: text("name").notNull() },
 *     (t) => [index("things_household_idx").on(t.householdId)])
 * onDelete "restrict": a household with data cannot be hard deleted by accident.
 */
export const householdOwned = () => ({
  householdId: uuid("household_id")
    .notNull()
    .references(() => households.id, { onDelete: "restrict" }),
  createdBy: text("created_by").notNull(),
});

/**
 * App-level profile for a Neon Auth user. `id` is the auth user's id (text, no foreign key: the auth
 * schema is managed by Neon and must not be coupled to ours). Email and password stay in Neon Auth.
 */
export const profiles = pgTable("profiles", {
  id: text("id").primaryKey(),
  displayName: varchar("display_name", { length: 120 }).notNull(),
  avatarUrl: text("avatar_url"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

/** Only the SHA-256 hash of an invite token is stored; the raw token exists once, in the creation response. */
export const householdInvites = pgTable(
  "household_invites",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    inviteTokenHash: text("invite_token_hash").notNull().unique(),
    /** Role the invitee receives. Never "owner": ownership is transferred explicitly. */
    role: householdRole("role").default("member").notNull(),
    invitedBy: text("invited_by").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    acceptedBy: text("accepted_by"),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("household_invites_household_idx").on(t.householdId)],
);

export const themePreference = pgEnum("theme_preference", ["system", "light", "dark"]);
/** Visual style pack of the app shell (cards, borders, type). Independent of light/dark. */
export const stylePack = pgEnum("style_pack", ["minimal", "brutal", "glass", "swiss"]);

/** Reminder kinds a user can switch off. Missing keys mean "on" (see src/features/dashboard/server/reminders.ts). */
export type ReminderPrefs = Partial<
  Record<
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
    /** A category passed 80% or 100% of its monthly budget. */
    | "budget"
    /** A push when your partner adds a bill, finishes a chore, adds to the buy list... */
    | "partner_activity",
    boolean
  >
>;

export const userSettings = pgTable("user_settings", {
  userId: text("user_id").primaryKey(),
  theme: themePreference("theme").default("system").notNull(),
  stylePack: stylePack("style_pack").default("minimal").notNull(),
  /** Accent palette name chosen in the front end ("sage", "rose", ...). */
  accentTheme: varchar("accent_theme", { length: 20 }).default("sage").notNull(),
  language: varchar("language", { length: 10 }).default("en").notNull(),
  dateFormat: varchar("date_format", { length: 30 }),
  notificationsEnabled: boolean("notifications_enabled").default(true).notNull(),
  reminders: jsonb("reminders").$type<ReminderPrefs>().default({}).notNull(),
});

/**
 * "Recent activity" feed on the home screen. Append-only snapshots written by the API (the title is
 * frozen at write time, so renaming an item later does not rewrite history). Not user content: no soft
 * delete; rows go with their household. `visibleTo` set = only that member sees the entry.
 */
export const activityLog = pgTable(
  "activity_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    actorId: text("actor_id").notNull(),
    /** Stable machine key, e.g. "food.log.created". */
    kind: varchar("kind", { length: 60 }).notNull(),
    title: varchar("title", { length: 200 }).notNull(),
    iconSlug: varchar("icon_slug", { length: 40 }),
    entityType: varchar("entity_type", { length: 40 }),
    entityId: uuid("entity_id"),
    visibleTo: text("visible_to"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("activity_log_household_created_idx").on(t.householdId, t.createdAt)],
);

/**
 * Web Push subscriptions: one row per installed browser/device of a user. The endpoint is the device's
 * push address (unique); p256dh and auth are its encryption keys. `timeZone` comes from the device, so
 * the daily digest is built for the user's own "today". Rows are deleted when the push service answers
 * 404/410 (the device unsubscribed or the app was removed).
 */
export const pushSubscriptions = pgTable(
  "push_subscriptions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id").notNull(),
    /** Household the digest is built for (the active one when the device subscribed). */
    householdId: uuid("household_id").references(() => households.id, { onDelete: "cascade" }),
    endpoint: text("endpoint").notNull().unique(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    timeZone: varchar("time_zone", { length: 64 }).default("UTC").notNull(),
    userAgent: varchar("user_agent", { length: 300 }),
    /** Local date of the last daily digest sent to this device (one digest per day). */
    lastDigestOn: date("last_digest_on"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [index("push_subscriptions_user_idx").on(t.userId)],
);

/**
 * What each member did with a reminder in the bell: read (no longer counted on the badge) or cleared
 * (hidden). Reminders are worked out fresh each time (see dashboard/server/reminders.ts), so a row points
 * at one by its key, `kind:entityId:date`: when the thing changes (a bill's next due date), the key is new
 * and the reminder counts as new again. Rows older than 90 days are pruned on write.
 */
export const reminderReads = pgTable(
  "reminder_reads",
  {
    householdId: uuid("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull(),
    key: varchar("key", { length: 200 }).notNull(),
    dismissed: boolean("dismissed").default(false).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.householdId, t.userId, t.key] })],
);
