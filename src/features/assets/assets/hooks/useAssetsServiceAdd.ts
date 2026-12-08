"use client";
import { useBaseAction } from "@/shared/hooks/core/use-base-action";
import { assetsService } from "../assets.service";

/** Logs a service (optionally recorded as an expense, hence the finance refresh). */
export const useAssetsServiceAdd = () =>
  useBaseAction({
    mutationFn: ({ id, body }: { id: string; body: unknown }) =>
      assetsService.addService(id, body),
    refresh: ["assets", "finance"],
    message: "Service logged",
  });
