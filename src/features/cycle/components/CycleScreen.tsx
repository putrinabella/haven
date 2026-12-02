"use client";
import { useState } from "react";
import {
  CheckCircleIcon,
  DropIcon,
  HeartIcon,
  LockSimpleIcon,
  PaperPlaneTiltIcon,
  XCircleIcon,
} from "@phosphor-icons/react";
import { useMemberOptions } from "@/features/household/api";
import { useEditor } from "@/shared/hooks/use-resource";
import { useToday } from "@/shared/hooks/use-today";
import { SubTabs, useSubTab } from "@/shared/layout/SubTabs";
import { FormSheet, type Field } from "@/shared/ui/form";
import {
  Check,
  Chip,
  IconTile,
  Loading,
  QueryView,
  Section,
  btn,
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
  useCycleCrud,
  useCycleToday,
  useIntimacy,
  usePeriods,
  useProfile,
  type DayLog,
  type Intimacy,
  type Period,
  type Profile,
  type TodayData,
} from "../api";

const settingsFields: Field[] = [
  {
    name: "cycleLength",
    label: "Panjang siklus (hari)",
    type: "number",
    min: 21,
    max: 45,
    required: true,
    half: true,
  },
  {
    name: "periodLength",
    label: "Lama haid (hari)",
    type: "number",
    min: 2,
    max: 10,
    required: true,
    half: true,
  },
  {
    name: "headsUpDays",
    label: "Heads-up sebelum haid (hari)",
    type: "number",
    min: 1,
    max: 7,
    required: true,
  },
  {
    name: "partnerAccess",
    label: "Yang bisa dilihat pasangan",
    type: "select",
    required: true,
    options: [
      {
        value: "guide_only",
        label: "Panduan saja (tanpa detail kesuburan & log)",
      },
      { value: "full", label: "Semua" },
    ],
  },
  {
    name: "goal",
    label: "Tujuan",
    type: "select",
    required: true,
    options: [
      { value: "track", label: "Sekadar memantau" },
      { value: "conceive", label: "Program hamil" },
      { value: "avoid", label: "Menunda kehamilan" },
    ],
  },
];
const numbers = (v: Record<string, unknown>) => ({
  ...v,
  cycleLength: Number(v.cycleLength),
  periodLength: Number(v.periodLength),
  headsUpDays: Number(v.headsUpDays),
});

export function CycleScreen() {
  const profile = useProfile();
  const today = useCycleToday(!!profile.data);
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
              <PhaseCard data={d} />
              <div className="mt-3 lg:mt-0">
                {tab === "phase" && <TodayTab data={d} />}
                {tab === "guide" && <GuideTab data={d} />}
                {tab === "log" && <LogTab data={d} />}
                {tab === "rem" && <RemindersTab data={d} />}
              </div>
            </div>
          )
        }
      </QueryView>
      <p className="mt-6 px-4 text-center text-[11px] text-slate">
        Perkiraan dari kalender, bukan alat medis dan bukan alat kontrasepsi.
      </p>
    </div>
  );
}

/* ---------- Setup ---------- */

function Setup() {
  const { today } = useToday();
  const crud = useCycleCrud("/cycle/profile");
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
        <h2 className="mt-3 text-lg font-extrabold">Pantau siklus berdua</h2>
        <p className="mt-1 text-sm text-slate">
          Yang mengisi data haid adalah yang dipantau siklusnya. Pasangan
          otomatis mendapat panduan harian tanpa melihat detail yang tidak kamu
          bagikan.
        </p>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={`${btn.primary} mt-4 w-full py-3`}
        >
          Mulai catat siklusku
        </button>
      </div>
      <FormSheet
        open={open}
        onClose={() => setOpen(false)}
        title="Mulai catat siklus"
        fields={[
          {
            name: "lastPeriodStartedOn",
            label: "Hari pertama haid terakhir",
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
        submitLabel="Mulai"
        onSubmit={(v) =>
          crud.action("PUT", "", numbers(v), "Siklus mulai dicatat")
        }
      />
    </div>
  );
}

function NoPeriodYet({ profile }: { profile: Profile }) {
  const { today } = useToday();
  const crud = useCycleCrud("/cycle/periods");
  return (
    <div className="hv-card mt-2 p-6 text-center">
      <p className="font-bold">Belum ada data haid.</p>
      {profile.role === "subject" ? (
        <button
          type="button"
          onClick={() => crud.create({ startedOn: today })}
          className={`${btn.primary} mt-3`}
        >
          Haid mulai hari ini
        </button>
      ) : (
        <p className="mt-1 text-sm text-slate">
          Pasanganmu belum mencatat haid pertamanya.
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
            <span className="text-[10px] font-bold text-slate">
              hari ke / {f.today.cycleLength}
            </span>
          </span>
        </span>
      </div>
      <div className="min-w-0">
        <p className="text-xs font-bold text-slate">Fase {p.name}</p>
        <p className="text-lg font-extrabold" style={{ color: p.color }}>
          {p.tag}
        </p>
        <p className="mt-1 text-sm">
          {f.today.isPeriod ? (
            "Sedang haid"
          ) : (
            <>
              Haid berikutnya{" "}
              <b>{relativeDays(f.daysUntilNextPeriod).toLowerCase()}</b>
              <span className="block text-xs text-slate">
                {formatDay(f.nextPeriodOn)}
              </span>
            </>
          )}
        </p>
        {f.isAlert && (
          <Chip className={`mt-2 ${tone.bad}`}>Mode lembut aktif</Chip>
        )}
      </div>
    </div>
  );
}

/* ---------- Today ---------- */

function TodayTab({ data }: { data: TodayData }) {
  const { today } = useToday();
  const f = data.forecast!;
  const p = PHASES[f.today.phase];
  const periods = useCycleCrud("/cycle/periods");
  const headsUp = useCycleCrud("/cycle/heads-up");
  const subject = data.profile.role === "subject";
  const sent = data.profile.headsUpSentFor === f.nextPeriodOn;
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
        {[
          ["Yang dirasakan", p.feel, "heart"],
          ["Kulit", p.skin, "sparkle"],
          ["Self-care", p.self, "flower-lotus"],
        ].map(([title, text, icon]) => (
          <div key={title} className="hv-card flex gap-3 p-4">
            <IconTile slug={icon} size="sm" bg={p.bg} fg={p.color} />
            <span>
              <b className="block text-sm">{title}</b>
              <span className="text-sm text-slate">{text}</span>
            </span>
          </div>
        ))}
      </div>
      {f.fertileWindow && f.today.chance && (
        <div className="hv-card mt-3 p-4">
          <div className="flex items-center justify-between">
            <b className="text-sm">Peluang kehamilan hari ini</b>
            <Chip className={CHANCE[f.today.chance][1]}>
              {CHANCE[f.today.chance][0]}
            </Chip>
          </div>
          <p className="mt-1 text-xs text-slate">
            Masa subur {formatDay(f.fertileWindow.from)} –{" "}
            {formatDay(f.fertileWindow.to)}
            {f.nextOvulationOn && ` · ovulasi ±${formatDay(f.nextOvulationOn)}`}
          </p>
        </div>
      )}
      {subject && (
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {!f.today.isPeriod && (
            <button
              type="button"
              onClick={() => periods.create({ startedOn: today })}
              className={`${btn.soft} py-3`}
            >
              <DropIcon className="h-4 w-4 text-terra" weight="fill" /> Haid
              mulai hari ini
            </button>
          )}
          {(f.isAlert || f.isHeadsUp) && (
            <button
              type="button"
              disabled={sent}
              onClick={() =>
                headsUp.action(
                  "POST",
                  "",
                  { today },
                  "Heads-up terkirim ke pasangan",
                )
              }
              className={`${btn.primary} py-3`}
            >
              <PaperPlaneTiltIcon className="h-4 w-4" />{" "}
              {sent ? "Heads-up sudah dikirim" : "Kirim heads-up ke pasangan"}
            </button>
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
  const crud = useCycleCrud("/cycle/care");
  const { nameOf } = useMemberOptions();
  const care = data.care;
  const done = care?.items.filter((i) => i.checked).length ?? 0;
  return (
    <>
      <div className="hv-card p-4">
        <b className="text-base">{g.title}</b>
        <ul className="mt-3 space-y-2">
          {g.do.map((x) => (
            <li key={x} className="flex gap-2 text-sm">
              <CheckCircleIcon
                className="mt-0.5 h-4 w-4 flex-none text-forest"
                weight="fill"
              />{" "}
              {x}
            </li>
          ))}
          {g.dont.map((x) => (
            <li key={x} className="flex gap-2 text-sm text-slate">
              <XCircleIcon
                className="mt-0.5 h-4 w-4 flex-none text-terra"
                weight="fill"
              />{" "}
              {x}
            </li>
          ))}
        </ul>
      </div>
      {care && (
        <>
          <Section
            title="Checklist perhatian"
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
                  crud.action(
                    "PUT",
                    `/${i.item}`,
                    { cycleKey: care.cycleKey, checked: !i.checked },
                    i.checked ? null : "Manis sekali 💚",
                  )
                }
                className="tap flex w-full items-center gap-3 p-2.5 text-left"
              >
                <Check on={i.checked} />
                <span
                  className={`flex-1 text-sm font-semibold ${i.checked ? "strike" : ""}`}
                >
                  {CARE_LABEL[i.item][0]}
                </span>
                {i.checked && (
                  <span className="text-[11px] text-slate">
                    {nameOf(i.checkedBy)}
                  </span>
                )}
              </button>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-slate">
            Checklist dimulai ulang setiap siklus.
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
          Pasanganmu hanya membagikan panduan. Log harian dan riwayat haid tetap
          pribadi.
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
  const crud = useCycleCrud("/cycle/logs");
  const [note, setNote] = useState(log?.note ?? "");
  const save = (patch: Partial<DayLog>) =>
    crud.action("PUT", `/${today}`, patch, "Tersimpan");
  const chips = <T extends string>(
    list: [T, string][],
    on: (v: T) => boolean,
    onClick: (v: T) => void,
  ) => (
    <div className="flex flex-wrap gap-2">
      {list.map(([v, label]) => (
        <button
          key={v}
          type="button"
          onClick={() => onClick(v)}
          className={`tap rounded-full border px-3.5 py-2 text-sm font-bold ${on(v) ? "border-forest bg-forest text-white" : "border-line bg-surf text-slate"}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
  const symptoms = log?.symptoms ?? [];
  return (
    <div className="hv-card space-y-4 p-4">
      <b className="block">Catatan hari ini</b>
      <div>
        <p className="mb-2 text-xs font-bold text-slate">Darah haid</p>
        {chips(
          FLOWS,
          (v) => log?.flow === v,
          (v) => save({ flow: log?.flow === v ? null : v }),
        )}
      </div>
      <div>
        <p className="mb-2 text-xs font-bold text-slate">Mood</p>
        {chips(
          MOODS,
          (v) => log?.mood === v,
          (v) => save({ mood: log?.mood === v ? null : v }),
        )}
      </div>
      <div>
        <p className="mb-2 text-xs font-bold text-slate">Keluhan</p>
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
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Catatan…"
          className="min-w-0 flex-1 rounded-2xl border border-line bg-surf px-3.5 py-2.5 text-sm outline-none focus:border-forest"
        />
        <button
          type="button"
          onClick={() => save({ note: note.trim() || null })}
          className={btn.primary}
        >
          Simpan
        </button>
      </div>
    </div>
  );
}

function Periods({ subject }: { subject: boolean }) {
  const periods = usePeriods(true);
  const crud = useCycleCrud("/cycle/periods");
  const ed = useEditor<Period>();
  return (
    <>
      <Section
        title="Riwayat haid"
        action={
          subject ? (
            <button
              type="button"
              onClick={() => ed.create()}
              className="text-xs font-bold text-forest"
            >
              + Tambah
            </button>
          ) : undefined
        }
      />
      <QueryView
        query={periods}
        isEmpty={(d) => !d.periods.length}
        empty="Belum ada riwayat."
      >
        {(d) => (
          <>
            <div className="mb-3 grid grid-cols-3 gap-2.5">
              {[
                ["Rata-rata", `${Math.round(d.stats.averageLength)} hari`],
                ["Lama haid", `${Math.round(d.stats.periodLength)} hari`],
                [
                  "Pola",
                  d.stats.isRegular
                    ? "Teratur"
                    : `±${d.stats.variability} hari`,
                ],
              ].map(([k, v]) => (
                <div key={k} className="hv-card p-3">
                  <p className="text-[11px] font-bold text-slate">{k}</p>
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
        title={ed.item ? "Ubah haid" : "Catat haid"}
        fields={[
          {
            name: "startedOn",
            label: "Mulai",
            type: "date",
            required: true,
            half: true,
          },
          { name: "endedOn", label: "Selesai", type: "date", half: true },
          { name: "note", label: "Catatan" },
        ]}
        initial={ed.item ?? {}}
        onSubmit={ed.item ? crud.update(ed.item.id) : crud.create}
        onDelete={ed.item ? crud.remove(ed.item.id) : undefined}
      />
    </>
  );
}

const PROTECTION: Record<Intimacy["protection"], string> = {
  not_recorded: "—",
  protected: "Pakai pengaman",
  unprotected: "Tanpa pengaman",
};

function IntimacyLog() {
  const { today } = useToday();
  const list = useIntimacy(true);
  const crud = useCycleCrud("/cycle/intimacy");
  const ed = useEditor<Intimacy>();
  return (
    <>
      <Section
        title="Momen intim (90 hari)"
        action={
          <button
            type="button"
            onClick={() => ed.create()}
            className="text-xs font-bold text-forest"
          >
            + Catat
          </button>
        }
      />
      <QueryView
        query={list}
        empty="Belum ada catatan. Hanya kalian berdua yang bisa melihat ini."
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
                  {PROTECTION[r.protection]}
                </span>
              </button>
            ))}
          </div>
        )}
      </QueryView>
      <FormSheet
        open={ed.open}
        onClose={ed.close}
        title={ed.item ? "Ubah catatan" : "Catat momen"}
        fields={[
          {
            name: "occurredOn",
            label: "Tanggal",
            type: "date",
            required: true,
          },
          {
            name: "protection",
            label: "Pengaman",
            type: "select",
            required: true,
            options: (Object.keys(PROTECTION) as Intimacy["protection"][]).map(
              (k) => ({
                value: k,
                label: k === "not_recorded" ? "Tidak dicatat" : PROTECTION[k],
              }),
            ),
          },
          { name: "note", label: "Catatan" },
        ]}
        initial={ed.item ?? { occurredOn: today, protection: "not_recorded" }}
        // No PATCH for this log: an edit replaces the entry.
        onSubmit={(v) =>
          ed.item
            ? crud
                .action("DELETE", `/${ed.item.id}`, undefined, null)
                .then(() => crud.create(v))
            : crud.create(v)
        }
        onDelete={ed.item ? crud.remove(ed.item.id) : undefined}
      />
    </>
  );
}

/* ---------- Reminders + settings ---------- */

function RemindersTab({ data }: { data: TodayData }) {
  const { today } = useToday();
  const f = data.forecast!;
  const crud = useCycleCrud("/cycle/profile");
  const [edit, setEdit] = useState(false);
  const [confirmStop, setConfirmStop] = useState(false);
  const subject = data.profile.role === "subject";
  const diff = (day: string) =>
    Math.round(
      (new Date(`${day}T00:00:00`).getTime() -
        new Date(`${today}T00:00:00`).getTime()) /
        864e5,
    );
  const rows: [string, string, string][] = [
    ["Haid berikutnya", f.nextPeriodOn, "drop"],
    ...(f.pmsStartsOn
      ? [["PMS mulai", f.pmsStartsOn, "cloud"] as [string, string, string]]
      : []),
    ...(f.fertileWindow
      ? [
          ["Masa subur mulai", f.fertileWindow.from, "plant"] as [
            string,
            string,
            string,
          ],
        ]
      : []),
    ...(f.nextOvulationOn
      ? [
          ["Perkiraan ovulasi", f.nextOvulationOn, "sun"] as [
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
              <b className="block text-sm">{label}</b>
              <span className="text-xs text-slate">{formatDay(day)}</span>
            </span>
            <Chip className={tone.outline}>{relativeDays(diff(day))}</Chip>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-slate">
        Pasangan mendapat notifikasi saat kamu mengirim heads-up (
        {data.profile.headsUpDays} hari sebelum haid).
      </p>
      {subject && (
        <>
          <Section title="Pengaturan siklus" />
          <div className="hv-card p-4 text-sm">
            <p>
              Siklus {data.profile.cycleLength} hari · haid{" "}
              {data.profile.periodLength} hari · pasangan melihat{" "}
              {data.profile.partnerAccess === "full" ? "semua" : "panduan saja"}
            </p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() => setEdit(true)}
                className={`${btn.ghost} flex-1`}
              >
                Ubah
              </button>
              <button
                type="button"
                onClick={() =>
                  confirmStop
                    ? crud.action(
                        "DELETE",
                        "",
                        undefined,
                        "Pemantauan dihentikan",
                      )
                    : setConfirmStop(true)
                }
                className={`${btn.danger} flex-1`}
              >
                {confirmStop ? "Yakin? Semua data hilang" : "Berhenti memantau"}
              </button>
            </div>
          </div>
          <FormSheet
            open={edit}
            onClose={() => setEdit(false)}
            title="Pengaturan siklus"
            fields={settingsFields}
            initial={data.profile}
            onSubmit={(v) => crud.action("PUT", "", numbers(v), "Tersimpan")}
          />
        </>
      )}
    </>
  );
}
