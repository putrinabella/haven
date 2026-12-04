"use client";
import { useBaseForm } from "@/shared/hooks/core/use-base-form";
import { brandsService } from "../brands.service";

export const useBrandsForm = () =>
  useBaseForm({ service: brandsService, refresh: ["beauty"] });
