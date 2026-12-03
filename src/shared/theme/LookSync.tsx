"use client";
import { useEffect } from "react";
import { setLanguage, useLanguage } from "@/shared/i18n/LanguageProvider";
import { queryKeys } from "@/lib/queryKeys";
import { useBaseAll } from "@/shared/hooks/core/use-base-all";
import { sessionService } from "@/shared/service/session.service";
import { applyLook, DEFAULT_LOOK, type Look } from "./look";

/**
 * Applies the signed-in account's saved look and language (so it follows you to a new device), and keeps
 * "Otomatis" in step with the OS switching between light and dark.
 */
export function LookSync() {
  // Same key as the Settings screen, so a change there re-applies here at once.
  const { data } = useBaseAll({
    queryKey: queryKeys.settings.preferences.all,
    fetcher: sessionService.look,
  });
  const lang = useLanguage();
  const savedLang = data?.language;

  // The account's language wins over this device's cache (chosen on another device).
  useEffect(() => {
    if (savedLang && savedLang !== lang) setLanguage(savedLang);
  }, [savedLang, lang]);
  const look: Look = data
    ? {
        theme: data.theme,
        accentTheme: data.accentTheme,
        stylePack: data.stylePack,
      }
    : DEFAULT_LOOK;
  const loaded = !!data;
  const { theme, accentTheme, stylePack } = look;

  useEffect(() => {
    if (!loaded) return;
    const current = { theme, accentTheme, stylePack };
    applyLook(current);
    if (theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyLook(current);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [loaded, theme, accentTheme, stylePack]);

  return null;
}
