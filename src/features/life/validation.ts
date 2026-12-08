import { z } from "zod";
import {
  dateOnly,
  photoRef,
  iconSlug,
  id,
  isoDate,
  nonEmpty,
  nonNegativeMoney,
  pageQuery,
  queryBool,
  searchField,
  todayQuery,
} from "@/server/validation";

const text = (n: number) => z.string().trim().max(n);
/** A household member's user id (checked against the household in the resource). */
const memberId = z.string().trim().min(1).max(200);

export const buyCategory = z.enum([
  "groceries",
  "household",
  "restock",
  "other",
]);
export const eventCategory = z.enum([
  "money",
  "bills",
  "date",
  "health",
  "home",
  "family",
  "anniversary",
  "other",
]);
export const taskPriority = z.enum(["high", "medium", "low"]);
export const noteTone = z.enum(["sage", "gold", "rain", "clay"]);
export const noteFormat = z.enum(["plain", "rich"]);

/* ---- tasks ---- */

/** assignedTo: a member's user id, or null for "both of us". completedBy defaults to the caller. */
export const taskCreate = z.object({
  title: z.string().trim().min(1).max(200),
  note: text(2000).nullable().optional(),
  assignedTo: memberId.nullable().optional(),
  priority: taskPriority.default("medium"),
  dueOn: dateOnly.nullable().optional(),
  completedAt: isoDate.nullable().optional(),
  completedBy: memberId.nullable().optional(),
});

export const taskUpdate = nonEmpty({
  title: z.string().trim().min(1).max(200),
  note: text(2000).nullable(),
  assignedTo: memberId.nullable(),
  priority: taskPriority,
  dueOn: dateOnly.nullable(),
  completedAt: isoDate.nullable(),
  completedBy: memberId.nullable(),
});

export const taskQuery = z.object({
  ...pageQuery,
  search: searchField,
  assignedTo: memberId.optional(),
  completed: queryBool.optional(),
  priority: taskPriority.optional(),
  /** Tasks due on or before this date (e.g. today, for "overdue and due today"). */
  dueBy: dateOnly.optional(),
});

/* ---- buy list ---- */

export const buyItemCreate = z.object({
  name: z.string().trim().min(1).max(120),
  category: buyCategory.default("groceries"),
  quantity: text(40).nullable().optional(),
  estimatedPrice: nonNegativeMoney.nullable().optional(),
  checkedAt: isoDate.nullable().optional(),
  checkedBy: memberId.nullable().optional(),
});

export const buyItemUpdate = nonEmpty({
  name: z.string().trim().min(1).max(120),
  category: buyCategory,
  quantity: text(40).nullable(),
  estimatedPrice: nonNegativeMoney.nullable(),
  checkedAt: isoDate.nullable(),
  checkedBy: memberId.nullable(),
});

export const buyItemQuery = z.object({
  ...pageQuery,
  search: searchField,
  category: buyCategory.optional(),
  checked: queryBool.optional(),
});

/* ---- events ---- */

const endAfterStart = (v: { startsAt?: Date; endsAt?: Date | null }) =>
  !v.startsAt || !v.endsAt || v.endsAt >= v.startsAt;

export const eventCreate = z
  .object({
    title: z.string().trim().min(1).max(200),
    startsAt: isoDate,
    endsAt: isoDate.nullable().optional(),
    isAllDay: z.boolean().default(false),
    category: eventCategory.default("other"),
    /** Anniversaries and birthdays: shown every year on the same date. */
    repeatsYearly: z.boolean().default(false),
    location: text(160).nullable().optional(),
    note: text(2000).nullable().optional(),
  })
  .refine(endAfterStart, {
    message: "endsAt must not be before startsAt",
    path: ["endsAt"],
  });

export const eventUpdate = nonEmpty({
  title: z.string().trim().min(1).max(200),
  startsAt: isoDate,
  endsAt: isoDate.nullable(),
  isAllDay: z.boolean(),
  category: eventCategory,
  repeatsYearly: z.boolean(),
  location: text(160).nullable(),
  note: text(2000).nullable(),
}); // the database CHECK also guards endsAt >= startsAt when only one of them is changed

export const eventQuery = z.object({
  ...pageQuery,
  search: searchField,
  category: eventCategory.optional(),
  from: isoDate.optional(),
  to: isoDate.optional(),
});

/* ---- notes ---- */

export const noteCreate = z.object({
  title: z.string().trim().min(1).max(160),
  // Empty is fine: a note can be just a title, like other notes apps.
  body: z.string().trim().max(10_000).default(""),
  tone: noteTone.default("sage"),
  format: noteFormat.default("plain"),
  iconSlug: iconSlug.nullable().optional(),
  isPinned: z.boolean().default(false),
});

export const noteUpdate = nonEmpty({
  title: z.string().trim().min(1).max(160),
  body: z.string().trim().max(10_000),
  tone: noteTone,
  format: noteFormat,
  iconSlug: iconSlug.nullable(),
  isPinned: z.boolean(),
});

export const noteQuery = z.object({
  ...pageQuery,
  search: searchField,
  tone: noteTone.optional(),
  pinned: queryBool.optional(),
});

/* ---- memories ---- */

export const memoryCreate = z.object({
  title: z.string().trim().min(1).max(160),
  caption: text(2000).nullable().optional(),
  occurredOn: dateOnly,
  locationName: text(160).nullable().optional(),
  iconSlug: iconSlug.nullable().optional(),
  coverUrl: photoRef.nullable().optional(),
});

export const memoryUpdate = nonEmpty({
  title: z.string().trim().min(1).max(160),
  caption: text(2000).nullable(),
  occurredOn: dateOnly,
  locationName: text(160).nullable(),
  iconSlug: iconSlug.nullable(),
  coverUrl: photoRef.nullable(),
});

export const memoryQuery = z.object({
  ...pageQuery,
  search: searchField,
});

/* ---- chores ---- */

export const choreCreate = z.object({
  name: z.string().trim().min(1).max(80),
  /** Legacy weight: no longer asked for. */
  points: z.number().int().min(1).max(3).default(2),
  everyDays: z.number().int().min(1).max(365).default(7),
  takeTurns: z.boolean().default(true),
  turnUserId: memberId.nullable().optional(),
  iconSlug: iconSlug.nullable().optional(),
});

export const choreUpdate = nonEmpty({
  name: z.string().trim().min(1).max(80),
  points: z.number().int().min(1).max(3),
  everyDays: z.number().int().min(1).max(365),
  takeTurns: z.boolean(),
  turnUserId: memberId.nullable(),
  iconSlug: iconSlug.nullable(),
});

/** `today` decides "due"; `doneOn` defaults to it. */
export const choreListQuery = z.object({ ...todayQuery });
export const choreDoneBody = z.object({ doneOn: dateOnly });
export const choreHistoryQuery = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export { id };
