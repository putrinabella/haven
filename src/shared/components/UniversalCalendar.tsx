"use client";

import { Fragment, useState, type ReactNode } from "react";
import { CaretLeftIcon, CaretRightIcon } from "@phosphor-icons/react";
import { dateLocale, t } from "@/shared/i18n";
import { formatMoney } from "@/shared/utils/format";
import type { CalendarDataMap, CalendarItem, DayData } from "../types/calendar";
import CardBox from "./CardBox";
import MetricStats from "./MetricStats";
import ModalBox from "./ModalBox";

/*
 * Month grid with a details panel for the chosen day (beside the grid on wide screens, in a
 * dialog on phones). Feature code supplies the data per day and how one entry looks.
 */

const BADGE: Record<NonNullable<DayData["badgeType"]>, string> = {
  income: "bg-mint",
  expense: "bg-blush",
  neutral: "bg-butter",
};

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export default function UniversalCalendar({
  data = {},
  title,
  onDateClick,
  onMonthChange,
  renderItem = (item) => <DefaultItem item={item} />,
  emptyMessage = "No entries on this date.",
  legends = [
    { label: "Income", color: BADGE.income },
    { label: "Expense", color: BADGE.expense },
    { label: "Both", color: BADGE.neutral },
  ],
}: {
  data?: CalendarDataMap;
  title?: string;
  onDateClick?: (dateStr: string, dayData?: DayData) => void;
  /** "YYYY-MM" of the month now shown, to load its data. */
  onMonthChange?: (yearMonth: string) => void;
  /** Background class per badge type, shown under the grid. */
  legends?: { label: string; color: string }[];
  renderItem?: (item: CalendarItem) => ReactNode;
  emptyMessage?: string;
}) {
  const today = iso(new Date());
  const [month, setMonth] = useState(() => today.slice(0, 7));
  const [picked, setPicked] = useState<string | null>(null);
  const [dialog, setDialog] = useState(false);

  const [y, m] = month.split("-").map(Number);
  const first = new Date(y, m - 1, 1);
  const lead = (first.getDay() + 6) % 7; // weeks start on Monday
  const days = new Date(y, m, 0).getDate();
  const selected = picked?.startsWith(month)
    ? picked
    : today.startsWith(month)
      ? today
      : `${month}-01`;
  const day = data[selected];
  const locale = dateLocale();
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    new Date(2024, 0, 1 + i).toLocaleDateString(locale, { weekday: "narrow" }),
  );

  const go = (delta: number) => {
    const d = new Date(y, m - 1 + delta, 1);
    const next = iso(d).slice(0, 7);
    setMonth(next);
    setPicked(null);
    onMonthChange?.(next);
  };
  const pick = (dateStr: string) => {
    setPicked(dateStr);
    if (window.matchMedia("(max-width: 767px)").matches) setDialog(true);
    onDateClick?.(dateStr, data[dateStr]);
  };

  const heading = new Date(`${selected}T00:00:00`).toLocaleDateString(locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const details = (
    <>
      {day?.summary && (
        <MetricStats
          className="rounded-2xl bg-mist/60 py-2"
          items={[
            day.summary.incomeTotal !== undefined && {
              label: t("Income"),
              value: formatMoney(day.summary.incomeTotal),
            },
            day.summary.expenseTotal !== undefined && {
              label: t("Expense"),
              value: formatMoney(day.summary.expenseTotal),
            },
          ].filter((x) => !!x)}
        />
      )}
      {day?.items.length ? (
        <div className="flex flex-col gap-2">
          {day.items.map((item) => (
            <Fragment key={item.id}>{renderItem(item)}</Fragment>
          ))}
        </div>
      ) : (
        <p className="py-10 text-center text-sm text-slate">
          {t(emptyMessage)}
        </p>
      )}
    </>
  );

  return (
    <div className="flex w-full flex-col gap-3">
      {title && <h2 className="text-base font-extrabold">{t(title)}</h2>}
      <div className="grid items-start gap-4 md:grid-cols-12">
        <CardBox className="md:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <NavButton label={t("Previous month")} onClick={() => go(-1)}>
              <CaretLeftIcon size={16} weight="bold" />
            </NavButton>
            <h3 className="font-extrabold capitalize">
              {first.toLocaleDateString(locale, {
                month: "long",
                year: "numeric",
              })}
            </h3>
            <NavButton label={t("Next month")} onClick={() => go(1)}>
              <CaretRightIcon size={16} weight="bold" />
            </NavButton>
          </div>
          <div className="grid grid-cols-7 text-center text-xs font-bold text-slate">
            {weekdays.map((w, i) => (
              <span key={i} className="py-1">
                {w}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: lead }, (_, i) => (
              <span key={`lead-${i}`} />
            ))}
            {Array.from({ length: days }, (_, i) => {
              const dateStr = `${month}-${String(i + 1).padStart(2, "0")}`;
              const d = data[dateStr];
              const isSel = dateStr === selected;
              return (
                <button
                  key={dateStr}
                  type="button"
                  onClick={() => pick(dateStr)}
                  aria-pressed={isSel}
                  aria-current={dateStr === today ? "date" : undefined}
                  className={`tap flex h-14 flex-col items-center justify-between rounded-2xl p-1.5 text-sm font-bold ${
                    isSel
                      ? "bg-forest text-white"
                      : d?.badgeType
                        ? BADGE[d.badgeType]
                        : "hover:bg-mist"
                  } ${dateStr === today && !isSel ? "ring-2 ring-forest" : ""}`}
                >
                  {i + 1}
                  {d?.badgeText && (
                    <span className="text-[10px] leading-none opacity-80">
                      {d.badgeText}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {legends.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate">
              {legends.map((l) => (
                <span key={l.label} className="flex items-center gap-1.5">
                  <i className={`h-3 w-3 rounded-full ${l.color}`} />
                  {t(l.label)}
                </span>
              ))}
            </div>
          )}
        </CardBox>

        <CardBox className="sticky top-6 hidden flex-col gap-3 md:col-span-5 md:flex">
          <h3 className="font-extrabold">{heading}</h3>
          {details}
        </CardBox>
      </div>

      <ModalBox
        isOpen={dialog}
        onClose={() => setDialog(false)}
        title={heading}
        className="md:hidden"
      >
        {details}
      </ModalBox>
    </div>
  );
}

function NavButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="tap grid h-9 w-9 place-items-center rounded-full border border-line bg-surf text-slate"
    >
      {children}
    </button>
  );
}

function DefaultItem({ item }: { item: CalendarItem }) {
  return (
    <div className="rounded-2xl border border-line p-3">
      <p className="text-sm font-bold">{item.title}</p>
      {item.description && (
        <p className="text-xs text-slate">{item.description}</p>
      )}
    </div>
  );
}
