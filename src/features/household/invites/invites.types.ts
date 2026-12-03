export interface Invite {
  id: string;
  role: "admin" | "member";
  state: "pending" | "accepted" | "revoked" | "expired";
  expiresAt: string;
  createdAt: string;
}

/** POST /households/{id}/invites: the token is shown once, to share as a link. */
export interface CreatedInvite {
  id: string;
  token: string;
  expiresAt: string;
}

export interface AcceptedInvite {
  householdId: string;
  name: string;
}
