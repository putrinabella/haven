"use client";
import {
  Fragment,
  useEffect,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { setRenderLang, type Lang } from "./index";

const KEY = "haven-lang";
const listeners = new Set<() => void>();

const read = (): Lang => {
  try {
    return localStorage.getItem(KEY) === "id" ? "id" : "en";
  } catch {
    return "en";
  }
};

/** Remembers the language on this device and re-renders the app in it. */
export function setLanguage(lang: Lang) {
  try {
    localStorage.setItem(KEY, lang);
  } catch {}
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => e.key === KEY && l();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
};

export const useLanguage = (): Lang =>
  useSyncExternalStore(subscribe, read, () => "en");

/**
 * The server renders English; the client switches to the saved language right after hydration. The key
 * remounts the tree on a change so every t() runs again (the query cache sits above, so nothing refetches).
 */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const lang = useLanguage();
  setRenderLang(lang);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  return <Fragment key={lang}>{children}</Fragment>;
}
