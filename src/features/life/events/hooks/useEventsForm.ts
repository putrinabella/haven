"use client";
import { useBaseForm } from "@/shared/hooks/core/use-base-form";
import { eventsService } from "../events.service";

/** Create / update for <FormSheet>; refreshes life, food, calendar and Home. */
export const useEventsForm = () =>
  useBaseForm({
    service: eventsService,
    refresh: ["life", "food", "calendar"],
  });
