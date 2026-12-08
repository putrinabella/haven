"use client";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { queryKeys } from "@/lib/queryKeys";
import { sessionService } from "../service/session.service";
import type { Reminder, ReminderState } from "../types/session";
import { useReminders } from "./use-session";

/**
 * Read / clear / restore bell reminders. The bell updates at once (badge and list); the server is told
 * after, and the list reloads from it when that fails or a cleared one comes back.
 */
export function useReminderState() {
  const qc = useQueryClient();
  return useCallback(
    async (keys: string[], state: ReminderState) => {
      if (!keys.length) return;
      const set = new Set(keys);
      const listKey = queryKeys.session.reminders.all;
      await qc.cancelQueries({ queryKey: listKey });
      if (state !== "restored")
        qc.setQueriesData<Reminder[]>({ queryKey: listKey }, (list) =>
          list
            ?.filter((r) => state !== "cleared" || !set.has(r.key))
            .map((r) => (set.has(r.key) ? { ...r, read: true } : r)),
        );
      try {
        await sessionService.markReminders(keys, state);
        if (state === "restored")
          await qc.invalidateQueries({ queryKey: listKey });
      } catch (e) {
        await qc.invalidateQueries({ queryKey: listKey });
        throw e;
      }
    },
    [qc],
  );
}

/**
 * Opening the bell (header or More): reads every new reminder, so the badge clears, and remembers which
 * were new so the sheet can mark them while it is open.
 *
 *   const bell = useReminderBell();
 *   <button onClick={bell.show}>…{bell.unread}</button>
 *   <RemindersSheet open={bell.open} onClose={bell.close} fresh={bell.fresh} />
 */
export function useReminderBell() {
  const { data } = useReminders();
  const mark = useReminderState();
  const [open, setOpen] = useState(false);
  const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set());
  const unreadKeys = (data ?? []).filter((r) => !r.read).map((r) => r.key);
  return {
    open,
    fresh,
    /** New reminders (the badge). */
    unread: unreadKeys.length,
    /** All reminders still in the bell. */
    total: data?.length ?? 0,
    show: () => {
      setFresh(new Set(unreadKeys));
      setOpen(true);
      void mark(unreadKeys, "read").catch(() => {});
    },
    close: () => setOpen(false),
  };
}
