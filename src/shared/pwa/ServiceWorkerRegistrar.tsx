"use client";
import { useEffect } from "react";

/**
 * Registers /sw.js (offline page + push). Off in `next dev` unless NEXT_PUBLIC_ENABLE_SW_DEV=1, because a
 * service worker and hot reload get in each other's way.
 */
export function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (
      process.env.NODE_ENV !== "production" &&
      process.env.NEXT_PUBLIC_ENABLE_SW_DEV !== "1"
    )
      return;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch((e) => {
        console.warn("[sw] registration failed", e);
      });
  }, []);
  return null;
}
