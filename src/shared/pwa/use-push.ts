"use client";
import { useCallback, useEffect, useState } from "react";
import { pushService } from "@/shared/service/push.service";

// Stray quotes or spaces from a copied .env value make the browser reject the key.
const VAPID_PUBLIC_KEY = (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "")
  .trim()
  .replace(/^["']|["']$/g, "");

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

/** Whether a browser subscription was made with this server's current key (keys can be regenerated). */
function sameKey(sub: PushSubscription) {
  const key = sub.options?.applicationServerKey;
  if (!key) return true; // not exposed by this browser: assume it matches
  const a = new Uint8Array(key);
  const b = urlBase64ToUint8Array(VAPID_PUBLIC_KEY);
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

/** Saves (or refreshes) this device on the server. The server upserts by endpoint, so repeating is safe. */
function saveToServer(sub: PushSubscription) {
  const json = sub.toJSON() as {
    endpoint: string;
    keys: { p256dh: string; auth: string };
  };
  return pushService.subscribe({
    endpoint: json.endpoint,
    keys: json.keys,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
  });
}

/** Re-saved once per app session (the server limits how often a device is saved). */
let synced = false;

/**
 * Why the browser refused to turn push on, in plain words. Unknown errors keep the browser's own text
 * so the cause can still be found.
 */
export function pushErrorMessage(e: unknown): string {
  const name = (e as { name?: string } | null)?.name ?? "";
  const msg = (e as { message?: string } | null)?.message ?? String(e);
  if (
    /applicationServerKey is not valid/i.test(msg) ||
    name === "InvalidCharacterError"
  )
    return "The server's notification key is invalid. Check NEXT_PUBLIC_VAPID_PUBLIC_KEY.";
  if (/push service error|push service not available/i.test(msg))
    return 'This browser couldn\'t reach its push service. In Brave, turn on "Use Google services for push messaging" in settings; otherwise try Chrome.';
  if (name === "NotAllowedError")
    return "Notifications are blocked. Allow them in the browser settings, then reload.";
  return `Couldn't turn on notifications: ${msg}`;
}

export type PushState =
  "unsupported" | "not-configured" | "needs-install" | "denied" | "off" | "on";

async function detectPushState(): Promise<PushState> {
  if (
    !("serviceWorker" in navigator) ||
    !("PushManager" in window) ||
    !("Notification" in window)
  ) {
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent);
    const standalone = window.matchMedia("(display-mode: standalone)").matches;
    return ios && !standalone ? "needs-install" : "unsupported";
  }
  if (!VAPID_PUBLIC_KEY) return "not-configured";
  if (Notification.permission === "denied") return "denied";
  const reg = await navigator.serviceWorker.getRegistration("/");
  const sub = await reg?.pushManager.getSubscription();
  // Made with an old key: the push service would refuse our messages, so it counts as off.
  if (!sub || !sameKey(sub)) return "off";
  // The browser has it, but saving it may have failed before (offline, server not set up yet): save it
  // again so "on" really means the server can reach this device. If that fails, show "off": switching it
  // on then shows the reason.
  if (!synced) {
    try {
      await saveToServer(sub);
      synced = true;
    } catch {
      return "off";
    }
  }
  return "on";
}

/**
 * Web Push for this device. On iPhone/iPad push only works once Haven is installed to the Home Screen
 * (iOS 16.4+), so `needs-install` asks for that first.
 */
export function usePush() {
  const [state, setState] = useState<PushState>("unsupported");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    detectPushState()
      .catch((): PushState => "unsupported")
      .then((next) => alive && setState(next));
    return () => {
      alive = false;
    };
  }, []);

  const enable = useCallback(async () => {
    setBusy(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "denied" : "off");
        return false;
      }
      const reg =
        (await navigator.serviceWorker.getRegistration("/")) ??
        (await navigator.serviceWorker.register("/sw.js", {
          scope: "/",
          updateViaCache: "none",
        }));
      await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (sub && !sameKey(sub)) {
        await sub.unsubscribe();
        sub = null;
      }
      sub ??= await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
      });
      await saveToServer(sub);
      synced = true;
      setState("on");
      return true;
    } finally {
      setBusy(false);
    }
  }, []);

  const disable = useCallback(async () => {
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.getRegistration("/");
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await pushService.unsubscribe(sub.endpoint).catch(() => undefined);
        await sub.unsubscribe();
      }
      setState("off");
    } finally {
      setBusy(false);
    }
  }, []);

  const test = useCallback(() => pushService.test(), []);

  return { state, busy, enable, disable, test };
}
