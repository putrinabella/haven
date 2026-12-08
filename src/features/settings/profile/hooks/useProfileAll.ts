"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { profileService } from "../profile.service";

export const useProfileAll = () =>
  useBaseAll({
    queryKey: queryKeys.settings.profile.all,
    fetcher: profileService.get,
  });
