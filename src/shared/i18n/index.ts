import { ID } from "./id";

/*
 * Two languages: English (default, the source strings in the code) and Indonesian (src/shared/i18n/id.ts,
 * keyed by the English text). Components call t("Save"); constant tables (form fields, tabs, options)
 * stay in English and the shared widgets that render them (FormSheet, Segments, Sheet, nav) translate.
 *
 * The language is read during render from `current`, which LanguageProvider sets from the saved choice
 * and remounts the tree under when it changes, so every t() call re-runs in the new language.
 */
export type Lang = "en" | "id";
export const LANGS: [Lang, string][] = [
  ["en", "English"],
  ["id", "Bahasa Indonesia"],
];

let current: Lang = "en";

/** Set by LanguageProvider while rendering; not for general use. */
export const setRenderLang = (lang: Lang) => {
  current = lang;
};
export const getLang = (): Lang => current;

/**
 * Translates an English UI string. `{name}` placeholders are filled from `vars`:
 * t("{n} ingredients", { n: 3 }). Unknown strings (and user data) pass through unchanged.
 */
export function t(
  en: string,
  vars?: Record<string, string | number | null | undefined>,
): string {
  let s = current === "id" ? (ID[en] ?? en) : en;
  if (vars)
    s = s.replace(/\{(\w+)\}/g, (m, k: string) =>
      k in vars ? String(vars[k] ?? "") : m,
    );
  return s;
}

/** Translates when given a string; anything else (a ReactNode, undefined) is returned as is. */
export const tx = <T>(v: T): T => (typeof v === "string" ? (t(v) as T) : v);

/** Locale for dates and weekday names in the chosen language. Money stays "Rp 1.250.000" in both. */
export const dateLocale = () => (current === "id" ? "id-ID" : "en-GB");
