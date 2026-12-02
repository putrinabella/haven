"use client";
import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  PlusIcon,
} from "@phosphor-icons/react";
import { useEditor } from "@/shared/hooks/use-resource";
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
} from "@/shared/ui/kit";
import { formatMoney, monthName, percent } from "@/shared/utils/format";
import {
  ACCOUNT_TYPES,
  useAccounts,
  useCategories,
  useFinanceCrud,
  usePockets,
  useSummary,
  type Account,
  type Category,
  type Pocket,
  type Summary,
} from "../api";
import { accountFields, categoryFields, pocketFields } from "./forms";

const PALETTE = [
  "#3F6B47",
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
  const summary = useSummary(today.slice(0, 7));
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
                  Pemasukan {monthName(today)}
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
                  Pengeluaran
                </p>
                <p className="text-lg font-extrabold text-terra">
                  {formatMoney(s.totals.expense)}
                </p>
              </div>
            </div>
            <Section title="Spending by category" />
            <div className="hv-card p-5">
              <Donut items={s.expenseByCategory} />
            </div>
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
      <p className="text-xs font-semibold text-white/70">Total net balance</p>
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
        {summary.accounts.length} akun aktif
      </p>
    </div>
  );
}

function Donut({ items }: { items: Summary["expenseByCategory"] }) {
  if (!items.length) return <Empty>Belum ada pengeluaran bulan ini.</Empty>;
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
              stroke={x.color ?? PALETTE[i % PALETTE.length]}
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
  const accounts = useAccounts();
  const crud = useFinanceCrud("/finance/accounts");
  const ed = useEditor<Account>();
  const typeLabel = (t: string) =>
    ACCOUNT_TYPES.find((x) => x.value === t)?.label ?? t;
  return (
    <>
      <Section
        title="Akun"
        className="lg:mt-0"
        action={
          <button
            type="button"
            onClick={() => ed.create()}
            className="text-xs font-bold text-forest"
          >
            + Tambah
          </button>
        }
      />
      <QueryView
        query={accounts}
        empty="Belum ada akun. Tambahkan rekening, dompet atau e-wallet."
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
                    {typeLabel(a.type)}
                    {a.isPrivate && " · Pribadi"}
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
        title={ed.item ? "Ubah akun" : "Akun baru"}
        fields={accountFields}
        initial={ed.item ?? { type: "bank", isPrivate: false }}
        onSubmit={ed.item ? crud.update(ed.item.id) : crud.create}
        onDelete={ed.item ? crud.remove(ed.item.id) : undefined}
      />
    </>
  );
}

function Categories() {
  const categories = useCategories();
  const crud = useFinanceCrud("/finance/categories");
  const ed = useEditor<Category>();
  const fields = ed.item
    ? categoryFields.filter((f) => f.name !== "type")
    : categoryFields;
  return (
    <>
      <Section
        title="Kategori"
        action={
          <button
            type="button"
            onClick={() => ed.create()}
            className="text-xs font-bold text-forest"
          >
            + Tambah
          </button>
        }
      />
      <QueryView query={categories} empty="Belum ada kategori.">
        {(rows) => (
          <div className="hv-card space-y-3 p-4">
            {(["expense", "income"] as const).map((type) => (
              <div key={type}>
                <p className="mb-2 text-xs font-bold text-slate">
                  {type === "expense" ? "Pengeluaran" : "Pemasukan"}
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
        title={ed.item ? "Ubah kategori" : "Kategori baru"}
        fields={fields}
        initial={ed.item ?? { type: "expense" }}
        onSubmit={ed.item ? crud.update(ed.item.id) : crud.create}
        onDelete={ed.item ? crud.remove(ed.item.id) : undefined}
      />
    </>
  );
}

export function PocketsTab() {
  const { today } = useToday();
  const summary = useSummary(today.slice(0, 7));
  const pockets = usePockets();
  const crud = useFinanceCrud("/finance/pockets");
  const ed = useEditor<Pocket>();
  return (
    <>
      <AddBar label="Tambah pocket" onClick={() => ed.create()} />
      <QueryView
        query={summary}
        isEmpty={(s) => !s.pockets.length}
        empty="Belum ada pocket. Pocket membagi budget bulanan: belanja, kencan, tagihan…"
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
                      <p className="mt-1 text-[11px] text-slate">
                        sisa dari {formatMoney(budget)}
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="font-extrabold">{formatMoney(p.spent)}</p>
                      <p className="mt-1 text-[11px] text-slate">
                        terpakai · tanpa budget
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
              aria-label="Tambah pocket"
            >
              <PlusIcon className="h-6 w-6" />
            </button>
          </div>
        )}
      </QueryView>
      <FormSheet
        open={ed.open}
        onClose={ed.close}
        title={ed.item ? "Ubah pocket" : "Pocket baru"}
        fields={pocketFields}
        initial={ed.item ?? { isPrivate: false }}
        onSubmit={ed.item ? crud.update(ed.item.id) : crud.create}
        onDelete={ed.item ? crud.remove(ed.item.id) : undefined}
      />
    </>
  );
}
