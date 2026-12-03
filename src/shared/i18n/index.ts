import { EN_ONE, ID_ONE } from "./en-one";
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
  const one = vars?.n === 1;
  let s =
    current === "id"
      ? (one && ID_ONE[en]) || (ID[en] ?? en)
      : (one && EN_ONE[en]) || en;
  if (vars)
    s = s.replace(/\{(\w+)\}/g, (m, k: string) =>
      k in vars ? String(vars[k] ?? "") : m,
    );
  return s;
}

/**
 * Translates a word whose Indonesian depends on where it appears: tc("nav", "Home") is "Beranda" as a
 * tab, while t("Home") stays "Rumah" (an event category). Looks up "context|English" first.
 */
export const tc = (context: string, en: string): string =>
  current === "id" ? (ID[`${context}|${en}`] ?? t(en)) : en;

/** Translates when given a string; anything else (a ReactNode, undefined) is returned as is. */
export const tx = <T>(v: T): T => (typeof v === "string" ? (t(v) as T) : v);

/** Locale for dates and weekday names in the chosen language. Money stays "Rp 1.250.000" in both. */
export const dateLocale = () => (current === "id" ? "id-ID" : "en-GB");
