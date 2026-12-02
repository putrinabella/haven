"use client";
import { useCallback, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/shared/layout/Toast";
import { api } from "@/shared/service/api";

/**
 * Query keys start with the module name (["finance", "bills", ...]), so a write can refresh the whole
 * module (and Home, which summarises every module) without tracking which lists it touched.
 */
export function useApi<T>(
  key: readonly unknown[],
  path: string,
  params?: Record<string, unknown>,
  options: { enabled?: boolean; keepPrevious?: boolean } = {},
) {
  return useQuery({
    queryKey: params ? [...key, params] : key,
    queryFn: () => api.get<T>(path, params),
    enabled: options.enabled ?? true,
    placeholderData: options.keepPrevious ? (prev) => prev : undefined,
  });
}

type Method = "POST" | "PUT" | "PATCH" | "DELETE";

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
      if (message !== null) toast(message ?? "Tersimpan");
      return result;
    };
    return {
      create: (body: unknown) => send("POST", "", body),
      update: (id: string) => (body: unknown) => send("PATCH", `/${id}`, body),
      remove: (id: string) => () =>
        send("DELETE", `/${id}`, undefined, "Dihapus"),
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
