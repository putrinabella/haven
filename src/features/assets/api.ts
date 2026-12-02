"use client";
import qrcode from "qrcode-generator";
import { useApi, useCrud } from "@/shared/hooks/use-resource";
import { useToday } from "@/shared/hooks/use-today";
import type { Field, Option } from "@/shared/ui/form";

/* Client types and hooks for /api/v1/assets/* (shapes from src/features/assets/server/assets.ts). */

export type AssetCategory =
  "electronics" | "kitchen" | "gadget" | "furniture" | "vehicle" | "other";
export type WarrantyStatus = "none" | "active" | "expiring" | "expired";
export interface Asset {
  id: string;
  code: string;
  codeNumber: number;
  name: string;
  brandModel: string | null;
  category: AssetCategory;
  location: string | null;
  purchasedOn: string;
  price: string | null;
  store: string | null;
  warrantyMonths: number | null;
  serialNumber: string | null;
  serviceIntervalMonths: number | null;
  note: string | null;
  photoUrl: string | null;
  lastServicedOn: string | null;
  warranty: {
    status: WarrantyStatus;
    endsOn: string | null;
    daysLeft: number | null;
  } | null;
  nextServiceOn: string | null;
  daysUntilService: number | null;
}
export interface Service {
  id: string;
  assetId: string;
  kind: "routine" | "repair" | "part_replacement" | "cleaning" | "other";
  servicedOn: string;
  cost: string | null;
  provider: string | null;
  note: string | null;
  transactionId: string | null;
}
export interface AssetDetail extends Asset {
  services: Service[];
  serviceCount: number;
  serviceCost: string;
}
export interface AssetList {
  summary: {
    count: number;
    totalValue: string;
    warrantyActive: number;
    warrantyExpiring: number;
    serviceDue: number;
  };
  items: Asset[];
}

export function useAssets() {
  const { today, tz } = useToday();
  return useApi<AssetList>(["assets", "list"], "/assets", { today, tz });
}
export function useAsset(id: string | undefined) {
  const { today } = useToday();
  return useApi<AssetDetail>(
    ["assets", "one", id],
    `/assets/${id}`,
    { today },
    { enabled: !!id },
  );
}
export const useAssetCrud = () => useCrud("/assets", ["assets", "finance"]);

export const CATEGORIES: Record<AssetCategory, [label: string, icon: string]> =
  {
    electronics: ["Electronics", "television"],
    kitchen: ["Kitchen", "cooking-pot"],
    gadget: ["Gadget", "laptop"],
    furniture: ["Furniture", "armchair"],
    vehicle: ["Vehicle", "motorcycle"],
    other: ["Other", "package"],
  };
export const SERVICE_KINDS: Option[] = [
  { value: "routine", label: "Routine service" },
  { value: "repair", label: "Repair" },
  { value: "part_replacement", label: "Part replacement" },
  { value: "cleaning", label: "Cleaning" },
  { value: "other", label: "Other" },
];
export const WARRANTY_TONE: Record<
  WarrantyStatus,
  [label: string, cls: string]
> = {
  none: ["No warranty", "bg-line text-slate"],
  active: ["Warranty active", "bg-sage/60 text-forest"],
  expiring: ["Warranty ending soon", "bg-butter text-gold-ink"],
  expired: ["Warranty ended", "bg-blush text-terra"],
};

export const assetFields: Field[] = [
  { name: "name", label: "Item name", required: true, placeholder: "Fridge" },
  {
    name: "brandModel",
    label: "Brand / model",
    placeholder: "Sharp SJ-195",
    half: true,
  },
  {
    name: "category",
    label: "Category",
    type: "select",
    required: true,
    half: true,
    options: (Object.keys(CATEGORIES) as AssetCategory[]).map((c) => ({
      value: c,
      label: CATEGORIES[c][0],
    })),
  },
  {
    name: "purchasedOn",
    label: "Purchase date",
    type: "date",
    required: true,
    half: true,
  },
  { name: "price", label: "Price", type: "money", half: true },
  {
    name: "warrantyMonths",
    label: "Warranty (months)",
    type: "number",
    min: 0,
    max: 240,
    half: true,
  },
  {
    name: "serviceIntervalMonths",
    label: "Service every (months)",
    type: "number",
    min: 0,
    max: 120,
    half: true,
  },
  { name: "location", label: "Location", placeholder: "Kitchen", half: true },
  { name: "store", label: "Bought at", half: true },
  { name: "serialNumber", label: "Serial number" },
  {
    name: "photoUrl",
    label: "Item / receipt photo",
    type: "photo",
    upload: "assets",
  },
  { name: "note", label: "Note", type: "textarea" },
];

export const serviceFields = (
  accounts: Option[],
  categories: Option[],
): Field[] => [
  {
    name: "kind",
    label: "Type",
    type: "select",
    required: true,
    options: SERVICE_KINDS,
    half: true,
  },
  {
    name: "servicedOn",
    label: "Date",
    type: "date",
    required: true,
    half: true,
  },
  { name: "cost", label: "Cost", type: "money", half: true },
  { name: "provider", label: "Technician / workshop", half: true },
  { name: "note", label: "Note", type: "textarea" },
  {
    name: "recordExpense",
    label: "Record the cost as an expense",
    type: "toggle",
  },
  {
    name: "accountId",
    label: "From account",
    type: "select",
    options: accounts,
    when: (v) => !!v.recordExpense,
  },
  {
    name: "categoryId",
    label: "Category",
    type: "select",
    options: categories,
    when: (v) => !!v.recordExpense,
  },
];

/** Numbers from inputs, and the optional "record as expense" block the API expects. */
export function toAssetBody(v: Record<string, unknown>) {
  const { recordExpense, accountId, categoryId, ...rest } = v;
  for (const k of ["warrantyMonths", "serviceIntervalMonths"])
    if (rest[k] !== undefined && rest[k] !== null) rest[k] = Number(rest[k]);
  return recordExpense && accountId && categoryId
    ? { ...rest, expense: { accountId, categoryId, scope: "household" } }
    : rest;
}

/** What a printed label encodes: a link that opens the asset in the app. */
export const labelUrl = (code: string) =>
  `${window.location.origin}/assets?code=${code}`;

/** QR code as an SVG path (one 1x1 square per dark module), with a 2-module quiet zone. */
export function qrSvgPath(text: string) {
  const q = qrcode(0, "M");
  q.addData(text);
  q.make();
  const n = q.getModuleCount();
  let d = "";
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++)
      if (q.isDark(r, c)) d += `M${c + 2} ${r + 2}h1v1h-1z`;
  return { d, size: n + 4 };
}
