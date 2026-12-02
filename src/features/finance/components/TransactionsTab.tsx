"use client";
import { dateLocale, t } from "@/shared/i18n";
import { useState } from "react";
import {
  ArrowsLeftRightIcon,
  MagnifyingGlassIcon,
} from "@phosphor-icons/react";
import { useApi, useEditor } from "@/shared/hooks/use-resource";
import { useDebounce } from "@/shared/hooks/use-debounce";
import { FormSheet } from "@/shared/ui/form";
import { AddBar, QueryView, Segments, btn } from "@/shared/ui/kit";
import IconRenderer from "@/shared/components/IconRenderer";
import { formatMoney } from "@/shared/utils/format";
import {
  useFinanceCrud,
  useTransactions,
  type Paged,
  type Transaction,
  type Transfer,
} from "../api";
import { transactionFields, transferFields } from "./forms";
import { useLookups } from "./FinanceScreen";

type Filter = "all" | "income" | "expense" | "transfer";

const dayLabel = (iso: string) => {
  const d = new Date(iso);
  const today = new Date();
  const diff = Math.round(
    (new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate(),
    ).getTime() -
      new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) /
      864e5,
  );
  if (diff === 0) return t("Today");
  if (diff === 1) return t("Yesterday");
  return d.toLocaleDateString(dateLocale(), {
    weekday: "long",
    day: "numeric",
    month: "short",
  });
};

function groupByDay<T extends { occurredAt: string }>(rows: T[]) {
  const groups = new Map<string, T[]>();
  for (const r of rows) {
    const k = dayLabel(r.occurredAt);
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }
  return [...groups.entries()];
}

export function TransactionsTab() {
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const q = useDebounce(search, 300);
  const lookups = useLookups();
  const tx = useFinanceCrud("/finance/transactions");
  const tr = useFinanceCrud("/finance/transfers");
  const txEd = useEditor<Transaction>();
  const trEd = useEditor<Transfer>();

  const params = {
    page,
    size: 30,
    ...(q ? { search: q } : {}),
    ...(filter === "income" || filter === "expense" ? { type: filter } : {}),
  };
  const list = useTransactions(params);
  const transfers = useApi<Paged<Transfer>>(
    ["finance", "transfers"],
    "/finance/transfers",
    { page, size: 30 },
    {
      enabled: filter === "transfer",
      keepPrevious: true,
    },
  );

  const nameOf = (rows: { id: string; name: string }[], id: string | null) =>
    rows.find((r) => r.id === id)?.name ?? "";
  const cat = (id: string) => lookups.categories.find((c) => c.id === id);

  const pager = (meta?: Paged<unknown>["meta"]) =>
    meta && (meta.totalPages ?? 1) > 1 ? (
      <div className="mt-4 flex items-center justify-center gap-3">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => setPage(page - 1)}
          className={btn.ghost}
        >
          {t("Previous")}
        </button>
        <span className="text-xs font-bold text-slate">
          {meta.page} / {meta.totalPages}
        </span>
        <button
          type="button"
          disabled={page >= (meta.totalPages ?? 1)}
          onClick={() => setPage(page + 1)}
          className={btn.ghost}
        >
          {t("Next")}
        </button>
      </div>
    ) : null;

  return (
    <>
      <AddBar label="Record a transaction" onClick={() => txEd.create()}>
        <button
          type="button"
          onClick={() => trEd.create()}
          className="tap flex items-center gap-1.5 rounded-2xl border-2 border-dashed border-sage bg-surf/60 px-4 text-sm font-bold text-forest"
        >
          <ArrowsLeftRightIcon className="h-4 w-4" /> {t("Transfer")}
        </button>
      </AddBar>
      <div className="flex flex-wrap items-center gap-2">
        <Segments
          value={filter}
          onChange={(v) => {
            setFilter(v);
            setPage(1);
          }}
          options={[
            ["all", "All"],
            ["income", "Income"],
            ["expense", "Expense"],
            ["transfer", "Transfer"],
          ]}
        />
        {filter !== "transfer" && (
          <label className="mb-3 flex min-w-[180px] flex-1 items-center gap-2 rounded-full border border-line bg-surf px-3.5 py-2">
            <MagnifyingGlassIcon className="h-4 w-4 text-slate" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={t("Search notes…")}
              className="w-full bg-transparent text-sm outline-none"
            />
          </label>
        )}
      </div>

      {filter === "transfer" ? (
        <QueryView
          query={transfers}
          isEmpty={(d) => !d.items.length}
          empty="No transfers between accounts yet."
        >
          {(d) => (
            <>
              {groupByDay(d.items).map(([day, rows]) => (
                <div key={day}>
                  <p className="mb-2 mt-4 text-xs font-bold text-slate">
                    {day}
                  </p>
                  <div className="hv-card divide-y divide-line">
                    {rows.map((tr) => (
                      <button
                        key={tr.id}
                        type="button"
                        onClick={() => trEd.edit(tr)}
                        className="tap flex w-full items-center gap-3 p-3.5 text-left"
                      >
                        <span className="grid h-10 w-10 flex-none place-items-center rounded-2xl bg-mist text-slate">
                          <ArrowsLeftRightIcon className="h-5 w-5" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <b className="block truncate text-sm">
                            {tr.description || t("Transfer")}
                          </b>
                          <span className="text-xs text-slate">
                            {nameOf(lookups.accounts, tr.fromAccountId)} →{" "}
                            {nameOf(lookups.accounts, tr.toAccountId)}
                          </span>
                        </span>
                        <b className="text-sm">{formatMoney(tr.amount)}</b>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              {pager(d.meta)}
            </>
          )}
        </QueryView>
      ) : (
        <QueryView
          query={list}
          isEmpty={(d) => !d.items.length}
          empty="No transactions yet. Tap “Record a transaction” to start."
        >
          {(d) => (
            <>
              {groupByDay(d.items).map(([day, rows]) => (
                <div key={day}>
                  <p className="mb-2 mt-4 text-xs font-bold text-slate">
                    {day}
                  </p>
                  <div className="hv-card divide-y divide-line">
                    {rows.map((tr) => {
                      const c = cat(tr.categoryId);
                      const income = tr.type === "income";
                      return (
                        <button
                          key={tr.id}
                          type="button"
                          onClick={() => txEd.edit(tr)}
                          className={`tap flex w-full items-center gap-3 p-3.5 text-left ${tr.status === "cancelled" ? "opacity-50" : ""}`}
                        >
                          <span
                            className={`grid h-10 w-10 flex-none place-items-center rounded-2xl ${income ? "bg-sage/50 text-forest" : "bg-blush text-terra"}`}
                          >
                            <IconRenderer
                              name={
                                c?.iconSlug ||
                                (income ? "arrow-down-left" : "receipt")
                              }
                            />
                          </span>
                          <span className="min-w-0 flex-1">
                            <b className="block truncate text-sm">
                              {tr.description || c?.name || t("Transaction")}
                            </b>
                            <span className="text-xs text-slate">
                              {[
                                c?.name,
                                nameOf(lookups.pockets, tr.pocketId),
                                nameOf(lookups.accounts, tr.accountId),
                                tr.scope === "personal" ? t("Personal") : "",
                                tr.recurringId ? t("Automatic") : "",
                                tr.receiptUrl ? t("Has receipt") : "",
                                tr.status === "pending" ? t("Pending") : "",
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </span>
                          </span>
                          <b
                            className={`text-sm ${income ? "text-forest" : "text-terra"}`}
                          >
                            {income ? "+" : "−"}
                            {formatMoney(tr.amount)}
                          </b>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
              {pager(d.meta)}
            </>
          )}
        </QueryView>
      )}

      <FormSheet
        open={txEd.open}
        onClose={txEd.close}
        title={txEd.item ? "Edit transaction" : "Record a transaction"}
        fields={[
          ...transactionFields(lookups),
          ...(txEd.item
            ? [
                {
                  name: "status",
                  label: "Status",
                  type: "select" as const,
                  required: true,
                  options: [
                    { value: "completed", label: "Completed" },
                    { value: "pending", label: "Pending" },
                    { value: "cancelled", label: "Cancelled" },
                  ],
                },
              ]
            : []),
        ]}
        initial={
          txEd.item ?? {
            type: "expense",
            scope: "household",
            accountId: lookups.accounts.find((a) => !a.isArchived)?.id,
          }
        }
        onSubmit={(v) => {
          const body =
            v.type === "income"
              ? { ...v, pocketId: null, scope: "household" }
              : v;
          return txEd.item ? tx.update(txEd.item.id)(body) : tx.create(body);
        }}
        onDelete={txEd.item ? tx.remove(txEd.item.id) : undefined}
      />
      <FormSheet
        open={trEd.open}
        onClose={trEd.close}
        title={trEd.item ? "Edit transfer" : "Transfer between accounts"}
        fields={transferFields(lookups)}
        initial={trEd.item ?? {}}
        onSubmit={trEd.item ? tr.update(trEd.item.id) : tr.create}
        onDelete={trEd.item ? tr.remove(trEd.item.id) : undefined}
      />
    </>
  );
}
