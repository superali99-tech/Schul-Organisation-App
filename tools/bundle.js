// Fasst alle Skripte und Stylesheets aus index.html zu je einer Datei zusammen (js/all.js, css/all.css).
// Schulplan Max startet damit deutlich schneller: eine Datei laden geht viel schneller als rund 80 einzelne.
// Die Reihenfolge bleibt gleich; Dateien, die eine andere Seite (beamer.html, widget.html) einzeln lädt, bleiben liegen.
// Aufruf in den Bau-Skripten: require('./bundle').bundle(ordner)
// Für Android (app/build.gradle): node tools/bundle.js --max <zielordner>  schreibt nur index.html, js/all.js und css/all.css
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SCRIPT = /[ \t]*<script src="([^"]+)"><\/script>\n?/g;
const STYLE = /[ \t]*<link rel="stylesheet" href="([^"]+)">\n?/g;

function build(read) {
  let html = read('index.html');
  const js = [...html.matchAll(SCRIPT)].map((m) => m[1]), css = [...html.matchAll(STYLE)].map((m) => m[1]);
  if (js.length < 2) throw new Error('index.html: keine Skripte zum Zusammenfassen gefunden');
  // Gleichnamige Funktionen in zwei Dateien würden sich in einer Datei schon vor dem Start überschreiben
  const seen = new Map();
  let all = "'use strict';\n";
  js.forEach((f) => {
    const src = read(f);
    [...src.matchAll(/^(?:async )?function\*? ([\w$]+)/gm)].forEach((m) => {
      if (seen.has(m[1])) throw new Error(`Funktion ${m[1]} steht in ${seen.get(m[1])} und in ${f}`);
      seen.set(m[1], f);
    });
    all += `\n/* === ${f} === */\n${src}\n;\n`;
  });
  new vm.Script(all, { filename: 'js/all.js' }); // Schreibfehler und doppelte Namen fallen hier auf
  let sheet = '';
  css.forEach((f) => {
    const src = read(f);
    if (path.dirname(f) !== 'css' || /@import|@charset/.test(src)) throw new Error('Stylesheet lässt sich nicht zusammenfassen: ' + f);
    sheet += `\n/* === ${f} === */\n${src}\n`;
  });
  const last = (list) => list[list.length - 1];
  html = html.replace(SCRIPT, (m, f) => (f === last(js) ? '  <script src="js/all.js"></script>\n' : ''))
    .replace(STYLE, (m, f) => (f === last(css) ? '  <link rel="stylesheet" href="css/all.css">\n  <link rel="preload" href="js/all.js" as="script">\n' : ''));
  return { html, all, sheet, js, css };
}

function bundle(dir) {
  const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
  const r = build(read);
  fs.writeFileSync(path.join(dir, 'js', 'all.js'), r.all);
  fs.writeFileSync(path.join(dir, 'css', 'all.css'), r.sheet);
  fs.writeFileSync(path.join(dir, 'index.html'), r.html);
  // Einzelteile entfernen, die keine andere Seite braucht
  const keep = new Set();
  fs.readdirSync(dir).filter((f) => f.endsWith('.html') && f !== 'index.html').forEach((f) => [...read(f).matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)].forEach((m) => keep.add(m[1])));
  const gone = [...r.js, ...r.css].filter((f) => !keep.has(f));
  gone.forEach((f) => fs.rmSync(path.join(dir, f)));
  (function tidy(d) { fs.readdirSync(d, { withFileTypes: true }).filter((e) => e.isDirectory()).forEach((e) => { const p = path.join(d, e.name); tidy(p); if (!fs.readdirSync(p).length) fs.rmdirSync(p); }); })(path.join(dir, 'js'));
  return `${r.js.length} Skripte und ${r.css.length} Stylesheets zusammengefasst`;
}
module.exports = { bundle, build };

if (require.main === module) {
  const i = process.argv.indexOf('--max');
  const out = i > 0 && process.argv[i + 1];
  if (!out) { console.error('Aufruf: node tools/bundle.js --max <zielordner>'); process.exit(1); }
  const root = path.join(__dirname, '..', 'app', 'src');
  require('./max-css').run();
  // Wie in der App: Dateien aus app/src/max liegen über den gemeinsamen
  const r = build((f) => { const m = path.join(root, 'max', 'assets', 'www', f); return fs.readFileSync(fs.existsSync(m) ? m : path.join(root, 'main', 'assets', 'www', f), 'utf8'); });
  const put = (f, t) => { const p = path.join(out, 'www', f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, t); };
  fs.rmSync(path.join(out, 'www'), { recursive: true, force: true });
  put('js/all.js', r.all); put('css/all.css', r.sheet); put('index.html', r.html);
  console.log(`Schulplan Max: ${r.js.length} Skripte und ${r.css.length} Stylesheets zusammengefasst`);
}
