"use client";
import { useBaseAction } from "@/shared/hooks/core/use-base-action";
import { productsService } from "../products.service";

export const useProductsOpenBackup = () =>
  useBaseAction({
    mutationFn: ({ id, today }: { id: string; today: string }) =>
      productsService.openBackup(id, today),
    refresh: ["beauty"],
    message: "Backup opened",
  });
