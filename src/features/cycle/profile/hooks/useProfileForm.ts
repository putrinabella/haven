"use client";
import { useBaseAction } from "@/shared/hooks/core/use-base-action";
import { profileService } from "../profile.service";
import type { ProfileInput } from "../profile.types";

/** Starts tracking or saves the settings (PUT). Pass the toast text, e.g. "Cycle tracking started". */
export const useProfileForm = (message = "Saved") =>
  useBaseAction({
    mutationFn: (body: ProfileInput) => profileService.save(body),
    refresh: ["cycle", "calendar"],
    message,
  });
