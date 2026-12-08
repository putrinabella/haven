"use client";
import { useBaseForm } from "@/shared/hooks/core/use-base-form";
import { incomePlansService } from "../income-plans.service";

/** Create / update for <FormSheet>; refreshes finance, life and Home. */
export const useIncomePlansForm = () =>
  useBaseForm({ service: incomePlansService, refresh: ["finance", "life"] });
