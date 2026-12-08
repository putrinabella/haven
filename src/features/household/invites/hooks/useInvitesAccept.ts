"use client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/queryKeys";
import { householdsService } from "../../households/households.service";
import { invitesService } from "../invites.service";

/** Joins via invite token and makes the joined household the active one. */
export function useInvitesAccept() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (token: string) => {
      const joined = await invitesService.accept(token);
      await householdsService.setActive(joined.householdId);
      return joined;
    },
    onSuccess: () =>
      qc
        .invalidateQueries({ queryKey: queryKeys.session.households.all })
        .then(() => qc.invalidateQueries()),
  });
}
