"use client";
import { dateLocale, t } from "@/shared/i18n";
import { useRef, useState } from "react";
import Link from "next/link";
import {
  CaretDownIcon,
  CaretLeftIcon,
  CaretRightIcon,
  FunnelSimpleIcon,
  PlusIcon,
} from "@phosphor-icons/react";
import { eventFields } from "@/features/life/constants/fields";
import { useEventsForm } from "@/features/life/events/hooks/useEventsForm";
import { PHASES } from "@/features/cycle/constants/copy";
import { useCalendarItemsAll } from "../items/hooks/useCalendarItemsAll";
import type { CalendarItem as Item, Layer } from "../items/items.types";
import { useToday } from "@/shared/hooks/use-today";
import { FormSheet } from "@/shared/ui/form";
import { Chip, QueryView } from "@/shared/ui/kit";
import { formatMoney } from "@/shared/utils/format";

/* One month of everything dated across modules (GET /api/v1/calendar), with layer filters. */

/** Filter groups shown as chips (like the prototype), each covering one or more API layers. */
const GROUPS: { key: string; label: string; color: string; layers: Layer[] }[] =
  [
    {
      key: "event",
      label: "Event",
      color: "var(--color-forest)",
      layers: ["events"],
    },
    {
      key: "money",
      label: "Money",
      color: "var(--color-gold-ink)",
      layers: ["bills", "income", "money", "goals"],
    },
    {
      key: "task",
      label: "Tasks",
      color: "var(--color-terra)",
      layers: ["tasks", "chores"],
    },
    {
      key: "food",
      label: "Food",
      color: "#E39B7B",
      layers: ["food", "meals", "pantry"],
    },
    {
      key: "memory",
      label: "Memories",
      color: "var(--color-gold)",
      layers: ["memories"],
    },
    {
      key: "skin",
      label: "Skincare",
      color: "var(--color-slate)",
      layers: ["beauty"],
    },
    { key: "asset", label: "Assets", color: "#5B6F8A", layers: ["assets"] },
    { key: "love", label: "Intimacy", color: "#B5546F", layers: ["intimacy"] },
  ];
const colorOf = (layer: Layer) =>
  GROUPS.find((g) => g.layers.includes(layer))?.color ?? "var(--color-slate)";

const HREF: Partial<Record<Layer, string>> = {
  events: "/life?tab=events",
  memories: "/life?tab=mem",
  tasks: "/life?tab=todo",
  food: "/food?tab=log",
  meals: "/food?tab=plan",
  pantry: "/food?tab=pantry",
  beauty: "/beauty?tab=stock",
  bills: "/finance?tab=bills",
  income: "/finance?tab=money",
  money: "/finance?tab=tx",
  goals: "/finance?tab=pockets",
  chores: "/life?tab=chores",
  assets: "/assets",
  intimacy: "/cycle?tab=log",
};

function describe(i: Item): { title: string; sub?: string } {
  switch (i.layer) {
    case "bills":
      return {
        title: i.title,
        sub: `${t("Bill")} ${formatMoney(i.amount)}${i.paid ? ` · ${t("paid")}` : ""}`,
      };
    case "income":
      return {
        title: i.title,
        sub: `${t("Income")} ${formatMoney(i.amount)}${i.received ? ` · ${t("received")}` : ""}`,
      };
    case "money":
      return {
        title: i.type === "income" ? t("Income") : t("Expense"),
        sub: `${formatMoney(i.total, i.currency)} · ${t("{n} transactions", { n: i.count })}`,
      };
    case "goals":
      return { title: `${t("Savings target")}: ${i.title}` };
    case "assets":
      return i.type === "warranty_ends"
        ? {
            title: `${t("Warranty ends")}: ${i.title.replace(/ warranty ends$/, "")}`,
          }
        : { title: `${t("Service")}: ${i.title.replace(/ service$/, "")}` };
    case "pantry":
      return { title: t("{name} expires", { name: i.title }) };
    case "beauty":
      return { title: t("{name} past its use-by", { name: i.title }) };
    case "meals":
      return { title: `${t("Menu")}: ${i.title}` };
    case "chores":
      return { title: `${t("Turn")}: ${i.title}` };
    case "intimacy":
      return { title: t("Intimate moment") };
    case "events":
      return {
        title: i.yearsSince
          ? `${i.title} (${t("{n} yr", { n: i.yearsSince })})`
          : i.title,
      };
    case "tasks":
      return { title: i.title, sub: i.done ? t("Done") : t("Due") };
    default:
      return { title: i.title };
  }
}

const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** Monday-first short weekday names in the current language (2024-01-01 was a Monday). */
const week = () =>
  Array.from({ length: 7 }, (_, i) =>
    new Date(2024, 0, 1 + i).toLocaleDateString(dateLocale(), {
      weekday: "short",
    }),
  );

export function CalendarScreen() {
  const { today, tz } = useToday();
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState(today);
  const [hidden, setHidden] = useState<Record<string, boolean>>({});
  const [showFilters, setShowFilters] = useState(false);
  const hiddenCount = GROUPS.filter((g) => hidden[g.key]).length;
  const [adding, setAdding] = useState(false);
  const events = useEventsForm();

  const base = new Date(`${today}T00:00:00`);
  const first = new Date(base.getFullYear(), base.getMonth() + offset, 1);
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0);
  const from = ymd(first);
  const to = ymd(last);
  const cal = useCalendarItemsAll({ from, to, today, tz });

  const lead = (first.getDay() + 6) % 7; // Monday first
  const cells = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: last.getDate() }, (_, i) =>
      ymd(new Date(first.getFullYear(), first.getMonth(), i + 1)),
    ),
  ];

  const visible = (i: Item) =>
    i.layer === "cycle" ||
    !GROUPS.some((g) => hidden[g.key] && g.layers.includes(i.layer));
  const items = (cal.data?.items ?? []).filter(visible);
  const byDay = new Map<string, Item[]>();
  for (const i of items) byDay.set(i.date, [...(byDay.get(i.date) ?? []), i]);
  const cycleOf = (day: string) =>
    byDay.get(day)?.find((i) => i.layer === "cycle");
  const dayItems = (byDay.get(selected) ?? []).filter(
    (i) => i.layer !== "cycle",
  );
  const selCycle = cycleOf(selected);
  // For an empty day: the next few things after it this month, so the list is never a dead end.
  const upcoming = items
    .filter((i) => i.layer !== "cycle" && i.date > selected)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 3);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const goToday = () => {
    setOffset(0);
    setSelected(today);
  };
  const shift = (n: number) => {
    setOffset(offset + n);
    const d = new Date(base.getFullYear(), base.getMonth() + offset + n, 1);
    setSelected(offset + n === 0 ? today : ymd(d));
  };

  return (
    <div className="fade-in lg:grid lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:items-start lg:gap-x-6">
      <div>
        <div className="hv-card p-4">
          <div className="mb-3 flex items-center justify-between">
            <button
              type="button"
              onClick={() => shift(-1)}
              className="tap grid hit h-9 w-9 place-items-center rounded-full border border-line bg-surf"
              aria-label={t("Previous month")}
            >
              <CaretLeftIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={goToday}
              className="text-base font-extrabold"
            >
              {first.toLocaleDateString(dateLocale(), {
                month: "long",
                year: "numeric",
              })}
            </button>
            <button
              type="button"
              onClick={() => shift(1)}
              className="tap grid hit h-9 w-9 place-items-center rounded-full border border-line bg-surf"
              aria-label={t("Next month")}
            >
              <CaretRightIcon className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold text-slate">
            {week().map((w) => (
              <span key={w}>{w}</span>
            ))}
          </div>
          {/* Swipe sideways on the days to change month, like a paper calendar. */}
          <div
            className={`mt-1 grid touch-pan-y grid-cols-7 gap-1 ${cal.isFetching && !cal.data ? "animate-pulse" : ""}`}
            onTouchStart={(e) => {
              touchStart.current = {
                x: e.touches[0].clientX,
                y: e.touches[0].clientY,
              };
            }}
            onTouchEnd={(e) => {
              const start = touchStart.current;
              touchStart.current = null;
              if (!start) return;
              const dx = e.changedTouches[0].clientX - start.x;
              const dy = e.changedTouches[0].clientY - start.y;
              if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5)
                shift(dx < 0 ? 1 : -1);
            }}
          >
            {cells.map((day, i) => {
              if (!day) return <span key={`x${i}`} />;
              const c = cycleOf(day);
              const dots = [
                ...new Set(
                  (byDay.get(day) ?? [])
                    .filter((x) => x.layer !== "cycle")
                    .map((x) => colorOf(x.layer)),
                ),
              ].slice(0, 3);
              const sel = day === selected;
              const bg = sel
                ? "var(--color-forest)"
                : c?.isPeriod
                  ? "var(--color-blush)"
                  : c?.isFertile
                    ? "var(--color-mint)"
                    : "transparent";
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelected(day)}
                  className={`tap flex aspect-square flex-col lg:aspect-auto lg:h-14 items-center justify-center rounded-2xl text-sm font-bold ${day === today ? (sel ? "ring-2 ring-forest ring-offset-2 ring-offset-surf" : "ring-2 ring-forest") : ""} ${c?.isProjected && c.isPeriod && !sel ? "border border-dashed border-terra/60" : ""}`}
                  style={{
                    background: bg,
                    color: sel ? "var(--color-surf)" : undefined,
                  }}
                  aria-label={new Date(`${day}T00:00:00`).toLocaleDateString(
                    dateLocale(),
                    { weekday: "long", day: "numeric", month: "long" },
                  )}
                  aria-current={day === today ? "date" : undefined}
                  aria-pressed={sel}
                >
                  {Number(day.slice(8))}
                  <span className="mt-0.5 flex h-1.5 gap-0.5">
                    {dots.map((col) => (
                      <i
                        key={col}
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ background: sel ? "var(--color-surf)" : col }}
                      />
                    ))}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <div className="mt-4 lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:mt-0">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <h2 className="min-w-0 truncate text-base font-extrabold">
            {selected === today
              ? t("Today")
              : new Date(`${selected}T00:00:00`).toLocaleDateString(
                  dateLocale(),
                  {
                    weekday: "short",
                    day: "numeric",
                    month: "short",
                  },
                )}
          </h2>
          <div className="flex flex-none items-center gap-2">
            {selected !== today && (
              <button
                type="button"
                onClick={goToday}
                className="tap rounded-full border border-line bg-surf px-3 py-1.5 text-xs font-bold text-slate"
              >
                {t("Back to today")}
              </button>
            )}
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="tap inline-flex items-center gap-1 rounded-full bg-forest px-3 py-1.5 text-xs font-bold text-white"
            >
              <PlusIcon className="h-3.5 w-3.5" weight="bold" /> {t("Event")}
            </button>
          </div>
        </div>
        {selCycle?.phase && (
          <div
            className="hv-card mb-2.5 flex items-center gap-3 p-3"
            style={{ background: PHASES[selCycle.phase].bg }}
          >
            <b
              className="text-sm"
              style={{ color: PHASES[selCycle.phase].color }}
            >
              {t("Cycle day {n}", { n: selCycle.cycleDay })} ·{" "}
              {t(PHASES[selCycle.phase].name)}
            </b>
            {selCycle.isPeriod && (
              <Chip className="bg-surf/70 text-terra">
                {t("Period")}
                {selCycle.isProjected ? ` (${t("estimated")})` : ""}
              </Chip>
            )}
            {selCycle.isFertile && (
              <Chip className="bg-surf/70 text-forest">{t("Fertile")}</Chip>
            )}
          </div>
        )}
        <QueryView query={cal} rows={2}>
          {() =>
            dayItems.length ? (
              <div className="hv-card divide-y divide-line">
                {dayItems.map((i, k) => {
                  const d = describe(i);
                  const href = HREF[i.layer];
                  const body = (
                    <>
                      <i
                        className="h-2.5 w-2.5 flex-none rounded-full"
                        style={{ background: colorOf(i.layer) }}
                      />
                      <span className="min-w-0 flex-1">
                        <b
                          className={`block truncate text-sm ${i.done || i.paid ? "strike" : ""}`}
                        >
                          {d.title}
                        </b>
                        {d.sub && (
                          <span className="text-xs text-slate">{d.sub}</span>
                        )}
                      </span>
                      {href && (
                        <CaretRightIcon className="h-4 w-4 flex-none text-slate" />
                      )}
                    </>
                  );
                  return href ? (
                    <Link
                      key={`${i.layer}${i.id}${k}`}
                      href={href}
                      className="tap flex items-center gap-3 p-3.5"
                    >
                      {body}
                    </Link>
                  ) : (
                    <div
                      key={`${i.layer}${k}`}
                      className="flex items-center gap-3 p-3.5"
                    >
                      {body}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div>
                <p className="hv-card p-4 text-center text-sm text-slate">
                  {t("Nothing on this day.")}
                </p>
                {upcoming.length > 0 && (
                  <>
                    <h3 className="mt-4 mb-2 text-sm font-extrabold">
                      {t("Coming up")}
                    </h3>
                    <div className="hv-card divide-y divide-line">
                      {upcoming.map((i, k) => (
                        <button
                          key={`${i.layer}${i.id}${k}`}
                          type="button"
                          onClick={() => setSelected(i.date)}
                          className="tap flex w-full items-center gap-3 p-3.5 text-left"
                        >
                          <i
                            className="h-2.5 w-2.5 flex-none rounded-full"
                            style={{ background: colorOf(i.layer) }}
                          />
                          <b className="min-w-0 flex-1 truncate text-sm">
                            {describe(i).title}
                          </b>
                          <span className="flex-none text-xs text-slate">
                            {new Date(`${i.date}T00:00:00`).toLocaleDateString(
                              dateLocale(),
                              {
                                weekday: "short",
                                day: "numeric",
                                month: "short",
                              },
                            )}
                          </span>
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )
          }
        </QueryView>
      </div>
      <FormSheet
        open={adding}
        onClose={() => setAdding(false)}
        title="New event"
        fields={eventFields}
        initial={{ date: selected, category: "other", repeatsYearly: false }}
        onSubmit={(v) => {
          const { date, time, ...rest } = v;
          return events.create({
            ...rest,
            startsAt: new Date(
              `${date}T${(time as string) || "00:00"}`,
            ).toISOString(),
            isAllDay: !time,
          });
        }}
      />
      {/* Filters and the key: folded away so the day's agenda sits right under the month. */}
      <div className="mt-4 lg:col-start-1 lg:row-start-2">
        <button
          type="button"
          onClick={() => setShowFilters((v) => !v)}
          aria-expanded={showFilters}
          className="tap inline-flex items-center gap-1.5 rounded-full border border-line bg-surf px-3.5 py-2 text-xs font-bold text-forest"
        >
          <FunnelSimpleIcon className="h-4 w-4" />
          {hiddenCount
            ? t("Filter · {n} hidden", { n: hiddenCount })
            : t("Filter")}
          <CaretDownIcon
            className={`h-3.5 w-3.5 transition-transform ${showFilters ? "rotate-180" : ""}`}
          />
        </button>
        {showFilters && (
          <div className="hv-card mt-2 p-4">
            {/* Key for the day cells. */}
            <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-slate">
              <span className="flex items-center gap-1">
                <i className="h-3 w-3 rounded-full ring-2 ring-forest" />
                {t("Today")}
              </span>
              <span className="flex items-center gap-1">
                <i className="h-3 w-3 rounded-full bg-forest" />
                {t("Selected")}
              </span>
              <span className="flex items-center gap-1">
                <i className="h-3 w-3 rounded-full bg-blush" /> {t("Period")}
              </span>
              <span className="flex items-center gap-1">
                <i className="h-3 w-3 rounded-full border border-dashed border-terra/60 bg-blush" />
                {t("Expected period")}
              </span>
              <span className="flex items-center gap-1">
                <i
                  className="h-3 w-3 rounded-full"
                  style={{ background: "var(--color-mint)" }}
                />{" "}
                {t("Fertile window")}
              </span>
            </div>
            <p className="mt-3 text-xs font-bold text-slate">
              {t("Dots on the calendar · tap to hide or show")}
            </p>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {GROUPS.map((g) => (
                <button
                  key={g.key}
                  type="button"
                  aria-pressed={!hidden[g.key]}
                  onClick={() =>
                    setHidden({ ...hidden, [g.key]: !hidden[g.key] })
                  }
                  className={`tap flex flex-none items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold ${hidden[g.key] ? "border-line bg-surf text-slate/60 line-through" : "border-line bg-surf text-ink"}`}
                >
                  <i
                    className="h-2.5 w-2.5 rounded-full"
                    style={{
                      background: hidden[g.key] ? "var(--color-line)" : g.color,
                    }}
                  />
                  {t(g.label)}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
