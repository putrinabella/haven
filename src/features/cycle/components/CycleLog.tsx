"use client";
import { dateLocale, t } from "@/shared/i18n";
import { useEffect, useRef, useState } from "react";
import {
  CaretLeftIcon,
  CaretRightIcon,
  CheckIcon,
  SmileyAngryIcon,
  SmileyIcon,
  SmileyMehIcon,
  SmileyMeltingIcon,
  SmileyNervousIcon,
  SmileySadIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";
import type { Icon } from "@phosphor-icons/react";
import { addDays } from "@/server/date-core";
import { useToday } from "@/shared/hooks/use-today";
import { Sheet } from "@/shared/layout/Sheet";
import { Section } from "@/shared/ui/kit";
import { formatDay } from "@/shared/utils/format";
import FormInput from "@/shared/components/FormInput";
import { dayInfo, type Phase as CorePhase } from "../cycle-core";
import { FLOWS, MOODS, PHASES, SYMPTOMS } from "../constants/copy";
import { useLogsForm } from "../logs/hooks/useLogsForm";
import { useLogsRange } from "../logs/hooks/useLogsRange";
import type { DayLog, DayLogRow } from "../logs/logs.types";
import { usePeriodsAll } from "../periods/hooks/usePeriodsAll";
import type { PeriodsData } from "../periods/periods.types";
import type { TodayData } from "../today/today.types";

/** Mood chips show an icon next to the word (no emoji). */
const MOOD_ICONS: Partial<Record<NonNullable<DayLog["mood"]>, Icon>> = {
  happy: SmileyIcon,
  calm: SmileyMehIcon,
  sensitive: SmileyMeltingIcon,
  irritable: SmileyAngryIcon,
  sad: SmileySadIcon,
  anxious: SmileyNervousIcon,
};

const label = (list: [string, string][], v: string) =>
  list.find(([k]) => k === v)?.[1] ?? v;

/* ---------- One day's log ---------- */

type Status = "idle" | "saving" | "saved" | "error";

/**
 * Flow, mood, symptoms and a note for one day. Every change saves on its own (the note a moment after
 * typing stops, and when the editor closes), and a small line says whether it worked.
 */
export function DayLogEditor({
  day,
  log,
  title,
}: {
  day: string;
  log: DayLog | null;
  title?: string;
}) {
  const saveLog = useLogsForm();
  const [draft, setDraft] = useState<DayLog>({
    flow: log?.flow ?? null,
    mood: log?.mood ?? null,
    symptoms: log?.symptoms ?? [],
    note: log?.note ?? null,
  });
  const [note, setNote] = useState(log?.note ?? "");
  const [status, setStatus] = useState<Status>("idle");
  const pending = useRef(0);
  const savedNote = useRef(log?.note ?? "");
  const latestNote = useRef(note);
  useEffect(() => {
    latestNote.current = note;
  }, [note]);

  const save = (patch: Partial<DayLog>) => {
    setDraft((d) => ({ ...d, ...patch }));
    pending.current++;
    setStatus("saving");
    saveLog({ day, body: patch }).then(
      () => {
        pending.current--;
        if (!pending.current) setStatus("saved");
      },
      () => {
        pending.current--;
        setStatus("error");
      },
    );
  };
  const saveNote = (text: string) => {
    const v = text.trim();
    if (v === savedNote.current.trim()) return;
    savedNote.current = v;
    save({ note: v || null });
  };

  // The note saves a moment after typing stops...
  useEffect(() => {
    const id = setTimeout(() => saveNote(note), 800);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [note]);
  // ...and right away when the editor goes (a sheet closes, the tab changes).
  useEffect(
    () => () => {
      const v = latestNote.current.trim();
      if (v !== savedNote.current.trim())
        void saveLog({ day, body: { note: v || null } }).catch(() => {});
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const symptoms = draft.symptoms;
  return (
    <div className="space-y-4">
      <div className="flex min-h-6 items-center justify-between gap-3">
        {title ? <b>{t(title)}</b> : <span />}
        <SaveStatus status={status} />
      </div>
      <div>
        <p className="mb-2 text-xs font-bold text-slate">{t("Flow")}</p>
        <ChipRow
          list={FLOWS}
          on={(v) => draft.flow === v}
          onToggle={(v) => save({ flow: draft.flow === v ? null : v })}
        />
      </div>
      <div>
        <p className="mb-2 text-xs font-bold text-slate">{t("Mood")}</p>
        <ChipRow
          list={MOODS}
          on={(v) => draft.mood === v}
          onToggle={(v) => save({ mood: draft.mood === v ? null : v })}
          icons={MOOD_ICONS}
        />
      </div>
      <div>
        <p className="mb-2 text-xs font-bold text-slate">{t("Symptoms")}</p>
        <ChipRow
          list={SYMPTOMS}
          on={(v) => symptoms.includes(v)}
          onToggle={(v) =>
            save({
              symptoms: symptoms.includes(v)
                ? symptoms.filter((s) => s !== v)
                : [...symptoms, v],
            })
          }
        />
      </div>
      <div onBlur={() => saveNote(note)}>
        <FormInput
          label="Notes…"
          hideLabel
          value={note}
          onChange={(v) => setNote(String(v ?? ""))}
          placeholder="Notes…"
        />
      </div>
    </div>
  );
}

function ChipRow<T extends string>({
  list,
  on,
  onToggle,
  icons,
}: {
  list: [T, string][];
  on: (v: T) => boolean;
  onToggle: (v: T) => void;
  icons?: Partial<Record<T, Icon>>;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {list.map(([v, text]) => {
        const I = icons?.[v] as Icon | undefined;
        return (
          <button
            key={v}
            type="button"
            onClick={() => onToggle(v)}
            aria-pressed={on(v)}
            className={`tap inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-bold ${on(v) ? "border-forest bg-forest text-white" : "border-line bg-surf text-slate"}`}
          >
            {I && <I className="h-4 w-4 flex-none" weight="bold" aria-hidden />}
            {t(text)}
          </button>
        );
      })}
    </div>
  );
}

function SaveStatus({ status }: { status: Status }) {
  return (
    <span aria-live="polite" className="text-xs font-bold">
      {status === "saving" && (
        <span className="text-slate">{t("Saving…")}</span>
      )}
      {status === "saved" && (
        <span className="inline-flex items-center gap-1 text-forest">
          <CheckIcon className="h-3.5 w-3.5" weight="bold" aria-hidden />
          {t("Saved")}
        </span>
      )}
      {status === "error" && (
        <span className="inline-flex items-center gap-1 text-terra">
          <WarningCircleIcon
            className="h-3.5 w-3.5"
            weight="bold"
            aria-hidden
          />
          {t("Not saved. Tap again")}
        </span>
      )}
    </span>
  );
}

/* ---------- Month, patterns ---------- */

/**
 * The Log tab's overview: a month calendar with period days and logged days (tap a past day to fill
 * it in), and what the logs say over time.
 */
export function LogOverview({
  data,
  subject,
}: {
  data: TodayData;
  subject: boolean;
}) {
  const { today } = useToday();
  const from = addDays(today, -364);
  const periods = usePeriodsAll();
  const logs = useLogsRange(from, today);
  const rows = logs.data ?? [];
  const byDay = new Map(rows.map((r) => [r.loggedOn, r]));
  const [open, setOpen] = useState<string | null>(null);
  return (
    <>
      <CycleMonth
        data={data}
        periods={periods.data}
        logged={byDay}
        from={from}
        onPick={subject ? setOpen : undefined}
      />
      {periods.data && logs.data && (
        <Patterns data={data} periods={periods.data} logs={rows} />
      )}
      <Sheet
        open={!!open}
        onClose={() => setOpen(null)}
        title={open ? formatDay(open, true) : undefined}
      >
        {open && (
          <DayLogEditor key={open} day={open} log={byDay.get(open) ?? null} />
        )}
      </Sheet>
    </>
  );
}

const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const week = () =>
  Array.from({ length: 7 }, (_, i) =>
    new Date(2024, 0, 1 + i).toLocaleDateString(dateLocale(), {
      weekday: "narrow",
    }),
  );

/** Every day from `a` to `b`, both included. */
function span(a: string, b: string) {
  const out: string[] = [];
  for (let d = a; d <= b && out.length < 60; d = addDays(d, 1)) out.push(d);
  return out;
}

function CycleMonth({
  data,
  periods,
  logged,
  from,
  onPick,
}: {
  data: TodayData;
  periods?: PeriodsData;
  logged: Map<string, DayLogRow>;
  from: string;
  onPick?: (day: string) => void;
}) {
  const { today } = useToday();
  const [offset, setOffset] = useState(0);
  const f = data.forecast!;
  const periodLength = Math.max(
    1,
    Math.round(periods?.stats.periodLength ?? data.profile.periodLength),
  );

  const period = new Set<string>();
  for (const p of periods?.periods ?? [])
    span(
      p.startedOn,
      p.endedOn ?? addDays(p.startedOn, periodLength - 1),
    ).forEach((d) => period.add(d));
  const predicted = new Set(
    span(f.nextPeriodOn, addDays(f.nextPeriodOn, periodLength - 1)),
  );
  const fertile = new Set(
    f.fertileWindow ? span(f.fertileWindow.from, f.fertileWindow.to) : [],
  );

  const base = new Date(`${today}T00:00:00`);
  const first = new Date(base.getFullYear(), base.getMonth() + offset, 1);
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0);
  const lead = (first.getDay() + 6) % 7; // Monday first
  const cells = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: last.getDate() }, (_, i) =>
      ymd(new Date(first.getFullYear(), first.getMonth(), i + 1)),
    ),
  ];
  const canBack = ymd(first) > from;
  const canNext = offset < 2;

  return (
    <div className="hv-card p-4">
      <div className="mb-2 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setOffset(offset - 1)}
          disabled={!canBack}
          className="tap grid hit h-9 w-9 place-items-center rounded-full border border-line bg-surf disabled:opacity-40"
          aria-label={t("Previous month")}
        >
          <CaretLeftIcon className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => setOffset(0)}
          className="text-base font-extrabold"
        >
          {first.toLocaleDateString(dateLocale(), {
            month: "long",
            year: "numeric",
          })}
        </button>
        <button
          type="button"
          onClick={() => setOffset(offset + 1)}
          disabled={!canNext}
          className="tap grid hit h-9 w-9 place-items-center rounded-full border border-line bg-surf disabled:opacity-40"
          aria-label={t("Next month")}
        >
          <CaretRightIcon className="h-4 w-4" />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold text-slate">
        {week().map((w, i) => (
          <span key={i} aria-hidden>
            {w}
          </span>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((day, i) => {
          if (!day) return <span key={`x${i}`} />;
          const future = day > today;
          const isPeriod = period.has(day) && !future;
          const isPredicted = !isPeriod && predicted.has(day);
          const isFertile = !isPeriod && !isPredicted && fertile.has(day);
          const hasLog = logged.has(day);
          const look = isPeriod
            ? "bg-blush text-terra font-extrabold"
            : isPredicted
              ? "border border-dashed border-terra text-terra font-bold"
              : isFertile
                ? "bg-mint text-forest font-bold"
                : future
                  ? "text-slate/60"
                  : "text-ink";
          const what = [
            formatDay(day, true),
            isPeriod && t("Period"),
            isPredicted && t("Expected period"),
            isFertile && t("Fertile window"),
            hasLog && t("Logged"),
          ]
            .filter(Boolean)
            .join(", ");
          return (
            <button
              key={day}
              type="button"
              disabled={!onPick || future || day < from}
              onClick={() => onPick?.(day)}
              aria-label={what}
              className={`tap relative mx-auto grid aspect-square w-full max-w-11 place-items-center rounded-full text-sm disabled:cursor-default ${look} ${day === today ? "ring-2 ring-forest ring-offset-1 ring-offset-surf" : ""}`}
            >
              {Number(day.slice(8))}
              {hasLog && (
                <span
                  aria-hidden
                  className="absolute bottom-1 h-1 w-1 rounded-full bg-forest"
                />
              )}
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate">
        <Key className="bg-blush" text="Period" />
        <Key
          className="border border-dashed border-terra"
          text="Expected period"
        />
        {f.fertileWindow && <Key className="bg-mint" text="Fertile window" />}
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-forest" aria-hidden />
          {t("Logged")}
        </span>
      </div>
      {onPick && (
        <p className="mt-2 text-xs text-slate">
          {t("Tap a day to fill in what you missed.")}
        </p>
      )}
    </div>
  );
}

function Key({ className, text }: { className: string; text: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`h-3 w-3 rounded-full ${className}`} aria-hidden />
      {t(text)}
    </span>
  );
}

const PHASE_ORDER: CorePhase[] = [
  "menstrual",
  "follicular",
  "ovulation",
  "luteal",
];

/**
 * What the logs say: recent cycle lengths (and whether they drift), and the symptoms and mood that
 * come up most in each phase. Shown once there is enough to say something.
 */
function Patterns({
  data,
  periods,
  logs,
}: {
  data: TodayData;
  periods: PeriodsData;
  logs: DayLogRow[];
}) {
  const p = data.profile;
  const settings = {
    cycleLength: p.cycleLength,
    periodLength: p.periodLength,
    lutealLength: p.lutealLength,
    headsUpDays: p.headsUpDays,
  };
  const records = periods.periods.map((x) => ({
    startedOn: x.startedOn,
    endedOn: x.endedOn,
  }));

  const counts = new Map<
    CorePhase,
    { symptoms: Map<string, number>; moods: Map<string, number>; days: number }
  >();
  let usable = 0;
  for (const r of logs) {
    if (!r.symptoms.length && !r.mood) continue;
    const info = dayInfo(r.loggedOn, records, settings);
    if (!info) continue;
    usable++;
    const c = counts.get(info.phase) ?? {
      symptoms: new Map(),
      moods: new Map(),
      days: 0,
    };
    c.days++;
    for (const s of r.symptoms) c.symptoms.set(s, (c.symptoms.get(s) ?? 0) + 1);
    if (r.mood) c.moods.set(r.mood, (c.moods.get(r.mood) ?? 0) + 1);
    counts.set(info.phase, c);
  }
  const top = (m: Map<string, number>, n: number) =>
    [...m].sort((a, b) => b[1] - a[1]).slice(0, n);

  const lengths = periods.stats.recentLengths;
  const half = Math.floor(lengths.length / 2);
  const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const drift =
    lengths.length >= 4
      ? avg(lengths.slice(lengths.length - half)) - avg(lengths.slice(0, half))
      : 0;
  const trend =
    drift >= 2
      ? t("Your cycles are getting longer lately.")
      : drift <= -2
        ? t("Your cycles are getting shorter lately.")
        : periods.stats.isRegular
          ? t("Your cycles are steady.")
          : t("Your cycles vary by about {n} days.", {
              n: periods.stats.variability,
            });
  const lo = Math.min(...lengths) - 3;
  const hi = Math.max(...lengths);

  return (
    <>
      <Section title="Your patterns" />
      <div className="hv-card space-y-5 p-4">
        <div>
          <p className="text-xs font-bold text-slate">{t("Cycle length")}</p>
          {lengths.length >= 2 ? (
            <>
              <p className="mt-1 text-sm">{trend}</p>
              <div
                className="mt-3 flex h-20 items-end gap-2"
                role="img"
                aria-label={t("Recent cycles: {list} days", {
                  list: lengths.join(", "),
                })}
              >
                {lengths.map((n, i) => (
                  <div
                    key={i}
                    className="flex h-full flex-1 flex-col items-center justify-end gap-1"
                    title={t("{n} days", { n })}
                  >
                    <div
                      className={`w-full max-w-8 rounded-t-[4px] ${i === lengths.length - 1 ? "bg-forest" : "bg-forest/35"}`}
                      style={{
                        height: `${Math.max(12, ((n - lo) / Math.max(1, hi - lo)) * 100)}%`,
                      }}
                    />
                    <span className="text-xs font-bold text-slate">{n}</span>
                  </div>
                ))}
              </div>
              <p className="mt-1 text-xs text-slate">
                {t("Days per cycle, oldest first. The dark bar is the latest.")}
              </p>
            </>
          ) : (
            <p className="mt-1 text-sm text-slate">
              {t("After two logged periods, your cycle lengths show here.")}
            </p>
          )}
        </div>
        <div>
          <p className="text-xs font-bold text-slate">
            {t("What comes up in each phase")}
          </p>
          {usable >= 5 ? (
            <ul className="mt-2 divide-y divide-line/70">
              {PHASE_ORDER.filter((ph) => counts.get(ph)).map((ph) => {
                const c = counts.get(ph)!;
                const syms = top(c.symptoms, 3);
                const mood = top(c.moods, 1)[0];
                const ph2 = PHASES[ph];
                return (
                  <li key={ph} className="flex gap-3 py-2.5">
                    <span
                      className="mt-1.5 h-2.5 w-2.5 flex-none rounded-full"
                      style={{ background: ph2.color }}
                      aria-hidden
                    />
                    <span className="min-w-0 flex-1 text-sm">
                      <b className="block">
                        {t("{name} phase", { name: t(ph2.name) })}
                      </b>
                      <span className="text-slate">
                        {syms.length
                          ? syms
                              .map(
                                ([s, n]) => `${t(label(SYMPTOMS, s))} (${n})`,
                              )
                              .join(", ")
                          : t("No symptoms logged")}
                        {mood &&
                          `. ${t("Mostly {mood}", { mood: t(label(MOODS, mood[0])).toLowerCase() })}`}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-1 text-sm text-slate">
              {t(
                "Log mood or symptoms on a few more days and you'll see what each phase tends to bring.",
              )}
            </p>
          )}
        </div>
      </div>
    </>
  );
}
