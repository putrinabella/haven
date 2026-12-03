// Shared zod building blocks for request bodies and queries (money, ids, dates, paging).
import { z } from "zod";
import { PHOTO_REF_RE } from "./upload-core";
import { diffDays, isValidDay } from "./date-core";
import {
  isHexColor,
  isIconSlug,
  isMoney,
  isNonZeroMoney,
  isPositiveMoney,
} from "./money-core";

export const money = z
  .string()
  .refine(isMoney, 'Use a decimal string such as "125000.50" (max 2 decimals)');
export const positiveMoney = z
  .string()
  .refine(isPositiveMoney, "Must be a decimal string greater than zero");
export const nonNegativeMoney = money.refine(
  (v) => !v.startsWith("-"),
  "Cannot be negative",
);
export const nonZeroMoney = z
  .string()
  .refine(
    isNonZeroMoney,
    "Non-zero decimal string; negative means a withdrawal",
  );
export const color = z
  .string()
  .refine(isHexColor, "Use a hex color such as #4A6B53");
export const iconSlug = z
  .string()
  .refine(isIconSlug, "Use lowercase letters, digits and dashes");
export const isoDate = z.iso
  .datetime({ offset: true })
  .transform((s) => new Date(s));
/** Calendar date, "2026-11-29". Sent by the client so "today" is decided in the user's time zone. */
export const dateOnly = z.iso
  .date()
  .refine(isValidDay, "Not a real calendar date");
/** A calendar month, "2026-12". */
export const monthParam = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Use YYYY-MM");

const isTimeZone = (v: string) => {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: v });
    return true;
  } catch {
    return false;
  }
};
/** IANA time zone of the client ("Asia/Jakarta"): turns its calendar month into exact instants for timestamp columns. */
export const timeZone = z
  .string()
  .min(1)
  .max(64)
  .refine(isTimeZone, "Unknown IANA time zone");

/**
 * The client's own "today" (and time zone). Sent with every request whose answer depends on the date
 * (due soon, days left, this month), so the server never guesses the user's day from its own clock.
 */
export const todayQuery = { today: dateOnly, tz: timeZone.default("UTC") };

/** Inclusive calendar range [from, to] of at most `maxDays` days. */
export const dayRange = (maxDays: number) =>
  z
    .object({ from: dateOnly, to: dateOnly })
    .refine((v) => v.from <= v.to, {
      message: "`from` must not be after `to`",
      path: ["from"],
    })
    .refine((v) => v.from > v.to || diffDays(v.from, v.to) < maxDays, {
      message: `At most ${maxDays} days`,
      path: ["to"],
    });
/**
 * Boolean query parameter. `z.coerce.boolean()` turns the string "false" into true, so a filter such as
 * `?completed=false` would select the opposite rows; this accepts true/false/1/0 only.
 */
export const queryBool = z
  .enum(["true", "false", "1", "0"])
  .transform((v) => v === "true" || v === "1");

/** `?search=` text for lists (matched with ILIKE on the resource's searchable columns). */
export const searchField = z.string().trim().max(120).optional();

export const id = z.uuid();
export const idParam = z.object({ id });
/** An https URL (rendered in <img> / <a> for other household members). */
export const httpsUrl = z.url({ protocol: /^https$/ }).max(2048);
/** A photo field: one of our private photo paths (`/api/v1/files/…`), or an https link pasted earlier. */
export const photoRef = z.union([z.string().regex(PHOTO_REF_RE).max(300), httpsUrl]);

/** Partial object that must contain at least one field (PATCH bodies). */
export const nonEmpty = <T extends z.ZodRawShape>(shape: T) =>
  z
    .object(shape)
    .partial()
    .refine((v) => Object.keys(v).length > 0, "Send at least one field");

export const pageQuery = {
  page: z.coerce.number().int().min(1).default(1),
  size: z.coerce.number().int().min(1).max(100).default(20),
};
