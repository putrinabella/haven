"use client";
import { useBaseDelete } from "@/shared/hooks/core/use-base-delete";
import { logsService } from "../logs.service";

/** Delete with "Undo" in the toast when the server can restore it. */
export const useLogsDelete = () =>
  useBaseDelete({ service: logsService, refresh: ["food", "life"] });
