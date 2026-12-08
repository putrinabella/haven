import { resourceClient } from "@/shared/service/resourceClient";
import type { AcceptedInvite, CreatedInvite, Invite } from "./invites.types";

const base = (householdId: string) =>
  `/households/${encodeURIComponent(householdId)}/invites`;

/** REST client for household invites. */
export const invitesService = {
  getAll: (householdId: string) =>
    resourceClient.get<Invite[]>(base(householdId)),
  create: (householdId: string) =>
    resourceClient.send<CreatedInvite>("POST", base(householdId), {
      role: "member",
    }),
  revoke: (householdId: string, inviteId: string) =>
    resourceClient.send(
      "DELETE",
      `${base(householdId)}/${encodeURIComponent(inviteId)}`,
    ),
  accept: (token: string) =>
    resourceClient.send<AcceptedInvite>("POST", "/invitations/accept", {
      token,
    }),
};
