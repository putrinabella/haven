"use client";
import { useBaseForm } from "@/shared/hooks/core/use-base-form";
import { accountsService } from "../accounts.service";

/** Create / update for <FormSheet>; refreshes finance, life and Home. */
export const useAccountsForm = () =>
  useBaseForm({ service: accountsService, refresh: ["finance", "life"] });
