"use client";
import { useBaseAction } from "@/shared/hooks/core/use-base-action";
import { profileService } from "../profile.service";

/** Stops tracking and deletes everything. */
export const useProfileStop = () =>
  useBaseAction({
    mutationFn: () => profileService.stop(),
    refresh: ["cycle", "calendar"],
    message: "Tracking stopped",
  });
