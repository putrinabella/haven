"use client";
import { t } from "@/shared/i18n";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { XIcon } from "@phosphor-icons/react";
import { useReminderState } from "@/shared/hooks/use-reminder-state";
import { useReminders, type Reminder } from "@/shared/hooks/use-session";
import { formatDay, relativeDays } from "@/shared/utils/format";
import { reminderMeta, reminderTitle } from "./reminder-meta";
import { Sheet } from "./Sheet";
import ActionButton from "@/shared/components/ActionButton";

/**
 * The bell: what needs attention today. Opening it reads everything (the badge clears; AppShell does
 * that and passes `fresh`, the ones that were new, so they keep a dot here). Each reminder can be
 * cleared, or all at once, with Undo; a cleared one comes back only when it changes (a new due date).
 */
export function RemindersSheet({
  open,
  onClose,
  fresh,
}: {
  open: boolean;
  onClose: () => void;
  fresh: ReadonlySet<string>;
}) {
  const { data, isLoading, isError } = useReminders();
  const mark = useReminderState();
  const [busy, setBusy] = useState(false);
  // The sheet is a modal dialog, which blocks the app's toast (it sits outside), so the "Undo" bar
  // lives in here instead.
  const [note, setNote] = useState<{ text: string; undo?: string[] } | null>(
    null,
  );
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const say = (text: string, undo?: string[]) => {
    clearTimeout(timer.current);
    setNote({ text, undo });
    timer.current = setTimeout(() => setNote(null), 6000);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  const clear = async (keys: string[], message: string) => {
    setBusy(true);
    try {
      await mark(keys, "cleared");
      say(message, keys);
    } catch {
      say(t("Couldn't clear. Try again"));
    } finally {
      setBusy(false);
    }
  };

  const undo = async (keys: string[]) => {
    setNote(null);
    try {
      await mark(keys, "restored");
    } catch {
      say(t("Couldn't bring it back. Try again"));
    }
  };

  // A note from the last visit is not shown next time.
  const close = () => {
    setNote(null);
    onClose();
  };

  const newCount = data?.filter((r) => fresh.has(r.key)).length ?? 0;

  return (
    <Sheet open={open} onClose={close} title="Reminders">
      {isLoading && (
        <p className="py-8 text-center text-sm text-slate">
          {t("Loading reminders…")}
        </p>
      )}
      {isError && (
        <p className="py-8 text-center text-sm text-terra">
          {t("Couldn't load reminders. Try again shortly.")}
        </p>
      )}
      {data && !data.length && (
        <p className="py-8 text-center text-sm text-slate">
          {t("No reminders. All good.")}
        </p>
      )}
      {note && (
        <div
          role="status"
          className="sticky top-0 z-10 mb-2.5 flex items-center justify-between gap-3 rounded-full bg-ink py-2 pr-2 pl-4 text-sm font-semibold text-ivory shadow-lg"
        >
          <span className="min-w-0 truncate">{note.text}</span>
          {note.undo && (
            <button
              type="button"
              onClick={() => void undo(note.undo!)}
              className="tap flex-none rounded-full bg-ivory/15 px-3 py-1 text-sm font-extrabold text-ivory"
            >
              {t("Undo")}
            </button>
          )}
        </div>
      )}
      {newCount > 0 && (
        <p className="mb-2 text-xs font-bold text-forest">
          {newCount === 1 ? t("1 new") : t("{n} new", { n: newCount })}
        </p>
      )}
      <ul className="space-y-2.5">
        {data?.map((r) => (
          <Row
            key={r.key}
            r={r}
            isNew={fresh.has(r.key)}
            onOpen={close}
            onClear={() => void clear([r.key], t("Reminder cleared"))}
          />
        ))}
      </ul>
      <div className="mt-3 flex gap-2">
        {!!data?.length && (
          <ActionButton
            variant="soft"
            size="lg"
            className="flex-1"
            loading={busy}
            onClick={() =>
              void clear(
                data.map((r) => r.key),
                t("{n} reminders cleared", { n: data.length }),
              )
            }
          >
            {t("Clear all")}
          </ActionButton>
        )}
        <ActionButton
          to="/settings?section=reminders"
          onClick={close}
          variant="ghost"
          size="lg"
          className="flex-1"
        >
          {t("Reminder settings")}
        </ActionButton>
      </div>
    </Sheet>
  );
}

function Row({
  r,
  isNew,
  onOpen,
  onClear,
}: {
  r: Reminder;
  isNew: boolean;
  onOpen: () => void;
  onClear: () => void;
}) {
  const { href, Icon } = reminderMeta(r.kind);
  const urgent = r.severity === "high";
  const title = reminderTitle(r);
  return (
    <li
      className={`hv-card flex items-center gap-1 py-1.5 pr-1.5 pl-1.5 ${isNew ? "ring-1 ring-forest/30" : ""}`}
    >
      <Link
        href={href}
        onClick={onOpen}
        className="tap flex min-w-0 flex-1 items-center gap-3 rounded-2xl p-2 text-left"
      >
        <span
          className={`grid h-10 w-10 flex-none place-items-center rounded-2xl ${urgent ? "bg-blush text-terra" : "bg-sage/50 text-forest"}`}
        >
          <Icon className="h-5 w-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            {isNew && (
              <span
                aria-label={t("New")}
                className="h-2 w-2 flex-none rounded-full bg-forest"
              />
            )}
            <b className="block truncate text-sm">{title}</b>
          </span>
          <span className="text-xs text-slate">
            {r.date
              ? `${relativeDays(r.daysUntil)} · ${formatDay(r.date)}`
              : relativeDays(r.daysUntil)}
          </span>
        </span>
      </Link>
      <button
        type="button"
        onClick={onClear}
        aria-label={t("Clear “{name}”", { name: title })}
        title={t("Clear")}
        className="tap grid hit h-9 w-9 flex-none place-items-center rounded-full text-slate hover:bg-ink/5"
      >
        <XIcon className="h-4 w-4" weight="bold" />
      </button>
    </li>
  );
}
