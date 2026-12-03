"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import type { Paginated } from "@/shared/types/common";
import type { Product } from "../products.types";
import { productsService } from "../products.service";

export function useProductsAll() {
  return useBaseAll({
    queryKey: queryKeys.beauty.products.list({ size: 100 }),
    fetcher: () => productsService.getAll<Paginated<Product>>({ size: 100 }),
  });
}
