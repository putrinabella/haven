"use client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/queryKeys";
import { invitesService } from "../invites.service";

/** Revokes an invite so its link stops working. */
export function useInvitesDelete(householdId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (inviteId: string) =>
      invitesService.revoke(householdId!, inviteId),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: queryKeys.household.invites.all }),
  });
}
