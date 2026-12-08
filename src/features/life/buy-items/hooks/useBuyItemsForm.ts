"use client";
import { useBaseForm } from "@/shared/hooks/core/use-base-form";
import { buyItemsService } from "../buy-items.service";

/** Create / update for <FormSheet>; refreshes life, food and Home. */
export const useBuyItemsForm = () =>
  useBaseForm({ service: buyItemsService, refresh: ["life", "food"] });
