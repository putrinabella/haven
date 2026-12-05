"use client";
import { TabBoundary } from "@/shared/ui/TabBoundary";
import { t } from "@/shared/i18n";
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
import { ActivityList } from "./ActivityList";
import { ShellSkeleton } from "@/shared/layout/HouseholdGate";
import { InstallCard } from "@/shared/pwa/InstallCard";
import {
  formatDay,
  formatMoney,
  monthName,
  percent,
  relativeDays,
} from "@/shared/utils/format";
import { useRecurringRun } from "@/features/finance/recurring/hooks/useRecurringRun";
import { useDashboardAll } from "../dashboard/hooks/useDashboardAll";
import type { HomeData } from "../dashboard/dashboard.types";
import { TaskSnapshot } from "./TaskSnapshot";
import { IndicatorError } from "@/shared/components/IndicatorError";

export function HomeScreen() {
  const { data, isLoading, isError, refetch } = useDashboardAll();
  useRecurringRun();
  if (isLoading) return <ShellSkeleton />;
  if (isError || !data)
    return (
      <IndicatorError
        title="Couldn't load Home."
        onRetry={() => void refetch()}
      />
    );

  return (
    <div className="fade-in lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start lg:gap-6">
      {/* What needs doing today comes first; the rest is for browsing. */}
      <div>
        <Safe>
          <Hero data={data} />
        </Safe>
        <Section
          title="Today’s Snapshot"
          action={
            <Link href="/life" className="text-xs font-bold text-forest">
              {t("{n} left", { n: data.tasks.length })}
            </Link>
          }
        />
        {/* Each card spaces itself from the one above; the first sits right under the heading. */}
        <div className="[&>*:first-child]:mt-0">
          <Safe>
            <BillsMini bills={data.bills} />
          </Safe>
          <Safe>
            <TaskSnapshot tasks={data.tasks} />
          </Safe>
          <Safe>
            <CycleMini cycle={data.cycle} />
          </Safe>
          <Safe>
            <BeautyMini beauty={data.beauty} />
          </Safe>
        </div>
      </div>
      <div>
        <Shortcuts />
        <Safe>
          <DinnerMini dinner={data.dinner} />
        </Safe>
        <Safe>
          <MoneyMini data={data} />
        </Safe>
        <Section
          title="Recent Activity"
          action={
            <Link href="/activity" className="text-xs font-bold text-forest">
              {t("See all")}
            </Link>
          }
        />
        <Safe>
          <Activity items={data.activity} />
        </Safe>
        {/* Useful once, not every morning. */}
        <InstallCard compact />
      </div>
    </div>
  );
}

/** A Home card that fails to render is left out instead of taking the whole page down. */
const Safe = ({ children }: { children: React.ReactNode }) => (
  <TabBoundary fallback={null}>{children}</TabBoundary>
);

function Section({
  title,
  action,
}: {
  title: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mt-6 mb-2.5 flex items-center justify-between lg:first:mt-0">
      <h3 className="text-[15px] font-extrabold">{t(title)}</h3>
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
  children,
}: {
  href: string;
  icon: Icon;
  iconBg: string;
  iconFg: string;
  eyebrow?: string;
  title: string;
  sub?: string;
  tone?: React.CSSProperties;
  children?: React.ReactNode;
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
        {eyebrow && <p className="text-xs font-bold text-slate">{eyebrow}</p>}
        <b className="block truncate text-sm">{title}</b>
        {sub && <span className="text-xs text-slate">{sub}</span>}
        {children}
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
          "radial-gradient(circle at 92% 10%,rgba(255,255,255,.18) 0 13%,transparent 14%),radial-gradient(circle at 78% 95%,rgba(199,214,189,.28) 0 11%,transparent 12%),linear-gradient(150deg,var(--color-forest-soft),var(--color-forest-deep))",
      }}
    >
      <p className="text-xs font-semibold text-white/70">
        {t("Household combined balance")}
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
        <span>{t("Budget {month}", { month: monthName(data.today) })}</span>
        <span className="tabular-nums">
          {t("{amount} left", {
            amount: formatMoney(
              Math.max(0, Number(budget.left)),
              budget.currency,
            ),
          })}
        </span>
      </div>
      <div
        className="bar mt-1.5"
        style={{ background: "rgba(255,255,255,.2)" }}
      >
        <i
          style={{
            width: `${percent(budget.spent, budget.amount)}%`,
            background: "var(--color-sage)",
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
              {ann.years > 0 ? t(" #{n}", { n: ann.years }) : ""}
            </span>
            <span className="text-xs font-medium text-white/70">
              {formatDay(ann.on, true)}
            </span>
          </span>
          <span className="text-right">
            <b className="block text-2xl leading-none">{ann.daysUntil}</b>
            <span className="text-xs text-white/70">
              {ann.daysUntil === 0 ? t("today") : t("days to go")}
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
          {t("Add the day you got together or an anniversary")}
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
  [
    "Beauty",
    SparkleIcon,
    "/beauty",
    "var(--color-blush)",
    "var(--color-terra)",
  ],
  [
    "Food",
    ForkKnifeIcon,
    "/food",
    "var(--color-butter)",
    "var(--color-gold-ink)",
  ],
  [
    "Buy List",
    BasketIcon,
    "/life?tab=buy",
    "var(--color-mint)",
    "var(--color-forest)",
  ],
  [
    "Notes",
    NotePencilIcon,
    "/life?tab=notes",
    "var(--color-mist)",
    "var(--color-slate)",
  ],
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
          <span className="text-xs font-bold">{t(label)}</span>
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
    color: "var(--color-terra)",
    bg: "var(--color-blush)",
  },
  follicular: {
    name: "Follicular",
    Icon: PlantIcon,
    color: "var(--color-forest)",
    bg: "var(--color-mint)",
  },
  ovulation: {
    name: "Ovulation",
    Icon: SunIcon,
    color: "var(--color-gold)",
    bg: "var(--color-butter)",
  },
  luteal: {
    name: "Luteal",
    Icon: MoonStarsIcon,
    color: "var(--color-slate)",
    bg: "var(--color-mist)",
  },
};

function CycleMini({ cycle }: { cycle: HomeData["cycle"] }) {
  const f = cycle?.forecast;
  if (!cycle || !f?.today) {
    return (
      <MiniCard
        href="/cycle"
        icon={DropIcon}
        iconBg="var(--color-blush)"
        iconFg="var(--color-terra)"
        title={t("Start tracking the cycle")}
        sub={t("Period forecast and a guide for your partner")}
      />
    );
  }
  const P = PHASE[f.today.phase] ?? PHASE.follicular;
  const partner = cycle.role === "partner";
  const days = f.daysUntilNextPeriod ?? 0;
  const sub = f.today.isPeriod
    ? partner
      ? t("On her period. See your guide")
      : t("On your period. Get enough rest")
    : `${t("Next period")} ${relativeDays(days).toLowerCase()}${f.nextPeriodOn ? ` · ${formatDay(f.nextPeriodOn)}` : ""}`;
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
          {t("Cycle day {n}", { n: f.today.cycleDay })} · {t(P.name)}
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
      iconBg="var(--color-butter)"
      iconFg="var(--color-gold)"
      eyebrow={t("Tonight's dinner")}
      title={
        dinner
          ? (dinner.recipeName ?? dinner.note ?? t("Menu saved"))
          : t("No menu for tonight yet")
      }
      sub={
        dinner
          ? t("See ingredients and recipe")
          : t("Pick a recipe or fill it from the pantry")
      }
    />
  );
}

const BILL_CHIP: Record<
  HomeData["bills"][number]["status"],
  [label: (d: number) => string, cls: string]
> = {
  overdue: [(d) => t("{n} days late", { n: -d }), "bg-blush text-terra"],
  due_today: [() => t("Today"), "bg-blush text-terra"],
  due_soon: [
    (d) => (d === 1 ? t("Tomorrow") : t("in {n} days", { n: d })),
    "bg-butter text-gold-ink",
  ],
  upcoming: [(d) => t("in {n} days", { n: d }), "bg-sage/50 text-forest"],
  paid: [() => t("Paid"), "bg-sage/50 text-forest"],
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
        urgent
          ? {
              // Theme colours, so the warning tint also works in dark mode.
              background:
                "color-mix(in srgb, var(--color-blush) 55%, var(--color-surf))",
              borderColor:
                "color-mix(in srgb, var(--color-terra) 40%, var(--color-line))",
            }
          : undefined
      }
    >
      <div className="mb-1 flex items-center justify-between">
        <b className="flex items-center gap-2 text-sm">
          <ReceiptIcon className="h-4 w-4 text-terra" />
          {t("Upcoming bills")}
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
            <span className={`rounded-full px-2 py-1 text-xs font-bold ${cls}`}>
              {label(b.daysUntil)}
            </span>
          </div>
        );
      })}
    </Link>
  );
}

/** This month's income so far (the budget is already on the card above). */
function MoneyMini({ data }: { data: HomeData }) {
  const { money } = data;
  const expected = Number(money.incomeExpected);
  return (
    <MiniCard
      href="/finance?tab=money"
      icon={WalletIcon}
      iconBg="rgba(199,214,189,.5)"
      iconFg="var(--color-forest)"
      eyebrow={t("Income this month")}
      title={
        expected > 0
          ? t("{got} of {expected}", {
              got: formatMoney(money.incomeReceived, money.currency),
              expected: formatMoney(expected, money.currency),
            })
          : t("Set up salary and allowance")
      }
    >
      {expected > 0 && (
        <span className="bar mt-1.5 block" aria-hidden="true">
          <i
            style={{
              width: `${percent(money.incomeReceived, expected)}%`,
              background: "var(--color-forest)",
            }}
          />
        </span>
      )}
    </MiniCard>
  );
}

function BeautyMini({ beauty }: { beauty: HomeData["beauty"] }) {
  if (!beauty.lowCount && !beauty.expiringCount) return null;
  const parts = [
    beauty.lowCount
      ? t("{n} products running low", { n: beauty.lowCount })
      : null,
    beauty.expiringCount
      ? t("{n} expiring soon", { n: beauty.expiringCount })
      : null,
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
        {t("No activity yet. Start logging something!")}
      </div>
    );
  return <ActivityList items={items} />;
}
