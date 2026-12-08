/* Haven service worker: offline app shell + Web Push. Kept small on purpose:
   API data is never cached here (TanStack Query keeps the last-loaded lists in localStorage instead).
   Offline, the app opens from the pages and code cached below and shows that saved data read-only. */
const VERSION = "haven-v6";
/* Pages you opened (one copy per path), so the installed app still opens without signal.
   Wiped on sign-out together with the saved lists (src/lib/query/offline.ts uses the same name). */
const PAGES = "haven-pages";
/* The app's JavaScript, CSS and fonts from a release build. Only files the server marks "immutable" are
   kept: release file names change with their content, so they never go stale. `next dev` serves the same
   names with new content, so nothing from it is kept (an older version did keep them, and showed old
   styles after an update: the "-v2" name makes the activate step below delete that cache). */
const ASSETS = "haven-assets-v2";
const OFFLINE_URL = "/offline.html";
const PRECACHE = [OFFLINE_URL, "/icons/icon.svg", "/icons/icon-192.png", "/icons/badge-96.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => ![VERSION, PAGES, ASSETS].includes(k)).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // App code: cache first (hashed release file names), filled as it is used.
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok && /immutable/.test(res.headers.get("Cache-Control") || "")) {
              const copy = res.clone();
              caches.open(ASSETS).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
    return;
  }

  if (req.mode !== "navigate") return;
  // Pages: network first. A good answer is kept (by path: ?tab= is read in the page itself);
  // redirects (signed out) are never kept. Offline: the saved page, else Home, else the offline page.
  const key = url.origin + url.pathname;
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok && !res.redirected && res.type === "basic") {
          const copy = res.clone();
          caches.open(PAGES).then((c) => c.put(key, copy));
        }
        return res;
      })
      .catch(async () => {
        const pages = await caches.open(PAGES);
        return (
          (await pages.match(key)) ||
          (await pages.match(url.origin + "/")) ||
          (await caches.match(OFFLINE_URL))
        );
      }),
  );
});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "" };
  }
  const title = data.title || "Haven";
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || "",
      icon: "/icons/icon-192.png",
      badge: "/icons/badge-96.png",
      tag: data.tag,
      renotify: Boolean(data.tag),
      data: { url: data.url || "/" },
    }),
  );
});

// Open (or focus) the app on the page the notification points to. Only same-origin paths are followed.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL((event.notification.data && event.notification.data.url) || "/", self.location.origin);
  if (target.origin !== self.location.origin) return;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if (new URL(client.url).origin === target.origin && "focus" in client) {
          return client.focus().then((c) => (c && "navigate" in c ? c.navigate(target.href) : c));
        }
      }
      return self.clients.openWindow(target.href);
    }),
  );
});
