export interface Member {
  userId: string;
  role: "owner" | "admin" | "member";
  joinedAt: string;
  displayName: string | null;
  avatarUrl: string | null;
}
