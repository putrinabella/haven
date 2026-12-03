"use client";
import { useBaseDelete } from "@/shared/hooks/core/use-base-delete";
import { placesService } from "../places.service";

/** Delete with "Undo" in the toast when the server can restore it. */
export const usePlacesDelete = () =>
  useBaseDelete({ service: placesService, refresh: ["food", "life"] });
