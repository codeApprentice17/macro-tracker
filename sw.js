// Network first, so a reachable server always wins; the saved copy is for when it is not
const APP = "macro-tracker";
const CACHE = `${APP}-v1`;
// Written by "npm run files"
const FILES = [
  "./",
  "index.html",
  "styles.css",
  "manifest.webmanifest",
  "src/app/config.js",
  "src/app/features/barcode-scanner.js",
  "src/app/features/foods.js",
  "src/app/features/index.js",
  "src/app/features/nutrient-fields.js",
  "src/app/features/product-lookup.js",
  "src/app/features/targets.js",
  "src/app/features/today.js",
  "src/app/rules/food-database.js",
  "src/app/rules/food.js",
  "src/core/cloud/account.js",
  "src/core/cloud/auth.js",
  "src/core/cloud/demo.js",
  "src/core/cloud/errors.js",
  "src/core/cloud/firebase-config.js",
  "src/core/cloud/firebase.js",
  "src/core/cloud/household.js",
  "src/core/cloud/open.js",
  "src/core/cloud/roles.js",
  "src/core/cloud/start.js",
  "src/core/cloud/token.js",
  "src/core/dom.js",
  "src/core/frame.js",
  "src/core/install.js",
  "src/main.js",
  "icons/apple-touch-icon.png",
  "icons/icon-192.png",
  "icons/icon-512.png"
];
const LIBRARIES = ["app", "auth", "firestore"].map((part) => `https://www.gstatic.com/firebasejs/13.5.1/firebase-${part}.js`);
// The barcode scanner, so scanning works with a poor signal in a store
const SCANNER = [
  "https://cdn.jsdelivr.net/npm/barcode-detector@3.2.6/dist/iife/ponyfill.js",
  "https://fastly.jsdelivr.net/npm/zxing-wasm@3.1.9/dist/reader/zxing_reader.wasm"
];
const URLS = new Set([...FILES, ...LIBRARIES, ...SCANNER].map((file) => new URL(file, self.location).href));

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll([...URLS].map((url) => new Request(url, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((names) => Promise.all(names.filter((name) => name.startsWith(`${APP}-`) && name !== CACHE).map((name) => caches.delete(name))))
      .then(() => self.clients.claim())
  );
});

async function respond(request, url) {
  const cache = await caches.open(CACHE);
  try {
    // "no-cache" asks the server whether the browser's own copy is still current
    const response = await fetch(request, { cache: "no-cache" });
    if (response.ok) await cache.put(url, response.clone());
    return response;
  } catch (error) {
    const saved = await cache.match(url);
    if (saved) return saved;
    throw error;
  }
}

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  url.search = "";
  if (event.request.method === "GET" && URLS.has(url.href)) event.respondWith(respond(event.request, url.href));
});
