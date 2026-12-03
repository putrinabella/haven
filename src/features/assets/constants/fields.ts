import type { Field, Option } from "@/shared/ui/form";
import type { AssetCategory } from "../assets/assets.types";
import { CATEGORIES, SERVICE_KINDS } from "./options";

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
