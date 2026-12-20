// Campaign HQ service worker: lets the app open offline and keeps the install prompt working.
// Pages and assets are network-first, so new deployments show up immediately.
// The API is never cached here; offline actions are queued by the app itself (see services/outbox.js).
const CACHE = "campaign-hq-shell-v3";
const SHELL = ["/", "/favicon.svg", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png", "/icons/icon-maskable-512.png", "/icons/apple-touch-icon.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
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
