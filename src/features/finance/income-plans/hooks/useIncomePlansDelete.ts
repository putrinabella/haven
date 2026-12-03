"use client";
import { useBaseDelete } from "@/shared/hooks/core/use-base-delete";
import { incomePlansService } from "../income-plans.service";

/** Delete with "Undo" in the toast when the server can restore it. */
export const useIncomePlansDelete = () =>
  useBaseDelete({ service: incomePlansService, refresh: ["finance", "life"] });
