"use client";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { queryKeys } from "@/lib/queryKeys";
import { useRefresh } from "@/shared/hooks/core/use-refresh";
import { t } from "@/shared/i18n";
import { blocksToText, parseRich } from "../../note-format-core";
import { notesService } from "../notes.service";
import type { Note, NoteTone } from "../notes.types";

/** What the note page holds; the body is already written as rich markup. */
export interface NoteDraft {
  title: string;
  body: string;
  tone: NoteTone;
  isPinned: boolean;
}

export type SaveStatus = "idle" | "waiting" | "saving" | "saved" | "error";

const DELAY_MS = 900;

/** A title for a note saved without one: its first line, like other notes apps. */
function titleFrom(body: string) {
  const first = blocksToText(parseRich(body))
    .split("\n")
    .find((l) => l.trim());
  return first?.trim().slice(0, 60) || t("Untitled");
}

const sameDraft = (a: NoteDraft | null, b: NoteDraft) =>
  !!a &&
  a.title === b.title &&
  a.body === b.body &&
  a.tone === b.tone &&
  a.isPinned === b.isPinned;

/**
 * Saves the note page as you type: a moment after the last change, at once for pin and colour, and
 * when you leave (link, back gesture, closing the tab or app). Saves run one after another, so a new
 * note is created only once. A new note with nothing in it is never saved.
 */
export function useNoteAutosave(
  initial: Note | null,
  onCreated?: (id: string) => void,
) {
  const qc = useQueryClient();
  const refresh = useRefresh(["life", "food"]);
  const idRef = useRef(initial?.id ?? null);
  const savedRef = useRef<NoteDraft | null>(
    initial
      ? {
          title: initial.title,
          body: initial.body,
          tone: initial.tone,
          isPinned: initial.isPinned,
        }
      : null,
  );
  const draftRef = useRef<NoteDraft | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const chain = useRef<Promise<void>>(Promise.resolve());
  const stopped = useRef(false);
  const createdRef = useRef(onCreated);
  useEffect(() => {
    createdRef.current = onCreated;
  });
  const [status, setStatus] = useState<SaveStatus>("idle");
  const [savedAt, setSavedAt] = useState(initial?.updatedAt ?? null);

  const run = useCallback(() => {
    chain.current = chain.current.then(async () => {
      const d = draftRef.current;
      if (stopped.current || !d || sameDraft(savedRef.current, d)) return;
      if (!idRef.current && !d.title.trim() && !d.body) return;
      setStatus("saving");
      const payload = {
        ...d,
        title: d.title.trim() || titleFrom(d.body),
        format: "rich" as const,
      };
      try {
        const saved = idRef.current
          ? await notesService.update<Note>(idRef.current, payload)
          : await notesService.create<Note>(payload);
        const isNew = !idRef.current;
        idRef.current = saved.id;
        savedRef.current = d;
        setSavedAt(saved.updatedAt);
        setStatus(sameDraft(draftRef.current, d) ? "saved" : "waiting");
        qc.setQueryData<Note[]>(queryKeys.life.notes.list(), (list) =>
          !list
            ? list
            : list.some((n) => n.id === saved.id)
              ? list.map((n) => (n.id === saved.id ? saved : n))
              : [saved, ...list],
        );
        if (isNew) createdRef.current?.(saved.id);
      } catch {
        setStatus("error");
      }
    });
    return chain.current;
  }, [qc]);

  const flush = useCallback(() => {
    clearTimeout(timer.current);
    return run();
  }, [run]);

  /** Call on every change with the whole note; `now` skips the typing pause (pin, colour). */
  const change = useCallback(
    (draft: NoteDraft, now = false) => {
      draftRef.current = draft;
      if (stopped.current) return;
      clearTimeout(timer.current);
      if (sameDraft(savedRef.current, draft)) {
        setStatus((s) => (s === "waiting" ? "saved" : s));
        return;
      }
      setStatus("waiting");
      if (now) void run();
      else timer.current = setTimeout(() => void run(), DELAY_MS);
    },
    [run],
  );

  /** Before deleting: no more saves; resolves with the note's id once any save in flight is done. */
  const stop = useCallback(async () => {
    stopped.current = true;
    clearTimeout(timer.current);
    await chain.current;
    return idRef.current;
  }, []);

  // Leaving: closing the tab or app, or switching away on a phone, saves what is there.
  useEffect(() => {
    const away = () => {
      if (document.visibilityState === "hidden") void flush();
    };
    const hide = () => void flush();
    document.addEventListener("visibilitychange", away);
    window.addEventListener("pagehide", hide);
    return () => {
      document.removeEventListener("visibilitychange", away);
      window.removeEventListener("pagehide", hide);
      // Leaving the page inside the app: save, then refresh the lists (Notes grid, Home, search).
      void flush().then(refresh);
    };
  }, [flush, refresh]);

  return {
    change,
    flush,
    stop,
    status,
    savedAt,
    hasId: () => !!idRef.current,
  };
}
