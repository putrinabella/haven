"use client";
import { t } from "@/shared/i18n";
import { ArrowCounterClockwiseIcon, CheckIcon } from "@phosphor-icons/react";
import { useMemberOptions } from "@/features/household/members/hooks/useMemberOptions";
import { useEditor } from "@/shared/hooks/use-editor";
import { useToday } from "@/shared/hooks/use-today";
import { FormSheet } from "@/shared/ui/form";
import { AddBar, Bar, Chip, IconTile, QueryView } from "@/shared/ui/kit";
import {
  formatDay,
  formatMoney,
  monthName,
  relativeDays,
} from "@/shared/utils/format";
import { useBillsAll } from "../bills/hooks/useBillsAll";
import { useBillsDelete } from "../bills/hooks/useBillsDelete";
import { useBillsForm } from "../bills/hooks/useBillsForm";
import { useBillsPay } from "../bills/hooks/useBillsPay";
import { useBillsUndoPay } from "../bills/hooks/useBillsUndoPay";
import type { Bill } from "../bills/bills.types";
import { DUE_TONE } from "../constants/options";
import { billFields, billPayFields } from "../constants/fields";
import { useLookups } from "./FinanceScreen";
import ActionButton from "@/shared/components/ActionButton";

export function BillsTab() {
  const { today, tz } = useToday();
  const bills = useBillsAll();
  const lookups = useLookups();
  const { nameOf } = useMemberOptions();
  const form = useBillsForm();
  const remove = useBillsDelete();
  const payBill = useBillsPay();
  const undoPay = useBillsUndoPay();
  const ed = useEditor<Bill>();
  const pay = useEditor<Bill>();

  return (
    <>
      <p className="mb-3 text-sm text-slate">
        {t(
          "A reminder every month. Tap Mark as paid when it's done; nothing is recorded until you do.",
        )}
      </p>
      <AddBar label="Add a bill" onClick={() => ed.create()} />
      <QueryView
        query={bills}
        isEmpty={(d) => !d.bills.length}
        empty="No bills yet. Electricity, Wi-Fi, instalments, subscriptions…"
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
                        <ActionButton
                          variant="ghost"
                          size="sm"
                          icon={ArrowCounterClockwiseIcon}
                          onClick={() =>
                            undoPay({ id: b.id, paymentId: paid.id })
                          }
                        >
                          {t("Undo payment")}
                        </ActionButton>
                      )}
                      {b.nextDue && (
                        <ActionButton
                          size="sm"
                          icon={CheckIcon}
                          onClick={() => pay.edit(b)}
                        >
                          {t("Mark as paid")}
                          {b.nextDue.period !== d.month
                            ? ` (${monthName(`${b.nextDue.period}-01`)})`
                            : ""}
                        </ActionButton>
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
        title={ed.item ? "Edit bill" : "New bill"}
        fields={billFields(lookups)}
        initial={
          ed.item ?? { startsOn: today, dayOfMonth: Number(today.slice(8, 10)) }
        }
        onSubmit={(v) => {
          const body = { ...v, dayOfMonth: Number(v.dayOfMonth) };
          return form.save(ed.item?.id, body);
        }}
        onDelete={ed.item ? remove(ed.item.id) : undefined}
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
          payBill({
            id: pay.item!.id,
            body: { ...v, today, tz, period: pay.item!.nextDue?.period },
          })
        }
      />
    </>
  );
}
