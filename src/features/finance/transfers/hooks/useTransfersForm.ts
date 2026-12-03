"use client";
import { useBaseForm } from "@/shared/hooks/core/use-base-form";
import { transfersService } from "../transfers.service";

/** Create / update for <FormSheet>; refreshes finance, life and Home. */
export const useTransfersForm = () =>
  useBaseForm({ service: transfersService, refresh: ["finance", "life"] });
