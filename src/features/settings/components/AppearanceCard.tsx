"use client";
import { CheckIcon } from "@phosphor-icons/react";
import { useQueryClient } from "@tanstack/react-query";
import { LANGS, t, type Lang } from "@/shared/i18n";
import { setLanguage, useLanguage } from "@/shared/i18n/LanguageProvider";
import { useToast } from "@/shared/layout/Toast";
import { api } from "@/shared/service/api";
import {
  ACCENTS,
  applyLook,
  MODES,
  STYLES,
  type Look,
} from "@/shared/theme/look";
import { QueryView, Segments } from "@/shared/ui/kit";
import { useSettings, type Settings } from "../api";

const KEY = ["settings", "prefs"];

/** Language, light/dark/auto, accent colour and style pack. Saved to the account. */
export function AppearanceCard() {
  const settings = useSettings();
  const qc = useQueryClient();
  const toast = useToast();
  const lang = useLanguage();

  /** Switches at once on this device, then saves it so other devices follow. */
  async function changeLanguage(language: Lang) {
    const prev = lang;
    setLanguage(language);
    const cached = qc.getQueryData<Settings>(KEY);
    if (cached) qc.setQueryData(KEY, { ...cached, language });
    try {
      await api.send("PATCH", "/me/settings", { language });
    } catch {
      setLanguage(prev);
      if (cached) qc.setQueryData(KEY, cached);
      toast("Couldn't save the language");
    }
  }

  async function change(patch: Partial<Look>) {
    const prev = qc.getQueryData<Settings>(KEY);
    if (!prev) return;
    const next = { ...prev, ...patch };
    qc.setQueryData(KEY, next); // LookSync re-applies at once
    applyLook(next);
    try {
      await api.send("PATCH", "/me/settings", patch);
    } catch {
      qc.setQueryData(KEY, prev);
      applyLook(prev);
      toast("Couldn't save the appearance");
    }
  }

  return (
    <QueryView query={settings} rows={3}>
      {(s) => (
        <div className="hv-card space-y-5 p-4">
          <div>
            <p className="mb-2 text-xs font-bold text-slate">{t("Language")}</p>
            <Segments
              value={lang}
              onChange={(l) => void changeLanguage(l)}
              options={LANGS}
              className="mb-0"
            />
          </div>
          <div>
            <p className="mb-2 text-xs font-bold text-slate">{t("Mode")}</p>
            <Segments
              value={s.theme}
              onChange={(theme) => void change({ theme })}
              options={MODES}
              className="mb-0"
            />
          </div>
          <div>
            <p className="mb-2 text-xs font-bold text-slate">{t("Colour")}</p>
            <div className="flex flex-wrap gap-3">
              {ACCENTS.map((a) => {
                const on = s.accentTheme === a.key;
                return (
                  <button
                    key={a.key}
                    type="button"
                    onClick={() => void change({ accentTheme: a.key })}
                    className="tap flex flex-col items-center gap-1"
                    aria-pressed={on}
                  >
                    <span
                      className={`grid h-10 w-10 place-items-center rounded-full text-white ${on ? "ring-2 ring-ink ring-offset-2 ring-offset-surf" : ""}`}
                      style={{ background: a.color }}
                    >
                      {on && <CheckIcon className="h-4 w-4" weight="bold" />}
                    </span>
                    <span className="text-[11px] font-bold text-slate">
                      {a.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <p className="mb-2 text-xs font-bold text-slate">
              {t("Design style")}
            </p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {STYLES.map(([key, label, hint]) => {
                const on = s.stylePack === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => void change({ stylePack: key })}
                    className={`tap rounded-2xl border-2 p-2 text-left ${on ? "border-forest" : "border-transparent"}`}
                    aria-pressed={on}
                  >
                    <span className={`pv pv-${key} block`}>
                      <i />
                      <i />
                    </span>
                    <b className="mt-2 block text-sm">{t(label)}</b>
                    <span className="block text-[11px] leading-tight text-slate">
                      {t(hint)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </QueryView>
  );
}
