import { z } from "zod";
import { CARE_ITEMS } from "./cycle-core";
import { dateOnly, dayRange, id, nonEmpty } from "../../server/validation";

export const SYMPTOMS = [
  "cramps", "bloating", "headache", "acne", "back_pain", "tender_breasts", "fatigue", "cravings", "nausea", "insomnia",
] as const;

const settings = {
  cycleLength: z.number().int().min(21).max(45),
  periodLength: z.number().int().min(2).max(10),
  lutealLength: z.number().int().min(10).max(16),
  headsUpDays: z.number().int().min(1).max(7),
  goal: z.enum(["conceive", "avoid", "track"]),
  partnerAccess: z.enum(["guide_only", "full"]),
};

/** Creates the profile (the caller becomes the tracked member) or updates it (tracked member only). */
export const profilePut = z.object({
  ...Object.fromEntries(Object.entries(settings).map(([k, v]) => [k, v.optional()])) as {
    [K in keyof typeof settings]: z.ZodOptional<(typeof settings)[K]>;
  },
  /** Setup shortcut: logs this first period when the profile has none yet. */
  lastPeriodStartedOn: dateOnly.optional(),
});

export const todayOnly = z.object({ today: dateOnly });
export const predictionRange = dayRange(120);
export const range = dayRange(366);

export const periodCreate = z
  .object({ startedOn: dateOnly, endedOn: dateOnly.nullable().optional(), note: z.string().trim().max(500).nullable().optional() })
  .refine((v) => !v.endedOn || v.endedOn >= v.startedOn, { path: ["endedOn"], message: "Ends before it starts" });
export const periodUpdate = nonEmpty({ startedOn: dateOnly, endedOn: dateOnly.nullable(), note: z.string().trim().max(500).nullable() });

export const dayParam = z.object({ date: dateOnly });
export const dayLogPut = z
  .object({
    flow: z.enum(["spotting", "light", "medium", "heavy"]).nullable().optional(),
    mood: z.enum(["happy", "calm", "sensitive", "irritable", "sad", "anxious"]).nullable().optional(),
    symptoms: z.array(z.enum(SYMPTOMS)).max(SYMPTOMS.length).optional(),
    note: z.string().trim().max(1000).nullable().optional(),
  });

export const intimacyCreate = z.object({
  occurredOn: dateOnly,
  protection: z.enum(["not_recorded", "protected", "unprotected"]).default("not_recorded"),
  note: z.string().trim().max(300).nullable().optional(),
});
export const intimacyParams = z.object({ id });

export const careParam = z.object({ item: z.enum(CARE_ITEMS) });
export const carePut = z.object({ cycleKey: dateOnly, checked: z.boolean() });

export const headsUpBody = z.object({ today: dateOnly });
