import { sql } from "drizzle-orm";
import { boolean, check, date, index, integer, pgEnum, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { baseColumns, money } from "../../db/columns";
import { householdOwned } from "../../db/schema";

export const buyCategory = pgEnum("life_buy_category", ["groceries", "household", "restock", "other"]);
export const eventCategory = pgEnum("life_event_category", ["money", "bills", "date", "health", "home", "family", "anniversary", "other"]);
export const taskPriority = pgEnum("life_task_priority", ["high", "medium", "low"]);
export const noteTone = pgEnum("life_note_tone", ["sage", "gold", "rain", "clay"]);
/**
 * How a note body is written: "plain" is shown exactly as typed (every note before formatting existed);
 * "rich" uses the small markup of the note editor (bold, italic, underline, highlight, lists).
 */
export const noteFormat = pgEnum("life_note_format", ["plain", "rich"]);

export const lifeTasks = pgTable(
  "life_tasks",
  {
    ...baseColumns(),
    ...householdOwned(),
    title: varchar("title", { length: 200 }).notNull(),
    note: text("note"),
    /** Auth user id of the household member responsible; null means "both of us". */
    assignedTo: text("assigned_to"),
    priority: taskPriority("priority").default("medium").notNull(),
    dueOn: date("due_on"),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    completedBy: text("completed_by"),
  },
  (t) => [index("life_tasks_household_idx").on(t.householdId, t.completedAt)],
);

export const lifeBuyItems = pgTable(
  "life_buy_items",
  {
    ...baseColumns(),
    ...householdOwned(),
    name: varchar("name", { length: 120 }).notNull(),
    category: buyCategory("category").default("groceries").notNull(),
    quantity: varchar("quantity", { length: 40 }),
    estimatedPrice: money("estimated_price"),
    checkedAt: timestamp("checked_at", { withTimezone: true }),
    checkedBy: text("checked_by"),
  },
  (t) => [index("life_buy_items_household_idx").on(t.householdId, t.checkedAt), check("life_buy_price_nonneg", sql`${t.estimatedPrice} IS NULL OR ${t.estimatedPrice} >= 0`)],
);

export const lifeEvents = pgTable(
  "life_events",
  {
    ...baseColumns(),
    ...householdOwned(),
    title: varchar("title", { length: 200 }).notNull(),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }),
    isAllDay: boolean("is_all_day").default(false).notNull(),
    category: eventCategory("category").default("other").notNull(),
    /** Anniversaries and birthdays come back every year on the same date. */
    repeatsYearly: boolean("repeats_yearly").default(false).notNull(),
    location: varchar("location", { length: 160 }),
    note: text("note"),
  },
  (t) => [
    index("life_events_household_start_idx").on(t.householdId, t.startsAt),
    check("life_events_end_after_start", sql`${t.endsAt} IS NULL OR ${t.endsAt} >= ${t.startsAt}`),
  ],
);

export const lifeNotes = pgTable(
  "life_notes",
  {
    ...baseColumns(),
    ...householdOwned(),
    title: varchar("title", { length: 160 }).notNull(),
    body: text("body").notNull(),
    tone: noteTone("tone").default("sage").notNull(),
    format: noteFormat("format").default("plain").notNull(),
    iconSlug: varchar("icon_slug", { length: 40 }),
    isPinned: boolean("is_pinned").default(false).notNull(),
  },
  (t) => [index("life_notes_household_idx").on(t.householdId)],
);

export const lifeMemories = pgTable(
  "life_memories",
  {
    ...baseColumns(),
    ...householdOwned(),
    title: varchar("title", { length: 160 }).notNull(),
    caption: text("caption"),
    occurredOn: date("occurred_on").notNull(),
    locationName: varchar("location_name", { length: 160 }),
    /** Mood of the memory ("cloud-rain", "tent", ...). */
    iconSlug: varchar("icon_slug", { length: 40 }),
    /** https URL only. Photo upload needs object storage (not set up yet); this stores a link. */
    coverUrl: text("cover_url"),
  },
  (t) => [index("life_memories_household_date_idx").on(t.householdId, t.occurredOn)],
);

/**
 * A recurring household chore and whose turn it is. `points` is a legacy weight, no longer shown or
 * asked for (how heavy a chore feels differs per person).
 */
export const lifeChores = pgTable(
  "life_chores",
  {
    ...baseColumns(),
    ...householdOwned(),
    name: varchar("name", { length: 80 }).notNull(),
    points: integer("points").default(2).notNull(),
    everyDays: integer("every_days").default(7).notNull(),
    /** Member whose turn it is (null = anyone). Rotates when the chore is done. */
    turnUserId: text("turn_user_id"),
    /** False: "either of us", no turns (turnUserId stays null and nothing rotates). */
    takeTurns: boolean("take_turns").default(true).notNull(),
    iconSlug: varchar("icon_slug", { length: 40 }),
  },
  (t) => [
    index("life_chores_household_idx").on(t.householdId),
    check("life_chores_points_range", sql`${t.points} BETWEEN 1 AND 3`),
    check("life_chores_every_range", sql`${t.everyDays} BETWEEN 1 AND 365`),
  ],
);

/** Done log. `points` is copied from the chore so re-weighting it later does not rewrite history. */
export const lifeChoreCompletions = pgTable(
  "life_chore_completions",
  {
    ...baseColumns(),
    ...householdOwned(),
    choreId: uuid("chore_id")
      .notNull()
      .references(() => lifeChores.id),
    doneBy: text("done_by").notNull(),
    doneOn: date("done_on").notNull(),
    points: integer("points").notNull(),
    /** A partner said thank you for it (once). */
    thankedAt: timestamp("thanked_at", { withTimezone: true }),
    thankedBy: text("thanked_by"),
  },
  (t) => [
    index("life_chore_completions_chore_idx").on(t.choreId, t.doneOn),
    index("life_chore_completions_household_idx").on(t.householdId, t.doneOn),
  ],
);
