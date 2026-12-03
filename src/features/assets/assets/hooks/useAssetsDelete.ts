"use client";
import { useBaseDelete } from "@/shared/hooks/core/use-base-delete";
import { assetsService } from "../assets.service";

/** Delete with "Undo" in the toast when the server can restore it. */
export const useAssetsDelete = () =>
  useBaseDelete({ service: assetsService, refresh: ["assets", "finance"] });
