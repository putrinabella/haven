"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { trashService } from "../trash.service";

export const useTrashAll = () =>
  useBaseAll({
    queryKey: queryKeys.household.trash.list({}),
    fetcher: trashService.getAll,
  });
