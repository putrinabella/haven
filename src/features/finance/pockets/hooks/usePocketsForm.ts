"use client";
import { useBaseForm } from "@/shared/hooks/core/use-base-form";
import { pocketsService } from "../pockets.service";

/** Create / update for <FormSheet>; refreshes finance, life and Home. */
export const usePocketsForm = () =>
  useBaseForm({ service: pocketsService, refresh: ["finance", "life"] });
