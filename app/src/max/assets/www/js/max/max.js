/* Schulplan Max – Grundlagen: Schalter, Farben, Daten, eigene Seiten.
   Max.on() ist der Schalter: Max-App oder Max-Ansicht mit dem Max-Abo in Schulplan und Schulplan Pro (js/maxabo.js). */
'use strict';

// Akzentfarben: Befehlsknopf, neue Meldungen, Heute-Markierung. a = Farbe (hell und dunkel gleich), Schrift darauf ist immer dunkel
const MX_BOARDS = [
  { v: 'gelb', l: 'Sonnengelb', a: '#ffd23f' },
  { v: 'mint', l: 'Mint', a: '#5fe0b2' },
  { v: 'himmel', l: 'Himmelblau', a: '#74c7ff' },
  { v: 'flieder', l: 'Flieder', a: '#c6a8ff' },
  { v: 'rosa', l: 'Rosa', a: '#ff9fc8' },
  { v: 'apricot', l: 'Apricot', a: '#ffb067' },
];
// Farben für Klassen und Kacheln
const MX_COVERS = ['#1f5fe0', '#08756b', '#c9410c', '#8632dd', '#f5b91f', '#c91c68', '#137338', '#05728f', '#cc1f2e', '#5046e0', '#46720d', '#52607a'];

function mxRgb(h) { const n = parseInt(String(h).replace('#', '').slice(0, 6), 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function mxHex(r) { return '#' + r.map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join(''); }
// Farben mischen: t = Anteil der zweiten Farbe
function mxMix(a, b, t) { const x = mxRgb(a), y = mxRgb(b); return mxHex(x.map((v, i) => v + (y[i] - v) * t)); }
function mxLum(h) { const c = mxRgb(h).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
const MX_INK = '#12161b';
// Gut lesbare Schriftfarbe auf einer Farbfläche
function mxCon(a, b) { const x = mxLum(a), y = mxLum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
function mxInk(bg) { const l = mxLum(bg); return 1.05 / (l + 0.05) >= 4.2 ? '#ffffff' : MX_INK; }
// Grundfarben der App als kräftige Flächenfarben, auf denen weiße Schrift gut lesbar ist
const MX_TONE = { '#4f46e5': '#5046e0', '#2563eb': '#1f5fe0', '#0891b2': '#05728f', '#0d9488': '#08756b', '#16a34a': '#137338', '#65a30d': '#46720d', '#ca8a04': '#f5b91f', '#ea580c': '#c9410c', '#dc2626': '#cc1f2e', '#db2777': '#c91c68', '#9333ea': '#8632dd', '#64748b': '#52607a' };
function mxCover(c) { return /^#[0-9a-f]{6}$/i.test(c || '') ? MX_TONE[c.toLowerCase()] || c : '#52607a'; }
// Jede Klasse hat ihre eigene Farbe. Selbst gewählte Farben bleiben; teilen sich mehrere Klassen eine Fachfarbe, bekommt jede eine andere.
const MxHue = {
  key: '', map: new Map(),
  all() {
    const cl = S.classes, key = cl.map((c) => c.id + (c.color || '') + (c.subjects || []).join() + (c.archived ? 1 : 0)).join('|') + S.subjects.map((s) => s.color).join();
    if (key === MxHue.key) return MxHue.map;
    const m = new Map(), used = new Set();
    const set = (c, col) => { m.set(c.id, col); used.add(col); };
    const list = [...cl].sort((a, b) => (a.archived ? 1 : 0) - (b.archived ? 1 : 0) || cmpStr(a.name, b.name));
    list.filter((c) => c.color).forEach((c) => set(c, mxCover(c.color)));
    list.filter((c) => !c.color).forEach((c) => {
      const base = mxCover(((c.subjects || []).map(subj).find((s) => s && s.color) || {}).color);
      set(c, !used.has(base) ? base : MX_COVERS.find((x) => !used.has(x)) || base);
    });
    MxHue.key = key; MxHue.map = m;
    return m;
  },
  of(c) { return (c && MxHue.all().get(c.id)) || '#52607a'; },
};

const Max = {
  onBoot: [], // läuft einmal nach dem ersten Zeichnen
  onDraw: [], // läuft nach jedem Zeichnen mit dem gezeichneten Bereich
  rev: 0, // zählt jede Änderung an den Daten
  // Teures Ergebnis merken, bis sich Daten oder Tag ändern
  memo(fn) { let k = null, v; return () => { const n = Max.rev + '|' + today() + '|' + S.created; if (n !== k) { v = fn(); k = n; } return v; }; },
  on() { return mxShell(); },
  // Eigener Speicher je App: Im Browser liegen Max-App, Schulplan und Schulplan Pro nebeneinander
  own: (n) => mxOwn(n),
  // Alle Daten von Schulplan Max liegen unter S.max
  st() { if (!S.max || typeof S.max !== 'object') S.max = {}; return S.max; },
  part(name, def) { const m = Max.st(); if (m[name] == null || typeof m[name] !== 'object') m[name] = typeof def === 'function' ? def() : deepCopy(def); return m[name]; },
  // Seite ersetzen (oder neu anlegen); die alte Seite bleibt unter r.old erreichbar
  page(pattern, fn) {
    const r = App.routes.find((x) => x.pattern === pattern);
    if (!r) { console.error('Max.page: Seite fehlt', pattern); App.def(pattern, fn); return; }
    const old = r.fn;
    r.fn = (p) => fn(p, old);
  },
  dark() { return document.documentElement.dataset.theme === 'dark'; },
  wide() { return window.innerWidth >= 900; },
  board() { return MX_BOARDS.find((x) => x.v === S.settings.themeColor) || MX_BOARDS[0]; },
  // Alle Farben: ruhiges, neutrales Grau, damit die Klassenfarben wirken; dazu eine Akzentfarbe
  palette(b, dark) {
    const hi = { '--hi': b.a, '--on-hi': MX_INK };
    if (!dark) {
      return { ...hi,
        '--bg': '#eef0f3', '--card': '#ffffff', '--sheet': '#ffffff', '--card2': '#f1f3f6', '--line': '#e4e7ec', '--bar': '#eef0f3',
        '--text': MX_INK, '--ink': MX_INK, '--text2': '#414954', '--muted': '#616b77',
        '--accent': MX_INK, '--accent2': MX_INK, '--on-accent': '#ffffff', '--accent-soft': '#e6e9ee', '--accent-line': '#cbd2da',
        '--nav': '#14181d', '--nav2': '#272d35', '--on-nav': '#ffffff', '--nav-dim': '#a4adb8',
        '--danger': '#c71f38', '--ok': '#127a45', '--warn': '#985300', '--note': mxMix('#ffffff', b.a, 0.36), '--note-ink': '#2c2a22',
        '--danger-soft': '#fdebee', '--ok-soft': '#e3f4ea', '--warn-soft': '#fdf0dc',
      };
    }
    return { ...hi,
      '--bg': '#0c0f12', '--card': '#171b20', '--sheet': '#1a1f25', '--card2': '#232930', '--line': '#2a3138', '--bar': '#0c0f12',
      '--text': '#f3f5f8', '--ink': '#f3f5f8', '--text2': '#c5ccd5', '--muted': '#98a2ae',
      '--accent': '#f3f5f8', '--accent2': '#f3f5f8', '--on-accent': MX_INK, '--accent-soft': '#29303a', '--accent-line': '#414a55',
      '--nav': '#20262d', '--nav2': '#323a44', '--on-nav': '#ffffff', '--nav-dim': '#9aa4b0',
      '--danger': '#ff8593', '--ok': '#6fd6a0', '--warn': '#ffbf72', '--note': mxMix('#171b20', b.a, 0.2), '--note-ink': '#f6f0df',
      '--danger-soft': '#3a1d23', '--ok-soft': '#16302a', '--warn-soft': '#35291a',
    };
  },
  // Klassenfarbe als Fläche: im dunklen Modus etwas tiefer
  // c = Fläche, i = Schrift, s = Feld auf der Fläche, m = leisere Schrift (immer noch gut lesbar)
  flood(col) {
    const c = mxCover(col), t = Max.dark() ? mxMix(c, '#0c0f12', 0.16) : c, i = mxInk(t), s = i === '#ffffff' ? mxMix(t, '#000000', 0.2) : mxMix(t, i, 0.13); let m = i;
    for (let k = 0.26; k > 0; k -= 0.02) { const x = mxMix(i, t, k); if (mxCon(x, t) >= 4.6 && mxCon(x, s) >= 4.6) { m = x; break; } }
    return { c: t, i, s, m };
  },
  // Farbige Schrift und Symbole: so weit abdunkeln oder aufhellen, bis sie auf ihrem hellen Feld gut lesbar sind
  tone(col) {
    const d = Max.dark(), k = (d ? 'd' : 'h') + col, o = Max._tone || (Max._tone = {}); if (o[k]) return o[k];
    const bg = mxMix(d ? '#171b20' : '#ffffff', col, d ? 0.2 : 0.16); let x = col; for (let i = 0; i < 20 && mxCon(x, bg) < 4.7; i++) x = mxMix(x, d ? '#ffffff' : '#000000', 0.06);
    return (o[k] = x);
  },
  toneAll(el) {
    el.querySelectorAll('[style*="color:"]').forEach((e) => {
      const m = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(e.style.color); if (!m) return; const c = mxHex([+m[1], +m[2], +m[3]]), b = e.style.backgroundColor;
      if ((b && !/^rgba|transparent/.test(b)) || (/^rgb\(255/.test(e.style.color) && m[2] === '255') || e.closest('.hero, .rp-top, .tile2.col, .mxl, .stg-thumb, .se, canvas')) return; e.style.color = Max.tone(c);
    });
  },
  floodCss(col) { const f = Max.flood(col); return `--tc:${f.c};--ti:${f.i};--ts:${f.s};--tm:${f.m}`; },
  // Farbe der Systemleisten (Handy): folgt der obersten Fläche
  bars(top, bottom) {
    const k = top + bottom; if (Max._bars === k) return; Max._bars = k;
    Native.call('setBarColors', top, bottom, mxInk(top) !== '#ffffff');
    const meta = document.querySelector('meta[name=theme-color]'); if (meta) meta.content = top;
  },
  // Beim ersten Start: Gelb, danach frei wählbar
  init() {
    const st = S.settings, is = (v) => MX_BOARDS.some((b) => b.v === v);
    if (is(st.themeColor)) return;
    // Mit dem Max-Abo: eigene Farbe von Schulplan merken, sie gilt wieder in der normalen Ansicht
    if (!edMax()) { if (st.themeColor == null) delete st.baseColor; else st.baseColor = st.themeColor; }
    st.themeColor = !edMax() && is(st.maxColor) ? st.maxColor : 'gelb';
  },
};

if (Max.on()) {
  { const w = Store.save, r = Store.replace; Store.save = Object.assign(() => { Max.rev++; w(); }, { flush: () => { Max.rev++; w.flush(); } }); Store.replace = function (...a) { Max.rev++; return r.apply(Store, a); }; }
  // Farbwahl in den Einstellungen zeigt die Akzentfarben von Max
  THEMES.length = 0; MX_BOARDS.forEach((b) => THEMES.push({ ...b, b: b.a }));
  // Überall gilt: Farbe gehört zur Klasse
  classColor = (c) => MxHue.of(c);
  subjectColor = (id, classId) => { const c = cls(classId); if (c) return MxHue.of(c); const s = subj(id); return mxCover(s && s.color); };
}

const mxBaseTheme = applyTheme;
applyTheme = function () {
  if (!Max.on()) { mxBaseTheme(); return; }
  Max.init();
  const st = S.settings;
  const dark = st.theme === 'dark' || (st.theme === 'auto' && systemDark());
  const root = document.documentElement;
  root.dataset.theme = dark ? 'dark' : 'light';
  const v = Max.palette(Max.board(), dark);
  Object.keys(v).forEach((k) => root.style.setProperty(k, v[k]));
  root.style.background = v['--bg'];
  root.style.fontSize = (16 * (st.fontScale || 1)) + 'px';
  try { localStorage.setItem('sp-theme', dark ? 'dark' : 'light'); localStorage.setItem('sp-max-bg', v['--bg']); } catch (e) { /* egal */ }
  Max.bars(v['--bg'], v['--bg']);
  Native.call('setPageBackground', v['--bg']);
};
