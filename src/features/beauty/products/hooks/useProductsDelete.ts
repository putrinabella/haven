"use client";
import { useBaseDelete } from "@/shared/hooks/core/use-base-delete";
import { productsService } from "../products.service";

/** Delete with "Undo" in the toast when the server can restore it. */
export const useProductsDelete = () =>
  useBaseDelete({ service: productsService, refresh: ["beauty"] });
