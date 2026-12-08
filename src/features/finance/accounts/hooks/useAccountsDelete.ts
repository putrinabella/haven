"use client";
import { useBaseDelete } from "@/shared/hooks/core/use-base-delete";
import { accountsService } from "../accounts.service";

/** Delete with "Undo" in the toast when the server can restore it. */
export const useAccountsDelete = () =>
  useBaseDelete({ service: accountsService, refresh: ["finance", "life"] });
