"use client";
import { useBaseDelete } from "@/shared/hooks/core/use-base-delete";
import { pocketsService } from "../pockets.service";

/** Delete with "Undo" in the toast when the server can restore it. */
export const usePocketsDelete = () =>
  useBaseDelete({ service: pocketsService, refresh: ["finance", "life"] });
