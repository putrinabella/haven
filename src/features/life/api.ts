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
export const useBuyItems = () =>
  useApi<BuyItem[]>([L, "buy"], "/life/buy-items");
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
    qc.setQueryData<T[]>(key, (rows) =>
      rows?.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    );
    try {
      await crud.action("PATCH", `/${id}`, patch, message);
    } catch {
      crud.refresh();
    }
  };
}

export const PRIORITY: Record<Priority, [label: string, color: string]> = {
  high: ["Penting", "var(--color-terra)"],
  medium: ["Sedang", "var(--color-gold)"],
  low: ["Santai", "var(--color-sage)"],
};

export const BUY_CATEGORIES: [BuyCategory, string][] = [
  ["groceries", "Groceries"],
  ["household", "Household"],
  ["restock", "Restock"],
  ["other", "Lainnya"],
];

export const EVENT_CATEGORIES: Record<
  EventCategory,
  [label: string, icon: string]
> = {
  anniversary: ["Anniversary", "confetti"],
  date: ["Kencan", "heart"],
  family: ["Keluarga", "users-three"],
  health: ["Kesehatan", "first-aid"],
  home: ["Rumah", "house"],
  money: ["Keuangan", "wallet"],
  bills: ["Tagihan", "receipt"],
  other: ["Lainnya", "calendar-blank"],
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
    label: "Tugas",
    required: true,
    placeholder: "Bayar iuran RT",
  },
  {
    name: "priority",
    label: "Prioritas",
    type: "select",
    required: true,
    half: true,
    options: (Object.keys(PRIORITY) as Priority[]).map((p) => ({
      value: p,
      label: PRIORITY[p][0],
    })),
  },
  { name: "dueOn", label: "Tenggat", type: "date", half: true },
  {
    name: "assignedTo",
    label: "Untuk",
    type: "select",
    options: members,
    hint: "Kosongkan untuk berdua.",
  },
  { name: "note", label: "Catatan", type: "textarea" },
];

export const buyFields: Field[] = [
  { name: "name", label: "Barang", required: true, placeholder: "Telur" },
  { name: "quantity", label: "Jumlah", placeholder: "1 tray", half: true },
  {
    name: "estimatedPrice",
    label: "Perkiraan harga",
    type: "money",
    half: true,
  },
  {
    name: "category",
    label: "Kelompok",
    type: "select",
    required: true,
    options: BUY_CATEGORIES.map(([value, label]) => ({ value, label })),
  },
];

export const eventFields: Field[] = [
  {
    name: "title",
    label: "Acara",
    required: true,
    placeholder: "Anniversary ke-3",
  },
  { name: "date", label: "Tanggal", type: "date", required: true, half: true },
  { name: "time", label: "Jam (opsional)", type: "time", half: true },
  {
    name: "category",
    label: "Jenis",
    type: "select",
    required: true,
    options: (Object.keys(EVENT_CATEGORIES) as EventCategory[]).map((c) => ({
      value: c,
      label: EVENT_CATEGORIES[c][0],
    })),
  },
  {
    name: "repeatsYearly",
    label: "Berulang tiap tahun (ulang tahun, anniversary)",
    type: "toggle",
  },
  { name: "location", label: "Lokasi" },
  { name: "note", label: "Catatan", type: "textarea" },
];

export const noteFields: Field[] = [
  {
    name: "title",
    label: "Judul",
    required: true,
    placeholder: "Password Wi-Fi",
  },
  { name: "body", label: "Isi", type: "textarea", required: true },
  {
    name: "tone",
    label: "Warna",
    type: "select",
    required: true,
    options: (Object.keys(NOTE_TONES) as NoteTone[]).map((t) => ({
      value: t,
      label: NOTE_TONES[t][0],
    })),
  },
  { name: "isPinned", label: "Sematkan di atas", type: "toggle" },
];

export const memoryFields: Field[] = [
  {
    name: "title",
    label: "Judul",
    required: true,
    placeholder: "Pertama kali ke Pasar Terapung",
  },
  {
    name: "occurredOn",
    label: "Tanggal",
    type: "date",
    required: true,
    half: true,
  },
  { name: "locationName", label: "Lokasi", half: true },
  { name: "caption", label: "Cerita", type: "textarea" },
  {
    name: "coverUrl",
    label: "Link foto (https)",
    placeholder: "https://…",
    hint: "Tempel link foto dari Google Photos, dll.",
  },
  {
    name: "iconSlug",
    label: "Ikon",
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
