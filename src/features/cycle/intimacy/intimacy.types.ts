export interface Intimacy {
  id: string;
  occurredOn: string;
  protection: "not_recorded" | "protected" | "unprotected";
  note: string | null;
}
