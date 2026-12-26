// Derin Rota: uygulama dosyaları önce internetten (hep son sürüm), yoksa telefondaki kopyadan.
// İnternetsiz kullanım: harita döşemeleri ve hava/deniz/uydu verileri de son hâlleriyle saklanır.
const DEPO = "derin-rota", VERI = "derin-rota-veri", DOSYA = ["./", "app.js", "veri.js", "egitim.js", "rehber.js", "araclar.js", "kara.js", "leaflet.js", "leaflet.css", "stil.css", "manifest.webmanifest", "icon-192.png", "lib/qr.js"];
const DIS = /(^|\.)tile\.openstreetmap\.org$|open-meteo\.com$|wmts\.marine\.copernicus\.eu$/;
self.addEventListener("install", e => e.waitUntil(caches.open(DEPO).then(c => c.addAll(DOSYA)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
async function sinirla(c, n) { const k = await c.keys(); for (let i = 0; i < k.length - n; i++) await c.delete(k[i]); }
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url); if (e.request.method !== "GET") return;
  if (u.origin !== location.origin) {
    if (!DIS.test(u.hostname)) return;
    e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(VERI).then(c => c.put(e.request.url, k).then(() => sinirla(c, 1500)))); } return r; }).catch(() => caches.match(e.request.url, { cacheName: VERI }).then(r => r || Response.error())));
    return;
  }
  if (/\.apk$|surum\.json$/.test(u.pathname)) return;
  e.respondWith(fetch(e.request.url, { cache: "no-cache" }).then(r => { if (r.ok) { const k = r.clone(); e.waitUntil(caches.open(DEPO).then(c => c.put(e.request.url, k))); } return r; }).catch(() => caches.match(e.request.url, { ignoreSearch: true }).then(r => r || Response.error())));
});
