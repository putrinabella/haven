"use client";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { membersService } from "../members.service";

export const useMembersAll = (householdId?: string) =>
  useBaseAll({
    queryKey: queryKeys.household.members.list({ householdId }),
    fetcher: () => membersService.getAll(householdId!),
    enabled: Boolean(householdId),
  });
