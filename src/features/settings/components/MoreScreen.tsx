"use client";
import { t } from "@/shared/i18n";
import Link from "next/link";
import {
  BasketIcon,
  BellIcon,
  CalendarBlankIcon,
  CaretRightIcon,
  CheckCircleIcon,
  ForkKnifeIcon,
  GearIcon,
  HeartIcon,
  ListChecksIcon,
  NotePencilIcon,
  ReceiptIcon,
  SparkleIcon,
  TelevisionIcon,
  WalletIcon,
  type Icon,
} from "@phosphor-icons/react";
import { useReminderBell } from "@/shared/hooks/use-reminder-state";
import { RemindersSheet } from "@/shared/layout/RemindersSheet";

type Hub = [
  title: string,
  Icon: Icon,
  href: string,
  sub: string,
  bg: string,
  fg: string,
  wide?: boolean,
];

const SECTIONS: [string, Hub[]][] = [
  [
    "Care and food",
    [
      [
        "Beauty",
        SparkleIcon,
        "/beauty",
        "Stock, open bottles, wishlist",
        "var(--color-blush)",
        "var(--color-terra)",
      ],
      [
        "Food",
        ForkKnifeIcon,
        "/food",
        "Log, recipes, pantry, meal plan",
        "var(--color-butter)",
        "var(--color-gold-ink)",
      ],
    ],
  ],
  [
    "Household",
    [
      [
        "To-Do",
        ListChecksIcon,
        "/life",
        "Tasks for two",
        "var(--color-mint)",
        "var(--color-forest)",
      ],
      [
        "Chores",
        CheckCircleIcon,
        "/life?tab=chores",
        "Whose turn, kept fair",
        "var(--color-mist)",
        "var(--color-slate)",
      ],
      [
        "Buy List",
        BasketIcon,
        "/life?tab=buy",
        "Shopping list",
        "var(--color-mint)",
        "var(--color-forest)",
      ],
      [
        "Events",
        CalendarBlankIcon,
        "/life?tab=events",
        "Events and anniversaries",
        "var(--color-butter)",
        "var(--color-gold-ink)",
      ],
      [
        "Notes",
        NotePencilIcon,
        "/life?tab=notes",
        "Shared notes",
        "var(--color-mist)",
        "var(--color-slate)",
      ],
      [
        "Memories",
        HeartIcon,
        "/life?tab=mem",
        "Memories together",
        "var(--color-blush)",
        "var(--color-terra)",
      ],
      [
        "Assets and electronics",
        TelevisionIcon,
        "/assets",
        "QR labels, service and warranty",
        "var(--color-mist)",
        "var(--color-slate)",
        true,
      ],
    ],
  ],
  [
    "Money, fair for two",
    [
      [
        "Bills to pay",
        ReceiptIcon,
        "/finance?tab=bills",
        "Due dates and payments",
        "var(--color-blush)",
        "var(--color-terra)",
      ],
      [
        "House money and allowance",
        WalletIcon,
        "/finance?tab=money",
        "Income and budget",
        "var(--color-mint)",
        "var(--color-forest)",
      ],
    ],
  ],
];

function HubCard([title, I, href, sub, bg, fg, wide]: Hub) {
  return (
    <Link
      key={title}
      href={href}
      className={`tap hv-card p-4 text-left ${wide ? "col-span-2 flex items-center gap-3" : ""}`}
    >
      <span
        className="grid h-11 w-11 flex-none place-items-center rounded-2xl"
        style={{ background: bg, color: fg }}
      >
        <I className="h-6 w-6" />
      </span>
      <span className={wide ? "" : "mt-3 block"}>
        <b className="block text-sm">{t(title)}</b>
        <span className="text-xs text-slate">{t(sub)}</span>
      </span>
    </Link>
  );
}

export function MoreScreen() {
  const bell = useReminderBell();
  return (
    <div className="fade-in">
      <Link
        href="/settings"
        className="tap hv-card flex w-full items-center gap-3 p-4 text-left"
      >
        <span className="grid h-11 w-11 place-items-center rounded-2xl bg-sage/50 text-forest">
          <GearIcon className="h-6 w-6" />
        </span>
        <span className="flex-1">
          <b className="block text-sm">{t("Settings")}</b>
          <span className="text-xs text-slate">
            {t("Notifications, install the app, household, account")}
          </span>
        </span>
        <CaretRightIcon className="h-4 w-4 text-slate" />
      </Link>
      <div className="md:grid md:grid-cols-2 md:gap-x-6 xl:grid-cols-3">
        {SECTIONS.map(([title, hubs]) => (
          <section key={title}>
            <h3 className="mt-6 mb-2.5 text-[15px] font-extrabold">
              {t(title)}
            </h3>
            <div className="grid grid-cols-2 gap-3">{hubs.map(HubCard)}</div>
          </section>
        ))}
        <section>
          <h3 className="mt-6 mb-2.5 text-[15px] font-extrabold">
            {t("Reminders")}
          </h3>
          <button
            type="button"
            onClick={bell.show}
            className="tap hv-card flex w-full items-center gap-3 p-4 text-left"
          >
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-sage/50 text-forest">
              <BellIcon className="h-6 w-6" />
            </span>
            <span className="flex-1">
              <b className="block text-sm">{t("Reminder centre")}</b>
              <span className="text-xs text-slate">
                {bell.unread
                  ? t("{n} new, {total} in total", {
                      n: bell.unread,
                      total: bell.total,
                    })
                  : t("{n} active reminders", { n: bell.total })}
              </span>
            </span>
            <CaretRightIcon className="h-4 w-4 text-slate" />
          </button>
        </section>
      </div>
      <RemindersSheet
        open={bell.open}
        onClose={bell.close}
        fresh={bell.fresh}
      />
    </div>
  );
}
