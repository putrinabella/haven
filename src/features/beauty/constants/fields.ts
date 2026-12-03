import type { Field, Option } from "@/shared/ui/form";
import { PRIORITY, STORE_KINDS, categoryOptions } from "./options";
import type { WishItem } from "../wishlist/wishlist.types";

export const productFields = (stores: Option[]): Field[] => [
  { name: "brand", label: "Brand", required: true, half: true },
  { name: "name", label: "Product name", required: true, half: true },
  {
    name: "category",
    label: "Category",
    type: "select",
    required: true,
    options: categoryOptions,
  },
  {
    name: "defaultPaoMonths",
    label: "PAO (months)",
    type: "number",
    min: 1,
    max: 60,
    half: true,
    hint: "Shelf life once opened.",
  },
  {
    name: "minStock",
    label: "Minimum stock",
    type: "number",
    min: 0,
    max: 99,
    half: true,
  },
  { name: "defaultPrice", label: "Price", type: "money" },
  { name: "storeId", label: "Buy at", type: "select", options: stores },
  { name: "barcode", label: "Barcode" },
  { name: "note", label: "Note", type: "textarea" },
];

export const storeFields: Field[] = [
  { name: "name", label: "Store name", required: true },
  {
    name: "kind",
    label: "Type",
    type: "select",
    required: true,
    options: STORE_KINDS,
  },
  {
    name: "platform",
    label: "Platform / link",
    placeholder: "Shopee, Tokopedia…",
  },
  { name: "note", label: "Note", type: "textarea" },
];

export const wishFields = (stores: Option[]): Field[] => [
  { name: "brand", label: "Brand", required: true, half: true },
  { name: "name", label: "Product name", required: true, half: true },
  {
    name: "category",
    label: "Category",
    type: "select",
    required: true,
    options: categoryOptions,
    half: true,
  },
  {
    name: "priority",
    label: "Priority",
    type: "select",
    required: true,
    half: true,
    options: (Object.keys(PRIORITY) as WishItem["priority"][]).map((p) => ({
      value: p,
      label: PRIORITY[p][0],
    })),
  },
  { name: "estimatedPrice", label: "Estimated price", type: "money" },
  { name: "storeId", label: "Buy at", type: "select", options: stores },
  { name: "note", label: "Note", type: "textarea" },
];
