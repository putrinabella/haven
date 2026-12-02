import { z } from "zod";

import {
  color,
  dateOnly,
  iconSlug,
  id,
  idParam,
  isoDate,
  money,
  monthParam,
  nonEmpty,
  nonZeroMoney,
  pageQuery,
  positiveMoney,
  timeZone,
  todayQuery,
} from "@/server/validation";

export { color, iconSlug, id, idParam, isoDate, money, nonEmpty, pageQuery, positiveMoney };

const memberId = z.string().min(1).max(200);
const scope = z.enum(["household", "personal"]);
const dayOfMonth = z.number().int().min(1).max(31);

export const accountCreate = z.object({
  name: z.string().trim().min(1).max(80),
  type: z.enum(["cash", "bank", "ewallet", "credit_card", "investment"]),
  openingBalance: money.default("0"),
  currency: z.string().regex(/^[A-Z]{3}$/).default("IDR"),
  color: color.nullable().optional(),
  iconSlug: iconSlug.nullable().optional(),
  /** Member it belongs to (null = shared). A private account always belongs to its creator. */
  ownerUserId: memberId.nullable().optional(),
  isPrivate: z.boolean().default(false),
});
export const accountUpdate = nonEmpty({
  ownerUserId: memberId.nullable(),
  isPrivate: z.boolean(),
  name: z.string().trim().min(1).max(80),
  type: z.enum(["cash", "bank", "ewallet", "credit_card", "investment"]),
  openingBalance: money,
  color: color.nullable(),
  iconSlug: iconSlug.nullable(),
  isArchived: z.boolean(),
}); // currency is fixed once created: changing it would silently reinterpret every amount

export const pocketCreate = z.object({
  name: z.string().trim().min(1).max(80),
  monthlyBudget: money.refine((v) => !v.startsWith("-"), "Budget cannot be negative").nullable().optional(),
  color: color.nullable().optional(),
  iconSlug: iconSlug.nullable().optional(),
  sortOrder: z.number().int().min(0).max(10_000).optional(),
  ownerUserId: memberId.nullable().optional(),
  isPrivate: z.boolean().default(false),
});
export const pocketUpdate = nonEmpty({
  ownerUserId: memberId.nullable(),
  isPrivate: z.boolean(),
  name: z.string().trim().min(1).max(80),
  monthlyBudget: money.refine((v) => !v.startsWith("-"), "Budget cannot be negative").nullable(),
  color: color.nullable(),
  iconSlug: iconSlug.nullable(),
  sortOrder: z.number().int().min(0).max(10_000),
});

export const categoryCreate = z.object({
  name: z.string().trim().min(1).max(80),
  type: z.enum(["income", "expense"]),
  parentId: id.nullable().optional(),
  color: color.nullable().optional(),
  iconSlug: iconSlug.nullable().optional(),
});
export const categoryUpdate = nonEmpty({
  name: z.string().trim().min(1).max(80),
  parentId: id.nullable(),
  color: color.nullable(),
  iconSlug: iconSlug.nullable(),
}); // type is fixed once created: existing transactions were validated against it

export const transactionCreate = z.object({
  accountId: id,
  pocketId: id.nullable().optional(),
  categoryId: id,
  type: z.enum(["income", "expense"]),
  amount: positiveMoney,
  status: z.enum(["pending", "completed", "cancelled"]).default("completed"),
  /** household (default) or personal: who the spend is for. */
  scope: scope.default("household"),
  description: z.string().trim().max(500).nullable().optional(),
  occurredAt: isoDate.optional(),
});
export const transactionUpdate = nonEmpty({
  accountId: id,
  pocketId: id.nullable(),
  categoryId: id,
  type: z.enum(["income", "expense"]),
  amount: positiveMoney,
  status: z.enum(["pending", "completed", "cancelled"]),
  scope,
  description: z.string().trim().max(500).nullable(),
  occurredAt: isoDate,
});
export const transactionQuery = z.object({
  ...pageQuery,
  accountId: id.optional(),
  pocketId: id.optional(),
  categoryId: id.optional(),
  type: z.enum(["income", "expense"]).optional(),
  scope: scope.optional(),
  from: isoDate.optional(),
  to: isoDate.optional(),
});

export const transferCreate = z.object({
  fromAccountId: id,
  toAccountId: id,
  amount: positiveMoney,
  description: z.string().trim().max(500).nullable().optional(),
  occurredAt: isoDate.optional(),
});
export const transferQuery = z.object({ ...pageQuery });

export const rangeQuery = z
  .object({ from: isoDate, to: isoDate })
  .refine((v) => v.from < v.to, { message: "`from` must be before `to`", path: ["from"] });

export const goalCreate = z.object({
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(500).nullable().optional(),
  targetAmount: positiveMoney,
  targetDate: z.iso.date().nullable().optional(),
  accountId: id.nullable().optional(),
  color: color.nullable().optional(),
  iconSlug: iconSlug.nullable().optional(),
});
export const goalUpdate = nonEmpty({
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(500).nullable(),
  targetAmount: positiveMoney,
  targetDate: z.iso.date().nullable(),
  accountId: id.nullable(),
  color: color.nullable(),
  iconSlug: iconSlug.nullable(),
});
export const contributionCreate = z.object({
  amount: nonZeroMoney,
  note: z.string().trim().max(300).nullable().optional(),
  contributedAt: isoDate.optional(),
});
export const contributionParams = z.object({ id, contributionId: id });

/** Where a "record it as an expense" option charges the money. */
export const expenseTarget = z.object({
  accountId: id,
  categoryId: id,
  pocketId: id.nullable().optional(),
  scope: scope.default("household"),
});

export const billCreate = z.object({
  name: z.string().trim().min(1).max(80),
  amount: positiveMoney,
  dayOfMonth,
  startsOn: dateOnly,
  endsOn: dateOnly.nullable().optional(),
  responsibleUserId: memberId.nullable().optional(),
  pocketId: id.nullable().optional(),
  categoryId: id.nullable().optional(),
  accountId: id.nullable().optional(),
  iconSlug: iconSlug.nullable().optional(),
  note: z.string().trim().max(500).nullable().optional(),
});
export const billUpdate = nonEmpty({
  name: z.string().trim().min(1).max(80), amount: positiveMoney, dayOfMonth, startsOn: dateOnly, endsOn: dateOnly.nullable(),
  responsibleUserId: memberId.nullable(), pocketId: id.nullable(), categoryId: id.nullable(), accountId: id.nullable(),
  iconSlug: iconSlug.nullable(), note: z.string().trim().max(500).nullable(),
});
/** `month` (default: the month of `today`) is the one summarised; `today` decides overdue / due soon. */
export const billListQuery = z.object({ ...todayQuery, month: monthParam.optional() });
/**
 * "Mark as paid". `period` defaults to the oldest unpaid month. With `recordTransaction` (default) an
 * expense is recorded from `accountId` (or the bill's account) in the bill's category, unless overridden.
 */
export const billPayBody = z.object({
  today: dateOnly,
  paidOn: dateOnly.optional(),
  period: monthParam.optional(),
  amount: positiveMoney.optional(),
  recordTransaction: z.boolean().default(true),
  accountId: id.optional(),
  categoryId: id.optional(),
  /** Time zone of `paidOn`, so the transaction lands on the right local day. */
  tz: timeZone.default("UTC"),
});
export const paymentParams = z.object({ id, paymentId: id });

export const incomePlanCreate = z
  .object({
    name: z.string().trim().min(1).max(80),
    kind: z.enum(["salary", "allowance", "bonus", "other"]).default("salary"),
    receiverUserId: memberId,
    amount: positiveMoney,
    dayOfMonth,
    startsOn: dateOnly,
    endsOn: dateOnly.nullable().optional(),
    accountId: id,
    fromAccountId: id.nullable().optional(),
    categoryId: id.nullable().optional(),
    savePercent: z.number().int().min(0).max(100).nullable().optional(),
    isPrivate: z.boolean().default(false),
    note: z.string().trim().max(500).nullable().optional(),
  })
  .refine((v) => v.fromAccountId || v.categoryId, { message: "An income needs a category (or a source account for an allowance)", path: ["categoryId"] });
export const incomePlanUpdate = nonEmpty({
  name: z.string().trim().min(1).max(80), kind: z.enum(["salary", "allowance", "bonus", "other"]), receiverUserId: memberId,
  amount: positiveMoney, dayOfMonth, startsOn: dateOnly, endsOn: dateOnly.nullable(), accountId: id, fromAccountId: id.nullable(),
  categoryId: id.nullable(), savePercent: z.number().int().min(0).max(100).nullable(), isPrivate: z.boolean(),
  note: z.string().trim().max(500).nullable(),
});
export const incomeListQuery = z.object({ ...todayQuery });
export const incomeReceiveBody = z.object({
  today: dateOnly,
  receivedOn: dateOnly.optional(),
  period: monthParam.optional(),
  amount: positiveMoney.optional(),
  tz: timeZone.default("UTC"),
});
export const receiptParams = z.object({ id, receiptId: id });

/** "Our money" for one month. */
export const overviewQuery = z.object({ ...todayQuery, month: monthParam.optional() });
