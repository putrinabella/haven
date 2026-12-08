"use client";
import { useBaseDelete } from "@/shared/hooks/core/use-base-delete";
import { notesService } from "../notes.service";

/** Delete with "Undo" in the toast when the server can restore it. */
export const useNotesDelete = () =>
  useBaseDelete({ service: notesService, refresh: ["life", "food"] });
