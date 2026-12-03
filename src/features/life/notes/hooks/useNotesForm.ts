"use client";
import { useBaseForm } from "@/shared/hooks/core/use-base-form";
import { notesService } from "../notes.service";

/** Create / update for <FormSheet>; refreshes life, food and Home. */
export const useNotesForm = () =>
  useBaseForm({ service: notesService, refresh: ["life", "food"] });
