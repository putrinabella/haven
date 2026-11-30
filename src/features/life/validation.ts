import { z } from "zod";
import {
  dateOnly,
  iconSlug,
  id,
  isoDate,
  nonEmpty,
  nonNegativeMoney,
  pageQuery,
} from "@/server/validation";

const text = (n: number) => z.string().trim().max(n);
const searchField = z.string().trim().max(120).optional();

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
  "other",
]);
export const noteTone = z.enum(["sage", "gold", "rain", "clay"]);

export const taskCreate = z.object({
  title: z.string().trim().min(1).max(200),
  note: text(2000).nullable().optional(),
  assignedTo: z.string().trim().min(1).max(128).nullable().optional(),
  dueOn: dateOnly.nullable().optional(),
  completedAt: isoDate.nullable().optional(),
  completedBy: z.string().trim().min(1).max(128).nullable().optional(),
});

export const taskUpdate = nonEmpty({
  title: z.string().trim().min(1).max(200),
  note: text(2000).nullable(),
  assignedTo: z.string().trim().min(1).max(128).nullable(),
  dueOn: dateOnly.nullable(),
  completedAt: isoDate.nullable(),
  completedBy: z.string().trim().min(1).max(128).nullable(),
});

export const taskQuery = z.object({
  ...pageQuery,
  search: searchField,
  assignedTo: z.string().trim().min(1).max(128).optional(),
  completed: z.coerce.boolean().optional(),
});

export const buyItemCreate = z.object({
  name: z.string().trim().min(1).max(120),
  category: buyCategory.default("groceries"),
  quantity: text(40).nullable().optional(),
  estimatedPrice: nonNegativeMoney.nullable().optional(),
  checkedAt: isoDate.nullable().optional(),
  checkedBy: z.string().trim().min(1).max(128).nullable().optional(),
});

export const buyItemUpdate = nonEmpty({
  name: z.string().trim().min(1).max(120),
  category: buyCategory,
  quantity: text(40).nullable(),
  estimatedPrice: nonNegativeMoney.nullable(),
  checkedAt: isoDate.nullable(),
  checkedBy: z.string().trim().min(1).max(128).nullable(),
});

export const buyItemQuery = z.object({
  ...pageQuery,
  search: searchField,
  category: buyCategory.optional(),
  checked: z.coerce.boolean().optional(),
});

export const eventCreate = z.object({
  title: z.string().trim().min(1).max(200),
  startsAt: isoDate,
  endsAt: isoDate.nullable().optional(),
  isAllDay: z.boolean().default(false),
  category: eventCategory.default("other"),
  location: text(160).nullable().optional(),
  note: text(2000).nullable().optional(),
});

export const eventUpdate = nonEmpty({
  title: z.string().trim().min(1).max(200),
  startsAt: isoDate,
  endsAt: isoDate.nullable(),
  isAllDay: z.boolean(),
  category: eventCategory,
  location: text(160).nullable(),
  note: text(2000).nullable(),
});

export const eventQuery = z.object({
  ...pageQuery,
  search: searchField,
  category: eventCategory.optional(),
  from: isoDate.optional(),
  to: isoDate.optional(),
});

export const noteCreate = z.object({
  title: z.string().trim().min(1).max(160),
  body: z.string().trim().min(1).max(10_000),
  tone: noteTone.default("sage"),
  iconSlug: iconSlug.nullable().optional(),
  isPinned: z.boolean().default(false),
});

export const noteUpdate = nonEmpty({
  title: z.string().trim().min(1).max(160),
  body: z.string().trim().min(1).max(10_000),
  tone: noteTone,
  iconSlug: iconSlug.nullable(),
  isPinned: z.boolean(),
});

export const noteQuery = z.object({
  ...pageQuery,
  search: searchField,
  tone: noteTone.optional(),
  pinned: z.coerce.boolean().optional(),
});

export const memoryCreate = z.object({
  title: z.string().trim().min(1).max(160),
  caption: text(2000).nullable().optional(),
  occurredOn: dateOnly,
  locationName: text(160).nullable().optional(),
  coverUrl: z
    .string()
    .trim()
    .url()
    .refine((v) => v.startsWith("https://"), "Only https:// URLs are allowed")
    .nullable()
    .optional(),
});

export const memoryUpdate = nonEmpty({
  title: z.string().trim().min(1).max(160),
  caption: text(2000).nullable(),
  occurredOn: dateOnly,
  locationName: text(160).nullable(),
  coverUrl: z
    .string()
    .trim()
    .url()
    .refine((v) => v.startsWith("https://"), "Only https:// URLs are allowed")
    .nullable(),
});

export const memoryQuery = z.object({
  ...pageQuery,
  search: searchField,
});

export const toggleCheckBody = z.object({
  checked: z.boolean().optional(),
});

export { id };
