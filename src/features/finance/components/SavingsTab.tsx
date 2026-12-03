"use client";
import { t } from "@/shared/i18n";
import { CheckCircleIcon, PlusIcon } from "@phosphor-icons/react";
import { useEditor } from "@/shared/hooks/use-resource";
import { FormSheet } from "@/shared/ui/form";
import { AddBar, Bar, Chip, IconTile, QueryView, tone } from "@/shared/ui/kit";
import { formatDay, formatMoney, percent } from "@/shared/utils/format";
import { useFinanceCrud, useGoals, type Goal } from "../api";
import { contributionFields, goalFields } from "./forms";
import { useLookups } from "./FinanceScreen";

export function SavingsTab() {
  const goals = useGoals();
  const lookups = useLookups();
  const crud = useFinanceCrud("/finance/goals");
  const ed = useEditor<Goal>();
  const topUp = useEditor<Goal>();

  return (
    <>
      <AddBar label="Add savings" onClick={() => ed.create()} />
      <QueryView
        query={goals}
        empty="No savings goals yet. Emergency fund, holiday, house deposit…"
      >
        {(rows) => (
          <div className="grid gap-3 md:grid-cols-2">
            {rows.map((g) => {
              const p = percent(g.savedAmount, g.targetAmount);
              return (
                <div
                  key={g.id}
                  className={`hv-card p-4 ${g.isCompleted ? "opacity-75" : ""}`}
                >
                  <button
                    type="button"
                    onClick={() => ed.edit(g)}
                    className="tap flex w-full items-center gap-3 text-left"
                  >
                    <IconTile slug={g.iconSlug} fallback="piggy-bank" />
                    <span className="min-w-0 flex-1">
                      <b className="block truncate text-sm">{g.name}</b>
                      <span className="text-xs text-slate">
                        {t("Target {amount}", {
                          amount: formatMoney(g.targetAmount),
                        })}
                        {g.targetDate && ` · ${formatDay(g.targetDate, true)}`}
                      </span>
                    </span>
                    {g.isCompleted ? (
                      <Chip className={tone.ok}>
                        <CheckCircleIcon className="mr-1 h-3.5 w-3.5" />{" "}
                        {t("Reached")}
                      </Chip>
                    ) : (
                      <b className="text-forest">{p}%</b>
                    )}
                  </button>
                  <Bar className="mt-3" pct={p} />
                  <div className="mt-3 flex items-center justify-between">
                    <b className="text-sm">{formatMoney(g.savedAmount)}</b>
                    <button
                      type="button"
                      onClick={() => topUp.edit(g)}
                      className="tap inline-flex items-center gap-1 rounded-full bg-forest px-3.5 py-2 text-xs font-bold text-white"
                    >
                      <PlusIcon className="h-3.5 w-3.5" weight="bold" />{" "}
                      {t("Top Up")}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </QueryView>
      <FormSheet
        open={ed.open}
        onClose={ed.close}
        title={ed.item ? "Edit savings" : "New savings"}
        fields={goalFields(lookups, !!ed.item)}
        initial={ed.item ?? {}}
        onSubmit={ed.item ? crud.update(ed.item.id) : crud.create}
        onDelete={ed.item ? crud.remove(ed.item.id) : undefined}
      />
      <FormSheet
        open={topUp.open}
        onClose={topUp.close}
        title={t("Top up {name}", { name: topUp.item?.name ?? "" })}
        fields={contributionFields}
        initial={{ amount: "500000" }}
        submitLabel="Add"
        onSubmit={(v) =>
          crud.action(
            "POST",
            `/${topUp.item!.id}/contributions`,
            v,
            "Savings topped up",
          )
        }
      />
    </>
  );
}
