"use client";
import { useBaseForm } from "@/shared/hooks/core/use-base-form";
import { transactionsService } from "../transactions.service";

/** Create / update for <FormSheet>; refreshes finance, life and Home. */
export const useTransactionsForm = () =>
  useBaseForm({ service: transactionsService, refresh: ["finance", "life"] });
