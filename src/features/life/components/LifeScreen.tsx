"use client";
import { t } from "@/shared/i18n";
import Link from "next/link";
import { useState } from "react";
import {
  MagnifyingGlassIcon,
  MapPinIcon,
  PushPinIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import { useMemberOptions } from "@/features/household/members/hooks/useMemberOptions";
import { useEditor } from "@/shared/hooks/use-editor";
import { useToday } from "@/shared/hooks/use-today";
import { SubTabs, useSubTab } from "@/shared/layout/SubTabs";
import { TabBoundary } from "@/shared/ui/TabBoundary";
import { FormSheet } from "@/shared/ui/form";
import {
  AddBar,
  QuickAdd,
  Check,
  Chip,
  Empty,
  IconTile,
  QueryView,
  Section,
  tone,
} from "@/shared/ui/kit";
import { formatDay, formatMoney, relativeDays } from "@/shared/utils/format";
import { useBuyItemsAll } from "../buy-items/hooks/useBuyItemsAll";
import { useBuyItemsClear } from "../buy-items/hooks/useBuyItemsClear";
import { useBuyItemsDelete } from "../buy-items/hooks/useBuyItemsDelete";
import { useBuyItemsForm } from "../buy-items/hooks/useBuyItemsForm";
import { useBuyItemsToggle } from "../buy-items/hooks/useBuyItemsToggle";
import type { BuyItem } from "../buy-items/buy-items.types";
import {
  buyFields,
  eventFields,
  memoryFields,
  taskFields,
} from "../constants/fields";
import {
  BUY_CATEGORIES,
  EVENT_CATEGORIES,
  NOTE_TONES,
  PRIORITY,
} from "../constants/options";
import { useEventsAll } from "../events/hooks/useEventsAll";
import { useEventsDelete } from "../events/hooks/useEventsDelete";
import { useEventsForm } from "../events/hooks/useEventsForm";
import type { LifeEvent } from "../events/events.types";
import { useMemoriesAll } from "../memories/hooks/useMemoriesAll";
import { useMemoriesDelete } from "../memories/hooks/useMemoriesDelete";
import { useMemoriesForm } from "../memories/hooks/useMemoriesForm";
import type { Memory } from "../memories/memories.types";
import { useNotesAll } from "../notes/hooks/useNotesAll";
import { useTasksAll } from "../tasks/hooks/useTasksAll";
import { useTasksDelete } from "../tasks/hooks/useTasksDelete";
import { useTasksForm } from "../tasks/hooks/useTasksForm";
import { useTasksToggle } from "../tasks/hooks/useTasksToggle";
import type { Task } from "../tasks/tasks.types";
import { ChoresTab } from "./ChoresTab";
import { NoteText } from "./NoteText";
import { blocksToText, parseRich } from "../note-format-core";
import type { Note } from "../notes/notes.types";
import ActionButton from "@/shared/components/ActionButton";

export function LifeScreen() {
  const [tab] = useSubTab("/life");
  return (
    <div className="fade-in">
      <SubTabs section="/life" />
      <TabBoundary key={tab}>
        {tab === "todo" && <Todos />}
        {tab === "chores" && <ChoresTab />}
        {tab === "buy" && <BuyList />}
        {tab === "events" && <Events />}
        {tab === "notes" && <Notes />}
        {tab === "mem" && <Memories />}
      </TabBoundary>
    </div>
  );
}

const daysBetween = (from: string, to: string) =>
  Math.round(
    (new Date(`${to}T00:00:00`).getTime() -
      new Date(`${from}T00:00:00`).getTime()) /
      864e5,
  );

function MemoryText({ m }: { m: Memory }) {
  return (
    <>
      <b className="block text-sm">{m.title}</b>
      {m.locationName && (
        <span className="mt-1 flex items-center gap-1 text-xs font-bold text-forest">
          <MapPinIcon className="h-3 w-3" /> {m.locationName}
        </span>
      )}
      {m.caption && <span className="mt-1 block text-sm">{m.caption}</span>}
    </>
  );
}

/* ---------- To-do ---------- */

function Todos() {
  const { today } = useToday();
  const tasks = useTasksAll();
  const { options, nameOf, me } = useMemberOptions();
  const form = useTasksForm();
  const remove = useTasksDelete();
  const toggle = useTasksToggle();
  const ed = useEditor<Task>();
  const [showDone, setShowDone] = useState(false);

  return (
    <>
      <QuickAdd
        label="Add a task"
        placeholder="Add a task"
        onAdd={(title) => form.create({ title, priority: "medium" })}
        onDetails={(title) => ed.create(title ? { title } : undefined)}
      />
      <QueryView query={tasks} empty="No tasks yet. Add one above.">
        {(rows) => {
          const open = rows.filter((task) => !task.completedAt);
          const done = rows.filter((task) => task.completedAt);
          const row = (task: Task) => {
            const overdue =
              task.dueOn && !task.completedAt && task.dueOn < today;
            return (
              <div key={task.id} className="flex items-center gap-3 p-2.5">
                <button
                  type="button"
                  aria-label={
                    task.completedAt ? t("Mark not done") : t("Mark done")
                  }
                  onClick={() =>
                    toggle(
                      task.id,
                      task.completedAt
                        ? { completedAt: null, completedBy: null }
                        : {
                            completedAt: new Date().toISOString(),
                            completedBy: me ?? null,
                          },
                      task.completedAt ? null : "Done!",
                    )
                  }
                  className="tap"
                >
                  <Check on={!!task.completedAt} />
                </button>
                <button
                  type="button"
                  onClick={() => ed.edit(task)}
                  className="tap min-w-0 flex-1 text-left"
                >
                  <span
                    className={`block truncate text-sm font-semibold ${task.completedAt ? "strike" : ""}`}
                  >
                    {task.title}
                  </span>
                  {(task.dueOn || task.note) && (
                    <span
                      className={`block truncate text-xs ${overdue ? "font-bold text-terra" : "text-slate"}`}
                    >
                      {task.dueOn &&
                        `${formatDay(task.dueOn)} · ${relativeDays(daysBetween(today, task.dueOn))}`}
                      {task.dueOn && task.note && " · "}
                      {task.note}
                    </span>
                  )}
                </button>
                <i
                  className="h-2 w-2 flex-none rounded-full"
                  style={{ background: PRIORITY[task.priority][1] }}
                />
                <Chip className={tone.outline}>{nameOf(task.assignedTo)}</Chip>
              </div>
            );
          };
          return (
            <>
              {open.length ? (
                <div className="hv-card divide-y divide-line/70 p-1.5">
                  {open.map(row)}
                </div>
              ) : (
                <p className="py-6 text-center text-sm text-slate">
                  {t("All done. 🎉")}
                </p>
              )}
              {done.length > 0 && (
                <>
                  <Section
                    title={t("Done ({n})", { n: done.length })}
                    action={
                      <button
                        type="button"
                        onClick={() => setShowDone(!showDone)}
                        className="text-xs font-bold text-forest"
                      >
                        {showDone ? t("Hide") : t("Show")}
                      </button>
                    }
                  />
                  {showDone && (
                    <div className="hv-card divide-y divide-line/70 p-1.5 opacity-80">
                      {done.map(row)}
                    </div>
                  )}
                </>
              )}
            </>
          );
        }}
      </QueryView>
      <FormSheet
        open={ed.open}
        onClose={ed.close}
        title={ed.item ? "Edit task" : "New task"}
        fields={taskFields(options)}
        initial={ed.item ?? { priority: "medium", ...ed.preset }}
        onSubmit={ed.item ? form.update(ed.item.id) : form.create}
        onDelete={ed.item ? remove(ed.item.id) : undefined}
      />
    </>
  );
}

/* ---------- Buy list ---------- */

function BuyList() {
  const items = useBuyItemsAll();
  const { me } = useMemberOptions();
  const form = useBuyItemsForm();
  const remove = useBuyItemsDelete();
  const clear = useBuyItemsClear();
  const toggle = useBuyItemsToggle();
  const ed = useEditor<BuyItem>();

  return (
    <>
      <QuickAdd
        label="Add to the buy list"
        placeholder="Add something to buy"
        onAdd={(name) => form.create({ name, category: "groceries" })}
        onDetails={(name) => ed.create(name ? { name } : undefined)}
      />
      <QueryView
        query={items}
        empty="The buy list is empty. Add things you need to buy."
      >
        {(rows) => {
          const open = rows.filter((b) => !b.checkedAt);
          const done = rows.filter((b) => b.checkedAt);
          const total = open.reduce(
            (s, b) => s + Number(b.estimatedPrice ?? 0),
            0,
          );
          const row = (b: BuyItem) => (
            <div key={b.id} className="flex items-center gap-3 p-2.5">
              <button
                type="button"
                aria-label={b.checkedAt ? t("Untick") : t("Tick")}
                onClick={() =>
                  toggle(
                    b.id,
                    b.checkedAt
                      ? { checkedAt: null, checkedBy: null }
                      : {
                          checkedAt: new Date().toISOString(),
                          checkedBy: me ?? null,
                        },
                  )
                }
                className="tap"
              >
                <Check on={!!b.checkedAt} />
              </button>
              <button
                type="button"
                onClick={() => ed.edit(b)}
                className="tap min-w-0 flex-1 text-left"
              >
                <span
                  className={`block truncate text-sm font-semibold ${b.checkedAt ? "strike" : ""}`}
                >
                  {b.name}
                  {b.quantity && (
                    <span className="font-normal text-slate">
                      {" "}
                      · {b.quantity}
                    </span>
                  )}
                </span>
              </button>
              {b.estimatedPrice && (
                <span className="text-xs text-slate">
                  {formatMoney(b.estimatedPrice)}
                </span>
              )}
            </div>
          );
          return (
            <>
              <div className="hv-card flex items-center justify-between p-4">
                <span className="text-sm font-semibold text-slate">
                  {t("Estimated total ({n} items)", { n: open.length })}
                </span>
                <b className="text-lg text-forest">{formatMoney(total)}</b>
              </div>
              <div className="md:grid md:grid-cols-2 md:gap-x-4">
                {BUY_CATEGORIES.map(([cat, label]) => {
                  const list = open.filter((b) => b.category === cat);
                  return list.length ? (
                    <div key={cat}>
                      <Section title={label} />
                      <div className="hv-card divide-y divide-line/70 p-1.5">
                        {list.map(row)}
                      </div>
                    </div>
                  ) : null;
                })}
              </div>
              {done.length > 0 && (
                <>
                  <Section
                    title={t("Bought ({n})", { n: done.length })}
                    action={
                      <button
                        type="button"
                        onClick={() => void clear(done.map((b) => b.id))}
                        className="inline-flex items-center gap-1 text-xs font-bold text-terra"
                      >
                        <TrashIcon className="h-3.5 w-3.5" /> {t("Clear")}
                      </button>
                    }
                  />
                  <div className="hv-card divide-y divide-line/70 p-1.5 opacity-80">
                    {done.map(row)}
                  </div>
                </>
              )}
            </>
          );
        }}
      </QueryView>
      <FormSheet
        open={ed.open}
        onClose={ed.close}
        title={ed.item ? "Edit item" : "Add an item"}
        fields={buyFields}
        initial={ed.item ?? { category: "groceries", ...ed.preset }}
        onSubmit={ed.item ? form.update(ed.item.id) : form.create}
        onDelete={ed.item ? remove(ed.item.id) : undefined}
      />
    </>
  );
}

/* ---------- Events ---------- */

const localDay = (iso: string) => new Date(iso).toLocaleDateString("en-CA");
const localTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });

/** The date an event shows on next: yearly ones roll forward to this or next year. */
export function nextOccurrence(e: LifeEvent, today: string): string {
  const day = localDay(e.startsAt);
  if (!e.repeatsYearly || day >= today) return day;
  const y = Number(today.slice(0, 4));
  const md = day.slice(4);
  const thisYear = `${y}${md}`;
  return thisYear >= today ? thisYear : `${y + 1}${md}`;
}

function Events() {
  const { today } = useToday();
  const events = useEventsAll();
  const form = useEventsForm();
  const remove = useEventsDelete();
  const ed = useEditor<LifeEvent>();
  const [past, setPast] = useState(false);

  const toBody = (v: Record<string, unknown>) => {
    const time = (v.time as string | null) || null;
    const { date, time: _t, ...rest } = v;
    void _t;
    return {
      ...rest,
      startsAt: new Date(`${date}T${time ?? "00:00"}`).toISOString(),
      isAllDay: !time,
    };
  };

  return (
    <>
      <AddBar label="Add an event" onClick={() => ed.create()} />
      <QueryView
        query={events}
        empty="No events yet. Anniversaries, birthdays, doctor's visits…"
      >
        {(rows) => {
          const dated = rows
            .map((e) => ({ e, on: nextOccurrence(e, today) }))
            .sort((a, b) => a.on.localeCompare(b.on));
          const upcoming = dated.filter((x) => x.on >= today);
          const previous = dated.filter((x) => x.on < today).reverse();
          const list = past ? previous : upcoming;
          return (
            <>
              <div className="mb-1 flex gap-2">
                {[
                  [false, t("Upcoming ({n})", { n: upcoming.length })],
                  [true, t("Past ({n})", { n: previous.length })],
                ].map(([v, label]) => (
                  <button
                    key={String(v)}
                    type="button"
                    onClick={() => setPast(v as boolean)}
                    className={`tap rounded-full border px-4 py-2 text-sm font-bold ${past === v ? "border-forest bg-forest text-white" : "border-line bg-surf text-slate"}`}
                  >
                    {label as string}
                  </button>
                ))}
              </div>
              {list.length ? (
                <div className="relative ml-2 mt-4 space-y-4 border-l-2 border-sage pl-6">
                  {list.map(({ e, on }) => {
                    const [label, icon] = EVENT_CATEGORIES[e.category];
                    const years =
                      e.repeatsYearly &&
                      on.slice(0, 4) !== localDay(e.startsAt).slice(0, 4)
                        ? Number(on.slice(0, 4)) -
                          Number(localDay(e.startsAt).slice(0, 4))
                        : null;
                    return (
                      <div key={e.id} className="relative">
                        <i className="absolute -left-[33px] top-4 h-4 w-4 rounded-full border-4 border-ivory bg-forest" />
                        <button
                          type="button"
                          onClick={() => ed.edit(e)}
                          className="tap hv-card flex w-full items-center gap-3 p-3.5 text-left"
                        >
                          <IconTile slug={icon} />
                          <span className="min-w-0 flex-1">
                            <b className="block truncate text-sm">
                              {e.title}
                              {years ? ` (${t("{n} yr", { n: years })})` : ""}
                            </b>
                            <span className="text-xs text-slate">
                              {formatDay(on)} ·{" "}
                              {relativeDays(
                                daysBetween(today, on),
                              ).toLowerCase()}
                              {!e.isAllDay && ` · ${localTime(e.startsAt)}`}
                              {e.location && ` · ${e.location}`}
                            </span>
                          </span>
                          <Chip>{t(label)}</Chip>
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="py-8 text-center text-sm text-slate">
                  {t("No events.")}
                </p>
              )}
            </>
          );
        }}
      </QueryView>
      <FormSheet
        open={ed.open}
        onClose={ed.close}
        title={ed.item ? "Edit event" : "New event"}
        fields={eventFields}
        initial={
          ed.item
            ? {
                ...ed.item,
                date: localDay(ed.item.startsAt),
                time: ed.item.isAllDay ? "" : localTime(ed.item.startsAt),
              }
            : { date: today, category: "other", repeatsYearly: false }
        }
        onSubmit={(v) =>
          ed.item ? form.update(ed.item.id)(toBody(v)) : form.create(toBody(v))
        }
        onDelete={ed.item ? remove(ed.item.id) : undefined}
      />
    </>
  );
}

/* ---------- Notes ---------- */

const SEARCH_FROM = 7;

/** "Today", "Yesterday", "3 days ago": when a note was last changed. */
function editedAgo(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const day = (x: Date) =>
    Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()) / 86_400_000;
  return relativeDays(day(d) - day(new Date()));
}

/** The words of a note, without formatting marks, for search. */
const noteWords = (n: Note) =>
  `${n.title}\n${n.format === "rich" ? blocksToText(parseRich(n.body)) : n.body}`.toLowerCase();

function NoteCard({ n }: { n: Note }) {
  return (
    <Link
      href={`/life/notes/${encodeURIComponent(n.id)}`}
      className="tap mb-3 block w-full break-inside-avoid rounded-[22px] border border-ink/10 p-4 text-left"
      style={{ background: NOTE_TONES[n.tone][1] }}
    >
      <b className="block text-sm leading-snug break-words">{n.title}</b>
      {n.body && (
        <NoteText
          note={n}
          className="mt-1.5 line-clamp-6 text-xs leading-relaxed text-ink/70"
        />
      )}
      <span className="mt-2.5 flex items-center gap-1 text-xs text-ink/45">
        {n.isPinned && (
          <PushPinIcon
            className="h-3 w-3 text-gold-ink"
            weight="fill"
            aria-label={t("Pinned")}
          />
        )}
        {editedAgo(n.updatedAt)}
      </span>
    </Link>
  );
}

function NoteGrid({ notes }: { notes: Note[] }) {
  return (
    <div className="columns-2 gap-3 md:columns-3 lg:columns-4">
      {notes.map((n) => (
        <NoteCard key={n.id} n={n} />
      ))}
    </div>
  );
}

function Notes() {
  const notes = useNotesAll();
  const [query, setQuery] = useState("");
  return (
    <>
      <AddBar label="Write a note" href="/life/notes/new" />
      <QueryView
        query={notes}
        empty="No notes yet. Wi-Fi password, clothing sizes, family recipes…"
      >
        {(rows) => {
          const q = query.trim().toLowerCase();
          const shown = [...rows]
            .filter((n) => !q || noteWords(n).includes(q))
            .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
          const pinned = shown.filter((n) => n.isPinned);
          const others = shown.filter((n) => !n.isPinned);
          return (
            <>
              {rows.length >= SEARCH_FROM && (
                <label className="mb-3 flex items-center gap-2 rounded-full border border-line bg-surf px-4">
                  <MagnifyingGlassIcon
                    className="h-4 w-4 flex-none text-slate"
                    weight="bold"
                  />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t("Search notes")}
                    aria-label={t("Search notes")}
                    className="hv-bare min-w-0 flex-1 py-2.5 text-sm"
                  />
                </label>
              )}
              {!shown.length && (
                <Empty>{t("No notes match “{q}”.", { q: query.trim() })}</Empty>
              )}
              {pinned.length > 0 && (
                <>
                  <h3 className="mb-2 text-xs font-bold text-ink/55">
                    {t("Pinned")}
                  </h3>
                  <NoteGrid notes={pinned} />
                  {others.length > 0 && (
                    <h3 className="mt-2 mb-2 text-xs font-bold text-ink/55">
                      {t("Others")}
                    </h3>
                  )}
                </>
              )}
              <NoteGrid notes={others} />
            </>
          );
        }}
      </QueryView>
    </>
  );
}

/* ---------- Memories ---------- */

function Memories() {
  const { today } = useToday();
  const [size, setSize] = useState(20);
  const memories = useMemoriesAll(size);
  const form = useMemoriesForm();
  const remove = useMemoriesDelete();
  const ed = useEditor<Memory>();
  return (
    <>
      <AddBar label="Save a memory" onClick={() => ed.create()} />
      <QueryView
        query={memories}
        isEmpty={(d) => !d.items.length}
        empty="No memories yet. Keep your moments together here."
      >
        {(d) => (
          <>
            <div className="relative ml-2 mt-2 space-y-5 border-l-2 border-sage pl-6">
              {d.items.map((m) => (
                <div key={m.id} className="relative">
                  <i className="absolute -left-[33px] top-1 h-4 w-4 rounded-full border-4 border-ivory bg-gold" />
                  <p className="text-xs font-bold text-slate">
                    {formatDay(m.occurredOn, true)}
                  </p>
                  <button
                    type="button"
                    onClick={() => ed.edit(m)}
                    className="tap hv-card mt-1.5 block w-full p-3 text-left md:max-w-xl"
                  >
                    {m.coverUrl ? (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element -- uploaded photo or an external URL */}
                        <img
                          src={m.coverUrl}
                          alt=""
                          className="mb-2.5 h-40 w-full rounded-2xl object-cover"
                          loading="lazy"
                        />
                        <MemoryText m={m} />
                      </>
                    ) : (
                      // No photo: a compact row instead of an empty photo-sized box.
                      <span className="flex items-start gap-3">
                        <IconTile
                          slug={m.iconSlug}
                          fallback="heart"
                          bg="var(--color-butter)"
                          fg="var(--color-gold-ink)"
                        />
                        <span className="min-w-0 flex-1">
                          <MemoryText m={m} />
                        </span>
                      </span>
                    )}
                  </button>
                </div>
              ))}
            </div>
            {d.meta.total > d.items.length && size < 100 && (
              <div className="mt-4 text-center">
                <ActionButton
                  variant="ghost"
                  onClick={() => setSize(Math.min(100, size + 20))}
                >
                  {t("Load more")}
                </ActionButton>
              </div>
            )}
          </>
        )}
      </QueryView>
      <FormSheet
        open={ed.open}
        onClose={ed.close}
        title={ed.item ? "Edit memory" : "New memory"}
        fields={memoryFields}
        initial={ed.item ?? { occurredOn: today }}
        onSubmit={ed.item ? form.update(ed.item.id) : form.create}
        onDelete={ed.item ? remove(ed.item.id) : undefined}
      />
    </>
  );
}
