"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { preferencesService } from "../preferences.service";

export const usePreferencesAll = () =>
  useBaseAll({
    queryKey: queryKeys.settings.preferences.all,
    fetcher: preferencesService.get,
  });
