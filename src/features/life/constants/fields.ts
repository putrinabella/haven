import type { Field, Option } from "@/shared/ui/form";
import type { Priority } from "../tasks/tasks.types";
import {
  BUY_CATEGORIES,
  EVENT_CATEGORIES,
  NOTE_TONES,
  PRIORITY,
} from "./options";
import type { EventCategory } from "../events/events.types";
import type { NoteTone } from "../notes/notes.types";

/* Form definitions for <FormSheet> on the Life screens. */

export const taskFields = (
  members: { value: string; label: string }[],
): Field[] => [
  {
    name: "title",
    label: "Task",
    required: true,
    placeholder: "Pay the neighbourhood fee",
  },
  {
    name: "assignedTo",
    label: "For",
    type: "chips",
    // "" is "both of us" (sent as null).
    options: [{ value: "", label: "Both of us" }, ...members],
  },
  {
    name: "priority",
    label: "Priority",
    type: "chips",
    required: true,
    options: (Object.keys(PRIORITY) as Priority[]).map((p) => ({
      value: p,
      label: PRIORITY[p][0],
    })),
  },
  { name: "dueOn", label: "Due", type: "date" },
  { name: "note", label: "Note", type: "textarea" },
];

export const buyFields: Field[] = [
  { name: "name", label: "Item", required: true, placeholder: "Eggs" },
  { name: "quantity", label: "Quantity", placeholder: "1 tray", half: true },
  {
    name: "estimatedPrice",
    label: "Estimated price",
    type: "money",
    half: true,
  },
  {
    name: "category",
    label: "Group",
    type: "chips",
    required: true,
    options: BUY_CATEGORIES.map(([value, label]) => ({ value, label })),
  },
];

export const eventFields: Field[] = [
  {
    name: "title",
    label: "Event",
    required: true,
    placeholder: "3rd anniversary",
  },
  { name: "date", label: "Date", type: "date", required: true, half: true },
  { name: "time", label: "Time (optional)", type: "time", half: true },
  {
    name: "category",
    label: "Type",
    type: "select",
    required: true,
    options: (Object.keys(EVENT_CATEGORIES) as EventCategory[]).map((c) => ({
      value: c,
      label: EVENT_CATEGORIES[c][0],
    })),
  },
  {
    name: "repeatsYearly",
    label: "Repeats every year (birthdays, anniversaries)",
    type: "toggle",
  },
  { name: "location", label: "Location" },
  { name: "note", label: "Note", type: "textarea" },
];

export const noteFields: Field[] = [
  {
    name: "title",
    label: "Title",
    required: true,
    placeholder: "Wi-Fi password",
  },
  { name: "body", label: "Content", type: "textarea", required: true },
  {
    name: "tone",
    label: "Colour",
    type: "chips",
    required: true,
    options: (Object.keys(NOTE_TONES) as NoteTone[]).map((tone) => ({
      value: tone,
      label: NOTE_TONES[tone][0],
      swatch: NOTE_TONES[tone][1],
    })),
  },
  { name: "isPinned", label: "Pin to top", type: "toggle" },
];

export const memoryFields: Field[] = [
  {
    name: "title",
    label: "Title",
    required: true,
    placeholder: "First trip to the floating market",
  },
  {
    name: "occurredOn",
    label: "Date",
    type: "date",
    required: true,
    half: true,
  },
  { name: "locationName", label: "Location", half: true },
  { name: "caption", label: "Story", type: "textarea" },
  { name: "coverUrl", label: "Photo", type: "photo", upload: "memories" },
  {
    name: "iconSlug",
    label: "Icon",
    type: "icon",
    icons: [
      "heart",
      "camera",
      "airplane",
      "mountains",
      "confetti",
      "fork-knife",
      "house",
      "star",
    ],
  },
];

export const choreFields = (members: Option[]): Field[] => [
  {
    name: "name",
    label: "Chore name",
    required: true,
    placeholder: "Wash the dishes",
  },
  {
    name: "points",
    label: "Weight",
    type: "chips",
    required: true,
    options: [
      { value: "1", label: "Light (1)" },
      { value: "2", label: "Medium (2)" },
      { value: "3", label: "Heavy (3)" },
    ],
  },
  {
    name: "everyDays",
    label: "Every how many days",
    type: "number",
    required: true,
    min: 1,
    max: 365,
    half: true,
  },
  { name: "turnUserId", label: "Turn", type: "select", options: members },
  { name: "iconSlug", label: "Icon", type: "icon" },
];
