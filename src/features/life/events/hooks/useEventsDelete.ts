"use client";
import { useBaseDelete } from "@/shared/hooks/core/use-base-delete";
import { eventsService } from "../events.service";

/** Delete with "Undo" in the toast when the server can restore it. */
export const useEventsDelete = () =>
  useBaseDelete({
    service: eventsService,
    refresh: ["life", "food", "calendar"],
  });
