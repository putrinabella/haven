"use client";
import { useBaseForm } from "@/shared/hooks/core/use-base-form";
import { memoriesService } from "../memories.service";

/** Create / update for <FormSheet>; refreshes life, food and Home. */
export const useMemoriesForm = () =>
  useBaseForm({ service: memoriesService, refresh: ["life", "food"] });
