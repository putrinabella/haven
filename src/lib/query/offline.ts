import { createSyncStoragePersister } from "@tanstack/query-sync-storage-persister";

/*
 * Offline copy of what the app last loaded, so lists still open without signal (read-only).
 * Kept in this device's localStorage; wiped on sign-out and on the login page (clearOfflineData),
 * so the next person on the device never sees it.
 */

export const OFFLINE_KEY = "haven-offline-cache";
/** The service worker's cache of visited pages (see public/sw.js). */
export const PAGES_CACHE = "haven-pages";
/** How long a saved copy is still shown offline. */
export const OFFLINE_MAX_AGE = 3 * 24 * 60 * 60_000;
/** Bump when cached data shapes change, so old copies are dropped instead of misread. */
export const OFFLINE_BUSTER = "1";

export const makePersister = () =>
  createSyncStoragePersister({
    storage: typeof window === "undefined" ? undefined : safeStorage(),
    key: OFFLINE_KEY,
    throttleTime: 1000,
  });

/** localStorage, or nothing when it is blocked (private mode): the app then just works online only. */
function safeStorage(): Storage | undefined {
  try {
    const s = window.localStorage;
    s.getItem(OFFLINE_KEY);
    return s;
  } catch {
    return undefined;
  }
}

/** Forget everything kept for offline use: saved lists and saved pages. */
export async function clearOfflineData() {
  try {
    window.localStorage.removeItem(OFFLINE_KEY);
  } catch {
    /* storage blocked: nothing was saved */
  }
  try {
    if ("caches" in window) await caches.delete(PAGES_CACHE);
  } catch {
    /* no Cache API (old browser / http): nothing was saved */
  }
}
