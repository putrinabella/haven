"use client";
import { t } from "@/shared/i18n";
import { ArrowCounterClockwiseIcon, CheckIcon } from "@phosphor-icons/react";
import { useMemberOptions } from "@/features/household/api";
import { useEditor } from "@/shared/hooks/use-resource";
import { useToday } from "@/shared/hooks/use-today";
import { FormSheet } from "@/shared/ui/form";
import { AddBar, Bar, Chip, IconTile, QueryView } from "@/shared/ui/kit";
import {
  formatDay,
  formatMoney,
  monthName,
  relativeDays,
} from "@/shared/utils/format";
import { DUE_TONE, useBills, useFinanceCrud, type Bill } from "../api";
import { billFields, billPayFields } from "./forms";
import { useLookups } from "./FinanceScreen";

export function BillsTab() {
  const { today, tz } = useToday();
  const bills = useBills();
  const lookups = useLookups();
  const { nameOf } = useMemberOptions();
  const crud = useFinanceCrud("/finance/bills");
  const ed = useEditor<Bill>();
  const pay = useEditor<Bill>();

  return (
    <>
      <AddBar label="Add a recurring bill" onClick={() => ed.create()} />
      <QueryView
        query={bills}
        isEmpty={(d) => !d.bills.length}
        empty="No recurring bills yet. Electricity, Wi-Fi, instalments, subscriptions…"
      >
        {(d) => (
          <>
            <div className="hv-card p-4">
              <div className="flex items-end justify-between">
                <span>
                  <p className="text-xs font-bold text-slate">
                    {t("Bills for {month}", {
                      month: monthName(`${d.month}-01`),
                    })}
                  </p>
                  <p className="text-xl font-extrabold">
                    {formatMoney(d.totals.paid)}{" "}
                    <span className="text-sm font-semibold text-slate">
                      / {formatMoney(d.totals.due)}
                    </span>
                  </p>
                </span>
                <span className="text-xs font-bold text-forest">
                  {t("{n}/{total} paid", {
                    n: d.totals.paidCount,
                    total: d.totals.count,
                  })}
                </span>
              </div>
              <Bar className="mt-3" pct={d.totals.paidPercent} />
              {Number(d.totals.remaining) > 0 && (
                <p className="mt-2 text-xs text-slate">
                  {t("{amount} still unpaid", {
                    amount: formatMoney(d.totals.remaining),
                  })}
                </p>
              )}
            </div>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              {d.bills.map((b) => {
                const due = b.nextDue ?? b.thisMonth;
                const status =
                  b.nextDue?.status ?? b.thisMonth?.status ?? "upcoming";
                const [label, cls] = DUE_TONE[status];
                const paid = b.thisMonth?.payment;
                return (
                  <div key={b.id} className="hv-card p-4">
                    <button
                      type="button"
                      onClick={() => ed.edit(b)}
                      className="tap flex w-full items-center gap-3 text-left"
                    >
                      <IconTile
                        slug={b.iconSlug}
                        fallback="receipt"
                        bg={
                          status === "overdue" || status === "due_today"
                            ? "var(--color-blush)"
                            : undefined
                        }
                        fg={
                          status === "overdue" || status === "due_today"
                            ? "var(--color-terra)"
                            : undefined
                        }
                      />
                      <span className="min-w-0 flex-1">
                        <b className="block truncate text-sm">{b.name}</b>
                        <span className="text-xs text-slate">
                          {due
                            ? `${formatDay(due.dueOn)} · ${relativeDays(due.daysUntil)}`
                            : t("Inactive")}
                          {" · "}
                          {nameOf(b.responsibleUserId)}
                        </span>
                      </span>
                      <span className="text-right">
                        <b className="block text-sm">{formatMoney(b.amount)}</b>
                        <Chip className={`mt-1 ${cls}`}>{t(label)}</Chip>
                      </span>
                    </button>
                    <div className="mt-3 flex items-center justify-end gap-2">
                      {paid && (
                        <button
                          type="button"
                          onClick={() =>
                            crud.action(
                              "DELETE",
                              `/${b.id}/payments/${paid.id}`,
                              undefined,
                              "Payment cancelled",
                            )
                          }
                          className="tap inline-flex items-center gap-1 rounded-full border border-line px-3 py-2 text-xs font-bold text-slate"
                        >
                          <ArrowCounterClockwiseIcon className="h-3.5 w-3.5" />{" "}
                          {t("Undo payment")}
                        </button>
                      )}
                      {b.nextDue && (
                        <button
                          type="button"
                          onClick={() => pay.edit(b)}
                          className="tap inline-flex items-center gap-1 rounded-full bg-forest px-3.5 py-2 text-xs font-bold text-white"
                        >
                          <CheckIcon className="h-3.5 w-3.5" weight="bold" />
                          {t("Mark as paid")}
                          {b.nextDue.period !== d.month
                            ? ` (${monthName(`${b.nextDue.period}-01`)})`
                            : ""}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </QueryView>

      <FormSheet
        open={ed.open}
        onClose={ed.close}
        title={ed.item ? "Edit bill" : "New recurring bill"}
        fields={billFields(lookups)}
        initial={
          ed.item ?? { startsOn: today, dayOfMonth: Number(today.slice(8, 10)) }
        }
        onSubmit={(v) => {
          const body = { ...v, dayOfMonth: Number(v.dayOfMonth) };
          return ed.item ? crud.update(ed.item.id)(body) : crud.create(body);
        }}
        onDelete={ed.item ? crud.remove(ed.item.id) : undefined}
      />
      <FormSheet
        open={pay.open}
        onClose={pay.close}
        title={t("Pay {name}", { name: pay.item?.name ?? "" })}
        fields={billPayFields(lookups)}
        initial={{
          amount: pay.item?.amount,
          paidOn: today,
          recordTransaction: !!pay.item?.accountId,
          accountId: pay.item?.accountId,
          categoryId: pay.item?.categoryId,
        }}
        submitLabel="Mark as paid"
        onSubmit={(v) =>
          crud.action(
            "POST",
            `/${pay.item!.id}/pay`,
            { ...v, today, tz, period: pay.item!.nextDue?.period },
            "Bill paid",
          )
        }
      />
    </>
  );
}
