"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { choresService } from "../chores.service";

/** The latest finished chores, newest first. */
export const useChoresHistory = () =>
  useBaseAll({
    queryKey: queryKeys.life.chores.custom("history"),
    fetcher: () => choresService.history(),
  });
