"use client";
import { useBaseAction } from "@/shared/hooks/core/use-base-action";
import { t } from "@/shared/i18n";
import { productsService } from "../products.service";
import type { Product } from "../products.types";

/** Buys one more: adds a backup unit bought today. */
export const useProductsRestock = () =>
  useBaseAction({
    mutationFn: ({ product, today }: { product: Product; today: string }) =>
      productsService.refill(product.id, {
        status: "backup",
        purchaseDate: today,
      }),
    refresh: ["beauty"],
    message: (_, { product }) => t("{name} restocked", { name: product.name }),
  });
