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

// ------------------------------------------------------------------ Max-Abo in Schulplan und Schulplan Pro
// Schreibt die Max-Ansicht (max.html mit einer Skript- und einer Stildatei) neben die normale Ansicht nach out (= www-Ordner)
// und ergänzt index.html: Wer das Max-Abo nutzt, landet gleich in max.html. ed = 'full' oder 'pro'. Siehe js/maxabo.js.
const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'app', 'src');
const K = "location.pathname.replace(/[^/]*$/,'')"; // Schalter je App-Ordner
const ABO_PICS = ['start', 'befehl', 'akte', 'sitz', 'jahr', 'briefe'].map((n) => `max-h-${n}.webp`);
function abo(out, ed, { widget = false } = {}) {
  if (ed !== 'full' && ed !== 'pro') throw new Error('Max-Abo gibt es nur in full und pro');
  require('./max-css').run();
  const flag = `/* Ausgabe dieser App: ${ed === 'pro' ? 'Schulplan Pro' : 'Schulplan'} */\nvar EDITION = '${ed}';\n`;
  const file = (f) => { const m = path.join(SRC, 'max', 'assets', 'www', f); return fs.existsSync(m) ? m : path.join(SRC, 'main', 'assets', 'www', f); };
  const read = (f) => (f === 'js/edition-flag.js' ? flag : fs.readFileSync(file(f), 'utf8'));
  const put = (f, t) => { const p = path.join(out, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, t); };
  const once = (t, a, b) => { if (t.split(a).length !== 2) throw new Error('Max-Abo: Stelle nicht eindeutig: ' + a); return t.replace(a, () => b); };
  const r = build(read), head = '<meta charset="utf-8">\n';
  // Max-Ansicht: zählt jeden Start mit (js/maxabo.js setzt nach einem guten Start zurück); läuft sie nicht an, geht es zurück zur normalen Ansicht
  let h = r.html.replace(/js\/all\.js/g, 'js/max-all.js').replace(/css\/all\.css/g, 'css/max-all.css');
  h = once(h, head, `${head}  <script>var MAX_SHELL=true;(function(){try{var k='sp-shell-try:'+${K};localStorage.setItem(k,(Number(localStorage.getItem(k))||0)+1);}catch(e){}})();</script>\n`);
  h = once(h, '</body>', "  <script>if(!window.SP_UP&&!window.SP_GO)location.replace('index.html?max=aus'+location.hash);</script>\n</body>");
  put('max.html', h); put('js/max-all.js', r.all); put('css/max-all.css', r.sheet);
  // Normale Ansicht: mit aktivem Max-Abo sofort weiter, bevor irgendetwas anderes lädt
  const ix = path.join(out, 'index.html'), base = fs.existsSync(ix) ? fs.readFileSync(ix, 'utf8') : fs.readFileSync(path.join(SRC, 'main', 'assets', 'www', 'index.html'), 'utf8');
  put('index.html', once(base, head, `${head}  <script>var MAX_READY=1;(function(){try{var k=${K},g=function(n){return localStorage.getItem(n+k);};if(g('sp-shell:')==='max'&&(Number(g('sp-shell-try:'))||0)<3&&!/[?&]max=aus/.test(location.search)){window.SP_GO=1;location.replace('max.html'+location.search+location.hash);}}catch(e){}})();</script>\n`));
  // Beamer-Fenster, Schrift und Bilder
  put('beamer.html', read('beamer.html').replace('<link rel="stylesheet" href="css/app.css"><link rel="stylesheet" href="css/max.css">', '<link rel="stylesheet" href="css/max-all.css">'));
  if (!/max-all\.css/.test(fs.readFileSync(path.join(out, 'beamer.html'), 'utf8'))) throw new Error('beamer.html: Stylesheets nicht gefunden');
  ['js/max/beamer-screen.js', 'js/max/board-paint.js'].forEach((f) => put(f, read(f)));
  ['fonts/figtree.woff2', 'fonts/figtree-ext.woff2', 'fonts/OFL-Figtree.txt'].forEach((f) => put(f, fs.readFileSync(file(f))));
  ABO_PICS.forEach((f) => put('media/' + f, fs.readFileSync(path.join(ROOT, 'docs', 'img', f))));
  if (widget) {
    // Widget am PC (Windows, Mac, Linux): passt sich der Ansicht an, auch wenn sie gewechselt wird
    const go = (want, to) => `<script>(function(){function c(){try{if((localStorage.getItem('sp-shell:'+${K})==='max')===${want})location.replace('${to}'+(pin()?'#pinned':''));}catch(e){}}function pin(){return typeof pinned==='undefined'?/pinned/.test(location.hash):pinned;}c();window.addEventListener('message',function(e){if(e.data&&e.data.schulplanRefresh)c();});})();</script>`;
    put('widget-max.html', once(read('widget.html').replace('js/widget.js', 'js/widget-max.js'), '</body>', `${go(false, 'widget.html')}\n</body>`));
    put('js/widget-max.js', read('js/widget.js')); put('js/max/max.js', read('js/max/max.js'));
    put('widget.html', once(fs.readFileSync(path.join(SRC, 'main', 'assets', 'www', 'widget.html'), 'utf8'), '</body>', `${go(true, 'widget-max.html')}\n</body>`));
  }
  return `Max-Ansicht für ${ed === 'pro' ? 'Schulplan Pro' : 'Schulplan'}: ${r.js.length} Skripte zusammengefasst`;
}
module.exports = { bundle, build, abo };

if (require.main === module && process.argv.includes('--abo')) {
  // node tools/bundle.js --abo full|pro <zielordner> [--widget]
  const i = process.argv.indexOf('--abo'), ed = process.argv[i + 1], out = process.argv[i + 2];
  if (!out) { console.error('Aufruf: node tools/bundle.js --abo full|pro <zielordner> [--neu] [--widget]'); process.exit(1); }
  if (process.argv.includes('--neu')) fs.rmSync(path.join(out, 'www'), { recursive: true, force: true });
  console.log(abo(path.join(out, 'www'), ed, { widget: process.argv.includes('--widget') }));
} else if (require.main === module) {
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
