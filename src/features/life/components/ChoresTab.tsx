"use client";
import { confirmAlert } from "@/shared/utils/showAlert";
import { t } from "@/shared/i18n";
import {
  ArrowCounterClockwiseIcon,
  CheckIcon,
  ScalesIcon,
} from "@phosphor-icons/react";
import { useMemberOptions } from "@/features/household/members/hooks/useMemberOptions";
import { useEditor } from "@/shared/hooks/use-editor";
import { useToday } from "@/shared/hooks/use-today";
import { FormSheet } from "@/shared/ui/form";
import { AddBar, Bar, Chip, IconTile, QueryView, tone } from "@/shared/ui/kit";
import { formatDay, relativeDays } from "@/shared/utils/format";
import { useChoresAll } from "../chores/hooks/useChoresAll";
import { useChoresBalance } from "../chores/hooks/useChoresBalance";
import { useChoresDelete } from "../chores/hooks/useChoresDelete";
import { useChoresDone } from "../chores/hooks/useChoresDone";
import { useChoresForm } from "../chores/hooks/useChoresForm";
import { useChoresHistory } from "../chores/hooks/useChoresHistory";
import { useChoresUndoDone } from "../chores/hooks/useChoresUndoDone";
import type { Chore } from "../chores/chores.types";
import { choreFields } from "../constants/fields";

const minusDays = (day: string, n: number) => {
  const d = new Date(`${day}T00:00:00`);
  d.setDate(d.getDate() - n);
  return d.toLocaleDateString("en-CA");
};

/** Household chores with a weekly fair-share balance (weighted points per member). */
export function ChoresTab() {
  const { today } = useToday();
  const chores = useChoresAll();
  const balance = useChoresBalance(minusDays(today, 6), today);
  const { options, nameOf, me } = useMemberOptions();
  const form = useChoresForm();
  const remove = useChoresDelete();
  const done = useChoresDone();
  const undoDone = useChoresUndoDone();
  const ed = useEditor<Chore>();
  const history = useChoresHistory();

  return (
    <>
      <QueryView query={balance} rows={1}>
        {(b) => {
          const [a, c] = b.members;
          return (
            <div className="hv-card mb-3 p-4">
              <p className="flex items-center gap-2 text-xs font-bold text-slate">
                <ScalesIcon className="h-4 w-4" />{" "}
                {t("Fair share, last 7 days")}
              </p>
              {a && c ? (
                <>
                  <div className="mt-2 flex justify-between text-sm font-bold">
                    <span>
                      {nameOf(a.userId)} · {t("{n} points", { n: a.points })}
                    </span>
                    <span>
                      {t("{n} points", { n: c.points })} · {nameOf(c.userId)}
                    </span>
                  </div>
                  <Bar
                    className="mt-2"
                    pct={b.total ? a.share : 50}
                    color="var(--color-forest)"
                  />
                  <p className="mt-2 text-xs text-slate">
                    {b.isBalanced
                      ? t("Balanced. Nice!")
                      : `${t("Next turn should be {name}", { name: nameOf(b.suggestedNext) })}${b.suggestedNext === me ? " 😉" : ""}.`}
                  </p>
                </>
              ) : (
                <p className="mt-2 text-sm text-slate">
                  {t(
                    "{n} points this week. Invite your partner to see how chores are shared.",
                    { n: b.total },
                  )}
                </p>
              )}
            </div>
          );
        }}
      </QueryView>
      <AddBar label="Add a chore" onClick={() => ed.create()} />
      <QueryView
        query={chores}
        empty="No chores yet. Dishes, sweeping, taking out the rubbish…"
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
                      {"●".repeat(c.points)} ·{" "}
                      {t("every {n} days", { n: c.everyDays })}
                      {c.turnUserId &&
                        ` · ${t("{name}'s turn", { name: nameOf(c.turnUserId) })}`}
                    </span>
                  </span>
                  <Chip className={c.isDue ? tone.bad : tone.muted}>
                    {c.isDue
                      ? c.daysUntilDue < 0
                        ? t("{n} days late", { n: -c.daysUntilDue })
                        : t("Today")
                      : relativeDays(c.daysUntilDue)}
                  </Chip>
                </button>
                <button
                  type="button"
                  aria-label={t("Done: {name}", { name: c.name })}
                  onClick={() => void done({ chore: c, doneOn: today })}
                  className="tap grid hit h-9 w-9 flex-none place-items-center rounded-full bg-sage/60 text-forest"
                >
                  <CheckIcon className="h-4 w-4" weight="bold" />
                </button>
              </div>
            ))}
          </div>
        )}
      </QueryView>
      <h3 className="mt-6 mb-2.5 text-[15px] font-extrabold">{t("History")}</h3>
      <QueryView query={history} rows={2} empty="No chores done yet.">
        {(rows) => (
          <div className="hv-card divide-y divide-line">
            {rows.map((h) => (
              <div key={h.id} className="flex items-center gap-3 p-3.5">
                <span className="min-w-0 flex-1">
                  <b className="block truncate text-sm">{h.choreName}</b>
                  <span className="text-xs text-slate">
                    {h.doneByName ?? nameOf(h.doneBy)} · {formatDay(h.doneOn)} ·{" "}
                    {t("+{n} points", { n: h.points })}
                  </span>
                </span>
                <button
                  type="button"
                  aria-label={t("Undo: {name}", { name: h.choreName })}
                  onClick={async () => {
                    if (
                      await confirmAlert({
                        icon: "question",
                        title: t("Undo this chore?"),
                        text: t(
                          "Undo “{name}” ({date})? Its points are removed too.",
                          { name: h.choreName, date: formatDay(h.doneOn) },
                        ),
                        confirmButtonText: "Undo",
                      })
                    )
                      void undoDone(h.id);
                  }}
                  className="tap flex flex-none items-center gap-1 rounded-full border border-line bg-surf px-3 py-1.5 text-xs font-bold text-slate"
                >
                  <ArrowCounterClockwiseIcon className="h-3.5 w-3.5" />{" "}
                  {t("Undo")}
                </button>
              </div>
            ))}
          </div>
        )}
      </QueryView>
      <FormSheet
        open={ed.open}
        onClose={ed.close}
        title={ed.item ? "Edit chore" : "New chore"}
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
          return ed.item ? form.update(ed.item.id)(body) : form.create(body);
        }}
        onDelete={ed.item ? remove(ed.item.id) : undefined}
      />
    </>
  );
}
