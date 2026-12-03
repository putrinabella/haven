"use client";
import { useBaseDelete } from "@/shared/hooks/core/use-base-delete";
import { choresService } from "../chores.service";

/** Delete with "Undo" in the toast when the server can restore it. */
export const useChoresDelete = () =>
  useBaseDelete({ service: choresService, refresh: ["life", "finance"] });
