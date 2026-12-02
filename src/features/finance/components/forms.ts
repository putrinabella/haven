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
    label: "Nama akun",
    required: true,
    placeholder: "BCA, Dompet, GoPay…",
  },
  {
    name: "type",
    label: "Jenis",
    type: "select",
    required: true,
    options: ACCOUNT_TYPES,
    half: true,
  },
  {
    name: "openingBalance",
    label: "Saldo awal",
    type: "money",
    empty: "omit",
    half: true,
  },
  { name: "iconSlug", label: "Ikon", type: "icon" },
  { name: "color", label: "Warna", type: "color" },
  {
    name: "isPrivate",
    label: "Akun pribadi (hanya kamu yang lihat)",
    type: "toggle",
  },
];

export const pocketFields: Field[] = [
  {
    name: "name",
    label: "Nama pocket",
    required: true,
    placeholder: "Belanja dapur",
  },
  { name: "monthlyBudget", label: "Budget per bulan", type: "money" },
  { name: "iconSlug", label: "Ikon", type: "icon" },
  { name: "color", label: "Warna", type: "color" },
  { name: "isPrivate", label: "Pocket pribadi", type: "toggle" },
];

export const categoryFields: Field[] = [
  { name: "name", label: "Nama kategori", required: true },
  {
    name: "type",
    label: "Jenis",
    type: "select",
    required: true,
    options: [
      { value: "expense", label: "Pengeluaran" },
      { value: "income", label: "Pemasukan" },
    ],
  },
  { name: "iconSlug", label: "Ikon", type: "icon" },
];

export const transactionFields = (l: Lookups): Field[] => [
  {
    name: "type",
    label: "Jenis",
    type: "select",
    required: true,
    half: true,
    options: [
      { value: "expense", label: "Pengeluaran" },
      { value: "income", label: "Pemasukan" },
    ],
  },
  {
    name: "amount",
    label: "Jumlah",
    type: "money",
    required: true,
    half: true,
  },
  {
    name: "accountId",
    label: "Dari / ke akun",
    type: "select",
    required: true,
    options: liveAccounts(l),
  },
  {
    name: "categoryId",
    label: "Kategori",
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
    label: "Untuk",
    type: "select",
    required: true,
    options: [
      { value: "household", label: "Rumah tangga" },
      { value: "personal", label: "Pribadi" },
    ],
    when: (v) => v.type !== "income",
  },
  { name: "description", label: "Catatan", placeholder: "Belanja mingguan" },
  { name: "occurredAt", label: "Waktu", type: "datetime", empty: "omit" },
];

export const transferFields = (l: Lookups): Field[] => [
  {
    name: "fromAccountId",
    label: "Dari akun",
    type: "select",
    required: true,
    options: liveAccounts(l),
  },
  {
    name: "toAccountId",
    label: "Ke akun",
    type: "select",
    required: true,
    options: liveAccounts(l),
  },
  { name: "amount", label: "Jumlah", type: "money", required: true },
  { name: "description", label: "Catatan" },
  { name: "occurredAt", label: "Waktu", type: "datetime", empty: "omit" },
];

export const goalFields = (l: Lookups, editing: boolean): Field[] => [
  {
    name: "name",
    label: "Nama tabungan",
    required: true,
    placeholder: "Dana darurat",
  },
  {
    name: "targetAmount",
    label: "Target",
    type: "money",
    required: true,
    half: true,
  },
  { name: "targetDate", label: "Target tanggal", type: "date", half: true },
  {
    name: "accountId",
    label: "Disimpan di akun",
    type: "select",
    options: liveAccounts(l),
  },
  { name: "description", label: "Catatan" },
  { name: "iconSlug", label: "Ikon", type: "icon" },
  ...(editing
    ? [
        {
          name: "isCompleted",
          label: "Sudah tercapai",
          type: "toggle",
        } as Field,
      ]
    : []),
];

export const contributionFields: Field[] = [
  {
    name: "amount",
    label: "Jumlah",
    type: "money",
    required: true,
    hint: "Pakai minus (-) untuk mengambil dari tabungan.",
  },
  { name: "note", label: "Catatan" },
];

export const billFields = (l: Lookups): Field[] => [
  {
    name: "name",
    label: "Nama tagihan",
    required: true,
    placeholder: "Listrik, Wi-Fi…",
  },
  {
    name: "amount",
    label: "Jumlah",
    type: "money",
    required: true,
    half: true,
  },
  {
    name: "dayOfMonth",
    label: "Tanggal jatuh tempo",
    type: "number",
    required: true,
    min: 1,
    max: 31,
    half: true,
  },
  {
    name: "startsOn",
    label: "Mulai",
    type: "date",
    required: true,
    half: true,
  },
  { name: "endsOn", label: "Berakhir (opsional)", type: "date", half: true },
  {
    name: "responsibleUserId",
    label: "Yang bayar",
    type: "select",
    options: l.members,
  },
  {
    name: "accountId",
    label: "Dibayar dari akun",
    type: "select",
    options: liveAccounts(l),
  },
  {
    name: "categoryId",
    label: "Kategori",
    type: "select",
    options: catsOf(l, "expense"),
  },
  {
    name: "pocketId",
    label: "Pocket",
    type: "select",
    options: opt(l.pockets),
  },
  { name: "iconSlug", label: "Ikon", type: "icon" },
  { name: "note", label: "Catatan" },
];

export const billPayFields = (l: Lookups): Field[] => [
  { name: "amount", label: "Jumlah dibayar", type: "money", required: true },
  { name: "paidOn", label: "Tanggal bayar", type: "date", empty: "omit" },
  {
    name: "recordTransaction",
    label: "Catat juga sebagai pengeluaran",
    type: "toggle",
  },
  {
    name: "accountId",
    label: "Dari akun",
    type: "select",
    options: liveAccounts(l),
    empty: "omit",
    when: (v) => !!v.recordTransaction,
  },
  {
    name: "categoryId",
    label: "Kategori",
    type: "select",
    options: catsOf(l, "expense"),
    empty: "omit",
    when: (v) => !!v.recordTransaction,
  },
];

export const INCOME_KINDS = [
  { value: "salary", label: "Gaji" },
  { value: "allowance", label: "Uang saku (antar akun)" },
  { value: "bonus", label: "Bonus" },
  { value: "other", label: "Lainnya" },
];

export const incomeFields = (l: Lookups): Field[] => [
  { name: "name", label: "Nama", required: true, placeholder: "Gaji bulanan" },
  {
    name: "kind",
    label: "Jenis",
    type: "select",
    required: true,
    options: INCOME_KINDS,
    half: true,
  },
  {
    name: "receiverUserId",
    label: "Diterima oleh",
    type: "select",
    required: true,
    options: l.members,
    half: true,
  },
  {
    name: "amount",
    label: "Jumlah",
    type: "money",
    required: true,
    half: true,
  },
  {
    name: "dayOfMonth",
    label: "Tanggal",
    type: "number",
    required: true,
    min: 1,
    max: 31,
    half: true,
  },
  { name: "startsOn", label: "Mulai", type: "date", required: true },
  {
    name: "accountId",
    label: "Masuk ke akun",
    type: "select",
    required: true,
    options: liveAccounts(l),
  },
  {
    name: "fromAccountId",
    label: "Diambil dari akun",
    type: "select",
    options: liveAccounts(l),
    when: (v) => v.kind === "allowance",
  },
  {
    name: "categoryId",
    label: "Kategori pemasukan",
    type: "select",
    options: catsOf(l, "income"),
    when: (v) => v.kind !== "allowance",
  },
  {
    name: "savePercent",
    label: "Sisihkan untuk tabungan (%)",
    type: "number",
    min: 0,
    max: 100,
  },
  { name: "isPrivate", label: "Rahasiakan dari pasangan", type: "toggle" },
  { name: "note", label: "Catatan" },
];

export const choreFields = (members: Option[]): Field[] => [
  {
    name: "name",
    label: "Nama tugas",
    required: true,
    placeholder: "Cuci piring",
  },
  {
    name: "points",
    label: "Bobot",
    type: "select",
    required: true,
    half: true,
    options: [
      { value: "1", label: "Ringan (1)" },
      { value: "2", label: "Sedang (2)" },
      { value: "3", label: "Berat (3)" },
    ],
  },
  {
    name: "everyDays",
    label: "Tiap berapa hari",
    type: "number",
    required: true,
    min: 1,
    max: 365,
    half: true,
  },
  { name: "turnUserId", label: "Giliran", type: "select", options: members },
  { name: "iconSlug", label: "Ikon", type: "icon" },
];
