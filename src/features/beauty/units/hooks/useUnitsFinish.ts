"use client";
import { useBaseAction } from "@/shared/hooks/core/use-base-action";
import { unitsService } from "../units.service";

export const useUnitsFinish = () =>
  useBaseAction({
    mutationFn: (id: string) => unitsService.update(id, { status: "finished" }),
    refresh: ["beauty"],
    message: "Marked as used up",
  });
