"use client";
import { t } from "@/shared/i18n";
import {
  ArrowCounterClockwiseIcon,
  CheckIcon,
  LockSimpleIcon,
} from "@phosphor-icons/react";
import { useMemberOptions } from "@/features/household/members/hooks/useMemberOptions";
import { useEditor } from "@/shared/hooks/use-editor";
import { useToday } from "@/shared/hooks/use-today";
import { FormSheet } from "@/shared/ui/form";
import { AddBar, Chip, IconTile, QueryView, Section } from "@/shared/ui/kit";
import {
  formatDay,
  formatMoney,
  monthName,
  percent,
  relativeDays,
} from "@/shared/utils/format";
import { DUE_TONE } from "../constants/options";
import { useIncomePlansAll } from "../income-plans/hooks/useIncomePlansAll";
import { useIncomePlansDelete } from "../income-plans/hooks/useIncomePlansDelete";
import { useIncomePlansForm } from "../income-plans/hooks/useIncomePlansForm";
import { useIncomePlansReceive } from "../income-plans/hooks/useIncomePlansReceive";
import { useIncomePlansUndoReceive } from "../income-plans/hooks/useIncomePlansUndoReceive";
import type { IncomePlan } from "../income-plans/income-plans.types";
import { useOverviewAll } from "../overview/hooks/useOverviewAll";
import { INCOME_KINDS, incomeFields } from "../constants/fields";
import { useLookups } from "./FinanceScreen";

/** "Our money": this month's budget, income, who helped with household spending; then income plans. */
export function MoneyTab() {
  const overview = useOverviewAll();
  const { nameOf } = useMemberOptions();
  return (
    <div className="lg:grid lg:grid-cols-2 lg:gap-6">
      <QueryView query={overview} rows={2}>
        {(o) => {
          const main =
            o.currencies.find((c) => c.currency === o.mainCurrency) ??
            o.currencies[0];
          const used = percent(o.budget.spent, o.budget.amount);
          return (
            <div>
              <div
                className="rounded-[28px] p-5 text-white"
                style={{
                  background:
                    "linear-gradient(150deg,var(--color-forest-soft),var(--color-forest-deep))",
                }}
              >
                <p className="text-xs font-semibold text-white/70">
                  {t("Household budget {month}", {
                    month: monthName(`${o.month}-01`),
                  })}
                </p>
                <p className="mt-1 text-3xl font-extrabold">
                  {formatMoney(o.budget.left, o.budget.currency)}
                </p>
                <p className="text-xs text-white/70">{t("left")}</p>
                <div className="mt-4 flex justify-between text-xs font-semibold">
                  <span>{t("Spent")}</span>
                  <span>
                    {formatMoney(o.budget.spent)} /{" "}
                    {formatMoney(o.budget.amount)}
                  </span>
                </div>
                <div
                  className="bar mt-1.5"
                  style={{ background: "rgba(255,255,255,.2)" }}
                >
                  <i
                    style={{
                      width: `${used}%`,
                      background:
                        used > 90 ? "var(--color-blush)" : "var(--color-sage)",
                    }}
                  />
                </div>
              </div>
              {main && (
                <>
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    <div className="hv-card p-4">
                      <p className="text-xs font-semibold text-slate">
                        {t("Income received")}
                      </p>
                      <p className="text-lg font-extrabold text-forest">
                        {formatMoney(main.income.received, main.currency)}
                      </p>
                      <p className="text-xs text-slate">
                        {t("of {amount}", {
                          amount: formatMoney(
                            main.income.expected,
                            main.currency,
                          ),
                        })}
                      </p>
                    </div>
                    <div className="hv-card p-4">
                      <p className="text-xs font-semibold text-slate">
                        {t("Household spending")}
                      </p>
                      <p className="text-lg font-extrabold text-terra">
                        {formatMoney(main.household.spent, main.currency)}
                      </p>
                      <p className="text-xs text-slate">
                        {t("shared accounts")}{" "}
                        {formatMoney(
                          main.household.fromSharedAccounts,
                          main.currency,
                        )}
                      </p>
                    </div>
                  </div>
                  {main.household.helpByMember.length > 0 && (
                    <div className="hv-card mt-3 p-4">
                      <p className="mb-2 text-xs font-bold text-slate">
                        {t("Help from personal money")}
                      </p>
                      {main.household.helpByMember.map((h) => (
                        <div
                          key={h.userId}
                          className="flex justify-between py-1 text-sm"
                        >
                          <span className="font-semibold">
                            {h.displayName ?? nameOf(h.userId)}
                          </span>
                          <b>{formatMoney(h.amount, main.currency)}</b>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="hv-card mt-3 flex items-center gap-3 p-4">
                    <LockSimpleIcon className="h-5 w-5 flex-none text-slate" />
                    <span className="flex-1 text-xs text-slate">
                      {t("Your personal spending this month")}{" "}
                      <b className="text-ink">
                        {formatMoney(main.mine.personalSpent, main.currency)}
                      </b>
                      . {t("Your partner can't see this number.")}
                    </span>
                  </div>
                </>
              )}
            </div>
          );
        }}
      </QueryView>
      <IncomePlans />
    </div>
  );
}

function IncomePlans() {
  const { today, tz } = useToday();
  const plans = useIncomePlansAll();
  const lookups = useLookups();
  const { nameOf, me } = useMemberOptions();
  const form = useIncomePlansForm();
  const remove = useIncomePlansDelete();
  const receive = useIncomePlansReceive();
  const undoReceive = useIncomePlansUndoReceive();
  const ed = useEditor<IncomePlan>();
  const kindLabel = (k: string) =>
    INCOME_KINDS.find((x) => x.value === k)?.label.split(" (")[0] ?? k;

  return (
    <div>
      <Section title="Recurring income" className="lg:mt-0" />
      <AddBar label="Add a salary / allowance" onClick={() => ed.create()} />
      <QueryView
        query={plans}
        empty="No recurring income yet. Record salaries and allowances to know when money comes in."
      >
        {(rows) => (
          <div className="space-y-3">
            {rows.map((p) => {
              const next = p.nextExpected;
              const receipt = p.thisMonth?.receipt;
              const [label, cls] =
                DUE_TONE[next?.status ?? p.thisMonth?.status ?? "upcoming"];
              return (
                <div key={p.id} className="hv-card p-4">
                  <button
                    type="button"
                    onClick={() => ed.edit(p)}
                    className="tap flex w-full items-center gap-3 text-left"
                  >
                    <IconTile
                      slug={p.kind === "allowance" ? "hand-coins" : "money"}
                    />
                    <span className="min-w-0 flex-1">
                      <b className="block truncate text-sm">
                        {p.name}{" "}
                        {p.isPrivate && (
                          <LockSimpleIcon className="inline h-3 w-3 text-slate" />
                        )}
                      </b>
                      <span className="text-xs text-slate">
                        {t(kindLabel(p.kind))} · {nameOf(p.receiverUserId)} ·{" "}
                        {t("day")} {p.dayOfMonth}
                      </span>
                    </span>
                    <span className="text-right">
                      <b className="block text-sm text-forest">
                        {formatMoney(p.amount)}
                      </b>
                      <Chip
                        className={`mt-1 ${receipt && !next ? DUE_TONE.paid[1] : cls}`}
                      >
                        {receipt && !next ? t("Received") : t(label)}
                      </Chip>
                    </span>
                  </button>
                  <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                    {next && (
                      <span className="mr-auto text-xs text-slate">
                        {formatDay(next.expectedOn)} ·{" "}
                        {relativeDays(next.daysUntil)}
                      </span>
                    )}
                    {receipt && (
                      <button
                        type="button"
                        onClick={() =>
                          undoReceive({ id: p.id, receiptId: receipt.id })
                        }
                        className="tap inline-flex items-center gap-1 rounded-full border border-line px-3 py-2 text-xs font-bold text-slate"
                      >
                        <ArrowCounterClockwiseIcon className="h-3.5 w-3.5" />{" "}
                        {t("Undo payment")}
                      </button>
                    )}
                    {next && (p.receiverUserId === me || !p.isPrivate) && (
                      <button
                        type="button"
                        onClick={() =>
                          receive({
                            id: p.id,
                            body: { today, tz, period: next.period },
                          })
                        }
                        className="tap inline-flex items-center gap-1 rounded-full bg-forest px-3.5 py-2 text-xs font-bold text-white"
                      >
                        <CheckIcon className="h-3.5 w-3.5" weight="bold" />{" "}
                        {t("Received")}
                      </button>
                    )}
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
        title={ed.item ? "Edit income" : "New recurring income"}
        fields={incomeFields(lookups)}
        initial={
          ed.item ?? {
            kind: "salary",
            receiverUserId: me,
            startsOn: today,
            dayOfMonth: 25,
            isPrivate: false,
          }
        }
        onSubmit={(v) => {
          const body = {
            ...v,
            dayOfMonth: Number(v.dayOfMonth),
            ...(v.kind === "allowance"
              ? { categoryId: null }
              : { fromAccountId: null }),
          };
          return form.save(ed.item?.id, body);
        }}
        onDelete={ed.item ? remove(ed.item.id) : undefined}
      />
    </div>
  );
}
