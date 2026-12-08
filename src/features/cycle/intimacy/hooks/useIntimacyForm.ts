"use client";
import { useBaseForm } from "@/shared/hooks/core/use-base-form";
import { intimacyService } from "../intimacy.service";

/** Create / update for <FormSheet>; refreshes cycle, calendar and Home. */
export const useIntimacyForm = () =>
  useBaseForm({ service: intimacyService, refresh: ["cycle", "calendar"] });
