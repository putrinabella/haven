"use client";
import { useBaseDelete } from "@/shared/hooks/core/use-base-delete";
import { transfersService } from "../transfers.service";

/** Delete with "Undo" in the toast when the server can restore it. */
export const useTransfersDelete = () =>
  useBaseDelete({ service: transfersService, refresh: ["finance", "life"] });
