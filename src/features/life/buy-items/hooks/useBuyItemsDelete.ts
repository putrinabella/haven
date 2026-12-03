"use client";
import { useBaseDelete } from "@/shared/hooks/core/use-base-delete";
import { buyItemsService } from "../buy-items.service";

/** Delete with "Undo" in the toast when the server can restore it. */
export const useBuyItemsDelete = () =>
  useBaseDelete({ service: buyItemsService, refresh: ["life", "food"] });
