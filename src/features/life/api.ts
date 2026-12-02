"use client";
import { useQueryClient } from "@tanstack/react-query";
import { useApi, useCrud } from "@/shared/hooks/use-resource";
import type { Field } from "@/shared/ui/form";

/* Client types and hooks for /api/v1/life/* (shapes from src/features/life/server/resources.ts). */

export type Priority = "high" | "medium" | "low";
export interface Task {
  id: string;
  title: string;
  note: string | null;
  assignedTo: string | null;
  priority: Priority;
  dueOn: string | null;
  completedAt: string | null;
  completedBy: string | null;
}
export type BuyCategory = "groceries" | "household" | "restock" | "other";
export interface BuyItem {
  id: string;
  name: string;
  category: BuyCategory;
  quantity: string | null;
  estimatedPrice: string | null;
  checkedAt: string | null;
  checkedBy: string | null;
}
export type EventCategory =
  | "money"
  | "bills"
  | "date"
  | "health"
  | "home"
  | "family"
  | "anniversary"
  | "other";
export interface LifeEvent {
  id: string;
  title: string;
  startsAt: string;
  endsAt: string | null;
  isAllDay: boolean;
  category: EventCategory;
  repeatsYearly: boolean;
  location: string | null;
  note: string | null;
}
export type NoteTone = "sage" | "gold" | "rain" | "clay";
export interface Note {
  id: string;
  title: string;
  body: string;
  tone: NoteTone;
  iconSlug: string | null;
  isPinned: boolean;
  updatedAt: string;
}
export interface Memory {
  id: string;
  title: string;
  caption: string | null;
  occurredOn: string;
  locationName: string | null;
  iconSlug: string | null;
  coverUrl: string | null;
}

const L = "life";
export const useTasks = () => useApi<Task[]>([L, "tasks"], "/life/tasks");
/** Polled every 4 s while open, so a tick at the store shows up on the other phone almost at once. */
export const useBuyItems = () =>
  useApi<BuyItem[]>([L, "buy"], "/life/buy-items", undefined, { live: 4000 });
export const useEvents = () =>
  useApi<LifeEvent[]>([L, "events"], "/life/events");
export const useNotes = () => useApi<Note[]>([L, "notes"], "/life/notes");
export const useMemories = (size: number) =>
  useApi<{ items: Memory[]; meta: { total: number } }>(
    [L, "memories"],
    "/life/memories",
    { size },
    { keepPrevious: true },
  );

export const useLifeCrud = (path: string) => useCrud(path, ["life", "food"]);

/**
 * Check/uncheck that flips the row in the cached list first (instant tick), then PATCHes and refreshes.
 */
export function useOptimisticToggle<T extends { id: string }>(
  key: readonly unknown[],
  path: string,
) {
  const qc = useQueryClient();
  const crud = useLifeCrud(path);
  return async (
    id: string,
    patch: Partial<T>,
    message: string | null = null,
  ) => {
    // A poll in flight (the live buy list) must not overwrite the tick before it is saved.
    await qc.cancelQueries({ queryKey: key });
    qc.setQueryData<T[]>(key, (rows) =>
      rows?.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    );
    try {
      await crud.action("PATCH", `/${id}`, patch, message);
    } catch (e) {
      crud.refresh();
      throw e; // the failure toast says why the tick came back
    }
  };
}

export const PRIORITY: Record<Priority, [label: string, color: string]> = {
  high: ["Important", "var(--color-terra)"],
  medium: ["Medium", "var(--color-gold)"],
  low: ["Relaxed", "var(--color-sage)"],
};

export const BUY_CATEGORIES: [BuyCategory, string][] = [
  ["groceries", "Groceries"],
  ["household", "Household"],
  ["restock", "Restock"],
  ["other", "Other"],
];

export const EVENT_CATEGORIES: Record<
  EventCategory,
  [label: string, icon: string]
> = {
  anniversary: ["Anniversary", "confetti"],
  date: ["Date", "heart"],
  family: ["Family", "users-three"],
  health: ["Health", "first-aid"],
  home: ["Home", "house"],
  money: ["Money", "wallet"],
  bills: ["Bills", "receipt"],
  other: ["Other", "calendar-blank"],
};

export const NOTE_TONES: Record<NoteTone, [label: string, bg: string]> = {
  sage: ["Sage", "var(--color-mint)"],
  gold: ["Gold", "var(--color-butter)"],
  rain: ["Rain", "color-mix(in srgb, #5B6F8A 16%, var(--color-surf))"],
  clay: ["Clay", "var(--color-blush)"],
};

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
    name: "priority",
    label: "Priority",
    type: "select",
    required: true,
    half: true,
    options: (Object.keys(PRIORITY) as Priority[]).map((p) => ({
      value: p,
      label: PRIORITY[p][0],
    })),
  },
  { name: "dueOn", label: "Due", type: "date", half: true },
  {
    name: "assignedTo",
    label: "For",
    type: "select",
    options: members,
    hint: "Leave empty for both of you.",
  },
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
    type: "select",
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
    type: "select",
    required: true,
    options: (Object.keys(NOTE_TONES) as NoteTone[]).map((task) => ({
      value: task,
      label: NOTE_TONES[task][0],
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
