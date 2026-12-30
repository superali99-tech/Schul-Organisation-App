/* Schulplan Web-App – Offline-Speicher. Automatisch erzeugt (tools/build-webapp.js), Version 5.1.1 */
const CACHE = 'schulplan-5.1.1';
const FILES = ["./","beamer.html","css/app.css","css/max-all.css","css/studio.css","fonts/OFL-Figtree.txt","fonts/figtree-ext.woff2","fonts/figtree.woff2","fonts/inter.woff2","icon.png","icons/apple-touch-icon.png","icons/icon-192.png","icons/icon-512.png","icons/maskable-512.png","index.html","js/account.js","js/app.js","js/consent.js","js/core.js","js/demo.js","js/edition-flag.js","js/edition.js","js/festive.js","js/icons.js","js/kids-ask.js","js/kids-cards.js","js/kids-feed.js","js/kids-link.js","js/kids.js","js/legal.js","js/mail.js","js/max/beamer-screen.js","js/max/board-paint.js","js/max-all.js","js/maxabo.js","js/maxdb.js","js/pro-plus.js","js/pro-plus2.js","js/pro.js","js/proapp.js","js/studio-ki.js","js/studio-sym.js","js/studio-tpl.js","js/studio-ui.js","js/studio.js","js/ui.js","js/views/assistant.js","js/views/attendance.js","js/views/calendar.js","js/views/chat.js","js/views/classes.js","js/views/grades.js","js/views/homework.js","js/views/jobs.js","js/views/leader.js","js/views/lesson.js","js/views/more.js","js/views/notes.js","js/views/planning.js","js/views/school.js","js/views/seating.js","js/views/settings.js","js/views/students.js","js/views/talks.js","js/views/tasks.js","js/views/team.js","js/views/timetable.js","js/views/today.js","js/views/tools.js","js/views/update.js","js/widget.js","manifest.webmanifest","max.html","media/max-h-akte.webp","media/max-h-befehl.webp","media/max-h-briefe.webp","media/max-h-jahr.webp","media/max-h-sitz.webp","media/max-h-start.webp","media/vertretung.jpg","media/vertretung.mp4","media/vertretung.webm","vendor/anthropic-sdk.js","vendor/jsQR.js","vendor/qrcode.js","widget.html"];
const SIZES = [4928,2806,226227,405448,35037,4498,10280,20156,48444,15126,16907,15126,56953,80395,4928,53863,19671,18004,35467,15563,121,23149,15707,41107,15532,22254,26160,53798,87830,97427,43119,2559,10724,2637610,33889,3729,71198,51077,81778,36127,150394,63635,74012,42577,88062,42125,42333,10155,14624,35682,14039,26480,10070,10068,44290,13745,13216,5608,10726,28755,8138,44146,24823,4482,7452,81913,13638,22857,29725,63495,6489,598,3094,37178,18868,37544,42668,36626,49762,35637,898751,689752,1189215,256885,56694,4126];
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
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k.startsWith('schulplan-') && !k.startsWith('schulplan-demo-') && !k.startsWith('schulplan-kids-') && !k.startsWith('schulplan-pro-') && !k.startsWith('schulplan-max-')).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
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
