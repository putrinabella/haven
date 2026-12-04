"use client";
import { useBaseForm } from "@/shared/hooks/core/use-base-form";
import { productsService } from "../products.service";

/** Create / update for <FormSheet>; refreshes beauty and Home. */
export const useProductsForm = () =>
  useBaseForm({ service: productsService, refresh: ["beauty", "finance"] });
