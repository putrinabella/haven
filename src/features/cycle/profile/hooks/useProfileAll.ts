"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { profileService } from "../profile.service";

/** The household's cycle profile, or null before tracking starts. */
export const useProfileAll = () =>
  useBaseAll({
    queryKey: queryKeys.cycle.profile.all,
    fetcher: () => profileService.getCurrent(),
  });
