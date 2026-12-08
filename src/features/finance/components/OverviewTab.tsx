"use client";
import { t } from "@/shared/i18n";
import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  PlusIcon,
} from "@phosphor-icons/react";
import { useEditor } from "@/shared/hooks/use-editor";
import { useToday } from "@/shared/hooks/use-today";
import { FormSheet } from "@/shared/ui/form";
import {
  AddBar,
  Bar,
  Chip,
  Empty,
  IconTile,
  QueryView,
  Section,
  tone,
} from "@/shared/ui/kit";
import { formatMoney, monthName, percent } from "@/shared/utils/format";
import { useAccountsAll } from "../accounts/hooks/useAccountsAll";
import { useAccountsDelete } from "../accounts/hooks/useAccountsDelete";
import { useAccountsForm } from "../accounts/hooks/useAccountsForm";
import type { Account } from "../accounts/accounts.types";
import { useCategoriesAll } from "../categories/hooks/useCategoriesAll";
import { useCategoriesDelete } from "../categories/hooks/useCategoriesDelete";
import { useCategoriesForm } from "../categories/hooks/useCategoriesForm";
import type { Category } from "../categories/categories.types";
import { ACCOUNT_TYPES } from "../constants/options";
import { usePocketsAll } from "../pockets/hooks/usePocketsAll";
import { usePocketsDelete } from "../pockets/hooks/usePocketsDelete";
import { usePocketsForm } from "../pockets/hooks/usePocketsForm";
import type { Pocket } from "../pockets/pockets.types";
import { useSummaryAll } from "../summary/hooks/useSummaryAll";
import type { Budget, Summary } from "../summary/summary.types";
import {
  accountFields,
  categoryFields,
  pocketFields,
} from "../constants/fields";

// The first slice is the theme's accent; categories with their own colour keep it.
const PALETTE = [
  "var(--color-forest)",
  "#C86D51",
  "#D4A359",
  "#6B9A6F",
  "#5B6F8A",
  "#B5546F",
  "#8A6420",
  "#68706A",
];

export function OverviewTab() {
  const { today } = useToday();
  const summary = useSummaryAll(today.slice(0, 7));
  return (
    <QueryView query={summary} rows={3}>
      {(s) => (
        <div className="lg:grid lg:grid-cols-2 lg:gap-6">
          <div>
            <NetBalance summary={s} />
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="hv-card p-4">
                <ArrowDownLeftIcon
                  className="h-5 w-5 text-forest"
                  weight="bold"
                />
                <p className="mt-2 text-xs font-semibold text-slate">
                  {t("Income {month}", { month: monthName(today) })}
                </p>
                <p className="text-lg font-extrabold">
                  {formatMoney(s.totals.income)}
                </p>
              </div>
              <div className="hv-card p-4">
                <ArrowUpRightIcon
                  className="h-5 w-5 text-terra"
                  weight="bold"
                />
                <p className="mt-2 text-xs font-semibold text-slate">
                  {t("Expense")}
                </p>
                {/* Red only when it is a warning: spending more than came in, or a budget is over. */}
                <p
                  className={`text-lg font-extrabold ${Number(s.totals.expense) > Number(s.totals.income) || s.budgets.some((b) => b.level === "over") ? "text-terra" : ""}`}
                >
                  {formatMoney(s.totals.expense)}
                </p>
              </div>
            </div>
            <Section title="Spending by category" />
            <div className="hv-card p-5">
              <Donut items={s.expenseByCategory} />
            </div>
            {s.budgets.length > 0 && <Budgets budgets={s.budgets} />}
          </div>
          <div>
            <Accounts />
            <Categories />
          </div>
        </div>
      )}
    </QueryView>
  );
}

function NetBalance({ summary }: { summary: Summary }) {
  const byCurrency = new Map<string, number>();
  for (const a of summary.accounts)
    byCurrency.set(
      a.currency,
      (byCurrency.get(a.currency) ?? 0) + Number(a.balance),
    );
  const rows = [...byCurrency.entries()];
  return (
    <div
      className="rounded-[28px] p-5 text-white"
      style={{
        background:
          "linear-gradient(150deg,var(--color-forest-soft),var(--color-forest-deep))",
      }}
    >
      <p className="text-xs font-semibold text-white/70">
        {t(t("Total net balance"))}
      </p>
      {rows.length ? (
        rows.map(([c, n]) => (
          <p key={c} className="mt-1 text-3xl font-extrabold">
            {formatMoney(n, c)}
          </p>
        ))
      ) : (
        <p className="mt-1 text-3xl font-extrabold">{formatMoney(0)}</p>
      )}
      <p className="mt-2 text-xs text-white/70">
        {t("{n} active accounts", { n: summary.accounts.length })}
      </p>
    </div>
  );
}

function Donut({ items }: { items: Summary["expenseByCategory"] }) {
  if (!items.length) return <Empty>{t("No spending this month yet.")}</Empty>;
  const total = items.reduce((s, x) => s + Number(x.total), 0);
  const shares = items.map((x) => (Number(x.total) / total) * 100);
  const starts = shares.map((_, i) =>
    shares.slice(0, i).reduce((a, b) => a + b, 0),
  );
  return (
    <div className="flex items-center gap-5">
      <svg
        viewBox="0 0 36 36"
        className="h-32 w-32 flex-none -rotate-90"
        aria-hidden
      >
        <circle
          cx="18"
          cy="18"
          r="15.915"
          fill="none"
          style={{ stroke: "var(--color-track)" }}
          strokeWidth="5"
        />
        {items.map((x, i) => {
          const p = shares[i]!;
          return (
            <circle
              key={x.categoryId}
              cx="18"
              cy="18"
              r="15.915"
              fill="none"
              // As a style, so the theme's CSS variable works for the stroke.
              style={{ stroke: x.color ?? PALETTE[i % PALETTE.length] }}
              strokeWidth="5"
              strokeDasharray={`${Math.max(0, p - 0.8)} ${100 - p + 0.8}`}
              strokeDashoffset={-starts[i]!}
            />
          );
        })}
      </svg>
      <div className="flex-1 space-y-2 text-xs">
        {items.slice(0, 7).map((x, i) => (
          <div key={x.categoryId} className="flex items-center gap-2">
            <i
              className="h-2.5 w-2.5 flex-none rounded-full"
              style={{ background: x.color ?? PALETTE[i % PALETTE.length] }}
            />
            <span className="flex-1 truncate font-semibold">{x.name}</span>
            <span className="text-slate">{formatMoney(x.total)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Accounts() {
  const accounts = useAccountsAll();
  const form = useAccountsForm();
  const remove = useAccountsDelete();
  const ed = useEditor<Account>();
  const typeLabel = (t: string) =>
    ACCOUNT_TYPES.find((x) => x.value === t)?.label ?? t;
  return (
    <>
      <Section
        title="Accounts"
        className="lg:mt-0"
        action={
          <button
            type="button"
            onClick={() => ed.create()}
            className="text-xs font-bold text-forest"
          >
            + {t("Add")}
          </button>
        }
      />
      <QueryView
        query={accounts}
        empty="No accounts yet. Add a bank account, wallet or e-wallet."
      >
        {(rows) => (
          <div className="hv-card divide-y divide-line">
            {rows.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => ed.edit(a)}
                className="tap flex w-full items-center gap-3 p-3.5 text-left"
              >
                <IconTile
                  slug={a.iconSlug}
                  fallback="wallet"
                  fg={a.color ?? undefined}
                />
                <span className="min-w-0 flex-1">
                  <b className="block truncate text-sm">{a.name}</b>
                  <span className="text-xs text-slate">
                    {t(typeLabel(a.type))}
                    {a.isPrivate && ` · ${t("Personal")}`}
                  </span>
                </span>
                <b
                  className={`text-sm ${Number(a.balance) < 0 ? "text-terra" : ""}`}
                >
                  {formatMoney(a.balance, a.currency)}
                </b>
              </button>
            ))}
          </div>
        )}
      </QueryView>
      <FormSheet
        open={ed.open}
        onClose={ed.close}
        title={ed.item ? "Edit account" : "New account"}
        fields={accountFields}
        initial={ed.item ?? { type: "bank", isPrivate: false }}
        onSubmit={ed.item ? form.update(ed.item.id) : form.create}
        onDelete={ed.item ? remove(ed.item.id) : undefined}
      />
    </>
  );
}

const LEVEL: Record<Budget["level"], { color: string; chip: string }> = {
  ok: { color: "var(--color-forest)", chip: tone.ok },
  warn: { color: "var(--color-gold)", chip: tone.warn },
  over: { color: "var(--color-terra)", chip: tone.bad },
};

/** Monthly budget per category: a bar each, gold from 80%, terra from 100%. */
function Budgets({ budgets }: { budgets: Budget[] }) {
  return (
    <>
      <Section title="This month's budget" />
      <div className="hv-card space-y-4 p-4">
        {budgets.map((b) => {
          const l = LEVEL[b.level];
          return (
            <div key={b.categoryId}>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <b className="truncate text-sm">{b.name}</b>
                <Chip className={l.chip}>
                  {b.level === "over"
                    ? t("Over · {pct}%", { pct: b.pct })
                    : `${b.pct}%`}
                </Chip>
              </div>
              <Bar pct={Math.min(b.pct, 100)} color={l.color} />
              <p className="mt-1 text-xs text-slate">
                {t("{spent} of {budget}", {
                  spent: formatMoney(b.spent),
                  budget: formatMoney(b.budget),
                })}
              </p>
            </div>
          );
        })}
      </div>
    </>
  );
}

function Categories() {
  const categories = useCategoriesAll();
  const form = useCategoriesForm();
  const remove = useCategoriesDelete();
  const ed = useEditor<Category>();
  // Type is fixed once created; income categories have no budget.
  const fields = ed.item
    ? categoryFields.filter(
        (f) =>
          f.name !== "type" &&
          (f.name !== "monthlyBudget" || ed.item!.type === "expense"),
      )
    : categoryFields;
  return (
    <>
      <Section
        title="Categories"
        action={
          <button
            type="button"
            onClick={() => ed.create()}
            className="text-xs font-bold text-forest"
          >
            + {t("Add")}
          </button>
        }
      />
      <QueryView query={categories} empty="No categories yet.">
        {(rows) => (
          <div className="hv-card space-y-3 p-4">
            {(["expense", "income"] as const).map((type) => (
              <div key={type}>
                <p className="mb-2 text-xs font-bold text-slate">
                  {type === "expense" ? t("Expense") : t("Income")}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {rows
                    .filter((c) => c.type === type)
                    .map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => ed.edit(c)}
                        className="tap"
                      >
                        <Chip
                          className={
                            type === "expense"
                              ? "bg-blush text-terra"
                              : undefined
                          }
                        >
                          {c.name}
                        </Chip>
                      </button>
                    ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </QueryView>
      <FormSheet
        open={ed.open}
        onClose={ed.close}
        title={ed.item ? "Edit category" : "New category"}
        fields={fields}
        initial={ed.item ?? { type: "expense" }}
        onSubmit={ed.item ? form.update(ed.item.id) : form.create}
        onDelete={ed.item ? remove(ed.item.id) : undefined}
      />
    </>
  );
}

export function PocketsTab() {
  const { today } = useToday();
  const summary = useSummaryAll(today.slice(0, 7));
  const pockets = usePocketsAll();
  const form = usePocketsForm();
  const remove = usePocketsDelete();
  const ed = useEditor<Pocket>();
  return (
    <>
      <AddBar label="Add a pocket" onClick={() => ed.create()} />
      <QueryView
        query={summary}
        isEmpty={(s) => !s.pockets.length}
        empty="No pockets yet. Pockets split the monthly budget: groceries, dates, bills…"
      >
        {(s) => (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {s.pockets.map((p) => {
              const budget = Number(p.monthlyBudget ?? 0);
              const left = budget - Number(p.spent);
              const pct = budget ? percent(Math.max(0, left), budget) : 0;
              const full = pockets.data?.find((x) => x.id === p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => full && ed.edit(full)}
                  className="tap hv-card flex flex-col p-4 text-left"
                >
                  <IconTile
                    slug={p.iconSlug}
                    fallback="wallet"
                    size="sm"
                    fg={p.color ?? undefined}
                  />
                  <p className="mt-3 truncate text-xs font-bold text-slate">
                    {p.name}
                  </p>
                  {budget ? (
                    <>
                      <p
                        className={`font-extrabold ${left < 0 ? "text-terra" : ""}`}
                      >
                        {formatMoney(left)}
                      </p>
                      <Bar
                        className="mt-2"
                        pct={pct}
                        color={pct < 30 ? "#C86D51" : undefined}
                      />
                      <p className="mt-1 text-xs text-slate">
                        {t("left of {budget}", { budget: formatMoney(budget) })}
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="font-extrabold">{formatMoney(p.spent)}</p>
                      <p className="mt-1 text-xs text-slate">
                        {t("spent · no budget")}
                      </p>
                    </>
                  )}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => ed.create()}
              className="tap hidden place-items-center rounded-[22px] border-2 border-dashed border-sage text-forest md:grid"
              aria-label={t("Add a pocket")}
            >
              <PlusIcon className="h-6 w-6" />
            </button>
          </div>
        )}
      </QueryView>
      <FormSheet
        open={ed.open}
        onClose={ed.close}
        title={ed.item ? "Edit pocket" : "New pocket"}
        fields={pocketFields}
        initial={ed.item ?? { isPrivate: false }}
        onSubmit={ed.item ? form.update(ed.item.id) : form.create}
        onDelete={ed.item ? remove(ed.item.id) : undefined}
      />
    </>
  );
}
