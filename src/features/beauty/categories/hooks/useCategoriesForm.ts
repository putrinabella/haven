"use client";
import { useBaseForm } from "@/shared/hooks/core/use-base-form";
import { categoriesService } from "../categories.service";

export const useCategoriesForm = () =>
  useBaseForm({ service: categoriesService, refresh: ["beauty"] });
