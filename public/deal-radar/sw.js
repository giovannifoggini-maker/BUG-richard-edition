const CACHE_NAME = "foglabs-deal-radar-pwa-v5-login";
const APP_SCOPE = "/deal-radar/";
const APP_SHELL = [
  "/deal-radar/",
  "/deal-radar/manifest.webmanifest",
  "/deal-radar/favicon.svg",
  "/deal-radar/favicon.ico",
  "/deal-radar/icons/icon-192.png",
  "/deal-radar/icons/icon-512.png",
  "/deal-radar/icons/icon-512-maskable.png",
  "/deal-radar/icons/apple-touch-icon.png",
  "/deal-radar/offline.html"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.all(APP_SHELL.map(async path => {
      try { await cache.add(path); } catch (error) { console.warn("PWA cache skipped:", path, error); }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("foglabs-deal-radar-pwa-") && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // API data must always be fresh and must never be stored in the app-shell cache.
  if (url.pathname.startsWith("/api/")) return;
  if (!url.pathname.startsWith(APP_SCOPE)) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, response.clone());
        }
        return response;
      } catch {
        const cache = await caches.open(CACHE_NAME);
        return (await cache.match(request)) ||
               (await cache.match("/deal-radar/")) ||
               (await cache.match("/deal-radar/offline.html"));
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response && response.ok && response.type === "basic") cache.put(request, response.clone());
      return response;
    } catch {
      return new Response("Offline", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
    }
  })());
});

self.addEventListener("message", event => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});
