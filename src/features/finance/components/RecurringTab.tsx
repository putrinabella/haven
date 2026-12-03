"use client";
import { t } from "@/shared/i18n";
import { RepeatIcon } from "@phosphor-icons/react";
import { useEditor } from "@/shared/hooks/use-editor";
import { useToday } from "@/shared/hooks/use-today";
import { FormSheet } from "@/shared/ui/form";
import { AddBar, Chip, QueryView, tone } from "@/shared/ui/kit";
import { formatMoney } from "@/shared/utils/format";
import { useRecurringAll } from "../recurring/hooks/useRecurringAll";
import { useRecurringDelete } from "../recurring/hooks/useRecurringDelete";
import { useRecurringForm } from "../recurring/hooks/useRecurringForm";
import type { Recurring } from "../recurring/recurring.types";
import { useLookups } from "./FinanceScreen";
import { recurringFields } from "../constants/fields";

/** Rent, subscriptions, salary: posted as a real transaction on the same day every month. */
export function RecurringTab() {
  const { today } = useToday();
  const rows = useRecurringAll();
  const form = useRecurringForm();
  const remove = useRecurringDelete();
  const ed = useEditor<Recurring>();
  const l = useLookups();
  const catName = (id: string) =>
    l.categories.find((c) => c.id === id)?.name ?? "";

  return (
    <>
      <p className="mb-3 text-sm text-slate">
        {t(
          "Recorded automatically as a transaction on its day each month. Delete that transaction to skip a month; it won't be recorded again.",
        )}
      </p>
      <AddBar label="Add a recurring transaction" onClick={() => ed.create()} />
      <QueryView
        query={rows}
        empty="None yet. For example: rent on the 1st, Netflix on the 15th."
      >
        {(list) => (
          <div className="hv-card divide-y divide-line">
            {list.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => ed.edit(r)}
                className={`tap flex w-full items-center gap-3 p-3.5 text-left ${r.isActive ? "" : "opacity-60"}`}
              >
                <span className="grid h-10 w-10 flex-none place-items-center rounded-2xl bg-sage/50 text-forest">
                  <RepeatIcon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <b className="block truncate text-sm">{r.name}</b>
                  <span className="text-xs text-slate">
                    {t("Every month on the {n}", { n: r.dayOfMonth })} ·{" "}
                    {catName(r.categoryId)}
                  </span>
                </span>
                <span className="flex flex-col items-end gap-1">
                  <b
                    className={`text-sm ${r.type === "income" ? "text-forest" : "text-terra"}`}
                  >
                    {r.type === "income" ? "+" : "−"}
                    {formatMoney(r.amount)}
                  </b>
                  {!r.isActive && (
                    <Chip className={tone.muted}>{t("Paused")}</Chip>
                  )}
                </span>
              </button>
            ))}
          </div>
        )}
      </QueryView>
      <FormSheet
        open={ed.open}
        onClose={ed.close}
        title={
          ed.item ? "Edit recurring transaction" : "New recurring transaction"
        }
        fields={recurringFields(l)}
        initial={
          ed.item ?? {
            type: "expense",
            scope: "household",
            dayOfMonth: Number(today.slice(8)),
            startsOn: today,
            isActive: true,
          }
        }
        onSubmit={(v) => {
          const body = { ...v, dayOfMonth: Number(v.dayOfMonth) };
          return form.save(ed.item?.id, body);
        }}
        onDelete={ed.item ? remove(ed.item.id) : undefined}
      />
    </>
  );
}
