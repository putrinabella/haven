"use client";
import { t } from "@/shared/i18n";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  activeHousehold,
  sessionKeys,
  useHouseholds,
  useMe,
} from "@/shared/hooks/use-session";
import { api } from "@/shared/service/api";

export interface Member {
  userId: string;
  role: "owner" | "admin" | "member";
  joinedAt: string;
  displayName: string | null;
  avatarUrl: string | null;
}
export interface Invite {
  id: string;
  role: "admin" | "member";
  state: "pending" | "accepted" | "revoked" | "expired";
  expiresAt: string;
  createdAt: string;
}

export const householdKeys = {
  members: (id: string) => ["household", id, "members"] as const,
  invites: (id: string) => ["household", id, "invites"] as const,
};

/** "https://haven.app/invite/<token>" from a token, and back from a pasted link or bare token. */
export const inviteLink = (token: string) =>
  `${window.location.origin}/invite/${token}`;
export const tokenFromInput = (input: string) => {
  const v = input.trim();
  const m = v.match(/\/invite\/([A-Za-z0-9_-]{20,200})/);
  return m ? m[1] : v;
};

export const useMembers = (householdId?: string) =>
  useQuery({
    queryKey: householdKeys.members(householdId ?? ""),
    queryFn: () => api.get<Member[]>(`/households/${householdId}/members`),
    enabled: Boolean(householdId),
  });

export const useInvites = (householdId?: string, enabled = true) =>
  useQuery({
    queryKey: householdKeys.invites(householdId ?? ""),
    queryFn: () => api.get<Invite[]>(`/households/${householdId}/invites`),
    enabled: Boolean(householdId) && enabled,
  });

export function useCreateInvite(householdId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      api.send<{ id: string; token: string; expiresAt: string }>(
        "POST",
        `/households/${householdId}/invites`,
        { role: "member" },
      ),
    onSuccess: () =>
      qc.invalidateQueries({
        queryKey: householdKeys.invites(householdId ?? ""),
      }),
  });
}

export function useRevokeInvite(householdId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (inviteId: string) =>
      api.send("DELETE", `/households/${householdId}/invites/${inviteId}`),
    onSuccess: () =>
      qc.invalidateQueries({
        queryKey: householdKeys.invites(householdId ?? ""),
      }),
  });
}

/** Switches the household the whole app works on, then refetches everything. */
export function useSwitchHousehold() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (householdId: string) =>
      api.send("PUT", "/households/active", { householdId }),
    onSuccess: () => qc.invalidateQueries(),
  });
}

/** Joins via invite token and makes the joined household the active one. */
export function useAcceptInvite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (token: string) => {
      const joined = await api.send<{ householdId: string; name: string }>(
        "POST",
        "/invitations/accept",
        { token },
      );
      await api.send("PUT", "/households/active", {
        householdId: joined.householdId,
      });
      return joined;
    },
    onSuccess: () =>
      qc
        .invalidateQueries({ queryKey: sessionKeys.households })
        .then(() => qc.invalidateQueries()),
  });
}

/**
 * Members of the active household as select options plus a name lookup, for "who" fields
 * (bill responsible, income receiver, chore turn).
 */
export function useMemberOptions() {
  const { data: households } = useHouseholds();
  const { data: me } = useMe();
  const { data: members } = useMembers(activeHousehold(households)?.id);
  const nameOf = (userId: string | null | undefined) => {
    if (!userId) return t("Both of us");
    if (userId === me?.id) return t("You");
    return (
      members?.find((m) => m.userId === userId)?.displayName ?? t("Partner")
    );
  };
  return {
    me: me?.id,
    members: members ?? [],
    nameOf,
    options: (members ?? []).map((m) => ({
      value: m.userId,
      label: nameOf(m.userId),
    })),
  };
}
