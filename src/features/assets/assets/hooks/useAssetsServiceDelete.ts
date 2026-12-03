"use client";
import { useBaseAction } from "@/shared/hooks/core/use-base-action";
import { assetsService } from "../assets.service";

export const useAssetsServiceDelete = () =>
  useBaseAction({
    mutationFn: ({ id, serviceId }: { id: string; serviceId: string }) =>
      assetsService.removeService(id, serviceId),
    refresh: ["assets", "finance"],
    message: "Deleted",
  });
