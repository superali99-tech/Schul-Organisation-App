// Kopiert die gemeinsame Oberfläche (aus der Android-App) in den Desktop-Ordner.
// Mit --max: Schulplan Max (Dateien aus app/src/max liegen darüber) nach desktop/www-max.
const fs = require('fs');
const path = require('path');
const MAX = process.argv.includes('--max');
const root = path.join(__dirname, '..', '..');
const src = (flavor) => path.join(root, 'app', 'src', flavor, 'assets', 'www');
const dst = path.join(__dirname, '..', MAX ? 'www-max' : 'www');
fs.rmSync(dst, { recursive: true, force: true });
// WebM-Videos braucht nur die Web-App (Electron spielt MP4/H.264 ab) – spart Platz im Installer
fs.cpSync(src('main'), dst, { recursive: true, filter: (p) => !p.endsWith('.webm') });
if (MAX) {
  require(path.join(root, 'tools', 'max-css.js')).run(); // Grund-Stylesheets frisch ableiten
  fs.cpSync(src('max'), dst, { recursive: true });
  console.log(require(path.join(root, 'tools', 'bundle.js')).bundle(dst)); // eine Skriptdatei: startet schneller
} else {
  console.log(require(path.join(root, 'tools', 'bundle.js')).abo(dst, 'full', { widget: true })); // Max-Abo: Max-Ansicht liegt mit dabei
}
console.log('www kopiert:', dst);
