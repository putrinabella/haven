"use client";
import { useBaseForm } from "@/shared/hooks/core/use-base-form";
import { storesService } from "../stores.service";

/** Create / update for <FormSheet>; refreshes beauty and Home. */
export const useStoresForm = () =>
  useBaseForm({ service: storesService, refresh: ["beauty"] });
