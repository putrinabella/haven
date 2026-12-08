import type { DueStatus } from "../bills/bills.types";

export const ACCOUNT_TYPES = [
  { value: "cash", label: "Cash" },
  { value: "bank", label: "Bank" },
  { value: "ewallet", label: "E-wallet" },
  { value: "credit_card", label: "Credit card" },
  { value: "investment", label: "Investment" },
];

export const DUE_TONE: Record<DueStatus, [label: string, cls: string]> = {
  paid: ["Paid", "bg-sage/60 text-forest"],
  overdue: ["Overdue", "bg-blush text-terra"],
  due_today: ["Today", "bg-blush text-terra"],
  due_soon: ["Soon", "bg-butter text-gold-ink"],
  upcoming: ["Later", "bg-line text-slate"],
};
