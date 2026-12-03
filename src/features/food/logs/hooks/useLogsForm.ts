"use client";
import { useBaseForm } from "@/shared/hooks/core/use-base-form";
import { logsService } from "../logs.service";

/** Create / update for <FormSheet>; refreshes food, life and Home. */
export const useLogsForm = () =>
  useBaseForm({ service: logsService, refresh: ["food", "life"] });
