"use client";
import { t } from "@/shared/i18n";
import { DownloadSimpleIcon, ExportIcon, XIcon } from "@phosphor-icons/react";
import { useState, useSyncExternalStore } from "react";
import { useInstall } from "./use-install";

const DISMISS_KEY = "haven.install.dismissed";
const noSubscribe = () => () => {};
const readDismissed = () => {
  try {
    return localStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
};

/**
 * "Install Haven" card. `compact` is the dismissible banner on Home; the full card lives in Settings.
 * Hidden once the app runs installed.
 */
export function InstallCard({ compact }: { compact?: boolean }) {
  const { installed, canPrompt, isIOS, install } = useInstall();
  const [dismissedNow, setDismissed] = useState(false);
  // Hidden on the server and until storage is read, so it never flashes in and out.
  const dismissedBefore = useSyncExternalStore(
    noSubscribe,
    readDismissed,
    () => true,
  );
  const dismissed = dismissedNow || (compact && dismissedBefore);

  if (installed || dismissed || (!canPrompt && !isIOS)) return null;

  const dismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {}
  };

  return (
    <div
      className={`hv-card flex items-center gap-3 p-4 ${compact ? "mt-3" : ""}`}
    >
      <span className="grid h-11 w-11 flex-none place-items-center rounded-2xl bg-sage/50 text-forest">
        <DownloadSimpleIcon className="h-6 w-6" />
      </span>
      <div className="min-w-0 flex-1">
        <b className="block text-sm">{t("Add Haven to your Home Screen")}</b>
        {isIOS ? (
          <span className="text-xs text-slate">
            {t("Tap")}{" "}
            <ExportIcon className="inline h-3.5 w-3.5 align-[-2px]" />{" "}
            {t(
              "Share, then “Add to Home Screen”. Required for notifications on iPhone.",
            )}
          </span>
        ) : (
          <span className="text-xs text-slate">
            {t("Opens like an app, faster, and can send notifications.")}
          </span>
        )}
      </div>
      {canPrompt && (
        <button
          type="button"
          onClick={install}
          className="tap flex-none rounded-full bg-forest px-4 py-2 text-sm font-bold text-white"
        >
          {t("Install")}
        </button>
      )}
      {compact && (
        <button
          type="button"
          onClick={dismiss}
          className="tap grid h-8 w-8 flex-none place-items-center rounded-full text-slate"
          aria-label={t("Close")}
        >
          <XIcon className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
