"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import type { Paginated } from "@/shared/types/common";
import type { Memory } from "../memories.types";
import { memoriesService } from "../memories.service";

export function useMemoriesAll(size: number) {
  return useBaseAll({
    queryKey: queryKeys.life.memories.list({ size }),
    fetcher: () => memoriesService.getAll<Paginated<Memory>>({ size }),
    keepPrevious: true,
  });
}
