"use client";
import { useBaseDelete } from "@/shared/hooks/core/use-base-delete";
import { intimacyService } from "../intimacy.service";

/** Delete with "Undo" in the toast when the server can restore it. */
export const useIntimacyDelete = () =>
  useBaseDelete({ service: intimacyService, refresh: ["cycle", "calendar"] });
