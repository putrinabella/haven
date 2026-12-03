"use client";
import { useBaseAction } from "@/shared/hooks/core/use-base-action";
import { headsUpService } from "../heads-up.service";

export const useHeadsUpSend = () =>
  useBaseAction({
    mutationFn: (today: string) => headsUpService.send(today),
    refresh: ["cycle", "calendar"],
    message: "Heads-up sent to your partner",
  });
