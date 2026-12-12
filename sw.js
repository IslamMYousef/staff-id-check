const CACHE = "idcheck-shell-v4";
const SHELL = [
  "./",
  "./index.html",
  // precache the OCR engine script itself so the app can boot fully offline
  // even on the very first offline attempt, without needing an earlier
  // successful online scan first
  "https://cdn.jsdelivr.net/npm/tesseract.js@5.0.5/dist/tesseract.min.js"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) =>
      // addAll fails the whole install if ANY one request fails (e.g. a
      // flaky connection on the CDN file) — add them individually instead
      // so the shell still gets cached even if one extra file misses.
      Promise.all(SHELL.map((url) => c.add(url).catch(() => {})))
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

function isShellRequest(req) {
  return req.mode === "navigate" || req.url.endsWith("index.html") || req.url.endsWith("/");
}

// the blacklist data endpoint must NEVER be cached — caching it would freeze
// the list at whatever it was on the first successful fetch, silently
// breaking "تحديث القائمة الآن" forever after that.
function isDynamicDataRequest(req) {
  return req.url.includes("/proxy/list");
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;

  // Never intercept the live blacklist fetch — always hit the network.
  if (isDynamicDataRequest(req)) {
    return; // let the browser handle it normally, no caching at all
  }

  // App shell (index.html itself): network-first, so a new deploy shows up
  // immediately whenever the phone is online. Falls back to cache only offline.
  if (isShellRequest(req)) {
    e.respondWith(
      fetch(req, { cache: "no-store" })
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // Heavy OCR engine/lang files (jsdelivr CDN script + tessdata language
  // files + any WASM/worker sub-files Tesseract.js pulls on its own):
  // cache-first, so OCR keeps working offline and we don't re-download
  // them every time.
  e.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
    })
  );
});
