"use client";
import Link from "next/link";
import {
  BasketIcon,
  CaretRightIcon,
  CookingPotIcon,
  DropIcon,
  ForkKnifeIcon,
  HeartIcon,
  MoonStarsIcon,
  NotePencilIcon,
  PlantIcon,
  ReceiptIcon,
  SparkleIcon,
  SunIcon,
  WalletIcon,
  WarningIcon,
  type Icon,
} from "@phosphor-icons/react";
import IconRenderer from "@/shared/components/IconRenderer";
import { ShellSkeleton } from "@/shared/layout/HouseholdGate";
import { InstallCard } from "@/shared/pwa/InstallCard";
import {
  formatDay,
  formatMoney,
  monthName,
  percent,
  relativeDays,
  timeAgo,
} from "@/shared/utils/format";
import { useHome, type HomeData } from "../api";
import { TaskSnapshot } from "./TaskSnapshot";

export function HomeScreen() {
  const { data, isLoading, isError, refetch } = useHome();
  if (isLoading) return <ShellSkeleton />;
  if (isError || !data)
    return (
      <div className="hv-card mt-4 p-6 text-center">
        <p className="font-bold">Beranda gagal dimuat.</p>
        <button
          type="button"
          onClick={() => refetch()}
          className="tap mt-3 rounded-full bg-forest px-5 py-2.5 text-sm font-bold text-white"
        >
          Coba lagi
        </button>
      </div>
    );

  return (
    <div className="fade-in lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start lg:gap-6">
      <div>
        <Hero data={data} />
        <InstallCard compact />
        <Shortcuts />
        <CycleMini cycle={data.cycle} />
        <DinnerMini dinner={data.dinner} />
        <BillsMini bills={data.bills} />
        <MoneyMini data={data} />
      </div>
      <div>
        <Section
          title="Today’s Snapshot"
          action={
            <Link href="/life" className="text-xs font-bold text-forest">
              {data.tasks.length} tersisa
            </Link>
          }
        />
        <TaskSnapshot tasks={data.tasks} />
        <BeautyMini beauty={data.beauty} />
        <Section title="Recent Activity" />
        <Activity items={data.activity} />
      </div>
    </div>
  );
}

function Section({
  title,
  action,
}: {
  title: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mt-6 mb-2.5 flex items-center justify-between lg:first:mt-0">
      <h3 className="text-[15px] font-extrabold">{title}</h3>
      {action}
    </div>
  );
}

function MiniCard({
  href,
  icon: I,
  iconBg,
  iconFg,
  eyebrow,
  title,
  sub,
  tone,
}: {
  href: string;
  icon: Icon;
  iconBg: string;
  iconFg: string;
  eyebrow?: string;
  title: string;
  sub?: string;
  tone?: React.CSSProperties;
}) {
  return (
    <Link
      href={href}
      className="tap hv-card mt-3 flex w-full items-center gap-3 p-4 text-left"
      style={tone}
    >
      <span
        className="grid h-11 w-11 flex-none place-items-center rounded-2xl"
        style={{ background: iconBg, color: iconFg }}
      >
        <I className="h-6 w-6" />
      </span>
      <span className="min-w-0 flex-1">
        {eyebrow && (
          <p className="text-[11px] font-bold text-slate">{eyebrow}</p>
        )}
        <b className="block truncate text-sm">{title}</b>
        {sub && <span className="text-xs text-slate">{sub}</span>}
      </span>
      <CaretRightIcon className="h-4 w-4 flex-none text-slate" />
    </Link>
  );
}

function Hero({ data }: { data: HomeData }) {
  const main =
    data.netWorth.find((n) => n.currency === data.budget.currency) ??
    data.netWorth[0];
  const { budget, nextAnniversary: ann } = data;
  return (
    <div
      className="rounded-[28px] p-5 text-white"
      style={{
        background:
          "radial-gradient(circle at 92% 10%,rgba(255,255,255,.18) 0 13%,transparent 14%),radial-gradient(circle at 78% 95%,rgba(199,214,189,.28) 0 11%,transparent 12%),linear-gradient(150deg,#4A7A52,#2F5237)",
      }}
    >
      <p className="text-xs font-semibold text-white/70">
        Saldo gabungan rumah tangga
      </p>
      <p className="mt-1 text-3xl font-extrabold tabular-nums">
        {formatMoney(main?.balance ?? 0, main?.currency ?? "IDR")}
      </p>
      {data.netWorth.length > 1 && (
        <p className="mt-0.5 text-xs text-white/70">
          {data.netWorth
            .filter((n) => n !== main)
            .map((n) => formatMoney(n.balance, n.currency))
            .join(" · ")}
        </p>
      )}
      <div className="mt-4 flex justify-between text-xs font-semibold">
        <span>Budget {monthName(data.today)}</span>
        <span className="tabular-nums">
          {formatMoney(budget.spent, budget.currency)} /{" "}
          {formatMoney(budget.amount, budget.currency)}
        </span>
      </div>
      <div
        className="bar mt-1.5"
        style={{ background: "rgba(255,255,255,.2)" }}
      >
        <i
          style={{
            width: `${percent(budget.spent, budget.amount)}%`,
            background: "#C7D6BD",
          }}
        />
      </div>
      {ann ? (
        <Link
          href="/life?tab=events"
          className="tap mt-4 flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left"
          style={{ background: "rgba(255,255,255,.14)" }}
        >
          <HeartIcon className="h-5 w-5 flex-none" weight="fill" />
          <span className="min-w-0 flex-1 text-sm font-bold">
            <span className="block truncate">
              {ann.title}
              {ann.years > 0 ? ` ke-${ann.years}` : ""}
            </span>
            <span className="text-xs font-medium text-white/70">
              {formatDay(ann.on, true)}
            </span>
          </span>
          <span className="text-right">
            <b className="block text-2xl leading-none">{ann.daysUntil}</b>
            <span className="text-[10px] text-white/70">
              {ann.daysUntil === 0 ? "hari ini" : "hari lagi"}
            </span>
          </span>
        </Link>
      ) : (
        <Link
          href="/life?tab=events"
          className="tap mt-4 flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-bold"
          style={{ background: "rgba(255,255,255,.14)" }}
        >
          <HeartIcon className="h-5 w-5" />
          Tambahkan tanggal jadian atau anniversary
        </Link>
      )}
    </div>
  );
}

const SHORTCUTS: [
  label: string,
  Icon: Icon,
  href: string,
  bg: string,
  fg: string,
][] = [
  ["Beauty", SparkleIcon, "/beauty", "#F6E0D8", "#C86D51"],
  ["Food", ForkKnifeIcon, "/food", "#F3E6CC", "#8A6420"],
  ["Buy List", BasketIcon, "/life?tab=buy", "#DDE6D3", "#3F6B47"],
  ["Notes", NotePencilIcon, "/life?tab=notes", "#E9ECE6", "#68706A"],
];

function Shortcuts() {
  return (
    <div className="mt-4 grid grid-cols-4 gap-2.5">
      {SHORTCUTS.map(([label, I, href, bg, fg]) => (
        <Link
          key={label}
          href={href}
          className="tap flex flex-col items-center gap-1.5"
        >
          <span
            className="grid h-14 w-14 place-items-center rounded-[20px]"
            style={{ background: bg, color: fg }}
          >
            <I className="h-6 w-6" />
          </span>
          <span className="text-[11px] font-bold">{label}</span>
        </Link>
      ))}
    </div>
  );
}

const PHASE: Record<
  string,
  { name: string; Icon: Icon; color: string; bg: string }
> = {
  menstrual: {
    name: "Menstrual",
    Icon: DropIcon,
    color: "#C86D51",
    bg: "#F6E0D8",
  },
  follicular: {
    name: "Follicular",
    Icon: PlantIcon,
    color: "#3F6B47",
    bg: "#DDE6D3",
  },
  ovulation: {
    name: "Ovulasi",
    Icon: SunIcon,
    color: "#D4A359",
    bg: "#F3E6CC",
  },
  luteal: {
    name: "Luteal",
    Icon: MoonStarsIcon,
    color: "#68706A",
    bg: "#E9ECE6",
  },
};

function CycleMini({ cycle }: { cycle: HomeData["cycle"] }) {
  const f = cycle?.forecast;
  if (!cycle || !f?.today) {
    return (
      <MiniCard
        href="/cycle"
        icon={DropIcon}
        iconBg="#F6E0D8"
        iconFg="#C86D51"
        title="Mulai pantau siklus"
        sub="Prediksi haid dan panduan untuk pasangan"
      />
    );
  }
  const P = PHASE[f.today.phase] ?? PHASE.follicular;
  const partner = cycle.role === "partner";
  const days = f.daysUntilNextPeriod ?? 0;
  const sub = f.today.isPeriod
    ? partner
      ? "Sedang haid. Lihat panduan untukmu"
      : "Sedang haid. Istirahat yang cukup"
    : `Haid berikutnya ${relativeDays(days).toLowerCase()}${f.nextPeriodOn ? ` · ${formatDay(f.nextPeriodOn)}` : ""}`;
  return (
    <Link
      href={f.isAlert ? "/cycle?tab=guide" : "/cycle"}
      className="tap hv-card mt-3 flex w-full items-center gap-3 p-4 text-left"
      style={f.isAlert ? { background: P.bg } : undefined}
    >
      <span
        className="grid h-11 w-11 flex-none place-items-center rounded-2xl text-white"
        style={{ background: P.color }}
      >
        <P.Icon className="h-6 w-6" />
      </span>
      <span className="min-w-0 flex-1">
        <b className="block text-sm">
          Siklus hari ke-{f.today.cycleDay} · {P.name}
        </b>
        <span className="text-xs text-slate">{sub}</span>
      </span>
      <CaretRightIcon className="h-4 w-4 text-slate" />
    </Link>
  );
}

function DinnerMini({ dinner }: { dinner: HomeData["dinner"] }) {
  return (
    <MiniCard
      href="/food?tab=plan"
      icon={CookingPotIcon}
      iconBg="#F3E6CC"
      iconFg="#D4A359"
      eyebrow="Makan malam hari ini"
      title={
        dinner
          ? (dinner.recipeName ?? dinner.note ?? "Menu tersimpan")
          : "Belum ada menu malam ini"
      }
      sub={
        dinner
          ? "Lihat bahan dan resep"
          : "Pilih dari resep atau isi otomatis dari pantry"
      }
    />
  );
}

const BILL_CHIP: Record<
  HomeData["bills"][number]["status"],
  [label: (d: number) => string, cls: string]
> = {
  overdue: [(d) => `Telat ${-d} hari`, "bg-blush text-terra"],
  due_today: [() => "Hari ini", "bg-blush text-terra"],
  due_soon: [
    (d) => (d === 1 ? "Besok" : `${d} hari lagi`),
    "bg-butter text-gold-ink",
  ],
  upcoming: [(d) => `${d} hari lagi`, "bg-sage/50 text-forest"],
  paid: [() => "Lunas", "bg-sage/50 text-forest"],
};

function BillsMini({ bills }: { bills: HomeData["bills"] }) {
  if (!bills.length) return null;
  const urgent = bills.some(
    (b) =>
      b.status === "overdue" || b.status === "due_today" || b.daysUntil <= 1,
  );
  return (
    <Link
      href="/finance?tab=bills"
      className="tap hv-card mt-3 block w-full p-4 text-left"
      style={
        urgent ? { background: "#FDF4F0", borderColor: "#F0C9BC" } : undefined
      }
    >
      <div className="mb-1 flex items-center justify-between">
        <b className="flex items-center gap-2 text-sm">
          <ReceiptIcon className="h-4 w-4 text-terra" />
          Tagihan mendatang
        </b>
        <CaretRightIcon className="h-4 w-4 text-slate" />
      </div>
      {bills.map((b) => {
        const [label, cls] = BILL_CHIP[b.status];
        return (
          <div key={b.id} className="flex items-center gap-2 py-1.5 text-sm">
            <span className="flex-1 truncate font-semibold">{b.name}</span>
            <span className="text-xs text-slate tabular-nums">
              {formatMoney(b.amount)}
            </span>
            <span
              className={`rounded-full px-2 py-1 text-[11px] font-bold ${cls}`}
            >
              {label(b.daysUntil)}
            </span>
          </div>
        );
      })}
    </Link>
  );
}

function MoneyMini({ data }: { data: HomeData }) {
  const { money, budget } = data;
  const left = Math.max(0, Number(budget.left));
  return (
    <MiniCard
      href="/finance?tab=money"
      icon={WalletIcon}
      iconBg="rgba(199,214,189,.5)"
      iconFg="#3F6B47"
      title="Dana rumah dan uang saku"
      sub={`Sisa anggaran ${formatMoney(left, budget.currency)} · pemasukan ${formatMoney(money.incomeReceived, money.currency)} dari ${formatMoney(money.incomeExpected, money.currency)}`}
    />
  );
}

function BeautyMini({ beauty }: { beauty: HomeData["beauty"] }) {
  if (!beauty.lowCount && !beauty.expiringCount) return null;
  const parts = [
    beauty.lowCount ? `${beauty.lowCount} produk hampir habis` : null,
    beauty.expiringCount ? `${beauty.expiringCount} segera kedaluwarsa` : null,
  ].filter(Boolean);
  return (
    <Link
      href="/beauty"
      className="tap hv-card mt-3 flex items-center gap-3 p-3.5 text-left"
    >
      <span className="grid h-10 w-10 flex-none place-items-center rounded-2xl bg-blush text-terra">
        <WarningIcon className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1 text-sm font-bold">
        {parts.join(" · ")}
        <span className="block truncate text-xs font-medium text-slate">
          {beauty.low.map((b) => `${b.brand} ${b.name}`).join(", ")}
        </span>
      </span>
      <CaretRightIcon className="h-4 w-4 text-slate" />
    </Link>
  );
}

function Activity({ items }: { items: HomeData["activity"] }) {
  if (!items.length)
    return (
      <div className="hv-card p-4 text-center text-sm text-slate">
        Belum ada aktivitas. Mulai catat sesuatu!
      </div>
    );
  return (
    <div className="hv-card space-y-4 p-4">
      {items.map((a) => (
        <div key={a.id} className="flex items-center gap-3">
          <span className="grid h-8 w-8 flex-none place-items-center rounded-full bg-sage/50 text-forest">
            <IconRenderer
              name={a.iconSlug || "sparkle"}
              size={16}
              weight="regular"
            />
          </span>
          <span className="min-w-0 flex-1 text-sm font-medium">
            {a.title}
            {a.actorName && (
              <span className="block text-[11px] text-slate">
                {a.actorName}
              </span>
            )}
          </span>
          <span className="flex-none text-[11px] text-slate">
            {timeAgo(a.createdAt)}
          </span>
        </div>
      ))}
    </div>
  );
}
