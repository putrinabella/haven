"use client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/queryKeys";
import { invitesService } from "../invites.service";

/** Creates an invite link. The caller copies or shares it, then says so in its own toast. */
export function useInvitesForm(householdId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => invitesService.create(householdId!),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: queryKeys.household.invites.all }),
  });
}
