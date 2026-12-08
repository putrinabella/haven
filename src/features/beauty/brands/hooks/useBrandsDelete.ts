"use client";
import { useBaseDelete } from "@/shared/hooks/core/use-base-delete";
import { brandsService } from "../brands.service";

/** Delete with "Undo" in the toast; refused while products or wishes still use the brand. */
export const useBrandsDelete = () =>
  useBaseDelete({ service: brandsService, refresh: ["beauty"] });
