"use client";
import { useBaseDelete } from "@/shared/hooks/core/use-base-delete";
import { billsService } from "../bills.service";

/** Delete with "Undo" in the toast when the server can restore it. */
export const useBillsDelete = () =>
  useBaseDelete({ service: billsService, refresh: ["finance", "life"] });
