import type { DueStatus } from "../bills/bills.types";

type Money = string;

export interface IncomePlan {
  id: string;
  name: string;
  kind: "salary" | "allowance" | "bonus" | "other";
  receiverUserId: string;
  amount: Money;
  dayOfMonth: number;
  startsOn: string;
  endsOn: string | null;
  accountId: string;
  fromAccountId: string | null;
  categoryId: string | null;
  savePercent: number | null;
  isPrivate: boolean;
  note: string | null;
  thisMonth: {
    period: string;
    expectedOn: string;
    status: DueStatus;
    daysUntil: number;
    receipt: { id: string; amount: Money; receivedOn: string } | null;
  } | null;
  nextExpected: {
    period: string;
    expectedOn: string;
    status: DueStatus;
    daysUntil: number;
  } | null;
}
