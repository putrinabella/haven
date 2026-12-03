"use client";
import { useBaseDelete } from "@/shared/hooks/core/use-base-delete";
import { storesService } from "../stores.service";

/** Delete with "Undo" in the toast when the server can restore it. */
export const useStoresDelete = () =>
  useBaseDelete({ service: storesService, refresh: ["beauty"] });
