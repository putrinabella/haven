"use client";
import { useBaseAction } from "@/shared/hooks/core/use-base-action";
import { t } from "@/shared/i18n";
import { productsService } from "../products.service";
import type { Product, StockInput } from "../products.types";

/** "Add stock" to an existing product: N units with optional expiry, batch and note. */
export const useProductsAddStock = () =>
  useBaseAction({
    mutationFn: ({ product, stock }: { product: Product; stock: StockInput }) =>
      productsService.addStock(product.id, stock),
    refresh: ["beauty", "finance"],
    message: (_, { product, stock }) =>
      t(stock.quantity === 1 ? "Added 1 {name}" : "Added {n} {name}", {
        n: stock.quantity,
        name: product.name,
      }),
  });
