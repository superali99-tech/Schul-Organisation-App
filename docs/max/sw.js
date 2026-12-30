/* Schulplan Web-App – Offline-Speicher. Automatisch erzeugt (tools/build-webapp.js), Version 5.1.1 */
const CACHE = 'schulplan-max-5.1.1';
const FILES = ["./","beamer.html","css/all.css","css/app.css","css/max.css","fonts/OFL-Figtree.txt","fonts/figtree-ext.woff2","fonts/figtree.woff2","fonts/inter.woff2","icon.png","icons/apple-touch-icon.png","icons/icon-192.png","icons/icon-512.png","icons/maskable-512.png","index.html","js/all.js","js/core.js","js/edition-flag.js","js/icons.js","js/kids-ask.js","js/max/beamer-screen.js","js/max/board-paint.js","js/max/max.js","js/widget.js","manifest.webmanifest","media/vertretung.jpg","media/vertretung.mp4","media/vertretung.webm","vendor/anthropic-sdk.js","vendor/jsQR.js","widget.html"];
const SIZES = [2782,2844,405448,212248,159571,4498,10280,20156,48444,5990,3403,5990,20137,11596,2782,2637613,35467,61,41107,15532,2559,10724,9925,5819,787,35637,898751,689752,1189215,256885,4243];
self.addEventListener('install', (e) => {
  // Der Update-Balken der App zeigt, wie viel schon geladen ist
  const total = SIZES.reduce((a, b) => a + b, 0);
  let done = 0;
  const say = () => self.clients.matchAll({ includeUncontrolled: true, type: 'window' }).then((l) => l.forEach((w) => w.postMessage({ schulplan: 'laden', scope: self.registration.scope, pct: (done * 100) / total, done, total }))).catch(() => {});
  // Frisch vom Server holen (nicht aus dem Browser-Zwischenspeicher), damit ein Update wirklich die neuen Dateien bekommt
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(FILES.map((f, i) => {
    const req = new Request(f, { cache: 'reload' });
    return fetch(req).then((r) => { if (!r.ok) throw new Error(f + ': ' + r.status); return c.put(req, r); }).then(() => { done += SIZES[i]; say(); });
  }))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k.startsWith('schulplan-max-')).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // Zuerst aus dem Speicher (schnell & offline), im Hintergrund aktualisieren
  e.respondWith(caches.open(CACHE).then((c) => c.match(req, { ignoreSearch: true }).then((hit) => {
    const net = fetch(req).then((res) => { if (res && res.ok) c.put(req, res.clone()); return res; }).catch(() => hit);
    return hit || net;
  })));
});
