// Starter data for a new household, in English or Indonesian. Pure data, no imports.

type Lang = "en" | "id";
const t = (en: string, id: string) => ({ en, id });

export const DEFAULT_EXPENSE_CATEGORIES = [
  { name: t("Food & groceries", "Makan & belanja"), iconSlug: "fork-knife" },
  { name: t("Transport", "Transportasi"), iconSlug: "car" },
  { name: t("Bills & utilities", "Tagihan"), iconSlug: "receipt" },
  { name: t("Home", "Rumah"), iconSlug: "house" },
  { name: t("Health", "Kesehatan"), iconSlug: "first-aid" },
  { name: t("Beauty", "Kecantikan"), iconSlug: "sparkle" },
  { name: t("Fun", "Hiburan"), iconSlug: "confetti" },
  { name: t("Gifts", "Hadiah"), iconSlug: "gift" },
  { name: t("Other", "Lainnya"), iconSlug: "dots-three" },
];
export const DEFAULT_INCOME_CATEGORIES = [
  { name: t("Salary", "Gaji"), iconSlug: "briefcase" },
  { name: t("Bonus", "Bonus"), iconSlug: "star" },
  { name: t("Allowance", "Uang saku"), iconSlug: "hand-coins" },
  { name: t("Other income", "Pemasukan lain"), iconSlug: "coins" },
];
export const DEFAULT_POCKETS = [
  { name: t("Groceries", "Belanja dapur"), iconSlug: "shopping-cart", color: "#6B8F71" },
  { name: t("Bills", "Tagihan"), iconSlug: "receipt", color: "#C48A5A" },
  { name: t("Fun", "Hiburan"), iconSlug: "confetti", color: "#B5708A" },
  { name: t("Savings", "Tabungan"), iconSlug: "piggy-bank", color: "#5A7FA8" },
];
export const DEFAULT_ACCOUNT = { name: t("Cash", "Tunai"), iconSlug: "wallet" };
export const DEFAULT_BEAUTY_CATEGORIES = [
  { name: t("Skincare", "Skincare"), iconSlug: "drop" },
  { name: t("Makeup", "Makeup"), iconSlug: "paint-brush" },
  { name: t("Haircare", "Perawatan rambut"), iconSlug: "scissors" },
  { name: t("Bodycare", "Perawatan tubuh"), iconSlug: "hand-heart" },
  { name: t("Fragrance", "Parfum"), iconSlug: "flower" },
];

export const pick = (x: { en: string; id: string }, lang: Lang) => x[lang];
