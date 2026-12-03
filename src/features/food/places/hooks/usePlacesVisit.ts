"use client";
import { useBaseAction } from "@/shared/hooks/core/use-base-action";
import { placesService } from "../places.service";

export const usePlacesVisit = () =>
  useBaseAction({
    mutationFn: ({ id, body }: { id: string; body: unknown }) =>
      placesService.visit(id, body),
    refresh: ["food", "life"],
    message: "Added to the Food Log",
  });
