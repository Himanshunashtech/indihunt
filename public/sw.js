const CACHE_NAME = "indihunt-pwa-v2";
const STATIC_ASSETS = [
  "/",
  "/favicon.webp",
  "/manifest.json",
  "/logo.webp"
];

// Service Worker Install
self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS).catch((err) => {
        console.warn("[SW] Cache addAll warning:", err);
      });
    })
  );
});

// Service Worker Activate
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      );
    }).then(() => self.clients.claim())
  );
});

// Service Worker Fetch
self.addEventListener("fetch", (event) => {
  const request = event.request;

  // Bypass non-GET, non-HTTP(S), API/proxy routes, Next.js assets, and authenticated/protected pages
  const url = new URL(request.url);
  if (
    request.method !== "GET" ||
    !request.url.startsWith("http") ||
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/t/") ||
    url.pathname.startsWith("/_next/") ||
    url.pathname.startsWith("/admin") ||
    url.pathname.startsWith("/profile") ||
    url.pathname.startsWith("/settings") ||
    url.pathname.startsWith("/notifications")
  ) {
    return;
  }

  // Network first with cache fallback strategy
  event.respondWith(
    fetch(request)
      .then((networkResponse) => {
        const cacheControl = networkResponse.headers.get("Cache-Control") || "";
        if (
          networkResponse &&
          networkResponse.status === 200 &&
          networkResponse.type === "basic" &&
          !cacheControl.includes("no-store")
        ) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(request, responseToCache);
          });
        }
        return networkResponse;
      })
      .catch(async () => {
        const cachedResponse = await caches.match(request);
        if (cachedResponse) {
          return cachedResponse;
        }
        if (request.mode === "navigate") {
          return caches.match("/");
        }
        return new Response("Offline", { status: 503, statusText: "Service Unavailable" });
      })
  );
});
