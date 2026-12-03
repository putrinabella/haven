"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { invitesService } from "../invites.service";

/** Open invites; only owners and admins may list them. */
export const useInvitesAll = (householdId?: string, enabled = true) =>
  useBaseAll({
    queryKey: queryKeys.household.invites.list({ householdId }),
    fetcher: () => invitesService.getAll(householdId!),
    enabled: Boolean(householdId) && enabled,
  });
