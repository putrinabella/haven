import { z } from "zod";
import { expenseTarget } from "../finance/validation";
import { dateOnly, photoRef, id, nonEmpty, nonNegativeMoney, todayQuery } from "../../server/validation";

const category = z.enum(["electronics", "kitchen", "gadget", "furniture", "vehicle", "other"]);
const kind = z.enum(["routine", "repair", "part_replacement", "cleaning", "other"]);
const text = (max: number) => z.string().trim().min(1).max(max);
const months = (max: number) => z.number().int().min(0).max(max);

const assetFields = {
  name: text(120),
  brandModel: text(120).nullable(),
  category,
  location: text(80).nullable(),
  purchasedOn: dateOnly,
  price: nonNegativeMoney.nullable(),
  store: text(120).nullable(),
  warrantyMonths: months(240).nullable(),
  serialNumber: text(80).nullable(),
  serviceIntervalMonths: months(120).nullable(),
  note: z.string().trim().max(2000).nullable(),
  photoUrl: photoRef.nullable(),
};

export const assetCreate = z
  .object({
    ...assetFields,
    brandModel: assetFields.brandModel.optional(),
    category: category.default("other"),
    location: assetFields.location.optional(),
    price: assetFields.price.optional(),
    store: assetFields.store.optional(),
    warrantyMonths: assetFields.warrantyMonths.optional(),
    serialNumber: assetFields.serialNumber.optional(),
    serviceIntervalMonths: assetFields.serviceIntervalMonths.optional(),
    note: assetFields.note.optional(),
    photoUrl: assetFields.photoUrl.optional(),
    /** Also record the purchase as an expense (needs a price). */
    expense: expenseTarget.optional(),
    tz: todayQuery.tz,
  })
  .refine((v) => !v.expense || (v.price && /[1-9]/.test(v.price)), { path: ["price"], message: "A price is needed to record the expense" });
export const assetUpdate = nonEmpty(assetFields);

export const assetListQuery = z.object({
  ...todayQuery,
  category: category.optional(),
  q: z.string().trim().min(1).max(80).optional(),
});
export const assetGetQuery = z.object({ today: dateOnly.optional() });
export const codeParam = z.object({ code: z.string().min(1).max(200) });

export const serviceCreate = z
  .object({
    kind: kind.default("routine"),
    servicedOn: dateOnly,
    cost: nonNegativeMoney.nullable().optional(),
    provider: text(120).nullable().optional(),
    note: z.string().trim().max(2000).nullable().optional(),
    expense: expenseTarget.optional(),
    tz: todayQuery.tz,
  })
  .refine((v) => !v.expense || (v.cost && /[1-9]/.test(v.cost)), { path: ["cost"], message: "A cost is needed to record the expense" });
export const serviceUpdate = nonEmpty({
  kind,
  servicedOn: dateOnly,
  cost: nonNegativeMoney.nullable(),
  provider: text(120).nullable(),
  note: z.string().trim().max(2000).nullable(),
});
export const serviceParams = z.object({ id, serviceId: id });
