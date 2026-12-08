"use client";
import { useState } from "react";

/** Open/close state for a create-or-edit sheet. */
export function useEditor<T>() {
  const [state, setState] = useState<{
    open: boolean;
    item: T | null;
    preset?: Record<string, unknown>;
  }>({ open: false, item: null });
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
