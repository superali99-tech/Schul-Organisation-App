// Fertige Pakete nach release/ kopieren und Versionsnummern, Größen, Prüfsummen und Neuerungen überall eintragen.
// Aufruf: node tools/release.js   (Version aus app/build.gradle, Neuerungen aus tools/release-notes.json)
// Vorher bauen: Android (assemble…Release), desktop (npm run dist, dist-max, dist-mac, dist-linux), Web (tools/build-webapp.js)
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const R = path.join(__dirname, '..'), at = (...p) => path.join(R, ...p), rd = (f) => fs.readFileSync(at(f), 'utf8'), wr = (f, t) => fs.writeFileSync(at(f), t);
const g = rd('app/build.gradle'), V = /versionName '([^']+)'/.exec(g)[1], CODE = Number(/versionCode (\d+)/.exec(g)[1]);
const N = JSON.parse(rd('tools/release-notes.json')), DATE = N.date;
if (N.version !== V) throw new Error(`release-notes.json ist für ${N.version}, gebaut wird ${V}`);
const apk = (f) => `app/build/outputs/apk/${f}/release/app-${f}-release.apk`;
const PK = {
  'Schulplan.apk': apk('full'), 'Schulplan-Pro.apk': apk('pro'), 'Schulplan-Max.apk': apk('max'), 'Schulplan-Kids.apk': apk('kids'), 'Schulplan-Demo.apk': apk('demo'),
  'Schulplan-Setup.exe': 'desktop/dist/Schulplan-Setup.exe', 'Schulplan-Max-Setup.exe': 'desktop/dist-max/Schulplan-Max-Setup.exe',
  'Schulplan-Mac-AppleSilicon.zip': 'desktop/dist/Schulplan-Mac-arm64.zip', 'Schulplan-Mac-Intel.zip': 'desktop/dist/Schulplan-Mac-x64.zip',
  'Schulplan-Linux.deb': 'desktop/dist/Schulplan-Linux.deb', 'Schulplan-Linux.AppImage': 'desktop/dist/Schulplan-Linux.AppImage',
};
const LIMIT = 100 * 1024 * 1024; // größere Dateien nimmt GitHub nicht an
const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const mb = (b) => { const m = b / 1e6; return (m < 10 ? m.toFixed(1).replace('.', ',') : String(Math.round(m))) + ' MB'; };
Object.entries(PK).forEach(([n, f]) => { if (!fs.existsSync(at(f))) throw new Error('Fehlt: ' + f); if (fs.statSync(at(f)).size > LIMIT) throw new Error('Zu groß für GitHub: ' + n); });
const size = {}, hash = {};
for (const [n, f] of Object.entries(PK)) {
  const to = at('release', n), old = fs.existsSync(to) ? sha(to) : '';
  fs.copyFileSync(at(f), to); size[n] = mb(fs.statSync(to).size); hash[old] = sha(to);
}
const old = JSON.parse(rd('release/version.json')).versionName;
const swapHash = (t) => t.replace(/\b[0-9a-f]{64}\b/g, (h) => hash[h] || h);
// Seiten: „Version … Größe …“ gehört zum Paket, das im selben Kasten zum Herunterladen steht
const files = ['docs/index.html', 'docs/schulplan-max.html', 'docs/script.js', 'docs/anleitung.html'];
for (const f of files) {
  let t = swapHash(rd(f)).split(old).join(V);
  if (f === 'docs/index.html') t = t.replace(/<article[\s\S]*?<\/article>/g, (a) => { const l = [...new Set([...a.matchAll(/release\/(Schulplan[\w.-]*\.(?:apk|exe|zip|deb|AppImage))/g)].map((m) => m[1]))].filter((n) => size[n]); return l.length ? a.replace(/(<dt>Größe<\/dt><dd>)[^<]*/, (_, x) => x + l.map((n) => size[n]).join(' / ')) : a; });
  if (f === 'docs/script.js') t = t.replace(/(BASE \+ '([^']+)'.*?· )[\d,]+ MB'/g, (m, a, n) => (size[n] ? `${a}${size[n]}'` : m));
  if (f === 'docs/anleitung.html') t = t.replace(/(<strong>(Schulplan[\w.-]+)<\/strong> \()[\d,]+ MB/g, (m, a, n) => (size[n] ? a + size[n] : m));
  if (f === 'docs/schulplan-max.html') t = t.replace(/(ab Android 7\. )[\d,]+ MB/, `$1${size['Schulplan-Max.apk']}`).replace(/(64 Bit\. )[\d,]+ MB/, `$1${size['Schulplan-Max-Setup.exe']}`);
  wr(f, t);
}
for (const [f, k] of [['version.json', 'full'], ['version-pro.json', 'pro'], ['version-max.json', 'max'], ['version-kids.json', 'kids'], ['version-demo.json', 'demo']]) {
  const j = JSON.parse(rd('release/' + f)); Object.assign(j, { versionCode: CODE, versionName: V, date: DATE, notes: N[k] });
  ['desktop', 'mac', 'linux'].forEach((p) => { if (j[p]) Object.assign(j[p], { version: V, date: DATE, notes: N[k] }); });
  wr('release/' + f, JSON.stringify(j, null, 2) + '\n');
}
console.log(`Version ${V} (${CODE}), vorher ${old}`); Object.keys(size).forEach((n) => console.log(' ', n, size[n]));
