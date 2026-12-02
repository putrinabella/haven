/*
 * The app's "look": accent colour, light/dark mode and style pack. Saved per account in
 * /me/settings (theme, accentTheme, stylePack) and cached in localStorage so the head script
 * can apply it before the first paint. Attributes on <html>: data-accent, data-style,
 * data-mode (resolved light|dark) and data-theme (DaisyUI).
 */

export type Mode = "system" | "light" | "dark";
export type StylePack = "minimal" | "brutal" | "glass" | "swiss";
export interface Look {
  theme: Mode;
  accentTheme: string;
  stylePack: StylePack;
}

export const DEFAULT_LOOK: Look = {
  theme: "system",
  accentTheme: "sage",
  stylePack: "minimal",
};

/** Accent palettes defined in src/app/themes.css; `color` is the swatch. */
export const ACCENTS: { key: string; label: string; color: string }[] = [
  { key: "sage", label: "Sage", color: "#3f6b47" },
  { key: "ocean", label: "Ocean", color: "#2f6378" },
  { key: "plum", label: "Plum", color: "#6b4a7a" },
  { key: "rose", label: "Rose", color: "#9a4a5e" },
  { key: "clay", label: "Clay", color: "#9c5a3c" },
  { key: "charcoal", label: "Charcoal", color: "#2f3a33" },
];

export const MODES: [Mode, string][] = [
  ["system", "Otomatis"],
  ["light", "Terang"],
  ["dark", "Gelap"],
];

export const STYLES: [StylePack, string, string][] = [
  ["minimal", "Minimal", "Lembut dan bulat, seperti biasa"],
  ["brutal", "Brutal", "Garis tebal, bayangan tegas"],
  ["glass", "Glass", "Transparan dan buram"],
  ["swiss", "Swiss", "Rapi, kotak, tipografi tegas"],
];

const KEY = "haven-look";
const BG = { light: "#FAF9F4", dark: "#121614" };

export const resolveMode = (mode: Mode): "light" | "dark" =>
  mode === "system"
    ? window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light"
    : mode;

/** Puts a look on <html> and remembers it for the next page load. */
export function applyLook(look: Look) {
  const el = document.documentElement;
  const mode = resolveMode(look.theme);
  el.dataset.accent = look.accentTheme;
  el.dataset.style = look.stylePack;
  el.dataset.mode = mode;
  el.dataset.theme = mode;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", BG[mode]);
  try {
    localStorage.setItem(KEY, JSON.stringify(look));
  } catch {}
}

/** Runs in <head> before paint: the same as applyLook, from the cached look. Keep in sync. */
export const LOOK_SCRIPT = `(function(){try{var d=document.documentElement,l=JSON.parse(localStorage.getItem("${KEY}")||"{}"),t=l.theme||"system",m=t==="system"?(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):t;d.dataset.accent=l.accentTheme||"sage";d.dataset.style=l.stylePack||"minimal";d.dataset.mode=m;d.dataset.theme=m}catch(e){}})()`;
