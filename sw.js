const CACHE_NAME = "billionaire-pwa-v1";
const OFFLINE_URL = "./offline.html";

const PRECACHE_ASSETS = [
  "./online.html",
  "./ladder.html",
  "./vault.html",
  "./ranks.html",
  "./offline.html",
  "./manifest.json",
  "./arena-background.css",
  "./controls.css",
  "./finish.css",
  "./game.css",
  "./new-ui.css",
  "./spotlight.css",
  "./extras.js",
  "./game.js",
  "./match-config.js",
  "./online.js",
  "./questions.js",
  "./queue.js",
  "./spotlight.js",
  "./fonts/action.ttf",
  "./fonts/label.ttf",
  "./media/cup.svg",
  "./media/stage.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.allSettled(
        PRECACHE_ASSETS.map((asset) => cache.add(new Request(asset, { cache: "reload" })))
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Never intercept cross-origin or live multiplayer API calls.
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes("/api/")) return;

  // Navigation requests: network-first, fall back to cache or offline page.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          return cached || caches.match(OFFLINE_URL);
        })
    );
    return;
  }

  // Static same-origin assets: cache-first, then network with runtime caching.
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response.ok && response.type === "basic") {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});
