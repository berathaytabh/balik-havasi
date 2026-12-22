// Önce internet (hep son sürüm), yoksa telefondaki kopya.
const DEPO = "balik-havasi", DOSYA = ["./", "app.js", "veri.js", "kiyi.js", "korunak.js", "kara.js", "leaflet.js", "leaflet.css", "stil.css", "manifest.webmanifest", "icon-192.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(DEPO).then(c => c.addAll(DOSYA)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || /\.apk$|surum\.json$/.test(u.pathname)) return;
  e.respondWith(fetch(e.request.url, { cache: "no-cache" }).then(r => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(DEPO).then(c => c.put(e.request.url, k))); } return r; }).catch(() => caches.match(e.request.url, { ignoreSearch: true }).then(r => r || Response.error())));
});
