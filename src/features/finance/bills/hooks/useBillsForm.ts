"use client";
import { useBaseForm } from "@/shared/hooks/core/use-base-form";
import { billsService } from "../bills.service";

/** Create / update for <FormSheet>; refreshes finance, life and Home. */
export const useBillsForm = () =>
  useBaseForm({ service: billsService, refresh: ["finance", "life"] });
