"use client";
import { useState } from "react";
import { MapPinIcon, PushPinIcon, TrashIcon } from "@phosphor-icons/react";
import { useMemberOptions } from "@/features/household/api";
import { useEditor } from "@/shared/hooks/use-resource";
import { useToday } from "@/shared/hooks/use-today";
import { SubTabs, useSubTab } from "@/shared/layout/SubTabs";
import { FormSheet } from "@/shared/ui/form";
import {
  AddBar,
  Check,
  Chip,
  IconTile,
  QueryView,
  Section,
  btn,
  tone,
} from "@/shared/ui/kit";
import { formatDay, formatMoney, relativeDays } from "@/shared/utils/format";
import {
  BUY_CATEGORIES,
  EVENT_CATEGORIES,
  NOTE_TONES,
  PRIORITY,
  buyFields,
  eventFields,
  memoryFields,
  noteFields,
  taskFields,
  useBuyItems,
  useEvents,
  useLifeCrud,
  useMemories,
  useNotes,
  useOptimisticToggle,
  useTasks,
  type BuyItem,
  type LifeEvent,
  type Memory,
  type Note,
  type Task,
} from "../api";

export function LifeScreen() {
  const [tab] = useSubTab("/life");
  return (
    <div className="fade-in">
      <SubTabs section="/life" />
      {tab === "todo" && <Todos />}
      {tab === "buy" && <BuyList />}
      {tab === "events" && <Events />}
      {tab === "notes" && <Notes />}
      {tab === "mem" && <Memories />}
    </div>
  );
}

const daysBetween = (from: string, to: string) =>
  Math.round(
    (new Date(`${to}T00:00:00`).getTime() -
      new Date(`${from}T00:00:00`).getTime()) /
      864e5,
  );

/* ---------- To-do ---------- */

function Todos() {
  const { today } = useToday();
  const tasks = useTasks();
  const { options, nameOf, me } = useMemberOptions();
  const crud = useLifeCrud("/life/tasks");
  const toggle = useOptimisticToggle<Task>(["life", "tasks"], "/life/tasks");
  const ed = useEditor<Task>();
  const [showDone, setShowDone] = useState(false);

  return (
    <>
      <AddBar label="Tambah tugas" onClick={() => ed.create()} />
      <QueryView
        query={tasks}
        empty="Tidak ada tugas. Tambah lewat tombol di atas."
      >
        {(rows) => {
          const open = rows.filter((t) => !t.completedAt);
          const done = rows.filter((t) => t.completedAt);
          const row = (t: Task) => {
            const overdue = t.dueOn && !t.completedAt && t.dueOn < today;
            return (
              <div key={t.id} className="flex items-center gap-3 p-2.5">
                <button
                  type="button"
                  aria-label={
                    t.completedAt ? "Tandai belum selesai" : "Tandai selesai"
                  }
                  onClick={() =>
                    toggle(
                      t.id,
                      t.completedAt
                        ? { completedAt: null, completedBy: null }
                        : {
                            completedAt: new Date().toISOString(),
                            completedBy: me ?? null,
                          },
                      t.completedAt ? null : "Selesai!",
                    )
                  }
                  className="tap"
                >
                  <Check on={!!t.completedAt} />
                </button>
                <button
                  type="button"
                  onClick={() => ed.edit(t)}
                  className="tap min-w-0 flex-1 text-left"
                >
                  <span
                    className={`block truncate text-sm font-semibold ${t.completedAt ? "strike" : ""}`}
                  >
                    {t.title}
                  </span>
                  {(t.dueOn || t.note) && (
                    <span
                      className={`block truncate text-xs ${overdue ? "font-bold text-terra" : "text-slate"}`}
                    >
                      {t.dueOn &&
                        `${formatDay(t.dueOn)} · ${relativeDays(daysBetween(today, t.dueOn))}`}
                      {t.dueOn && t.note && " · "}
                      {t.note}
                    </span>
                  )}
                </button>
                <i
                  className="h-2 w-2 flex-none rounded-full"
                  style={{ background: PRIORITY[t.priority][1] }}
                />
                <Chip className={tone.outline}>{nameOf(t.assignedTo)}</Chip>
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
                  Semua beres. 🎉
                </p>
              )}
              {done.length > 0 && (
                <>
                  <Section
                    title={`Selesai (${done.length})`}
                    action={
                      <button
                        type="button"
                        onClick={() => setShowDone(!showDone)}
                        className="text-xs font-bold text-forest"
                      >
                        {showDone ? "Sembunyikan" : "Tampilkan"}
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
        title={ed.item ? "Ubah tugas" : "Tugas baru"}
        fields={taskFields(options)}
        initial={ed.item ?? { priority: "medium" }}
        onSubmit={ed.item ? crud.update(ed.item.id) : crud.create}
        onDelete={ed.item ? crud.remove(ed.item.id) : undefined}
      />
    </>
  );
}

/* ---------- Buy list ---------- */

function BuyList() {
  const items = useBuyItems();
  const { me } = useMemberOptions();
  const crud = useLifeCrud("/life/buy-items");
  const toggle = useOptimisticToggle<BuyItem>(
    ["life", "buy"],
    "/life/buy-items",
  );
  const ed = useEditor<BuyItem>();

  return (
    <>
      <AddBar label="Tambah ke buy list" onClick={() => ed.create()} />
      <QueryView
        query={items}
        empty="Buy list kosong. Tambahkan barang yang perlu dibeli."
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
                aria-label={b.checkedAt ? "Batal centang" : "Centang"}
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
                  Estimasi total ({open.length} barang)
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
                    title={`Sudah dibeli (${done.length})`}
                    action={
                      <button
                        type="button"
                        onClick={async () => {
                          for (const b of done)
                            await crud.action(
                              "DELETE",
                              `/${b.id}`,
                              undefined,
                              null,
                            );
                          crud.refresh();
                        }}
                        className="inline-flex items-center gap-1 text-xs font-bold text-terra"
                      >
                        <TrashIcon className="h-3.5 w-3.5" /> Bersihkan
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
        title={ed.item ? "Ubah barang" : "Tambah barang"}
        fields={buyFields}
        initial={ed.item ?? { category: "groceries" }}
        onSubmit={ed.item ? crud.update(ed.item.id) : crud.create}
        onDelete={ed.item ? crud.remove(ed.item.id) : undefined}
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
  const events = useEvents();
  const crud = useLifeCrud("/life/events");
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
      <AddBar label="Tambah acara" onClick={() => ed.create()} />
      <QueryView
        query={events}
        empty="Belum ada acara. Anniversary, ulang tahun, kontrol dokter…"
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
                  [false, `Akan datang (${upcoming.length})`],
                  [true, `Sudah lewat (${previous.length})`],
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
                              {years ? ` (${years} th)` : ""}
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
                          <Chip>{label}</Chip>
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="py-8 text-center text-sm text-slate">
                  Tidak ada acara.
                </p>
              )}
            </>
          );
        }}
      </QueryView>
      <FormSheet
        open={ed.open}
        onClose={ed.close}
        title={ed.item ? "Ubah acara" : "Acara baru"}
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
          ed.item ? crud.update(ed.item.id)(toBody(v)) : crud.create(toBody(v))
        }
        onDelete={ed.item ? crud.remove(ed.item.id) : undefined}
      />
    </>
  );
}

/* ---------- Notes ---------- */

function Notes() {
  const notes = useNotes();
  const crud = useLifeCrud("/life/notes");
  const ed = useEditor<Note>();
  return (
    <>
      <AddBar label="Tulis catatan" onClick={() => ed.create()} />
      <QueryView
        query={notes}
        empty="Belum ada catatan. Password Wi-Fi, ukuran baju, resep keluarga…"
      >
        {(rows) => (
          <div className="columns-2 gap-3 md:columns-3 lg:columns-4">
            {rows.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => ed.edit(n)}
                className="tap mb-3 block w-full break-inside-avoid rounded-[22px] border border-line/60 p-4 text-left"
                style={{ background: NOTE_TONES[n.tone][1] }}
              >
                {n.isPinned && (
                  <PushPinIcon
                    className="h-3.5 w-3.5 text-gold-ink"
                    weight="fill"
                  />
                )}
                <b className="mt-1 block text-sm">{n.title}</b>
                <span className="mt-1.5 line-clamp-6 block whitespace-pre-line text-xs text-ink/70">
                  {n.body}
                </span>
              </button>
            ))}
          </div>
        )}
      </QueryView>
      <FormSheet
        open={ed.open}
        onClose={ed.close}
        title={ed.item ? "Ubah catatan" : "Catatan baru"}
        fields={noteFields}
        initial={ed.item ?? { tone: "sage", isPinned: false }}
        onSubmit={ed.item ? crud.update(ed.item.id) : crud.create}
        onDelete={ed.item ? crud.remove(ed.item.id) : undefined}
      />
    </>
  );
}

/* ---------- Memories ---------- */

function Memories() {
  const { today } = useToday();
  const [size, setSize] = useState(20);
  const memories = useMemories(size);
  const crud = useLifeCrud("/life/memories");
  const ed = useEditor<Memory>();
  return (
    <>
      <AddBar label="Simpan kenangan" onClick={() => ed.create()} />
      <QueryView
        query={memories}
        isEmpty={(d) => !d.items.length}
        empty="Belum ada kenangan. Simpan momen berdua di sini."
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
                      // eslint-disable-next-line @next/next/no-img-element -- user-supplied external URL
                      <img
                        src={m.coverUrl}
                        alt=""
                        className="h-40 w-full rounded-2xl object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <span className="grid h-24 place-items-center rounded-2xl bg-butter/70">
                        <IconTile
                          slug={m.iconSlug}
                          fallback="heart"
                          bg="transparent"
                          fg="var(--color-gold-ink)"
                          size="lg"
                        />
                      </span>
                    )}
                    <b className="mt-2.5 block text-sm">{m.title}</b>
                    {m.locationName && (
                      <span className="mt-1 flex items-center gap-1 text-xs font-bold text-forest">
                        <MapPinIcon className="h-3 w-3" /> {m.locationName}
                      </span>
                    )}
                    {m.caption && (
                      <span className="mt-1 block text-sm">{m.caption}</span>
                    )}
                  </button>
                </div>
              ))}
            </div>
            {d.meta.total > d.items.length && size < 100 && (
              <div className="mt-4 text-center">
                <button
                  type="button"
                  onClick={() => setSize(Math.min(100, size + 20))}
                  className={btn.ghost}
                >
                  Muat lagi
                </button>
              </div>
            )}
          </>
        )}
      </QueryView>
      <FormSheet
        open={ed.open}
        onClose={ed.close}
        title={ed.item ? "Ubah kenangan" : "Kenangan baru"}
        fields={memoryFields}
        initial={ed.item ?? { occurredOn: today }}
        onSubmit={ed.item ? crud.update(ed.item.id) : crud.create}
        onDelete={ed.item ? crud.remove(ed.item.id) : undefined}
      />
    </>
  );
}
