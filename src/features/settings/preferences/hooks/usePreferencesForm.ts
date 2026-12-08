"use client";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAction } from "@/shared/hooks/core/use-base-action";
import { preferencesService } from "../preferences.service";
import type { Settings, SettingsPatch } from "../preferences.types";

const KEY = queryKeys.settings.preferences.all;

/**
 * Saves part of the preferences, showing it at once: the cache is patched first (LookSync re-applies
 * the look from it) and put back if saving fails. Rejects on failure, so callers can undo their own
 * side effects; an uncaught rejection becomes the error toast.
 */
export function usePreferencesForm() {
  const qc = useQueryClient();
  const save = useBaseAction({
    mutationFn: (patch: SettingsPatch) => preferencesService.update(patch),
    message: null,
  });
  return async (
    patch: SettingsPatch,
    next: (prev: Settings) => Settings = (prev) =>
      ({ ...prev, ...patch }) as Settings,
  ) => {
    const prev = qc.getQueryData<Settings>(KEY);
    if (prev) qc.setQueryData<Settings>(KEY, next(prev));
    try {
      await save(patch);
    } catch (e) {
      if (prev) qc.setQueryData(KEY, prev);
      throw e;
    }
  };
}
