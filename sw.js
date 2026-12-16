// Enkel offline-cache. Bump CACHE ved endringer i appen.
const CACHE = "ukeoppgaver-v15";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon-180.png",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Lagret versjon først, oppdatering i bakgrunnen (stale-while-revalidate):
// appen åpner med en gang selv på dårlig dekning, og en ny versjon tas i bruk
// neste gang appen åpnes. Supabase-kall går utenom (annen origin).
self.addEventListener("fetch", e => {
  const req = e.request;
  if(req.method !== "GET" || new URL(req.url).origin !== location.origin) return;

  const fresh = fetch(req).then(res => {
    if(res.ok){
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
    }
    return res;
  });
  e.waitUntil(fresh.then(() => {}, () => {}));

  e.respondWith(
    caches.match(req, { ignoreSearch: req.mode === "navigate" }).then(hit =>
      hit || fresh.catch(() => caches.match("./index.html"))
    )
  );
});
