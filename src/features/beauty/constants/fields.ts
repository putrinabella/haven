import type { Field, Option, Values } from "@/shared/ui/form";
import { PRIORITY } from "./options";
import type { StockInput } from "../products/products.types";
import type { WishItem } from "../wishlist/wishlist.types";

/** Brand: type a name; existing brands are suggested, a new name creates the brand. */
const brandField = (brands: string[]): Field => ({
  name: "brand",
  label: "Brand",
  required: true,
  half: true,
  suggestions: brands,
  autoFocus: true,
});

/** The product itself (edit, and the first part of "New product"). */
/** `categories`: every category as options (useCategoryInfo), the household's own included. */
export const productFields = (
  brands: string[],
  categories: Field["options"],
): Field[] => [
  brandField(brands),
  { name: "name", label: "Product name", required: true, half: true },
  {
    name: "category",
    label: "Category",
    type: "select",
    required: true,
    options: categories,
    half: true,
  },
  { name: "barcode", label: "Barcode", half: true },
  {
    name: "defaultPaoMonths",
    label: "PAO (months)",
    type: "number",
    min: 1,
    max: 60,
    half: true,
    hint: "Shelf life once opened.",
    more: true,
  },
  {
    name: "minStock",
    label: "Minimum stock",
    type: "number",
    min: 0,
    max: 99,
    half: true,
    hint: "Backups to keep. Fewer shows Low Stock.",
    more: true,
  },
  { name: "defaultPrice", label: "Price", type: "money", more: true },
  { name: "note", label: "Note", type: "textarea", more: true },
];

/** Where the money came from, for "Record it as an expense" (hidden when Finance has no accounts yet). */
export type MoneyOptions = { accounts: Option[]; categories: Option[] };

export const expenseFields = (m: MoneyOptions, hint: string): Field[] =>
  m.accounts.length && m.categories.length
    ? [
        {
          name: "recordExpense",
          label: "Record it as an expense",
          type: "toggle",
          hint,
        },
        {
          name: "accountId",
          label: "From account",
          type: "select",
          options: m.accounts,
          when: (v) => !!v.recordExpense,
          half: true,
        },
        {
          name: "categoryId",
          label: "Category",
          type: "select",
          options: m.categories,
          when: (v) => !!v.recordExpense,
          half: true,
        },
      ]
    : [];

/** The form-only fields, never sent as they are. */
const withoutExpense = (v: Values) => {
  const rest = { ...v };
  delete rest.recordExpense;
  delete rest.accountId;
  delete rest.categoryId;
  return rest;
};

/** "New product" adds its first stock in the same step. */
export const newProductFields = (
  brands: string[],
  categories: Field["options"],
  money: MoneyOptions = { accounts: [], categories: [] },
): Field[] => [
  ...productFields(brands, categories),
  {
    name: "stockQuantity",
    label: "How many do you have?",
    type: "number",
    min: 0,
    max: 20,
    half: true,
    hint: "Unopened ones. 0 for none yet.",
  },
  { name: "stockExpiry", label: "Expiry date", type: "date", half: true },
  { name: "stockBatch", label: "Batch / lot number", more: true },
  ...expenseFields(
    money,
    "Price × how many. Set the price under More details.",
  ),
];

/** Builds the API body for "New product" from its form values. */
export function newProductBody(v: Values) {
  const { stockQuantity, stockExpiry, stockBatch, ...product } =
    withoutExpense(v);
  const quantity = Number(stockQuantity ?? 0);
  return {
    ...productBody(product),
    stock:
      quantity > 0
        ? {
            quantity,
            expiryDate: (stockExpiry as string | null) ?? null,
            batch: (stockBatch as string | null) ?? null,
          }
        : undefined,
  };
}

/** Numbers come from the form as strings. */
export const productBody = (v: Values) => ({
  ...v,
  minStock: Number(v.minStock ?? 1),
  defaultPaoMonths:
    v.defaultPaoMonths === null || v.defaultPaoMonths === undefined
      ? null
      : Number(v.defaultPaoMonths),
});

/** "Add stock" to a product you already have. */
export const stockFields = (
  money: MoneyOptions = { accounts: [], categories: [] },
): Field[] => [
  {
    name: "quantity",
    label: "How many?",
    type: "number",
    required: true,
    min: 1,
    max: 20,
    half: true,
    autoFocus: true,
  },
  { name: "expiryDate", label: "Expiry date", type: "date", half: true },
  { name: "purchaseDate", label: "Bought on", type: "date", half: true },
  { name: "price", label: "Price each", type: "money", half: true },
  { name: "batch", label: "Batch / lot number", more: true },
  { name: "note", label: "Note", type: "textarea", more: true },
  ...expenseFields(money, "Price each × how many."),
];

export const stockBody = (v: Values): StockInput => ({
  ...(withoutExpense(v) as Partial<StockInput>),
  quantity: Number(v.quantity ?? 1),
});

export const brandFields: Field[] = [
  { name: "name", label: "Brand name", required: true, autoFocus: true },
  {
    name: "storeUrl",
    label: "Where to buy (link)",
    placeholder: "https://…",
    hint: "Optional: the brand's official store or a product page.",
  },
];

export const wishFields = (
  brands: string[],
  categories: Field["options"],
): Field[] => [
  brandField(brands),
  { name: "name", label: "Product name", required: true, half: true },
  {
    name: "category",
    label: "Category",
    type: "select",
    required: true,
    options: categories,
    half: true,
  },
  {
    name: "priority",
    label: "Priority",
    type: "chips",
    required: true,
    options: (Object.keys(PRIORITY) as WishItem["priority"][]).map((p) => ({
      value: p,
      label: PRIORITY[p][0],
    })),
  },
  { name: "estimatedPrice", label: "Estimated price", type: "money" },
  { name: "note", label: "Note", type: "textarea", more: true },
];
