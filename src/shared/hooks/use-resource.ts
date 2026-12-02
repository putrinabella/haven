"use client";
import { useCallback, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/shared/layout/Toast";
import { api } from "@/shared/service/api";
import { isUndoable } from "@/shared/utils/undo";

/**
 * Query keys start with the module name (["finance", "bills", ...]), so a write can refresh the whole
 * module (and Home, which summarises every module) without tracking which lists it touched.
 */
export function useApi<T>(
  key: readonly unknown[],
  path: string,
  params?: Record<string, unknown>,
  options: {
    enabled?: boolean;
    keepPrevious?: boolean;
    /** Poll every N ms while the page is visible (and refetch when it comes back into view). */
    live?: number;
  } = {},
) {
  return useQuery({
    queryKey: params ? [...key, params] : key,
    queryFn: () => api.get<T>(path, params),
    enabled: options.enabled ?? true,
    placeholderData: options.keepPrevious ? (prev) => prev : undefined,
    ...(options.live
      ? {
          refetchInterval: options.live,
          refetchOnWindowFocus: true,
          staleTime: 0,
        }
      : {}),
  });
}

type Method = "POST" | "PUT" | "PATCH" | "DELETE";
/** A delete for FormSheet; `undoable` deletes skip the confirmation (the toast has "Batal"). */
export type DeleteFn = (() => Promise<unknown>) & { undoable?: boolean };

/**
 * Writes for one REST collection. Every call refreshes `modules` (plus Home) and shows a toast. They are
 * plain async functions, so FormSheet can await them and keep itself open on errors.
 */
export function useCrud(path: string, modules: string[]) {
  const qc = useQueryClient();
  const toast = useToast();
  const key = modules.join("|");

  const refresh = useCallback(() => {
    for (const m of [...key.split("|"), "home"])
      void qc.invalidateQueries({ queryKey: [m] });
  }, [qc, key]);

  return useMemo(() => {
    const send = async <T = unknown>(
      method: Method,
      sub: string,
      body?: unknown,
      message?: string | null,
    ) => {
      const result = await api.send<T>(method, `${path}${sub}`, body);
      refresh();
      if (message !== null) toast(message ?? "Saved");
      return result;
    };
    return {
      create: (body: unknown) => send("POST", "", body),
      update: (id: string) => (body: unknown) => send("PATCH", `/${id}`, body),
      /**
       * Deletes at once. For undoable collections the toast offers "Undo" for a few seconds, and the
       * returned function is marked `undoable` so FormSheet skips its "are you sure?" step.
       */
      remove: (id: string): DeleteFn => {
        const undoable = isUndoable(path);
        const fn = async () => {
          await send(
            "DELETE",
            `/${id}`,
            undefined,
            undoable ? null : "Deleted",
          );
          if (undoable)
            toast("Deleted", {
              label: "Undo",
              onClick: () =>
                void api.send("POST", "/restore", { path, id }).then(() => {
                  refresh();
                  toast("Restored");
                }),
            });
        };
        return Object.assign(fn, { undoable });
      },
      /** POST/PATCH to a sub path: `action("POST", "/123/done", {...}, "Selesai")`. */
      action: send,
      refresh,
    };
  }, [path, refresh, toast]);
}

/** Open/close state for a create-or-edit sheet. */
export function useEditor<T>() {
  const [state, setState] = useState<{
    open: boolean;
    item: T | null;
    preset?: Record<string, unknown>;
  }>({
    open: false,
    item: null,
  });
  return {
    open: state.open,
    item: state.item,
    preset: state.preset,
    create: (preset?: Record<string, unknown>) =>
      setState({ open: true, item: null, preset }),
    edit: (item: T) => setState({ open: true, item }),
    close: () => setState((s) => ({ ...s, open: false })),
  };
}
