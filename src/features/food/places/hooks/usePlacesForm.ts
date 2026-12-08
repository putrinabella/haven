"use client";
import { useBaseForm } from "@/shared/hooks/core/use-base-form";
import { placesService } from "../places.service";

/** Create / update for <FormSheet>; refreshes food, life and Home. */
export const usePlacesForm = () =>
  useBaseForm({ service: placesService, refresh: ["food", "life"] });
