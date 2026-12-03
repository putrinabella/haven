"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { placesService } from "../places.service";

export function usePlacesAll() {
  return useBaseAll({
    queryKey: queryKeys.food.places.list(),
    fetcher: () => placesService.getAll(),
  });
}
