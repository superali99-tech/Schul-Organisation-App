// Baut die Web-App (installierbar über Edge/Chrome/Safari) nach docs/app – mit --demo die Demo nach docs/demo,
// mit --kids die App für Schüler:innen „Schulplan Kids“ nach docs/kids, mit --pro die Pro-App „Schulplan Pro“ nach docs/pro,
// mit --max die Max-App „Schulplan Max“ (eigene Oberfläche aus app/src/max) nach docs/max.
// Aufruf: node tools/build-webapp.js [--demo | --kids | --pro | --max]
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const src = path.join(root, 'app', 'src', 'main', 'assets', 'www');
const ED = process.argv.includes('--kids') ? 'kids' : process.argv.includes('--pro') ? 'pro' : process.argv.includes('--max') ? 'max' : process.argv.includes('--demo') ? 'demo' : 'full';
const DEMO = ED !== 'full';
const NAMES = { demo: ['Schulplan Demo', 'schulplan-demo', '#ea580c'], kids: ['Schulplan Kids', 'schulplan-kids', '#f97316'], pro: ['Schulplan Pro', 'schulplan-pro', '#7c3aed'], max: ['Schulplan Max', 'schulplan-max', '#eef0f3'] };
const dir = ED === 'full' ? 'app' : ED;
const dst = path.join(root, 'docs', dir);
const gradle = fs.readFileSync(path.join(root, 'app', 'build.gradle'), 'utf8');
const version = (gradle.match(/versionName '([^']+)'/) || [])[1] || 'dev';

fs.rmSync(dst, { recursive: true, force: true });
fs.cpSync(src, dst, { recursive: true });
if (ED === 'max') require('./max-css').run(); // Grund-Stylesheets für Max frisch ableiten
// Schulplan Max hat eine eigene Oberfläche: Dateien aus app/src/max/assets/www darüberlegen
if (ED === 'max') fs.cpSync(path.join(root, 'app', 'src', 'max', 'assets', 'www'), dst, { recursive: true });
if (DEMO) {
  // Ausgabe „Demo“, „Kids“ bzw. „Pro“: eigener Name, eigene Kennung
  const [name, id, color] = NAMES[ED];
  fs.writeFileSync(path.join(dst, 'js', 'edition-flag.js'), `/* Ausgabe dieser App: ${name} */\nvar EDITION = '${ED}';\n`);
  const mf = path.join(dst, 'manifest.webmanifest');
  const m = JSON.parse(fs.readFileSync(mf, 'utf8'));
  Object.assign(m, { name, short_name: name, id, theme_color: color });
  if (ED !== 'demo') {
    // Eigene Symbole: Kids in Koralle (tools/kids-icons), Pro in Violett mit Edelstein (tools/pro-icons), Max mit weißem M auf Dunkel (tools/max-icons); Dateiname mit __ statt /
    const ki = path.join(root, 'tools', ED + '-icons');
    for (const f of fs.readdirSync(ki)) fs.copyFileSync(path.join(ki, f), path.join(dst, ...f.split('__')));
  }
  if (ED === 'kids') m.description = 'Stundenplan, Hausaufgaben, Themen und eigene Noten von deinen Lehrkräften – und Entschuldigungen senden.';
  if (ED === 'pro') m.description = 'Schulplan Pro: alles aus Schulplan – plus Pro-Zentrale, Arbeitszeit, Klassenarbeiten-Planer, Korrekturen, Auswertungen und 12 Pro-Werkzeuge. Mit Lizenzschlüssel.';
  if (ED === 'max') { m.description = 'Schulplan Max: die Oberklasse von Schulplan – Startseite aus Kacheln, Stunden-Cockpit, digitale Tafel, Zeugnis-Assistent und alles aus Schulplan und Schulplan Pro. Mit Lizenzschlüssel.'; m.background_color = '#14181d'; }
  fs.writeFileSync(mf, JSON.stringify(m, null, 2));
  const ix = path.join(dst, 'index.html');
  fs.writeFileSync(ix, fs.readFileSync(ix, 'utf8').replace(/<title>[^<]*<\/title>/, `<title>${name}</title>`).replace(/(<meta name="theme-color" content=")[^"]*"/, `$1${color}"`));
}

// Schulplan Max: eine Skriptdatei statt rund 80 – startet deutlich schneller (mit --einzeln bleiben die Dateien getrennt)
if (ED === 'max' && !process.argv.includes('--einzeln')) console.log(require('./bundle').bundle(dst));

// Max-Abo: die Max-Ansicht liegt in Schulplan und Schulplan Pro mit dabei (max.html)
if (ED === 'full' || ED === 'pro') console.log(require('./bundle').abo(dst, ED));

const files = [];
(function walk(dir) {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else files.push(path.relative(dst, p).split(path.sep).join('/'));
  }
})(dst);
const list = ['./', ...files.filter((f) => f !== 'sw.js')];
const sizes = list.map((f) => fs.statSync(path.join(dst, f === './' ? 'index.html' : f)).size);

const sw = `/* Schulplan Web-App – Offline-Speicher. Automatisch erzeugt (tools/build-webapp.js), Version ${version} */
const CACHE = 'schulplan-${DEMO ? ED + '-' : ''}${version}';
const FILES = ${JSON.stringify(list, null, 0)};
const SIZES = ${JSON.stringify(sizes)};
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
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE && ${DEMO ? `k.startsWith('schulplan-${ED}-')` : "k.startsWith('schulplan-') && !k.startsWith('schulplan-demo-') && !k.startsWith('schulplan-kids-') && !k.startsWith('schulplan-pro-') && !k.startsWith('schulplan-max-')"}).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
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
`;
fs.writeFileSync(path.join(dst, 'sw.js'), sw);
console.log(`${DEMO ? NAMES[ED][0] + ' (Web)' : 'Web-App'} ${version} nach docs/${dir} gebaut (${list.length} Dateien im Offline-Speicher)`);
