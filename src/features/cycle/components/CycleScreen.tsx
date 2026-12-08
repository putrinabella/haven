"use client";
import { confirmAlert } from "@/shared/utils/showAlert";
import { t } from "@/shared/i18n";
import { useState, type ComponentProps } from "react";
import {
  CheckCircleIcon,
  DropIcon,
  SmileyAngryIcon,
  SmileyIcon,
  SmileyMeltingIcon,
  SmileyMehIcon,
  SmileyNervousIcon,
  SmileySadIcon,
  HeartIcon,
  LockSimpleIcon,
  PaperPlaneTiltIcon,
  XCircleIcon,
} from "@phosphor-icons/react";
import type { Icon } from "@phosphor-icons/react";
import { useMemberOptions } from "@/features/household/members/hooks/useMemberOptions";
import { useEditor } from "@/shared/hooks/use-editor";
import { useToday } from "@/shared/hooks/use-today";
import { SubTabs, useSubTab } from "@/shared/layout/SubTabs";
import { TabBoundary } from "@/shared/ui/TabBoundary";
import { FormSheet, type Field } from "@/shared/ui/form";
import {
  Check,
  Chip,
  IconTile,
  Loading,
  QueryView,
  Section,
  tone,
} from "@/shared/ui/kit";
import { formatDay, relativeDays } from "@/shared/utils/format";
import {
  CARE_LABEL,
  CHANCE,
  FLOWS,
  GUIDE,
  MOODS,
  PHASES,
  SYMPTOMS,
} from "../constants/copy";
import { useCareToggle } from "../care/hooks/useCareToggle";
import { useHeadsUpSend } from "../heads-up/hooks/useHeadsUpSend";
import { useIntimacyAll } from "../intimacy/hooks/useIntimacyAll";
import { useIntimacyDelete } from "../intimacy/hooks/useIntimacyDelete";
import { useIntimacyForm } from "../intimacy/hooks/useIntimacyForm";
import type { Intimacy } from "../intimacy/intimacy.types";
import { useLogsForm } from "../logs/hooks/useLogsForm";
import type { DayLog } from "../logs/logs.types";
import { usePeriodsAll } from "../periods/hooks/usePeriodsAll";
import { usePeriodsDelete } from "../periods/hooks/usePeriodsDelete";
import { usePeriodsForm } from "../periods/hooks/usePeriodsForm";
import type { Period } from "../periods/periods.types";
import { useProfileAll } from "../profile/hooks/useProfileAll";
import { useProfileForm } from "../profile/hooks/useProfileForm";
import { useProfileStop } from "../profile/hooks/useProfileStop";
import type { Profile } from "../profile/profile.types";
import { useTodayAll } from "../today/hooks/useTodayAll";
import type { TodayData } from "../today/today.types";
import ActionButton from "@/shared/components/ActionButton";
import FormInput from "@/shared/components/FormInput";

const settingsFields: Field[] = [
  {
    name: "cycleLength",
    label: "Cycle length (days)",
    type: "number",
    min: 21,
    max: 45,
    required: true,
    half: true,
  },
  {
    name: "periodLength",
    label: "Period length (days)",
    type: "number",
    min: 2,
    max: 10,
    required: true,
    half: true,
  },
  {
    name: "headsUpDays",
    label: "Heads-up before the period (days)",
    type: "number",
    min: 1,
    max: 7,
    required: true,
  },
  {
    name: "partnerAccess",
    label: "What your partner can see",
    type: "select",
    required: true,
    options: [
      {
        value: "guide_only",
        label: "Guide only (no fertility details or logs)",
      },
      { value: "full", label: "Everything" },
    ],
  },
  {
    name: "goal",
    label: "Goal",
    type: "select",
    required: true,
    options: [
      { value: "track", label: "Just tracking" },
      { value: "conceive", label: "Trying to conceive" },
      { value: "avoid", label: "Avoiding pregnancy" },
    ],
  },
];
const numbers = (v: Record<string, unknown>) => ({
  ...v,
  cycleLength: Number(v.cycleLength),
  periodLength: Number(v.periodLength),
  headsUpDays: Number(v.headsUpDays),
});

/** Mood chips show an icon next to the word (no emoji). */
const MOOD_ICONS: Partial<Record<NonNullable<DayLog["mood"]>, Icon>> = {
  happy: SmileyIcon,
  calm: SmileyMehIcon,
  sensitive: SmileyMeltingIcon,
  irritable: SmileyAngryIcon,
  sad: SmileySadIcon,
  anxious: SmileyNervousIcon,
};

/** The red drop on "Period started today", beside the words (passed as the button's icon). */
function PeriodDrop(props: ComponentProps<typeof DropIcon>) {
  return <DropIcon {...props} weight="fill" className="text-terra" />;
}

export function CycleScreen() {
  const profile = useProfileAll();
  const today = useTodayAll(!!profile.data);
  const [tab] = useSubTab("/cycle");

  if (profile.isLoading) return <Loading rows={3} />;
  if (!profile.data) return <Setup />;
  return (
    <div className="fade-in">
      <SubTabs section="/cycle" />
      <QueryView query={today} rows={2}>
        {(d) =>
          !d.forecast ? (
            <NoPeriodYet profile={d.profile} />
          ) : (
            <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:items-start lg:gap-6">
              {/* The big ring on Today (and beside every tab on wide screens); a slim strip otherwise. */}
              {tab === "phase" ? (
                <PhaseCard data={d} />
              ) : (
                <>
                  <div className="lg:hidden">
                    <PhaseStrip data={d} />
                  </div>
                  <div className="hidden lg:block">
                    <PhaseCard data={d} />
                  </div>
                </>
              )}
              <div className="mt-3 lg:mt-0">
                <TabBoundary key={tab}>
                  {tab === "phase" && <TodayTab data={d} />}
                  {tab === "guide" && <GuideTab data={d} />}
                  {tab === "log" && <LogTab data={d} />}
                  {tab === "rem" && <RemindersTab data={d} />}
                </TabBoundary>
              </div>
            </div>
          )
        }
      </QueryView>
      <p className="mt-6 px-4 text-center text-xs text-slate">
        {t("A calendar estimate, not a medical device and not contraception.")}
      </p>
    </div>
  );
}

/* ---------- Setup ---------- */

function Setup() {
  const { today } = useToday();
  const start = useProfileForm("Cycle tracking started");
  const [open, setOpen] = useState(false);
  return (
    <div className="fade-in mx-auto max-w-md">
      <div className="hv-card mt-4 flex flex-col items-center p-6 text-center">
        <IconTile
          slug="flower"
          bg="var(--color-blush)"
          fg="var(--color-terra)"
          size="lg"
        />
        <h2 className="mt-3 text-lg font-extrabold">
          {t("Track the cycle together")}
        </h2>
        <p className="mt-1 text-sm text-slate">
          {t(
            "Whoever's cycle is tracked fills in the period data. Your partner automatically gets a daily guide without seeing details you don't share.",
          )}
        </p>
        <ActionButton
          block
          size="lg"
          onClick={() => setOpen(true)}
          className="mt-4"
        >
          {t("Start tracking my cycle")}
        </ActionButton>
      </div>
      <FormSheet
        open={open}
        onClose={() => setOpen(false)}
        title="Start tracking the cycle"
        fields={[
          {
            name: "lastPeriodStartedOn",
            label: "First day of the last period",
            type: "date",
            required: true,
          },
          ...settingsFields,
        ]}
        initial={{
          lastPeriodStartedOn: today,
          cycleLength: 28,
          periodLength: 5,
          headsUpDays: 3,
          partnerAccess: "guide_only",
          goal: "track",
        }}
        submitLabel="Start"
        onSubmit={(v) => start(numbers(v))}
      />
    </div>
  );
}

function NoPeriodYet({ profile }: { profile: Profile }) {
  const { today } = useToday();
  const periods = usePeriodsForm();
  return (
    <div className="hv-card mt-2 p-6 text-center">
      <p className="font-bold">{t("No period data yet.")}</p>
      {profile.role === "subject" ? (
        <ActionButton
          icon={DropIcon}
          onClick={() => periods.create({ startedOn: today })}
          className="mt-3"
        >
          {t("Period started today")}
        </ActionButton>
      ) : (
        <p className="mt-1 text-sm text-slate">
          {t("Your partner hasn't logged a first period yet.")}
        </p>
      )}
    </div>
  );
}

/* ---------- Header ring ---------- */

function PhaseCard({ data }: { data: TodayData }) {
  const f = data.forecast!;
  const p = PHASES[f.today.phase];
  const pct = Math.min(100, (f.today.cycleDay / f.today.cycleLength) * 100);
  return (
    <div
      className="hv-card flex items-center gap-5 p-5"
      style={{ background: p.bg }}
    >
      <div className="relative h-28 w-28 flex-none">
        <svg viewBox="0 0 36 36" className="h-28 w-28 -rotate-90" aria-hidden>
          <circle
            cx="18"
            cy="18"
            r="15.915"
            fill="none"
            stroke="rgba(255,255,255,.7)"
            strokeWidth="3.2"
          />
          <circle
            cx="18"
            cy="18"
            r="15.915"
            fill="none"
            style={{ stroke: p.color }}
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeDasharray={`${pct} ${100 - pct}`}
          />
        </svg>
        <span className="absolute inset-0 grid place-items-center text-center">
          <span>
            <b
              className="block text-2xl leading-none"
              style={{ color: p.color }}
            >
              {f.today.cycleDay}
            </b>
            <span className="text-xs font-bold text-slate">
              {t("day / {n}", { n: f.today.cycleLength })}
            </span>
          </span>
        </span>
      </div>
      <div className="min-w-0">
        <p className="text-xs font-bold text-slate">
          {t("{name} phase", { name: t(p.name) })}
        </p>
        <p className="text-lg font-extrabold" style={{ color: p.color }}>
          {t(p.tag)}
        </p>
        <p className="mt-1 text-sm">
          {f.today.isPeriod ? (
            t("On period")
          ) : (
            <>
              {t("Next period")}{" "}
              <b>{relativeDays(f.daysUntilNextPeriod).toLowerCase()}</b>
              <span className="block text-xs text-slate">
                {formatDay(f.nextPeriodOn)}
              </span>
            </>
          )}
        </p>
        {f.isAlert && (
          <Chip className={`mt-2 ${tone.bad}`}>{t("Gentle mode on")}</Chip>
        )}
      </div>
    </div>
  );
}

/** One line of phase info above the other tabs, so their content starts near the top. */
function PhaseStrip({ data }: { data: TodayData }) {
  const f = data.forecast!;
  const p = PHASES[f.today.phase];
  return (
    <div
      className="hv-card flex items-center gap-3 px-4 py-3"
      style={{ background: p.bg }}
    >
      <b
        className="grid h-10 w-10 flex-none place-items-center rounded-full bg-white/70 text-base"
        style={{ color: p.color }}
      >
        {f.today.cycleDay}
      </b>
      <span className="min-w-0 flex-1 text-sm">
        <b className="block truncate" style={{ color: p.color }}>
          {t("{name} phase", { name: t(p.name) })}
        </b>
        <span className="text-xs text-slate">
          {f.today.isPeriod
            ? t("On period")
            : `${t("Next period")} ${relativeDays(f.daysUntilNextPeriod).toLowerCase()}`}
        </span>
      </span>
      {f.isAlert && (
        <Chip className={`flex-none ${tone.bad}`}>{t("Gentle mode on")}</Chip>
      )}
    </div>
  );
}

/* ---------- Today ---------- */

function TodayTab({ data }: { data: TodayData }) {
  const { today } = useToday();
  const f = data.forecast!;
  const p = PHASES[f.today.phase];
  const periods = usePeriodsForm();
  const sendHeadsUp = useHeadsUpSend();
  const subject = data.profile.role === "subject";
  const sent = data.profile.headsUpSentFor === f.nextPeriodOn;
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
        {[
          ["How it feels", p.feel, "heart"],
          ["Skin", p.skin, "sparkle"],
          ["Self-care", p.self, "flower-lotus"],
        ].map(([title, text, icon]) => (
          <div key={title} className="hv-card flex gap-3 p-4">
            <IconTile slug={icon} size="sm" bg={p.bg} fg={p.color} />
            <span>
              <b className="block text-sm">{t(title)}</b>
              <span className="text-sm text-slate">{t(text)}</span>
            </span>
          </div>
        ))}
      </div>
      {f.fertileWindow && f.today.chance && (
        <div className="hv-card mt-3 p-4">
          <div className="flex items-center justify-between">
            <b className="text-sm">{t("Chance of pregnancy today")}</b>
            <Chip className={CHANCE[f.today.chance][1]}>
              {t(CHANCE[f.today.chance][0])}
            </Chip>
          </div>
          <p className="mt-1 text-xs text-slate">
            {t("Fertile window")} {formatDay(f.fertileWindow.from)} –{" "}
            {formatDay(f.fertileWindow.to)}
            {f.nextOvulationOn &&
              ` · ${t("ovulation")} ±${formatDay(f.nextOvulationOn)}`}
          </p>
        </div>
      )}
      {subject && (
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {!f.today.isPeriod && (
            <ActionButton
              variant="soft"
              size="lg"
              icon={PeriodDrop}
              onClick={() => periods.create({ startedOn: today })}
            >
              {t("Period started today")}
            </ActionButton>
          )}
          {(f.isAlert || f.isHeadsUp) && (
            <ActionButton
              icon={PaperPlaneTiltIcon}
              size="lg"
              disabled={sent}
              onClick={() => sendHeadsUp(today)}
            >
              {sent ? t("Heads-up sent") : t("Send a heads-up to your partner")}
            </ActionButton>
          )}
        </div>
      )}
    </>
  );
}

/* ---------- Partner guide ---------- */

function GuideTab({ data }: { data: TodayData }) {
  const f = data.forecast!;
  const g = GUIDE[f.guideKey];
  const toggleCare = useCareToggle();
  const { nameOf } = useMemberOptions();
  const care = data.care;
  const done = care?.items.filter((i) => i.checked).length ?? 0;
  return (
    <>
      <div className="hv-card p-4">
        <b className="text-base">{t(g.title)}</b>
        <ul className="mt-3 space-y-2">
          {g.do.map((x) => (
            <li key={x} className="flex gap-2 text-sm">
              <CheckCircleIcon
                className="mt-0.5 h-4 w-4 flex-none text-forest"
                weight="fill"
              />{" "}
              {t(x)}
            </li>
          ))}
          {g.dont.map((x) => (
            <li key={x} className="flex gap-2 text-sm text-slate">
              <XCircleIcon
                className="mt-0.5 h-4 w-4 flex-none text-terra"
                weight="fill"
              />{" "}
              {t(x)}
            </li>
          ))}
        </ul>
      </div>
      {care && (
        <>
          <Section
            title="Care checklist"
            action={
              <span className="text-xs font-bold text-forest">
                {done}/{care.items.length}
              </span>
            }
          />
          <div className="hv-card divide-y divide-line/70 p-1.5">
            {care.items.map((i) => (
              <button
                key={i.item}
                type="button"
                onClick={() =>
                  toggleCare({
                    item: i.item,
                    cycleKey: care.cycleKey,
                    checked: !i.checked,
                  })
                }
                className="tap flex w-full items-center gap-3 p-2.5 text-left"
              >
                <Check on={i.checked} />
                <span
                  className={`flex-1 text-sm font-semibold ${i.checked ? "strike" : ""}`}
                >
                  {t(CARE_LABEL[i.item][0])}
                </span>
                {i.checked && (
                  <span className="text-xs text-slate">
                    {nameOf(i.checkedBy)}
                  </span>
                )}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-slate">
            {t("The checklist starts over every cycle.")}
          </p>
        </>
      )}
    </>
  );
}

/* ---------- Log ---------- */

function LogTab({ data }: { data: TodayData }) {
  const subject = data.profile.role === "subject";
  const full = subject || data.profile.partnerAccess === "full";
  if (!full)
    return (
      <div className="hv-card flex items-center gap-3 p-5">
        <LockSimpleIcon className="h-6 w-6 flex-none text-slate" />
        <p className="text-sm text-slate">
          {t(
            "Your partner only shares the guide. Daily logs and period history stay private.",
          )}
        </p>
      </div>
    );
  return (
    <>
      {subject && <DayLogEditor log={data.todayLog ?? null} />}
      <Periods subject={subject} />
      <IntimacyLog />
    </>
  );
}

function DayLogEditor({ log }: { log: DayLog | null }) {
  const { today } = useToday();
  const saveLog = useLogsForm();
  const [note, setNote] = useState(log?.note ?? "");
  const save = (patch: Partial<DayLog>) => saveLog({ day: today, body: patch });
  const chips = <T extends string>(
    list: [T, string][],
    on: (v: T) => boolean,
    onClick: (v: T) => void,
    icons?: Partial<Record<T, Icon>>,
  ) => (
    <div className="flex flex-wrap gap-2">
      {list.map(([v, label]) => (
        <button
          key={v}
          type="button"
          onClick={() => onClick(v)}
          aria-pressed={on(v)}
          className={`tap inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-bold ${on(v) ? "border-forest bg-forest text-white" : "border-line bg-surf text-slate"}`}
        >
          {(() => {
            const I = icons?.[v] as Icon | undefined;
            return I ? (
              <I className="h-4 w-4 flex-none" weight="bold" aria-hidden />
            ) : null;
          })()}
          {t(label)}
        </button>
      ))}
    </div>
  );
  const symptoms = log?.symptoms ?? [];
  return (
    <div className="hv-card space-y-4 p-4">
      <b className="block">{t("Today's notes")}</b>
      <div>
        <p className="mb-2 text-xs font-bold text-slate">{t("Flow")}</p>
        {chips(
          FLOWS,
          (v) => log?.flow === v,
          (v) => save({ flow: log?.flow === v ? null : v }),
        )}
      </div>
      <div>
        <p className="mb-2 text-xs font-bold text-slate">{t("Mood")}</p>
        {chips(
          MOODS,
          (v) => log?.mood === v,
          (v) => save({ mood: log?.mood === v ? null : v }),
          MOOD_ICONS,
        )}
      </div>
      <div>
        <p className="mb-2 text-xs font-bold text-slate">{t("Symptoms")}</p>
        {chips(
          SYMPTOMS,
          (v) => symptoms.includes(v),
          (v) =>
            save({
              symptoms: symptoms.includes(v)
                ? symptoms.filter((s) => s !== v)
                : [...symptoms, v],
            }),
        )}
      </div>
      <div className="flex gap-2">
        <FormInput
          label="Notes…"
          hideLabel
          value={note}
          onChange={(v) => setNote(String(v ?? ""))}
          placeholder="Notes…"
          className="min-w-0 flex-1"
        />
        <ActionButton onClick={() => save({ note: note.trim() || null })}>
          {t("Save")}
        </ActionButton>
      </div>
    </div>
  );
}

function Periods({ subject }: { subject: boolean }) {
  const periods = usePeriodsAll();
  const form = usePeriodsForm();
  const remove = usePeriodsDelete();
  const ed = useEditor<Period>();
  return (
    <>
      <Section
        title="Period history"
        action={
          subject ? (
            <button
              type="button"
              onClick={() => ed.create()}
              className="text-xs font-bold text-forest"
            >
              + {t("Add")}
            </button>
          ) : undefined
        }
      />
      <QueryView
        query={periods}
        isEmpty={(d) => !d.periods.length}
        empty="No history yet."
      >
        {(d) => (
          <>
            <div className="mb-3 grid grid-cols-3 gap-2.5">
              {[
                [
                  "Average",
                  t("{n} days", { n: Math.round(d.stats.averageLength) }),
                ],
                [
                  "Period length",
                  t("{n} days", { n: Math.round(d.stats.periodLength) }),
                ],
                [
                  "Pattern",
                  d.stats.isRegular
                    ? t("Regular")
                    : `±${t("{n} days", { n: d.stats.variability })}`,
                ],
              ].map(([k, v]) => (
                <div key={k} className="hv-card p-3">
                  <p className="text-xs font-bold text-slate">{t(k)}</p>
                  <p className="text-sm font-extrabold">{v}</p>
                </div>
              ))}
            </div>
            <div className="hv-card divide-y divide-line">
              {d.periods.slice(0, 12).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  disabled={!subject}
                  onClick={() => ed.edit(p)}
                  className="tap flex w-full items-center gap-3 p-3 text-left"
                >
                  <IconTile
                    slug="drop"
                    size="sm"
                    bg="var(--color-blush)"
                    fg="var(--color-terra)"
                  />
                  <span className="flex-1 text-sm font-semibold">
                    {formatDay(p.startedOn, true)}
                    {p.endedOn && ` – ${formatDay(p.endedOn)}`}
                  </span>
                  {p.note && (
                    <span className="truncate text-xs text-slate">
                      {p.note}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </>
        )}
      </QueryView>
      <FormSheet
        open={ed.open}
        onClose={ed.close}
        title={ed.item ? "Edit period" : "Log a period"}
        fields={[
          {
            name: "startedOn",
            label: "Start",
            type: "date",
            required: true,
            half: true,
          },
          { name: "endedOn", label: "End", type: "date", half: true },
          { name: "note", label: "Note" },
        ]}
        initial={ed.item ?? {}}
        onSubmit={ed.item ? form.update(ed.item.id) : form.create}
        onDelete={ed.item ? remove(ed.item.id) : undefined}
      />
    </>
  );
}

const PROTECTION: Record<Intimacy["protection"], string> = {
  not_recorded: "—",
  protected: "Protected",
  unprotected: "Unprotected",
};

function IntimacyLog() {
  const { today } = useToday();
  const list = useIntimacyAll();
  const form = useIntimacyForm();
  const remove = useIntimacyDelete();
  const ed = useEditor<Intimacy>();
  return (
    <>
      <Section
        title="Intimate moments (90 days)"
        action={
          <button
            type="button"
            onClick={() => ed.create()}
            className="text-xs font-bold text-forest"
          >
            + {t("Log")}
          </button>
        }
      />
      <QueryView
        query={list}
        empty="Nothing logged yet. Only the two of you can see this."
      >
        {(rows) => (
          <div className="hv-card divide-y divide-line">
            {rows.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => ed.edit(r)}
                className="tap flex w-full items-center gap-3 p-3 text-left"
              >
                <HeartIcon className="h-5 w-5 text-[#B5546F]" weight="fill" />
                <span className="flex-1 text-sm font-semibold">
                  {formatDay(r.occurredOn, true)}
                </span>
                <span className="text-xs text-slate">
                  {t(PROTECTION[r.protection])}
                </span>
              </button>
            ))}
          </div>
        )}
      </QueryView>
      <FormSheet
        open={ed.open}
        onClose={ed.close}
        title={ed.item ? "Edit entry" : "Log a moment"}
        fields={[
          {
            name: "occurredOn",
            label: "Date",
            type: "date",
            required: true,
          },
          {
            name: "protection",
            label: "Protection",
            type: "select",
            required: true,
            options: (Object.keys(PROTECTION) as Intimacy["protection"][]).map(
              (k) => ({
                value: k,
                label: k === "not_recorded" ? "Not recorded" : PROTECTION[k],
              }),
            ),
          },
          { name: "note", label: "Note" },
        ]}
        initial={ed.item ?? { occurredOn: today, protection: "not_recorded" }}
        onSubmit={ed.item ? form.update(ed.item.id) : form.create}
        onDelete={ed.item ? remove(ed.item.id) : undefined}
      />
    </>
  );
}

/* ---------- Reminders + settings ---------- */

function RemindersTab({ data }: { data: TodayData }) {
  const { today } = useToday();
  const f = data.forecast!;
  const save = useProfileForm();
  const stop = useProfileStop();
  const [edit, setEdit] = useState(false);
  const confirmStop = async () => {
    if (
      await confirmAlert({
        title: t("Stop tracking?"),
        text: t(
          "This deletes the cycle profile and every logged period, note and intimate moment for both of you. It can't be undone.",
        ),
        confirmButtonText: "Stop and delete everything",
        confirmButtonColor: "error",
        cancelButtonText: "Keep tracking",
      })
    )
      await stop();
  };
  const subject = data.profile.role === "subject";
  const diff = (day: string) =>
    Math.round(
      (new Date(`${day}T00:00:00`).getTime() -
        new Date(`${today}T00:00:00`).getTime()) /
        864e5,
    );
  const rows: [string, string, string][] = [
    ["Next period", f.nextPeriodOn, "drop"],
    ...(f.pmsStartsOn
      ? [["PMS starts", f.pmsStartsOn, "cloud"] as [string, string, string]]
      : []),
    ...(f.fertileWindow
      ? [
          ["Fertile window starts", f.fertileWindow.from, "plant"] as [
            string,
            string,
            string,
          ],
        ]
      : []),
    ...(f.nextOvulationOn
      ? [
          ["Expected ovulation", f.nextOvulationOn, "sun"] as [
            string,
            string,
            string,
          ],
        ]
      : []),
  ];
  rows.sort((a, b) => a[1].localeCompare(b[1]));
  return (
    <>
      <div className="hv-card divide-y divide-line">
        {rows.map(([label, day, icon]) => (
          <div key={label} className="flex items-center gap-3 p-3.5">
            <IconTile slug={icon} size="sm" />
            <span className="flex-1">
              <b className="block text-sm">{t(label)}</b>
              <span className="text-xs text-slate">{formatDay(day)}</span>
            </span>
            <Chip className={tone.outline}>{relativeDays(diff(day))}</Chip>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-slate">
        {t(
          "Your partner gets a notification when you send the heads-up ({n} days before the period).",
          { n: data.profile.headsUpDays },
        )}
      </p>
      {subject && (
        <>
          <Section title="Cycle settings" />
          <div className="hv-card p-4 text-sm">
            <p>
              {t("Cycle {c} days · period {p} days · partner sees {what}", {
                c: data.profile.cycleLength,
                p: data.profile.periodLength,
                what:
                  data.profile.partnerAccess === "full"
                    ? t("everything")
                    : t("the guide only"),
              })}
            </p>
            <ActionButton
              variant="ghost"
              block
              onClick={() => setEdit(true)}
              className="mt-3"
            >
              {t("Edit")}
            </ActionButton>
          </div>
          <button
            type="button"
            onClick={confirmStop}
            className="tap mx-auto mt-6 block text-xs font-bold text-terra underline underline-offset-2"
          >
            {t("Stop tracking")}
          </button>
          <FormSheet
            open={edit}
            onClose={() => setEdit(false)}
            title="Cycle settings"
            fields={settingsFields}
            initial={data.profile}
            onSubmit={(v) => save(numbers(v))}
          />
        </>
      )}
    </>
  );
}
