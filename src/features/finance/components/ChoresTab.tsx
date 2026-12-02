"use client";
import { CheckIcon, ScalesIcon } from "@phosphor-icons/react";
import { useMemberOptions } from "@/features/household/api";
import { useCrud, useEditor } from "@/shared/hooks/use-resource";
import { useToday } from "@/shared/hooks/use-today";
import { FormSheet } from "@/shared/ui/form";
import { AddBar, Bar, Chip, IconTile, QueryView, tone } from "@/shared/ui/kit";
import { relativeDays } from "@/shared/utils/format";
import { useChoreBalance, useChores, type Chore } from "../api";
import { choreFields } from "./forms";

const minusDays = (day: string, n: number) => {
  const d = new Date(`${day}T00:00:00`);
  d.setDate(d.getDate() - n);
  return d.toLocaleDateString("en-CA");
};

/** Household chores with a weekly fair-share balance (weighted points per member). */
export function ChoresTab() {
  const { today } = useToday();
  const chores = useChores();
  const balance = useChoreBalance(minusDays(today, 6), today);
  const { options, nameOf, me } = useMemberOptions();
  const crud = useCrud("/life/chores", ["life", "finance"]);
  const ed = useEditor<Chore>();

  return (
    <>
      <QueryView query={balance} rows={1}>
        {(b) => {
          const [a, c] = b.members;
          return (
            <div className="hv-card mb-3 p-4">
              <p className="flex items-center gap-2 text-xs font-bold text-slate">
                <ScalesIcon className="h-4 w-4" /> Fair share 7 hari terakhir
              </p>
              {a && c ? (
                <>
                  <div className="mt-2 flex justify-between text-sm font-bold">
                    <span>
                      {nameOf(a.userId)} · {a.points} poin
                    </span>
                    <span>
                      {c.points} poin · {nameOf(c.userId)}
                    </span>
                  </div>
                  <Bar
                    className="mt-2"
                    pct={b.total ? a.share : 50}
                    color="#3F6B47"
                  />
                  <p className="mt-2 text-xs text-slate">
                    {b.isBalanced
                      ? "Seimbang. Mantap!"
                      : `Giliran berikutnya sebaiknya ${nameOf(b.suggestedNext)}${b.suggestedNext === me ? " 😉" : ""}.`}
                  </p>
                </>
              ) : (
                <p className="mt-2 text-sm text-slate">
                  {b.total} poin minggu ini. Ajak pasangan bergabung untuk
                  melihat pembagian tugas.
                </p>
              )}
            </div>
          );
        }}
      </QueryView>
      <AddBar label="Tambah tugas rumah" onClick={() => ed.create()} />
      <QueryView
        query={chores}
        empty="Belum ada tugas rumah. Cuci piring, sapu, buang sampah…"
      >
        {(rows) => (
          <div className="hv-card divide-y divide-line">
            {rows.map((c) => (
              <div key={c.id} className="flex items-center gap-3 p-3.5">
                <button
                  type="button"
                  onClick={() => ed.edit(c)}
                  className="tap flex min-w-0 flex-1 items-center gap-3 text-left"
                >
                  <IconTile slug={c.iconSlug} fallback="broom" />
                  <span className="min-w-0 flex-1">
                    <b className="block truncate text-sm">{c.name}</b>
                    <span className="text-xs text-slate">
                      {"●".repeat(c.points)} · tiap {c.everyDays} hari
                      {c.turnUserId && ` · giliran ${nameOf(c.turnUserId)}`}
                    </span>
                  </span>
                  <Chip className={c.isDue ? tone.bad : tone.muted}>
                    {c.isDue
                      ? c.daysUntilDue < 0
                        ? `Telat ${-c.daysUntilDue} hr`
                        : "Hari ini"
                      : relativeDays(c.daysUntilDue)}
                  </Chip>
                </button>
                <button
                  type="button"
                  aria-label={`Selesai: ${c.name}`}
                  onClick={() =>
                    crud.action(
                      "POST",
                      `/${c.id}/done`,
                      { doneOn: today },
                      `+${c.points} poin`,
                    )
                  }
                  className="tap grid h-9 w-9 flex-none place-items-center rounded-full bg-sage/60 text-forest"
                >
                  <CheckIcon className="h-4 w-4" weight="bold" />
                </button>
              </div>
            ))}
          </div>
        )}
      </QueryView>
      <FormSheet
        open={ed.open}
        onClose={ed.close}
        title={ed.item ? "Ubah tugas" : "Tugas rumah baru"}
        fields={choreFields(options)}
        initial={
          ed.item
            ? { ...ed.item, points: String(ed.item.points) }
            : { points: "2", everyDays: 7 }
        }
        onSubmit={(v) => {
          const body = {
            ...v,
            points: Number(v.points),
            everyDays: Number(v.everyDays),
          };
          return ed.item ? crud.update(ed.item.id)(body) : crud.create(body);
        }}
        onDelete={ed.item ? crud.remove(ed.item.id) : undefined}
      />
    </>
  );
}
