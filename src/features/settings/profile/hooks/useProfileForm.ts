"use client";
import { useBaseAction } from "@/shared/hooks/core/use-base-action";
import { profileService } from "../profile.service";

/** Name changes show up in members, activity, reminders and Home, so those refresh too. */
export const useProfileForm = () =>
  useBaseAction({
    mutationFn: profileService.update,
    refresh: [
      "settings",
      "household",
      "activity",
      "reminders",
      "life",
      "finance",
    ],
  });
