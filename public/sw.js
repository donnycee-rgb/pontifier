// Campaign HQ service worker: lets every page open offline, even one never visited, and keeps the install prompt working.
// At install, the built app (its JavaScript and CSS, listed by vite.config.js) is saved on the device, so any page
// opens with no signal. Pages are network-first, so a new deployment shows up as soon as there is a connection.
// The API is never cached here; offline actions are queued by the app itself (see services/outbox.js).
const VERSION = "__CH_VERSION__";
const CACHE = `campaign-hq-shell-${VERSION}`;
const SHELL = ["/", "/favicon.svg", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png", "/icons/icon-maskable-512.png", "/icons/apple-touch-icon.png"];
const PRECACHE = JSON.parse('[__CH_PRECACHE__]');

// Saves one file, checked with the server. HTML under a script or style name is never saved (a missing file
// after a deploy comes back as the app's HTML page), and a file that can't be fetched now is skipped, not fatal.
async function saveFile(cache, path) {
  try {
    const res = await fetch(path, { cache: "no-cache" });
    const type = res.headers.get("content-type") || "";
    if (res.ok && (path === "/" || !type.includes("text/html"))) await cache.put(path, res);
  } catch {
    /* offline or a bad response: skip */
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await Promise.all([...SHELL, ...PRECACHE].map((path) => saveFile(cache, path)));
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // API and fonts go straight to the network
  if (url.pathname.startsWith("/api/")) return;

  // Built files carry a hash in their name, so a saved copy is always the right one: use it first
  if (url.pathname.startsWith("/assets/")) {
    event.respondWith(
      caches.open(CACHE).then((cache) =>
        cache.match(req).then((hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) cache.put(req, res.clone());
            return res;
          })
        )
      )
    );
    return;
  }

  // Pages and everything else: from the network when there is one, otherwise the saved copy, otherwise the saved app page
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match("/")))
  );
});

// Phone reminders: show the notification the server sent
self.addEventListener("push", (event) => {
  let data = { title: "Campaign HQ", body: "", url: "/" };
  try {
    data = { ...data, ...event.data.json() };
  } catch {
    /* no readable payload: show the default */
  }
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      tag: data.url,
      data: { url: data.url },
    })
  );
});

// Tapping a reminder opens the page it points to, or focuses the open app
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/", self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      const open = list.find((c) => c.url.startsWith(self.location.origin));
      if (open) {
        open.focus();
        return open.navigate(target).catch(() => {});
      }
      return self.clients.openWindow(target);
    })
  );
});
