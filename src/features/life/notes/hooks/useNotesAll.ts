"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { notesService } from "../notes.service";

export function useNotesAll() {
  return useBaseAll({
    queryKey: queryKeys.life.notes.list(),
    fetcher: () => notesService.getAll(),
  });
}
