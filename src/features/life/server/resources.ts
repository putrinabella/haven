import "server-only";
import {
  and,
  asc,
  desc,
  eq,
  gte,
  isNotNull,
  isNull,
  lt,
  lte,
  sql,
} from "drizzle-orm";
import { defineCrud } from "@/server/crud";
import { assertMember } from "@/server/households";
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

/**
 * "Done" / "checked" timestamps come with the member who did it: when only the timestamp is sent, the
 * caller is recorded; clearing the timestamp clears the member too.
 */
const stampActor =
  (at: string, by: string) =>
  (input: Record<string, unknown>, { userId }: { userId: string }) => {
    if (input[at] === undefined) return input;
    if (input[at] === null) return { ...input, [by]: null };
    return { ...input, [by]: input[by] ?? userId };
  };

export const tasks = defineCrud({
  name: "life.tasks",
  label: "Task",
  table: lifeTasks,
  trash: { title: () => lifeTasks.title },
  columns: () => ({
    id: lifeTasks.id,
    title: lifeTasks.title,
    note: lifeTasks.note,
    assignedTo: lifeTasks.assignedTo,
    priority: lifeTasks.priority,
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
      q.priority ? eq(lifeTasks.priority, q.priority) : undefined,
      q.dueBy ? lte(lifeTasks.dueOn, q.dueBy) : undefined,
    ),
  orderBy: () => [
    sql`${lifeTasks.completedAt} is not null`,
    sql`${lifeTasks.dueOn} asc nulls last`,
    sql`array_position(array['high','medium','low'], ${lifeTasks.priority}::text)`,
    desc(lifeTasks.createdAt),
  ],
  check: async ({ householdId }, input) => {
    await assertMember(householdId, input.assignedTo, "assignedTo");
    await assertMember(householdId, input.completedBy, "completedBy");
  },
  toRow: stampActor("completedAt", "completedBy"),
  activity: { iconSlug: "list-checks", created: (r) => `New task: ${r.title}` },
});

export const buyItems = defineCrud({
  name: "life.buyItems",
  label: "Buy item",
  table: lifeBuyItems,
  trash: { title: () => lifeBuyItems.name },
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
    sql`${lifeBuyItems.checkedAt} is not null`,
    asc(lifeBuyItems.category),
    asc(lifeBuyItems.name),
  ],
  check: ({ householdId }, input) =>
    assertMember(householdId, input.checkedBy, "checkedBy"),
  toRow: stampActor("checkedAt", "checkedBy"),
  activity: { iconSlug: "basket", created: (r) => `Buy list: ${r.name}` },
});

export const events = defineCrud({
  name: "life.events",
  label: "Event",
  table: lifeEvents,
  trash: { title: () => lifeEvents.title },
  columns: () => ({
    id: lifeEvents.id,
    title: lifeEvents.title,
    startsAt: lifeEvents.startsAt,
    endsAt: lifeEvents.endsAt,
    isAllDay: lifeEvents.isAllDay,
    category: lifeEvents.category,
    repeatsYearly: lifeEvents.repeatsYearly,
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
  // Yearly events are always listed (their next occurrence may fall in any range); GET /calendar expands them.
  filter: (q) =>
    and(
      q.category ? eq(lifeEvents.category, q.category) : undefined,
      q.from || q.to
        ? sql`(${lifeEvents.repeatsYearly} or (${and(
            q.from ? gte(lifeEvents.startsAt, q.from) : undefined,
            q.to ? lt(lifeEvents.startsAt, q.to) : undefined,
          )}))`
        : undefined,
    ),
  orderBy: () => [asc(lifeEvents.startsAt)],
  activity: {
    iconSlug: "calendar-blank",
    created: (r) => `New event: ${r.title}`,
  },
});

export const notes = defineCrud({
  name: "life.notes",
  label: "Note",
  table: lifeNotes,
  trash: { title: () => lifeNotes.title },
  columns: () => ({
    id: lifeNotes.id,
    title: lifeNotes.title,
    body: lifeNotes.body,
    tone: lifeNotes.tone,
    format: lifeNotes.format,
    iconSlug: lifeNotes.iconSlug,
    isPinned: lifeNotes.isPinned,
    createdAt: lifeNotes.createdAt,
    updatedAt: lifeNotes.updatedAt,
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
  orderBy: () => [desc(lifeNotes.isPinned), desc(lifeNotes.updatedAt)],
  activity: { iconSlug: "note-pencil", created: (r) => `New note: ${r.title}` },
});

export const memories = defineCrud({
  name: "life.memories",
  label: "Memory",
  table: lifeMemories,
  trash: { title: () => lifeMemories.title },
  columns: () => ({
    id: lifeMemories.id,
    title: lifeMemories.title,
    caption: lifeMemories.caption,
    occurredOn: lifeMemories.occurredOn,
    locationName: lifeMemories.locationName,
    iconSlug: lifeMemories.iconSlug,
    coverUrl: lifeMemories.coverUrl,
    createdAt: lifeMemories.createdAt,
  }),
  create: memoryCreate,
  update: memoryUpdate,
  query: memoryQuery,
  paginate: true,
  searchableColumns: () => [
    lifeMemories.title,
    lifeMemories.caption,
    lifeMemories.locationName,
  ],
  orderBy: () => [desc(lifeMemories.occurredOn), desc(lifeMemories.createdAt)],
  activity: { iconSlug: "heart", created: (r) => `New memory: ${r.title}` },
});
