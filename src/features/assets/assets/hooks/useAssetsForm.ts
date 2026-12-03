"use client";
import { useBaseForm } from "@/shared/hooks/core/use-base-form";
import { assetsService } from "../assets.service";

/** Create / update for <FormSheet>; refreshes assets, finance and Home. */
export const useAssetsForm = () =>
  useBaseForm({ service: assetsService, refresh: ["assets", "finance"] });
