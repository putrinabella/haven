"use client";
import { useBaseDelete } from "@/shared/hooks/core/use-base-delete";
import { transactionsService } from "../transactions.service";

/** Delete with "Undo" in the toast when the server can restore it. */
export const useTransactionsDelete = () =>
  useBaseDelete({ service: transactionsService, refresh: ["finance", "life"] });
