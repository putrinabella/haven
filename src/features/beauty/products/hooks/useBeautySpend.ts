"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { useToday } from "@/shared/hooks/use-today";
import { productsService } from "../products.service";

/** Monthly beauty spending and cost per month of use. */
export function useBeautySpend() {
  const { today } = useToday();
  return useBaseAll({
    queryKey: queryKeys.beauty.spend.list({ today }),
    fetcher: () => productsService.spend(today),
  });
}
