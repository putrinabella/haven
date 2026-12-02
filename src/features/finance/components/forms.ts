import type { Field, Option, Values } from "@/shared/ui/form";
import {
  ACCOUNT_TYPES,
  type Account,
  type Category,
  type Pocket,
} from "../api";

/* Field lists for every finance sheet. Option lists come from the screen (accounts, categories, members). */

export interface Lookups {
  accounts: Account[];
  pockets: Pocket[];
  categories: Category[];
  members: Option[];
}

const opt = (rows: { id: string; name: string }[]) =>
  rows.map((r) => ({ value: r.id, label: r.name }));
const liveAccounts = (l: Lookups) =>
  opt(l.accounts.filter((a) => !a.isArchived));
const catsOf = (l: Lookups, type: "income" | "expense") =>
  opt(l.categories.filter((c) => c.type === type));

export const accountFields: Field[] = [
  {
    name: "name",
    label: "Account name",
    required: true,
    placeholder: "BCA, Wallet, GoPay…",
  },
  {
    name: "type",
    label: "Type",
    type: "select",
    required: true,
    options: ACCOUNT_TYPES,
    half: true,
  },
  {
    name: "openingBalance",
    label: "Opening balance",
    type: "money",
    empty: "omit",
    half: true,
  },
  { name: "iconSlug", label: "Icon", type: "icon" },
  { name: "color", label: "Colour", type: "color" },
  {
    name: "isPrivate",
    label: "Private account (only you can see it)",
    type: "toggle",
  },
];

export const pocketFields: Field[] = [
  {
    name: "name",
    label: "Pocket name",
    required: true,
    placeholder: "Kitchen groceries",
  },
  { name: "monthlyBudget", label: "Monthly budget", type: "money" },
  { name: "iconSlug", label: "Icon", type: "icon" },
  { name: "color", label: "Colour", type: "color" },
  { name: "isPrivate", label: "Private pocket", type: "toggle" },
];

export const categoryFields: Field[] = [
  { name: "name", label: "Category name", required: true },
  {
    name: "type",
    label: "Type",
    type: "select",
    required: true,
    options: [
      { value: "expense", label: "Expense" },
      { value: "income", label: "Income" },
    ],
  },
  {
    name: "monthlyBudget",
    label: "Monthly budget (optional)",
    type: "money",
    hint: "You get a reminder when spending in this category reaches 80% and 100%.",
    when: (v) => v.type !== "income",
  },
  { name: "iconSlug", label: "Icon", type: "icon" },
];

export const transactionFields = (l: Lookups): Field[] => [
  {
    name: "type",
    label: "Type",
    type: "select",
    required: true,
    half: true,
    options: [
      { value: "expense", label: "Expense" },
      { value: "income", label: "Income" },
    ],
  },
  {
    name: "amount",
    label: "Amount",
    type: "money",
    required: true,
    half: true,
  },
  {
    name: "accountId",
    label: "From / to account",
    type: "select",
    required: true,
    options: liveAccounts(l),
  },
  {
    name: "categoryId",
    label: "Category",
    type: "select",
    required: true,
    options: (v: Values) =>
      catsOf(l, v.type === "income" ? "income" : "expense"),
  },
  {
    name: "pocketId",
    label: "Pocket",
    type: "select",
    options: opt(l.pockets),
    when: (v) => v.type !== "income",
  },
  {
    name: "scope",
    label: "For",
    type: "select",
    required: true,
    options: [
      { value: "household", label: "Household" },
      { value: "personal", label: "Personal" },
    ],
    when: (v) => v.type !== "income",
  },
  { name: "description", label: "Note", placeholder: "Weekly groceries" },
  { name: "occurredAt", label: "Time", type: "datetime", empty: "omit" },
  {
    name: "receiptUrl",
    label: "Receipt photo",
    type: "photo",
    upload: "receipts",
  },
];

export const transferFields = (l: Lookups): Field[] => [
  {
    name: "fromAccountId",
    label: "From account",
    type: "select",
    required: true,
    options: liveAccounts(l),
  },
  {
    name: "toAccountId",
    label: "To account",
    type: "select",
    required: true,
    options: liveAccounts(l),
  },
  { name: "amount", label: "Amount", type: "money", required: true },
  { name: "description", label: "Note" },
  { name: "occurredAt", label: "Time", type: "datetime", empty: "omit" },
];

export const goalFields = (l: Lookups, editing: boolean): Field[] => [
  {
    name: "name",
    label: "Savings name",
    required: true,
    placeholder: "Emergency fund",
  },
  {
    name: "targetAmount",
    label: "Target",
    type: "money",
    required: true,
    half: true,
  },
  { name: "targetDate", label: "Target date", type: "date", half: true },
  {
    name: "accountId",
    label: "Kept in account",
    type: "select",
    options: liveAccounts(l),
  },
  { name: "description", label: "Note" },
  { name: "iconSlug", label: "Icon", type: "icon" },
  ...(editing
    ? [
        {
          name: "isCompleted",
          label: "Already reached",
          type: "toggle",
        } as Field,
      ]
    : []),
];

export const contributionFields: Field[] = [
  {
    name: "amount",
    label: "Amount",
    type: "money",
    required: true,
    hint: "Use a minus (-) to take money out of savings.",
  },
  { name: "note", label: "Note" },
];

export const billFields = (l: Lookups): Field[] => [
  {
    name: "name",
    label: "Bill name",
    required: true,
    placeholder: "Electricity, Wi-Fi…",
  },
  {
    name: "amount",
    label: "Amount",
    type: "money",
    required: true,
    half: true,
  },
  {
    name: "dayOfMonth",
    label: "Due day",
    type: "number",
    required: true,
    min: 1,
    max: 31,
    half: true,
  },
  {
    name: "startsOn",
    label: "Starts",
    type: "date",
    required: true,
    half: true,
  },
  { name: "endsOn", label: "Ends (optional)", type: "date", half: true },
  {
    name: "responsibleUserId",
    label: "Who pays",
    type: "select",
    options: l.members,
  },
  {
    name: "accountId",
    label: "Paid from account",
    type: "select",
    options: liveAccounts(l),
  },
  {
    name: "categoryId",
    label: "Category",
    type: "select",
    options: catsOf(l, "expense"),
  },
  {
    name: "pocketId",
    label: "Pocket",
    type: "select",
    options: opt(l.pockets),
  },
  { name: "iconSlug", label: "Icon", type: "icon" },
  { name: "note", label: "Note" },
];

export const billPayFields = (l: Lookups): Field[] => [
  { name: "amount", label: "Amount paid", type: "money", required: true },
  { name: "paidOn", label: "Paid on", type: "date", empty: "omit" },
  {
    name: "recordTransaction",
    label: "Also record it as an expense",
    type: "toggle",
  },
  {
    name: "accountId",
    label: "From account",
    type: "select",
    options: liveAccounts(l),
    empty: "omit",
    when: (v) => !!v.recordTransaction,
  },
  {
    name: "categoryId",
    label: "Category",
    type: "select",
    options: catsOf(l, "expense"),
    empty: "omit",
    when: (v) => !!v.recordTransaction,
  },
];

export const INCOME_KINDS = [
  { value: "salary", label: "Salary" },
  { value: "allowance", label: "Allowance (between accounts)" },
  { value: "bonus", label: "Bonus" },
  { value: "other", label: "Other" },
];

export const incomeFields = (l: Lookups): Field[] => [
  {
    name: "name",
    label: "Name",
    required: true,
    placeholder: "Monthly salary",
  },
  {
    name: "kind",
    label: "Type",
    type: "select",
    required: true,
    options: INCOME_KINDS,
    half: true,
  },
  {
    name: "receiverUserId",
    label: "Received by",
    type: "select",
    required: true,
    options: l.members,
    half: true,
  },
  {
    name: "amount",
    label: "Amount",
    type: "money",
    required: true,
    half: true,
  },
  {
    name: "dayOfMonth",
    label: "Day",
    type: "number",
    required: true,
    min: 1,
    max: 31,
    half: true,
  },
  { name: "startsOn", label: "Starts", type: "date", required: true },
  {
    name: "accountId",
    label: "Into account",
    type: "select",
    required: true,
    options: liveAccounts(l),
  },
  {
    name: "fromAccountId",
    label: "Taken from account",
    type: "select",
    options: liveAccounts(l),
    when: (v) => v.kind === "allowance",
  },
  {
    name: "categoryId",
    label: "Income category",
    type: "select",
    options: catsOf(l, "income"),
    when: (v) => v.kind !== "allowance",
  },
  {
    name: "savePercent",
    label: "Set aside for savings (%)",
    type: "number",
    min: 0,
    max: 100,
  },
  { name: "isPrivate", label: "Keep private from partner", type: "toggle" },
  { name: "note", label: "Note" },
];

export const choreFields = (members: Option[]): Field[] => [
  {
    name: "name",
    label: "Chore name",
    required: true,
    placeholder: "Wash the dishes",
  },
  {
    name: "points",
    label: "Weight",
    type: "select",
    required: true,
    half: true,
    options: [
      { value: "1", label: "Light (1)" },
      { value: "2", label: "Medium (2)" },
      { value: "3", label: "Heavy (3)" },
    ],
  },
  {
    name: "everyDays",
    label: "Every how many days",
    type: "number",
    required: true,
    min: 1,
    max: 365,
    half: true,
  },
  { name: "turnUserId", label: "Turn", type: "select", options: members },
  { name: "iconSlug", label: "Icon", type: "icon" },
];

/** A recurring transaction: the transaction fields, plus its day of the month and date range. */
export const recurringFields = (l: Lookups): Field[] => [
  {
    name: "name",
    label: "Name",
    required: true,
    placeholder: "Rent, Netflix, Salary",
  },
  ...transactionFields(l).filter(
    (f) => f.name !== "occurredAt" && f.name !== "description",
  ),
  {
    name: "dayOfMonth",
    label: "Day of the month",
    type: "number",
    required: true,
    min: 1,
    max: 31,
    half: true,
    hint: "29 to 31 fall on the last day of shorter months.",
  },
  {
    name: "startsOn",
    label: "Starts",
    type: "date",
    required: true,
    half: true,
  },
  { name: "endsOn", label: "Ends (optional)", type: "date" },
  { name: "isActive", label: "Active", type: "toggle" },
];
