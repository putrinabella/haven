import "server-only";
import { and, asc, desc, eq, gte, isNotNull, isNull, lt } from "drizzle-orm";
import { defineCrud } from "@/server/crud";
import {
  lifeBuyItems,
  lifeEvents,
  lifeMemories,
  lifeNotes,
  lifeTasks,
} from "../schema";
import {
  buyItemCreate,
  buyItemQuery,
  buyItemUpdate,
  eventCreate,
  eventQuery,
  eventUpdate,
  memoryCreate,
  memoryQuery,
  memoryUpdate,
  noteCreate,
  noteQuery,
  noteUpdate,
  taskCreate,
  taskQuery,
  taskUpdate,
} from "../validation";

export const tasks = defineCrud({
  name: "life.tasks",
  label: "Task",
  table: lifeTasks,
  columns: () => ({
    id: lifeTasks.id,
    title: lifeTasks.title,
    note: lifeTasks.note,
    assignedTo: lifeTasks.assignedTo,
    dueOn: lifeTasks.dueOn,
    completedAt: lifeTasks.completedAt,
    completedBy: lifeTasks.completedBy,
    createdAt: lifeTasks.createdAt,
  }),
  create: taskCreate,
  update: taskUpdate,
  query: taskQuery,
  searchableColumns: () => [lifeTasks.title, lifeTasks.note],
  filter: (q) =>
    and(
      q.assignedTo ? eq(lifeTasks.assignedTo, q.assignedTo) : undefined,
      q.completed === true ? isNotNull(lifeTasks.completedAt) : undefined,
      q.completed === false ? isNull(lifeTasks.completedAt) : undefined,
    ),
  orderBy: () => [
    asc(lifeTasks.completedAt),
    asc(lifeTasks.dueOn),
    desc(lifeTasks.createdAt),
  ],
});

export const buyItems = defineCrud({
  name: "life.buyItems",
  label: "Buy item",
  table: lifeBuyItems,
  columns: () => ({
    id: lifeBuyItems.id,
    name: lifeBuyItems.name,
    category: lifeBuyItems.category,
    quantity: lifeBuyItems.quantity,
    estimatedPrice: lifeBuyItems.estimatedPrice,
    checkedAt: lifeBuyItems.checkedAt,
    checkedBy: lifeBuyItems.checkedBy,
    createdAt: lifeBuyItems.createdAt,
  }),
  create: buyItemCreate,
  update: buyItemUpdate,
  query: buyItemQuery,
  searchableColumns: () => [lifeBuyItems.name, lifeBuyItems.quantity],
  filter: (q) =>
    and(
      q.category ? eq(lifeBuyItems.category, q.category) : undefined,
      q.checked === true ? isNotNull(lifeBuyItems.checkedAt) : undefined,
      q.checked === false ? isNull(lifeBuyItems.checkedAt) : undefined,
    ),
  orderBy: () => [
    asc(lifeBuyItems.checkedAt),
    asc(lifeBuyItems.category),
    asc(lifeBuyItems.name),
  ],
});

export const events = defineCrud({
  name: "life.events",
  label: "Event",
  table: lifeEvents,
  columns: () => ({
    id: lifeEvents.id,
    title: lifeEvents.title,
    startsAt: lifeEvents.startsAt,
    endsAt: lifeEvents.endsAt,
    isAllDay: lifeEvents.isAllDay,
    category: lifeEvents.category,
    location: lifeEvents.location,
    note: lifeEvents.note,
    createdAt: lifeEvents.createdAt,
  }),
  create: eventCreate,
  update: eventUpdate,
  query: eventQuery,
  searchableColumns: () => [
    lifeEvents.title,
    lifeEvents.location,
    lifeEvents.note,
  ],
  filter: (q) =>
    and(
      q.category ? eq(lifeEvents.category, q.category) : undefined,
      q.from ? gte(lifeEvents.startsAt, new Date(q.from)) : undefined,
      q.to ? lt(lifeEvents.startsAt, new Date(q.to)) : undefined,
    ),
  orderBy: () => [asc(lifeEvents.startsAt)],
});

export const notes = defineCrud({
  name: "life.notes",
  label: "Note",
  table: lifeNotes,
  columns: () => ({
    id: lifeNotes.id,
    title: lifeNotes.title,
    body: lifeNotes.body,
    tone: lifeNotes.tone,
    iconSlug: lifeNotes.iconSlug,
    isPinned: lifeNotes.isPinned,
    createdAt: lifeNotes.createdAt,
  }),
  create: noteCreate,
  update: noteUpdate,
  query: noteQuery,
  searchableColumns: () => [lifeNotes.title, lifeNotes.body],
  filter: (q) =>
    and(
      q.tone ? eq(lifeNotes.tone, q.tone) : undefined,
      q.pinned !== undefined ? eq(lifeNotes.isPinned, q.pinned) : undefined,
    ),
  orderBy: () => [desc(lifeNotes.isPinned), desc(lifeNotes.createdAt)],
});

export const memories = defineCrud({
  name: "life.memories",
  label: "Memory",
  table: lifeMemories,
  columns: () => ({
    id: lifeMemories.id,
    title: lifeMemories.title,
    caption: lifeMemories.caption,
    occurredOn: lifeMemories.occurredOn,
    locationName: lifeMemories.locationName,
    coverUrl: lifeMemories.coverUrl,
    createdAt: lifeMemories.createdAt,
  }),
  create: memoryCreate,
  update: memoryUpdate,
  query: memoryQuery,
  searchableColumns: () => [
    lifeMemories.title,
    lifeMemories.caption,
    lifeMemories.locationName,
  ],
  orderBy: () => [desc(lifeMemories.occurredOn), desc(lifeMemories.createdAt)],
});
