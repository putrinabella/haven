"use client";
import { t } from "@/shared/i18n";
import Link from "next/link";
import {
  CaretRightIcon,
  GearIcon,
  TrashIcon,
  type Icon,
} from "@phosphor-icons/react";
import { queryKeys } from "@/lib/queryKeys";
import { buyItemsService } from "@/features/life/buy-items/buy-items.service";
import { useTasksAll } from "@/features/life/tasks/hooks/useTasksAll";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { useReminders } from "@/shared/hooks/use-session";
import { MODULES, SUB_TABS } from "@/shared/layout/nav";

const SECTIONS = MODULES.filter((m) => m.href !== "/settings");

/*
 * More = the four sections that don't fit in the bottom bar (the same four the desktop sidebar
 * lists), each with a live hint, then the rarely used account rows. Life's tabs show as chips so
 * it is clear they are one place, and each chip opens its tab directly.
 */

/** What each section says when nothing needs attention. */
const CALM: Record<string, string> = {
  "/beauty": "Stock and wishlist",
  "/food": "Meals and pantry",
  "/life": "Everyday things for two",
  "/assets": "Warranty and service",
};

function useCounts() {
  const reminders = useReminders();
  const tasks = useTasksAll();
  // Same cache as the Buy List tab, but read once here (the tab itself polls).
  const buy = useBaseAll({
    queryKey: queryKeys.life.buyItems.list(),
    fetcher: () => buyItemsService.getAll(),
  });
  const kind = (k: string) =>
    reminders.data?.filter((r) => r.kind === k).length ?? 0;
  return {
    beauty: kind("beauty_expiry"),
    food: kind("pantry"),
    assets: kind("assets"),
    todo: tasks.data?.filter((x) => !x.completedAt).length ?? 0,
    chores: kind("chores"),
    buy: buy.data?.filter((x) => !x.checkedAt).length ?? 0,
    events: kind("events"),
  };
}

type Counts = ReturnType<typeof useCounts>;

/** A live hint for a section, or null when nothing needs attention. */
function attention(href: string, c: Counts): string | null {
  if (href === "/beauty" && c.beauty)
    return t("{n} expiring soon", { n: c.beauty });
  if (href === "/food" && c.food) return t("{n} to use soon", { n: c.food });
  if (href === "/assets" && c.assets)
    return t("{n} to check", { n: c.assets });
  return null;
}

function Tile({
  href,
  label,
  Icon: I,
  color,
  ink,
  hint,
  alert,
  className = "",
}: {
  href: string;
  label: string;
  Icon: Icon;
  color: string;
  ink: string;
  hint: string;
  alert: boolean;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={`tap hv-card flex min-w-0 items-center gap-3 p-3.5 ${className}`}
    >
      <span
        className="grid h-10 w-10 flex-none place-items-center rounded-2xl"
        style={{ background: color, color: ink }}
      >
        <I className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <b className="block truncate text-sm">{t(label)}</b>
        <span
          className={`line-clamp-2 block text-xs ${alert ? "font-bold text-terra" : "text-slate"}`}
        >
          {hint}
        </span>
      </span>
    </Link>
  );
}

function LifeCard({ c }: { c: Counts }) {
  const life = SECTIONS.find((m) => m.href === "/life")!;
  const counts: Record<string, number> = {
    todo: c.todo,
    chores: c.chores,
    buy: c.buy,
    events: c.events,
  };
  return (
    <div className="hv-card col-span-2 p-3.5 md:order-last md:col-span-3">
      <Link href="/life" className="tap flex items-center gap-3">
        <span
          className="grid h-10 w-10 flex-none place-items-center rounded-2xl"
          style={{ background: life.color, color: life.ink }}
        >
          <life.Icon className="h-5 w-5" />
        </span>
        <span className="min-w-0 flex-1">
          <b className="block text-sm">{t(life.label)}</b>
          <span className="text-xs text-slate">{t(CALM["/life"])}</span>
        </span>
        <CaretRightIcon className="h-4 w-4 flex-none text-slate" />
      </Link>
      <div className="mt-3 flex flex-wrap gap-2">
        {SUB_TABS["/life"].map(([tab, label]) => (
          <Link
            key={tab}
            href={`/life?tab=${tab}`}
            className="tap flex min-h-9 items-center gap-1.5 rounded-full border border-line bg-surf px-3 text-xs font-bold"
          >
            {t(label)}
            {counts[tab] > 0 && (
              <span className="grid h-5 min-w-5 place-items-center rounded-full bg-sage/60 px-1.5 text-[11px] text-forest">
                {counts[tab]}
              </span>
            )}
          </Link>
        ))}
      </div>
    </div>
  );
}

function Row({
  href,
  label,
  sub,
  Icon: I,
}: {
  href: string;
  label: string;
  sub: string;
  Icon: Icon;
}) {
  return (
    <Link href={href} className="tap flex items-center gap-3 p-3.5">
      <I className="h-5 w-5 flex-none text-slate" />
      <span className="min-w-0 flex-1">
        <b className="block text-sm">{t(label)}</b>
        <span className="text-xs text-slate">{t(sub)}</span>
      </span>
      <CaretRightIcon className="h-4 w-4 flex-none text-slate" />
    </Link>
  );
}

export function MoreScreen() {
  const c = useCounts();
  return (
    <div className="fade-in">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {SECTIONS.map((m) => {
          if (m.href === "/life") return <LifeCard key={m.href} c={c} />;
          const hot = attention(m.href, c);
          return (
            <Tile
              key={m.href}
              {...m}
              hint={hot ?? t(CALM[m.href] ?? "")}
              alert={hot !== null}
              className={m.href === "/assets" ? "col-span-2 md:col-span-1" : ""}
            />
          );
        })}
      </div>
      <div className="hv-card mt-6 divide-y divide-line">
        <Row
          href="/settings"
          label="Settings"
          sub="Notifications, install the app, household, account"
          Icon={GearIcon}
        />
        <Row
          href="/settings?section=trash"
          label="Trash"
          sub="Bring deleted things back or erase them"
          Icon={TrashIcon}
        />
      </div>
    </div>
  );
}
