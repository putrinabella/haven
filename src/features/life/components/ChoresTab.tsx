"use client";
import { confirmAlert } from "@/shared/utils/showAlert";
import { t } from "@/shared/i18n";
import {
  ArrowCounterClockwiseIcon,
  CheckIcon,
  HandshakeIcon,
  HeartIcon,
} from "@phosphor-icons/react";
import { useMemberOptions } from "@/features/household/members/hooks/useMemberOptions";
import { useEditor } from "@/shared/hooks/use-editor";
import { useMe } from "@/shared/hooks/use-session";
import { useToday } from "@/shared/hooks/use-today";
import { FormSheet } from "@/shared/ui/form";
import { AddBar, Chip, IconTile, QueryView, tone } from "@/shared/ui/kit";
import { formatDay, relativeDays } from "@/shared/utils/format";
import { useChoresAll } from "../chores/hooks/useChoresAll";
import { useChoresDelete } from "../chores/hooks/useChoresDelete";
import { useChoresDone } from "../chores/hooks/useChoresDone";
import { useChoresForm } from "../chores/hooks/useChoresForm";
import { useChoresHistory } from "../chores/hooks/useChoresHistory";
import { useChoresThank } from "../chores/hooks/useChoresThank";
import { useChoresUndoDone } from "../chores/hooks/useChoresUndoDone";
import { useChoresWeek } from "../chores/hooks/useChoresWeek";
import type { Chore } from "../chores/chores.types";
import { choreFields } from "../constants/fields";

const minusDays = (day: string, n: number) => {
  const d = new Date(`${day}T00:00:00`);
  d.setDate(d.getDate() - n);
  return d.toLocaleDateString("en-CA");
};

/** Household chores: whose turn it is, what got done this week, and a way to say thank you. */
export function ChoresTab() {
  const { today } = useToday();
  const chores = useChoresAll();
  const week = useChoresWeek(minusDays(today, 6), today);
  const { options, nameOf } = useMemberOptions();
  const form = useChoresForm();
  const remove = useChoresDelete();
  const done = useChoresDone();
  const undoDone = useChoresUndoDone();
  const ed = useEditor<Chore>();
  const history = useChoresHistory();
  const thank = useChoresThank();
  const { data: me } = useMe();

  return (
    <>
      <QueryView query={week} rows={1}>
        {(w) => (
          <div className="hv-card mb-3 p-4">
            <p className="flex items-center gap-2 text-xs font-bold text-slate">
              <HandshakeIcon className="h-4 w-4" /> {t("This week")}
            </p>
            <p className="mt-1.5 text-sm font-bold">
              {w.members.length > 1
                ? t("{n} chores done together", { n: w.total })
                : t("{n} chores done", { n: w.total })}
            </p>
            {w.total > 0 && (
              <ul className="mt-2 space-y-1">
                {w.members
                  .filter((m) => m.chores.length > 0)
                  .map((m) => (
                    <li key={m.userId} className="text-xs text-slate">
                      <b className="text-ink">{nameOf(m.userId)}</b>:{" "}
                      {m.chores.join(", ")}
                    </li>
                  ))}
              </ul>
            )}
            {w.members.length < 2 && (
              <p className="mt-2 text-xs text-slate">
                {t("Invite your partner to share the chores.")}
              </p>
            )}
          </div>
        )}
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
                      {t("every {n} days", { n: c.everyDays })} ·{" "}
                      {!c.takeTurns
                        ? t("Either of us")
                        : c.turnUserId
                          ? t("{name}'s turn", { name: nameOf(c.turnUserId) })
                          : t("Anyone's turn")}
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
                    {h.doneByName ?? nameOf(h.doneBy)} · {formatDay(h.doneOn)}
                    {h.thankedAt && h.doneBy === me?.id && (
                      <>
                        {" · "}
                        <span className="text-forest">
                          {t("{name} said thank you", {
                            name: nameOf(h.thankedBy ?? ""),
                          })}
                        </span>
                      </>
                    )}
                  </span>
                </span>
                {me && h.doneBy !== me.id && (
                  <button
                    type="button"
                    disabled={!!h.thankedAt}
                    aria-label={t("Say thank you for: {name}", {
                      name: h.choreName,
                    })}
                    onClick={() => void thank(h.id)}
                    className={`tap flex flex-none items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold ${
                      h.thankedAt
                        ? "bg-sage/60 text-forest"
                        : "border border-line bg-surf text-slate"
                    }`}
                  >
                    <HeartIcon
                      className="h-3.5 w-3.5"
                      weight={h.thankedAt ? "fill" : "regular"}
                    />{" "}
                    {h.thankedAt ? t("Thanked") : t("Thank you")}
                  </button>
                )}
                <button
                  type="button"
                  aria-label={t("Undo: {name}", { name: h.choreName })}
                  onClick={async () => {
                    if (
                      await confirmAlert({
                        icon: "question",
                        title: t("Undo this chore?"),
                        text: t("Undo “{name}” ({date})?", {
                          name: h.choreName,
                          date: formatDay(h.doneOn),
                        }),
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
        initial={ed.item ?? { takeTurns: true, everyDays: 7 }}
        onSubmit={(v) => {
          const body = {
            ...v,
            takeTurns: v.takeTurns !== false,
            everyDays: Number(v.everyDays),
          };
          return ed.item ? form.update(ed.item.id)(body) : form.create(body);
        }}
        onDelete={ed.item ? remove(ed.item.id) : undefined}
      />
    </>
  );
}
