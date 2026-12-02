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
    electronics: ["Elektronik", "television"],
    kitchen: ["Dapur", "cooking-pot"],
    gadget: ["Gadget", "laptop"],
    furniture: ["Furnitur", "armchair"],
    vehicle: ["Kendaraan", "motorcycle"],
    other: ["Lainnya", "package"],
  };
export const SERVICE_KINDS: Option[] = [
  { value: "routine", label: "Servis rutin" },
  { value: "repair", label: "Perbaikan" },
  { value: "part_replacement", label: "Ganti part" },
  { value: "cleaning", label: "Pembersihan" },
  { value: "other", label: "Lainnya" },
];
export const WARRANTY_TONE: Record<
  WarrantyStatus,
  [label: string, cls: string]
> = {
  none: ["Tanpa garansi", "bg-line text-slate"],
  active: ["Garansi aktif", "bg-sage/60 text-forest"],
  expiring: ["Garansi segera habis", "bg-butter text-gold-ink"],
  expired: ["Garansi habis", "bg-blush text-terra"],
};

export const assetFields: Field[] = [
  { name: "name", label: "Nama barang", required: true, placeholder: "Kulkas" },
  {
    name: "brandModel",
    label: "Merek / model",
    placeholder: "Sharp SJ-195",
    half: true,
  },
  {
    name: "category",
    label: "Kategori",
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
    label: "Tanggal beli",
    type: "date",
    required: true,
    half: true,
  },
  { name: "price", label: "Harga", type: "money", half: true },
  {
    name: "warrantyMonths",
    label: "Garansi (bulan)",
    type: "number",
    min: 0,
    max: 240,
    half: true,
  },
  {
    name: "serviceIntervalMonths",
    label: "Servis tiap (bulan)",
    type: "number",
    min: 0,
    max: 120,
    half: true,
  },
  { name: "location", label: "Lokasi", placeholder: "Dapur", half: true },
  { name: "store", label: "Dibeli di", half: true },
  { name: "serialNumber", label: "Nomor seri" },
  { name: "photoUrl", label: "Link foto / nota (https)" },
  { name: "note", label: "Catatan", type: "textarea" },
];

export const serviceFields = (
  accounts: Option[],
  categories: Option[],
): Field[] => [
  {
    name: "kind",
    label: "Jenis",
    type: "select",
    required: true,
    options: SERVICE_KINDS,
    half: true,
  },
  {
    name: "servicedOn",
    label: "Tanggal",
    type: "date",
    required: true,
    half: true,
  },
  { name: "cost", label: "Biaya", type: "money", half: true },
  { name: "provider", label: "Teknisi / bengkel", half: true },
  { name: "note", label: "Catatan", type: "textarea" },
  {
    name: "recordExpense",
    label: "Catat biaya sebagai pengeluaran",
    type: "toggle",
  },
  {
    name: "accountId",
    label: "Dari akun",
    type: "select",
    options: accounts,
    when: (v) => !!v.recordExpense,
  },
  {
    name: "categoryId",
    label: "Kategori",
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
