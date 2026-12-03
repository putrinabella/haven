"use client";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/shared/layout/Toast";
import { useRefresh } from "./use-refresh";

export type ActionMessage<V, R> =
  | string
  | null
  | ((result: R, variables: V) => string | null);

/**
 * Any write (mark paid, check off, autofill ...): runs `mutationFn`, refreshes `refresh` modules and
 * shows a short toast. Returns an awaitable function that rejects on failure, so forms can keep
 * themselves open and show the API's field errors; `.isPending` is there for buttons.
 *
 *   const pay = useBaseAction({ mutationFn: billsService.pay, refresh: ["finance"], message: "Paid" });
 *   await pay({ id, body });
 */
export function useBaseAction<V = void, R = unknown>({
  mutationFn,
  refresh = [],
  message = "Saved",
}: {
  mutationFn: (variables: V) => Promise<R>;
  refresh?: readonly string[];
  /** Toast text (translated by the toast); null for none; or computed from the result. */
  message?: ActionMessage<V, R>;
}) {
  const toast = useToast();
  const refreshModules = useRefresh(refresh);
  const mutation = useMutation({
    mutationFn,
    onSuccess: (result, variables) => {
      refreshModules();
      const text =
        typeof message === "function" ? message(result, variables) : message;
      if (text) toast(text);
    },
  });
  return Object.assign((variables: V) => mutation.mutateAsync(variables), {
    isPending: mutation.isPending,
  });
}
