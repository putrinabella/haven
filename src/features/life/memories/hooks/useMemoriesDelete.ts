"use client";
import { useBaseDelete } from "@/shared/hooks/core/use-base-delete";
import { memoriesService } from "../memories.service";

/** Delete with "Undo" in the toast when the server can restore it. */
export const useMemoriesDelete = () =>
  useBaseDelete({ service: memoriesService, refresh: ["life", "food"] });
