// Service worker du Donjon Médiéval : garde l'appli hors ligne (y compris Three.js depuis le CDN).
const CACHE_NAME = "julu-donjon-medieval-v1";
const THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./js/main.js",
  "./js/noise.js",
  "./js/textures.js",
  "./js/materials.js",
  "./js/catalog.js",
  "./js/world.js",
  "./js/character.js",
  "./js/creatures.js",
  "./js/items.js",
  "./manifest.webmanifest",
  "./icon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  THREE_URL
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function (cache) {
        return Promise.all(ASSETS.map(function (url) {
          return cache.add(new Request(url, { mode: url.indexOf("http") === 0 ? "cors" : "same-origin" })).catch(function () {});
        }));
      })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.filter(function (key) { return key !== CACHE_NAME && key.indexOf("julu-donjon-medieval") === 0; }).map(function (key) { return caches.delete(key); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;
  const isThree = url.origin === "https://cdn.jsdelivr.net";
  if (!sameOrigin && !isThree) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(function (response) {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(function (cache) { cache.put(request, copy); });
          }
          return response;
        })
        .catch(function () {
          return caches.match("./index.html").then(function (fallback) { return fallback || caches.match("./"); });
        })
    );
    return;
  }

  // Fichiers du site : le réseau d'abord (pour recevoir les mises à jour), le cache en secours hors ligne.
  // Three.js depuis le CDN : le cache d'abord (il ne change jamais).
  if (sameOrigin) {
    event.respondWith(
      fetch(request)
        .then(function (response) {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(function (cache) { cache.put(request, copy); });
          }
          return response;
        })
        .catch(function () {
          return caches.match(request, { ignoreSearch: true }).then(function (cached) {
            return cached || new Response("", { status: 503, statusText: "Hors ligne" });
          });
        })
    );
    return;
  }

  event.respondWith(
    caches.match(request, { ignoreSearch: true }).then(function (cached) {
      if (cached) return cached;
      return fetch(request)
        .then(function (response) {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(function (cache) { cache.put(request, copy); });
          }
          return response;
        })
        .catch(function () { return new Response("", { status: 503, statusText: "Hors ligne" }); });
    })
  );
});
