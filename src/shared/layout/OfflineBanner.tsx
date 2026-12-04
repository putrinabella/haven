"use client";
import { useSyncExternalStore } from "react";
import { onlineManager } from "@tanstack/react-query";
import { WifiSlashIcon } from "@phosphor-icons/react";
import { t } from "@/shared/i18n";

const subscribe = (cb: () => void) => onlineManager.subscribe(cb);
const isOnline = () => onlineManager.isOnline();

/**
 * Shown while the device has no connection: the screens show the copy saved on this device and
 * saving is turned away with a clear message (see apiFetch), until the connection is back.
 */
export function OfflineBanner() {
  const online = useSyncExternalStore(subscribe, isOnline, () => true);
  if (online) return null;
  return (
    <div
      role="status"
      className="mb-3 flex items-start gap-2.5 rounded-2xl bg-butter px-3.5 py-2.5 text-sm text-gold-ink"
    >
      <WifiSlashIcon className="mt-0.5 h-4 w-4 flex-none" weight="bold" />
      <p>
        <b>{t("You're offline.")}</b>{" "}
        {t(
          "Showing what was last loaded on this phone. Changes can be saved again once you're back online.",
        )}
      </p>
    </div>
  );
}
