"use client";
import { t } from "@/shared/i18n";
import { BellRingingIcon } from "@phosphor-icons/react";
import { useToast } from "@/shared/layout/Toast";
import { ApiError } from "@/shared/service/apiFetch";
import { pushErrorMessage, usePush } from "./use-push";
import ActionButton from "@/shared/components/ActionButton";

const COPY: Record<string, string> = {
  unsupported: "This browser doesn't support push notifications yet.",
  // Developer detail (VAPID keys missing) stays out of the UI; see .env.example.
  "not-configured": "Notifications aren't available yet.",
  "needs-install":
    "On iPhone/iPad, add Haven to the Home Screen first, then open it from the icon.",
  denied:
    "Notifications are blocked. Allow them in the browser settings, then reload.",
  off: "A reminder digest every morning: bills, events, cycle, pantry and more.",
  on: "On for this device. The reminder digest arrives every morning.",
};

/** Push notifications on/off for THIS device, plus a test button. */
export function NotificationsCard() {
  const { state, busy, enable, disable, test } = usePush();
  const toast = useToast();
  const on = state === "on";
  const usable = state === "on" || state === "off";

  async function toggle() {
    try {
      if (on) {
        await disable();
        toast("Notifications turned off on this device");
      } else if (await enable()) toast("Notifications on");
    } catch (e) {
      console.error("[push]", e);
      toast(e instanceof ApiError ? e.message : pushErrorMessage(e));
    }
  }

  async function sendTest() {
    try {
      const { devices, sent } = await test();
      toast(
        sent
          ? "Test notification sent"
          : devices
            ? "Couldn't reach this device. Turn notifications off and on again."
            : "No device registered yet",
      );
    } catch (e) {
      toast(
        e instanceof ApiError ? e.message : "Couldn't send a test notification",
      );
    }
  }

  return (
    <div id="notifications" className="hv-card p-4">
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 flex-none place-items-center rounded-2xl bg-sage/50 text-forest">
          <BellRingingIcon className="h-6 w-6" />
        </span>
        <div className="min-w-0 flex-1">
          <b className="block text-sm">{t("Push notifications")}</b>
          <span className="text-xs text-slate">{t(COPY[state])}</span>
        </div>
        {usable && (
          <button
            type="button"
            role="switch"
            aria-checked={on}
            aria-label={t("Push notifications")}
            disabled={busy}
            onClick={toggle}
            className={`relative h-7 w-12 flex-none rounded-full transition-colors disabled:opacity-60 ${on ? "bg-forest" : "bg-line"}`}
          >
            <span
              className={`absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${on ? "translate-x-5" : ""}`}
            />
          </button>
        )}
      </div>
      {on && (
        <ActionButton variant="soft" block onClick={sendTest} className="mt-3">
          {t("Send a test notification")}
        </ActionButton>
      )}
    </div>
  );
}
