/* Designstudio (ab 4.3): Arbeitsblätter, Wochen- und Arbeitspläne, Stundenpläne, Termine, Briefe, Urkunden,
   Kärtchen und Plakate gestalten und drucken – in Schulplan und Schulplan Pro (in der Demo gesperrt, nicht in Kids).
   Mit Schulplan Pro zusätzlich: Pro-Vorlagen, Generatoren, Klassensatz mit Namen, eigene Vorlagen, QR-Codes und
   beliebig viele Seiten. Designs und Bilder bleiben auf dem Gerät (in den Schulplan-Daten und in Sicherungen). */
'use strict';

const ST_MM = 96 / 25.4; // CSS-Pixel je Millimeter
const ST_FREE_PAGES = 2;
const ST_FMT = {
  a4p: { w: 210, h: 297, l: 'A4 hoch', page: 'A4 portrait' },
  a4l: { w: 297, h: 210, l: 'A4 quer', page: 'A4 landscape' },
  a5p: { w: 148, h: 210, l: 'A5 hoch', page: 'A5 portrait' },
  a5l: { w: 210, h: 148, l: 'A5 quer', page: 'A5 landscape' },
};
const ST_THEMES = [
  { id: 'indigo', l: 'Indigo', a: '#4f46e5', b: '#f59e0b', s: '#eef2ff', i: '#1e1b4b' },
  { id: 'ozean', l: 'Ozean', a: '#0369a1', b: '#14b8a6', s: '#e0f2fe', i: '#0c2a43' },
  { id: 'wald', l: 'Wald', a: '#15803d', b: '#d97706', s: '#ecfdf3', i: '#14301f' },
  { id: 'sonne', l: 'Sonne', a: '#ea580c', b: '#eab308', s: '#fff7ed', i: '#431407' },
  { id: 'koralle', l: 'Koralle', a: '#e11d48', b: '#f97316', s: '#fff1f2', i: '#4c0519' },
  { id: 'beere', l: 'Beere', a: '#9333ea', b: '#db2777', s: '#faf5ff', i: '#3b0764' },
  { id: 'mint', l: 'Mint', a: '#0d9488', b: '#65a30d', s: '#f0fdfa', i: '#123b37' },
  { id: 'himmel', l: 'Himmel', a: '#2563eb', b: '#f43f5e', s: '#eff6ff', i: '#0b1533' },
  { id: 'pastell', l: 'Pastell', a: '#6d72c3', b: '#e879a6', s: '#fdf2f8', i: '#312e5c' },
  { id: 'herbst', l: 'Herbst', a: '#b45309', b: '#b91c1c', s: '#fef3c7', i: '#3f1d0b' },
  { id: 'schiefer', l: 'Schiefer', a: '#334155', b: '#0ea5e9', s: '#f1f5f9', i: '#0f172a' },
  { id: 'sw', l: 'Schwarz-Weiß', a: '#111111', b: '#555555', s: '#f2f2f2', i: '#111111' },
];
const ST_FONTS = {
  sans: { l: 'Inter', css: "'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" },
  display: { l: 'Plakat', css: "'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif", fw: 900, ls: '-0.025em' },
  round: { l: 'Rund', css: "'Nunito', 'Varela Round', 'Arial Rounded MT Bold', 'Trebuchet MS', 'Segoe UI', system-ui, sans-serif" },
  serif: { l: 'Serif', css: "Georgia, 'Times New Roman', 'Noto Serif', serif" },
  hand: { l: 'Handschrift', css: "'Segoe Print', 'Bradley Hand', 'Chalkboard SE', 'Comic Sans MS', 'Dancing Script', cursive" },
  mono: { l: 'Schreibmaschine', css: "ui-monospace, 'Courier New', Menlo, Consolas, monospace" },
};
const ST_COLORS = ['#111827', '#374151', '#6b7280', '#9ca3af', '#d1d5db', '#ffffff', '#dc2626', '#ea580c', '#f59e0b', '#facc15', '#84cc16', '#16a34a',
  '#0d9488', '#06b6d4', '#0284c7', '#2563eb', '#4f46e5', '#7c3aed', '#c026d3', '#db2777', '#fecaca', '#fed7aa', '#fef08a', '#bbf7d0', '#a5f3fc', '#bfdbfe', '#ddd6fe', '#fbcfe8'];
const ST_TOKENS = [['@a', 'Akzent'], ['@b', 'Zweitfarbe'], ['@i', 'Schrift'], ['@m', 'Grau'], ['@l', 'Linien'], ['@as', 'Akzent hell'], ['@bs', 'Zweitfarbe hell'], ['@s', 'Hell'], ['@w', 'Weiß']];

function stStar(n, R, r) {
  let d = '';
  for (let i = 0; i < n * 2; i++) {
    const a = (Math.PI * i) / n - Math.PI / 2;
    const rr = i % 2 ? r : R;
    d += (i ? 'L' : 'M') + (50 + rr * Math.cos(a)).toFixed(1) + ' ' + (50 + rr * Math.sin(a)).toFixed(1);
  }
  return d + 'Z';
}
const ST_SHAPES = {
  rect: { l: 'Rechteck', css: true },
  round: { l: 'Abgerundet', css: true },
  ellipse: { l: 'Kreis', css: true },
  triangle: { l: 'Dreieck', d: 'M50 2L98 98H2Z' },
  rtri: { l: 'Rechtwinklig', d: 'M2 2L98 98H2Z' },
  diamond: { l: 'Raute', d: 'M50 2L98 50L50 98L2 50Z' },
  pentagon: { l: 'Fünfeck', d: 'M50 2L98 38L80 98H20L2 38Z' },
  hexagon: { l: 'Sechseck', d: 'M25 4H75L98 50L75 96H25L2 50Z' },
  octagon: { l: 'Achteck', d: 'M30 2H70L98 30V70L70 98H30L2 70V30Z' },
  star: { l: 'Stern', d: stStar(5, 49, 20) },
  star8: { l: 'Stern 8', d: stStar(8, 49, 33) },
  burst: { l: 'Siegel', d: stStar(18, 49, 42) },
  heart: { l: 'Herz', d: 'M50 94C22 72 2 54 2 31C2 15 14 4 29 4C39 4 46 9 50 17C54 9 61 4 71 4C86 4 98 15 98 31C98 54 78 72 50 94Z' },
  arrow: { l: 'Pfeil', d: 'M2 32H60V6L98 50L60 94V68H2Z' },
  arrow2: { l: 'Doppelpfeil', d: 'M2 50L30 12V32H70V12L98 50L70 88V68H30V88Z' },
  chevron: { l: 'Winkel', d: 'M2 4H66L98 50L66 96H2L34 50Z' },
  tag: { l: 'Etikett', d: 'M2 8H76L98 50L76 92H2Z' },
  banner: { l: 'Banner', d: 'M2 18H98L86 50L98 82H2L14 50Z' },
  speech: { l: 'Sprechblase', d: 'M14 3H86C93 3 98 8 98 15V61C98 68 93 73 86 73H42L20 96L24 73H14C7 73 2 68 2 61V15C2 8 7 3 14 3Z' },
  cloud: { l: 'Wolke', d: 'M25 88C12 88 2 78 2 65C2 53 11 44 22 43C23 27 36 14 52 14C65 14 76 22 80 34C91 35 98 45 98 58C98 74 86 88 70 88Z' },
  plus: { l: 'Plus', d: 'M37 2H63V37H98V63H63V98H37V63H2V37H37Z' },
  para: { l: 'Parallelogramm', d: 'M24 6H98L76 94H2Z' },
  trap: { l: 'Trapez', d: 'M22 6H78L98 94H2Z' },
  moon: { l: 'Mond', d: 'M64 3C38 8 20 29 20 52C20 77 41 97 66 97C80 97 91 91 98 81C90 85 82 87 74 87C49 87 30 68 30 44C30 27 43 11 64 3Z' },
};
// Textbereich innerhalb der Form (Prozent oben, rechts, unten, links), damit Text in Sprechblase, Stern & Co. passt
const ST_TI = {
  ellipse: [15, 15, 15, 15], triangle: [46, 24, 4, 24], rtri: [46, 46, 4, 4], diamond: [25, 25, 25, 25], pentagon: [30, 18, 4, 18],
  hexagon: [6, 16, 6, 16], octagon: [8, 8, 8, 8], star: [34, 30, 24, 30], star8: [22, 22, 22, 22], burst: [15, 15, 15, 15], heart: [12, 18, 30, 18],
  arrow: [32, 30, 32, 2], arrow2: [32, 20, 32, 20], chevron: [4, 30, 4, 30], tag: [8, 20, 8, 3], banner: [18, 14, 18, 14], speech: [3, 2, 28, 2],
  cloud: [30, 8, 12, 8], plus: [37, 2, 37, 2], para: [6, 22, 6, 22], trap: [6, 18, 6, 18], moon: [20, 10, 20, 40],
};
const ST_TOOLS = [
  { id: 'text', l: 'Text', i: 'type' }, { id: 'shapes', l: 'Formen', i: 'shapes' }, { id: 'sym', l: 'Symbole', i: 'sticker' },
  { id: 'img', l: 'Bilder', i: 'image' }, { id: 'table', l: 'Tabelle', i: 'table' }, { id: 'lines', l: 'Linien', i: 'rows-3' },
  { id: 'data', l: 'Daten', i: 'calendar-days' }, { id: 'page', l: 'Seite', i: 'layout-template' }, { id: 'layers', l: 'Ebenen', i: 'layers' },
  { id: 'pro', l: 'Pro', i: 'gem' },
];
const ST_FRAMES = [['none', 'Kein'], ['line', 'Schlicht'], ['double', 'Doppelt'], ['dash', 'Gestrichelt'], ['round', 'Abgerundet'], ['dots', 'Punkte'], ['thick', 'Breit'], ['corner', 'Ecken'], ['band', 'Kopfband'], ['stripe', 'Seitenstreifen']];
const ST_PATS = [['none', 'Ohne'], ['lines', 'Linien'], ['grid', 'Karo'], ['dots', 'Punkte']];
const ST_EMOJI = '📚 ✏️ 📐 📏 ✂️ 🖍️ 🎨 🎵 🎭 ⚽ 🏀 🚲 🍎 🍐 🍓 🥕 🌻 🌳 🍀 🌈 ☀️ ⛅ ❄️ ⭐ 🌟 ✨ 🎉 🎈 🎁 🎂 🏆 🥇 👍 👏 🙌 💪 😀 😊 😎 🤔 😮 😢 😴 ❤️ 💡 🔍 🧪 🔬 🌍 🗺️ 🚌 🏫 🧩 🎲 ⏰ 📅 📝 ✅ ❌ ❗ ❓ 👉 🐶 🐱 🐰 🦊 🐻 🐼 🐸 🐝 🦋 🐞 🐟 🦉 🎃 🎄 🐣 🌷'.split(' ');
const ST_SYN = { buch: 'book', bücher: 'library', stift: 'pencil', bleistift: 'pencil', sonne: 'sun', herz: 'heart', stern: 'star', baum: 'tree', hund: 'dog', katze: 'cat', apfel: 'apple', uhr: 'clock', glocke: 'bell', musik: 'music', ball: 'volleyball', pokal: 'trophy', schule: 'school', haus: 'house', auto: 'car', fahrrad: 'bike', blume: 'flower', fisch: 'fish', vogel: 'bird', mond: 'moon', wolke: 'cloud', regen: 'rain', schnee: 'snow', geschenk: 'gift', kuchen: 'cake', idee: 'lightbulb', lampe: 'lightbulb', gehirn: 'brain', würfel: 'dice', schere: 'scissors', rechner: 'calculator', taschenrechner: 'calculator', lineal: 'ruler', radiergummi: 'eraser', rucksack: 'backpack', globus: 'globe', karte: 'map', kompass: 'compass', pinsel: 'paintbrush', mikroskop: 'microscope', chemie: 'flask', medaille: 'medal', haken: 'check', kreuz: 'x', pfeil: 'arrow', flagge: 'flag', ziel: 'target', schlüssel: 'key', schloss: 'lock', lachen: 'laugh', daumen: 'thumbs', hand: 'hand', krone: 'crown', diamant: 'gem', rakete: 'rocket', flugzeug: 'plane', zug: 'train', schiff: 'ship', zelt: 'tent', berg: 'mountain', welle: 'waves', wasser: 'droplet', feuer: 'flame', blitz: 'zap', regenbogen: 'rainbow', blatt: 'leaf', hase: 'rabbit', schildkröte: 'turtle', käfer: 'bug', schnecke: 'snail', eichhörnchen: 'squirrel', feder: 'feather', pfote: 'paw', ei: 'egg', banane: 'banana', karotte: 'carrot', kirsche: 'cherry', traube: 'grape', milch: 'milk', kaffee: 'coffee', eis: 'ice-cream', brille: 'glasses', notiz: 'sticky', stempel: 'stamp', mikrofon: 'mic', drucker: 'printer', kalender: 'calendar', wecker: 'alarm', sanduhr: 'hourglass', mensch: 'user', person: 'user', kinder: 'users', gruppe: 'users', geist: 'ghost', weihnachten: 'tree-pine', ostern: 'egg', party: 'party', kirche: 'church', burg: 'castle', laden: 'store', sport: 'dumbbell', spiel: 'gamepad', mathe: 'sigma', sprache: 'languages', erde: 'earth', welt: 'globe', smiley: 'smile', lächeln: 'smile', traurig: 'frown', wütend: 'angry', bus: 'bus', ampel: 'traffic', essen: 'utensils', pizza: 'pizza', zeit: 'clock', ohr: 'ear', auge: 'eye' };
const ST_LIST = [['none', 'Ohne'], ['dot', '•'], ['num', '1.'], ['check', '☐'], ['dash', '–'], ['arrow', '→'], ['star', '★']];
const ST_VARS = ['Name', 'Vorname', 'Nachname', 'Klasse', 'Datum', 'Schule', 'Lehrkraft'];

// ------------------------------------------------------------------ Hilfen
const stN = (v, d = 0) => (typeof v === 'number' && isFinite(v) ? v : d);
const stR = (v) => Math.round(v * 10) / 10;
function stRGB(h) {
  let s = String(h || '').replace('#', '');
  if (s.length === 3) s = s.split('').map((c) => c + c).join('');
  const n = parseInt(s.slice(0, 6), 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function stMix(a, b, t) {
  const A = stRGB(a), B = stRGB(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
function stTheme(doc) { return ST_THEMES.find((t) => t.id === (doc && doc.th)) || ST_THEMES[0]; }
function stCol(c, th) {
  if (!c || c === 'none') return 'transparent';
  if (c[0] === '@') {
    const k = c.slice(1);
    if (k === 'a' || k === 'b' || k === 's' || k === 'i') return th[k];
    if (k === 'w') return '#ffffff';
    if (k === 'as') return stMix(th.a, '#ffffff', 0.86);
    if (k === 'bs') return stMix(th.b, '#ffffff', 0.8);
    if (k === 'l') return stMix(th.i, '#ffffff', 0.74);
    if (k === 'm') return stMix(th.i, '#ffffff', 0.42);
    return th.a;
  }
  return /^#[0-9a-f]{3,8}$/i.test(c) ? c : '#000000';
}
function stDark(c, th) { const [r, g, b] = stRGB(stCol(c, th)); return (r * 299 + g * 587 + b * 114) / 1000 < 150; }
function stVar(k, vars) {
  if (vars && vars[k] != null) return vars[k];
  if (k === 'Datum') return fmtD(today());
  if (k === 'Schule') return S.settings.school || '';
  if (k === 'Lehrkraft') return typeof teacherName === 'function' ? teacherName() : S.settings.teacher || '';
  return '';
}
function stInline(s, o) {
  let h = esc(s);
  h = h.replace(/\*\*(.+?)\*\*/g, '<b class="em">$1</b>');
  h = h.replace(/\{(Name|Vorname|Nachname|Klasse|Datum|Schule|Lehrkraft)\}/g, (m, k) => (o && o.edit ? `<span class="sp-ph">${k}</span>` : esc(stVar(k, o && o.vars))));
  return h;
}
function stTextInner(el, o) {
  const raw = String(el.tx == null ? '' : el.tx);
  const ls = el.ls || 'none';
  if (ls === 'none') return stInline(raw, o);
  let n = 0;
  return raw.split('\n').map((ln) => {
    if (!ln.trim()) return '<div class="ln">&nbsp;</div>';
    n++;
    const mk = ls === 'num' ? n + '.' : ls === 'check' ? '<i class="cb"></i>' : ls === 'dash' ? '–' : ls === 'arrow' ? '→' : ls === 'star' ? '★' : '•';
    return `<div class="ln"><span class="mk">${mk}</span><span class="lt">${stInline(ln, o)}</span></div>`;
  }).join('');
}
function stFontCss(el, defAl = 'left') {
  const f = ST_FONTS[el.ff] || ST_FONTS.sans;
  const al = ['left', 'center', 'right', 'justify'].includes(el.al) ? el.al : defAl;
  return `font-family:${f.css};font-size:${stN(el.fs, 11)}pt;font-weight:${stN(el.fw, f.fw || 400)};${el.it ? 'font-style:italic;' : ''}${el.ul ? 'text-decoration:underline;' : ''}${f.ls ? `letter-spacing:${f.ls};` : ''}line-height:${stN(el.lh, 1.3)};text-align:${al};`;
}
const stVA = (v, d) => ({ top: 'flex-start', middle: 'center', bottom: 'flex-end' }[v] || d);
const stDash = (s) => (s === 'dash' ? 'dashed' : s === 'dot' ? 'dotted' : 'solid');
function stImg(src) {
  const s = String(src || '');
  if (s.startsWith('img:')) { const v = (S.studio && S.studio.img && S.studio.img[s.slice(4)]) || ''; return /^data:image\/(png|jpeg|gif|webp);base64,/.test(v) ? v : ''; }
  return /^data:image\/(png|jpeg|gif|webp);base64,/.test(s) ? s : '';
}
function stBox(el) {
  if (el.t === 'line') return { x: Math.min(el.x1, el.x2), y: Math.min(el.y1, el.y2), w: Math.abs(el.x2 - el.x1), h: Math.abs(el.y2 - el.y1) };
  return { x: el.x, y: el.y, w: el.w, h: el.h };
}
function stMoveBy(el, dx, dy) {
  if (el.t === 'line') { el.x1 = stR(el.x1 + dx); el.x2 = stR(el.x2 + dx); el.y1 = stR(el.y1 + dy); el.y2 = stR(el.y2 + dy); } else { el.x = stR(el.x + dx); el.y = stR(el.y + dy); }
}
function stClone(o) { return JSON.parse(JSON.stringify(o)); }

// ------------------------------------------------------------------ Darstellung (Editor, Vorschau und Druck)
function stShape(el, th) {
  const sh = ST_SHAPES[el.sh] || ST_SHAPES.rect;
  const fill = stCol(el.fill, th);
  const sw = Math.max(0, stN(el.sw, 0));
  const stroke = sw > 0 && el.stroke ? stCol(el.stroke, th) : 'transparent';
  if (sh.css) {
    const rad = el.sh === 'ellipse' ? '50%' : (el.sh === 'round' ? stN(el.rad, 5) : stN(el.rad, 0)) + 'mm';
    return `<div class="se-sh" style="background:${fill};border:${sw}mm ${stDash(el.dash)} ${stroke};border-radius:${rad}"></div>`;
  }
  const px = sw * ST_MM;
  const da = el.dash === 'dash' ? ` stroke-dasharray="${(px * 3).toFixed(1)} ${(px * 2).toFixed(1)}"` : el.dash === 'dot' ? ` stroke-dasharray="0.1 ${(px * 2.2).toFixed(1)}" stroke-linecap="round"` : '';
  return `<svg class="se-svg" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${sh.d}" fill="${fill}" stroke="${stroke}" stroke-width="${px.toFixed(2)}" vector-effect="non-scaling-stroke" stroke-linejoin="round"${da}/></svg>`;
}
const ST_LPAD = 3;
function stLineSVG(el, th) {
  const bx = Math.min(el.x1, el.x2) - ST_LPAD, by = Math.min(el.y1, el.y2) - ST_LPAD;
  const w = Math.abs(el.x2 - el.x1) + 2 * ST_LPAD, h = Math.abs(el.y2 - el.y1) + 2 * ST_LPAD;
  let x1 = el.x1 - bx, y1 = el.y1 - by, x2 = el.x2 - bx, y2 = el.y2 - by;
  const c = stCol(el.c || '@i', th), sw = Math.max(0.1, stN(el.sw, 0.5));
  const len = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / len, uy = (y2 - y1) / len;
  const L = Math.max(2.4, sw * 4.2), W2 = L * 0.42;
  let heads = '';
  const head = (px, py, dx, dy) => { const bxp = px - dx * L, byp = py - dy * L; return `<path d="M${px.toFixed(2)} ${py.toFixed(2)}L${(bxp - dy * W2).toFixed(2)} ${(byp + dx * W2).toFixed(2)}L${(bxp + dy * W2).toFixed(2)} ${(byp - dx * W2).toFixed(2)}Z" fill="${c}"/>`; };
  if (el.a2) { heads += head(x2, y2, ux, uy); x2 -= ux * L * 0.8; y2 -= uy * L * 0.8; }
  if (el.a1) { heads += head(x1, y1, -ux, -uy); x1 += ux * L * 0.8; y1 += uy * L * 0.8; }
  const da = el.dash === 'dash' ? ` stroke-dasharray="${(sw * 4).toFixed(2)} ${(sw * 2.6).toFixed(2)}"` : el.dash === 'dot' ? ` stroke-dasharray="0.01 ${(sw * 2.4).toFixed(2)}"` : '';
  return { box: { x: bx, y: by, w, h }, svg: `<svg class="se-svg" viewBox="0 0 ${w.toFixed(2)} ${h.toFixed(2)}"><line x1="${x1.toFixed(2)}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}" stroke="${c}" stroke-width="${sw}" stroke-linecap="round"${da}/>${heads}</svg>` };
}
function stRuledSVG(kind, w, h, gap, c, sw, soft) {
  let s = '';
  const g = Math.max(1.5, gap || 8);
  if (kind === 'lines') {
    for (let y = g; y <= h + 0.01; y += g) s += `<line x1="0" x2="${w}" y1="${y.toFixed(2)}" y2="${y.toFixed(2)}"/>`;
  } else if (kind === 'school') {
    for (let y0 = g * 0.5; y0 + 3 * g <= h + 0.01; y0 += 4 * g) {
      s += `<rect x="0" y="${(y0 + g).toFixed(2)}" width="${w}" height="${g.toFixed(2)}" fill="${soft}" stroke="none"/>`;
      for (let k = 0; k < 4; k++) s += `<line x1="0" x2="${w}" y1="${(y0 + k * g).toFixed(2)}" y2="${(y0 + k * g).toFixed(2)}"${k === 0 || k === 3 ? ` stroke-opacity=".55"` : ''}/>`;
    }
  } else if (kind === 'grid') {
    for (let x = 0; x <= w + 0.01; x += g) s += `<line x1="${x.toFixed(2)}" x2="${x.toFixed(2)}" y1="0" y2="${h}"/>`;
    for (let y = 0; y <= h + 0.01; y += g) s += `<line x1="0" x2="${w}" y1="${y.toFixed(2)}" y2="${y.toFixed(2)}"/>`;
  } else if (kind === 'dots') {
    let step = g;
    while ((w / step) * (h / step) > 5000) step *= 2;
    const r = Math.max(0.25, sw * 1.2);
    for (let y = step / 2; y <= h; y += step) for (let x = step / 2; x <= w; x += step) s += `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${r}" fill="${c}" stroke="none"/>`;
  }
  return `<svg class="se-svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" stroke="${c}" stroke-width="${sw}">${s}</svg>`;
}
function stQR(el, th) {
  if (typeof qrcode !== 'function') return '';
  try {
    const qr = qrcode(0, 'M');
    qr.addData(String(el.data || 'https://').slice(0, 900), 'Byte');
    qr.make();
    return qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true }).replace('<svg ', '<svg class="se-svg" ').replace('xMinYMin', 'xMidYMid').replace('fill="black"', `fill="${stCol(el.c || '#000000', th)}"`);
  } catch (e) { return ''; }
}
function stTable(el, th, o) {
  const cells = Array.isArray(el.cells) && el.cells.length ? el.cells : [['']];
  const rows = cells.length, cols = Math.max(1, ...cells.map((r) => r.length));
  const cw = Array.isArray(el.cw) && el.cw.length === cols ? el.cw : Array(cols).fill(1);
  const rh = Array.isArray(el.rh) && el.rh.length === rows ? el.rh : null;
  const ca = Array.isArray(el.ca) ? el.ca : [];
  const bc = stCol(el.bc || '@l', th), bw = stN(el.bw, 0.3);
  const hc = stCol(el.hc || '@a', th), htc = el.htc ? stCol(el.htc, th) : stDark(el.hc || '@a', th) ? '#ffffff' : stCol('@i', th);
  const zb = stCol(el.zc || '@s', th);
  const va = stVA(el.va, 'center');
  let h = '';
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const head = (el.hdr && r === 0) || (el.hcol && c === 0 && !(el.hdr && r === 0));
      const hl = el.hl && el.hl[r + '_' + c];
      const bg = hl ? stCol(hl, th) : el.hdr && r === 0 ? hc : el.hcol && c === 0 ? stMix(hc, '#ffffff', 0.82) : el.zebra && (r - (el.hdr ? 1 : 0)) % 2 === 1 ? zb : '';
      const col = el.hdr && r === 0 && !hl ? htc : '';
      const al = ['left', 'center', 'right'].includes(ca[c]) ? ca[c] : '';
      h += `<div class="tc${head ? ' th' : ''}" data-r="${r}" data-c="${c}" style="border-right:${bw}mm solid ${bc};border-bottom:${bw}mm solid ${bc};justify-content:${va};${al ? `text-align:${al};` : ''}${bg ? `background:${bg};` : ''}${col ? `color:${col};` : ''}"><span>${stInline(cells[r][c] == null ? '' : String(cells[r][c]), o)}</span></div>`;
    }
  }
  return `<div class="se-tb" style="${stFontCss(el, 'left')}color:${stCol(el.c || '@i', th)};grid-template-columns:${cw.map((v) => stN(v, 1) + 'fr').join(' ')};grid-template-rows:${rh ? rh.map((v) => Math.max(0.05, stN(v, 1)) + 'fr').join(' ') : `repeat(${rows},1fr)`};border-top:${bw}mm solid ${bc};border-left:${bw}mm solid ${bc};${stN(el.rad) ? `border-radius:${el.rad}mm;` : ''}">${h}</div>`;
}
function stElHTML(el, th, o = {}) {
  let box = { x: stN(el.x), y: stN(el.y), w: Math.max(0.5, stN(el.w, 10)), h: Math.max(0.5, stN(el.h, 10)) };
  let inner = '';
  const textLayer = (defAl, defVa) => {
    if ((el.tx == null || el.tx === '') && !o.edit) return '';
    const ti = ST_TI[el.sh];
    return `<div class="se-tx" style="${ti ? `inset:${ti[0]}% ${ti[1]}% ${ti[2]}% ${ti[3]}%;` : ''}${stFontCss(el, defAl)}color:${stCol(el.c || '@i', th)};justify-content:${stVA(el.va, defVa)};padding:${stN(el.pad, el.t === 'shape' ? 2 : 0)}mm"><div class="se-in${el.ls && el.ls !== 'none' ? ' ls' : ''}">${stTextInner(el, o)}</div></div>`;
  };
  switch (el.t) {
    case 'text': {
      const bw = stN(el.bw);
      inner = `<div class="se-tx" style="${stFontCss(el)}color:${stCol(el.c || '@i', th)};justify-content:${stVA(el.va, 'flex-start')};padding:${stN(el.pad)}mm;${el.bg ? `background:${stCol(el.bg, th)};` : ''}${bw > 0 ? `border:${bw}mm ${stDash(el.bs)} ${stCol(el.bc || '@i', th)};` : ''}${stN(el.rad) ? `border-radius:${el.rad}mm;` : ''}"><div class="se-in${el.ls && el.ls !== 'none' ? ' ls' : ''}">${stTextInner(el, o)}</div></div>`;
      break;
    }
    case 'shape': inner = stShape(el, th) + textLayer('center', 'center'); break;
    case 'line': { const L = stLineSVG(el, th); box = L.box; inner = L.svg; break; }
    case 'icon': {
      const p = (typeof STUDIO_SYM !== 'undefined' && STUDIO_SYM[el.ic]) || ICONS[el.ic] || ICONS.star || ICONS.circle;
      inner = `<svg class="se-svg" viewBox="0 0 24 24" fill="${el.fill ? stCol(el.fill, th) : 'none'}" stroke="${stCol(el.c || '@a', th)}" stroke-width="${stN(el.sw, 2)}" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
      break;
    }
    case 'image': {
      const src = stImg(el.src);
      const bw = stN(el.bw);
      inner = src ? `<img class="se-img" src="${src}" alt="" draggable="false" style="object-fit:${el.fit === 'contain' ? 'contain' : 'cover'};${stN(el.rad) ? `border-radius:${el.rad}mm;` : ''}${bw > 0 ? `border:${bw}mm solid ${stCol(el.bc || '@i', th)};` : ''}">` : `<div class="se-noimg">${icon('image')}</div>`;
      break;
    }
    case 'table': inner = stTable(el, th, o); break;
    case 'ruled': {
      const bw = stN(el.bw);
      inner = `<div class="se-ru" style="${el.bg ? `background:${stCol(el.bg, th)};` : ''}${bw > 0 ? `border:${bw}mm ${stDash(el.bs)} ${stCol(el.bc || '@l', th)};` : ''}${stN(el.rad) ? `border-radius:${el.rad}mm;` : ''}">${stRuledSVG(el.kind || 'lines', box.w, box.h, stN(el.gap, 8), stCol(el.c || '@l', th), stN(el.sw, 0.3), stMix(stCol(el.c || '@l', th), '#ffffff', 0.7))}</div>`;
      break;
    }
    case 'qr': inner = stQR(el, th); break;
    default: inner = '';
  }
  const st = `left:${box.x}mm;top:${box.y}mm;width:${box.w}mm;height:${box.h}mm;${stN(el.r) ? `transform:rotate(${el.r}deg);` : ''}${el.o != null && el.o < 1 ? `opacity:${Math.max(0.05, el.o)};` : ''}`;
  return `<div class="se se-${esc(el.t)}${el.lock ? ' locked' : ''}"${o.edit ? ` data-id="${esc(el.id)}"` : ''} style="${st}">${inner}</div>`;
}
function stFrame(pg, f, th) {
  const k = pg.fr || 'none';
  if (k === 'none') return '';
  const c = stCol(pg.fc || '@a', th), m = stN(pg.fm, 8);
  if (k === 'band') return `<div class="sp-fr" style="left:0;right:0;top:0;height:${stN(pg.fbh, 14)}mm;background:${c}"></div><div class="sp-fr" style="left:0;right:0;bottom:0;height:5mm;background:${c}"></div>`;
  if (k === 'stripe') return `<div class="sp-fr" style="left:0;top:0;bottom:0;width:9mm;background:${c}"></div>`;
  if (k === 'corner') {
    const L = 16, w = 1.2;
    return ['top:%m;left:%m;border-top:%w solid;border-left:%w solid', 'top:%m;right:%m;border-top:%w solid;border-right:%w solid', 'bottom:%m;left:%m;border-bottom:%w solid;border-left:%w solid', 'bottom:%m;right:%m;border-bottom:%w solid;border-right:%w solid']
      .map((s) => `<div class="sp-fr" style="${s.replace(/%m/g, m + 'mm').replace(/%w/g, w + 'mm')};border-color:${c};width:${L}mm;height:${L}mm"></div>`).join('');
  }
  const b = { line: `0.6mm solid ${c}`, double: `2mm double ${c}`, dash: `0.7mm dashed ${c}`, round: `0.8mm solid ${c}`, dots: `1.6mm dotted ${c}`, thick: `3mm solid ${c}` }[k] || `0.6mm solid ${c}`;
  return `<div class="sp-fr" style="inset:${m}mm;border:${b};${k === 'round' ? 'border-radius:7mm;' : ''}"></div>`;
}
// Kleines Schulplan-Wasserzeichen unten rechts (mit Schulplan Pro abschaltbar)
const ST_WM_LOGO = '<svg viewBox="14 14 80 80" aria-hidden="true"><rect x="14" y="14" width="80" height="80" rx="22" fill="#4f46e5"/><path fill="#fff" d="M38 30h32a6 6 0 0 1 6 6v40a6 6 0 0 1-6 6H38a6 6 0 0 1-6-6V36a6 6 0 0 1 6-6z"/><path fill="#c7d2fe" d="M45 25h18a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3H45a3 3 0 0 1-3-3v-5a3 3 0 0 1 3-3z"/><path fill="none" stroke="#4f46e5" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" d="M41 49l5 5 9-9M41 66l5 5 9-9"/><path fill="#a5b4fc" d="M59 47h9a2.5 2.5 0 0 1 0 5h-9a2.5 2.5 0 0 1 0-5zM59 64h9a2.5 2.5 0 0 1 0 5h-9a2.5 2.5 0 0 1 0-5z"/></svg>';
function stWmOn() { return !(Studio.pro() && Studio.st().noWm); }
function stPageHTML(doc, pg, o = {}) {
  const f = ST_FMT[doc.fmt] || ST_FMT.a4p, th = stTheme(doc);
  let h = `<div class="sp-page" style="width:${f.w}mm;height:${o.print ? f.h - 0.4 : f.h}mm;background:${stCol(pg.bg || '@w', th)}">`;
  if (pg.pat && pg.pat !== 'none') h += `<div class="sp-pat">${stRuledSVG(pg.pat, f.w, f.h, stN(pg.pg, pg.pat === 'lines' ? 9 : 5), stCol(pg.pc || '@l', th), 0.2, stMix(stCol(pg.pc || '@l', th), '#ffffff', 0.7))}</div>`;
  h += stFrame(pg, f, th);
  h += (pg.els || []).filter((el) => !el.hide).map((el) => stElHTML(el, th, o)).join('');
  if (o.wm !== false && stWmOn()) h += `<div class="sp-wm"${o.edit ? ' title="Schulplan-Wasserzeichen – mit Schulplan Pro abschaltbar"' : ''}>${ST_WM_LOGO}<span>Schulplan</span></div>`;
  return h + '</div>';
}

// ------------------------------------------------------------------ Designstudio
const Studio = {
  ui: { tab: 'tpl', cat: 'all', q: '', symCat: 'schule', symQ: '' },
  root: null, doc: null, pi: 0, sel: null, editing: null, tool: null, propsOpen: false,
  z: 0.5, fitMode: true, snapOn: true, past: [], fut: [], snap: '', drag: null, clip: null,
  st() {
    if (!S.studio || typeof S.studio !== 'object') S.studio = {};
    const s = S.studio;
    if (!Array.isArray(s.docs)) s.docs = [];
    if (!Array.isArray(s.mine)) s.mine = [];
    if (!s.img || typeof s.img !== 'object') s.img = {};
    return s;
  },
  avail() {
    if (typeof EDITION !== 'undefined' && EDITION === 'kids') return false;
    return !(typeof Edition !== 'undefined' && Edition.demo());
  },
  pro() { return typeof Pro !== 'undefined' && Pro.avail() && Pro.active(); },
  isOpen() { return !!Studio.root; },
  wide() { return innerWidth >= 900; },
  // Pro-Funktion im Designstudio: Hinweis mit Test/Kauf
  needPro(what) {
    if (Studio.pro()) return true;
    const none = typeof Pro !== 'undefined' && Pro.status() === 'none';
    UI.open({
      title: 'Schulplan Pro',
      body: `<div class="st-up"><div class="st-up-ic">${icon('gem')}</div><h3>${esc(what)}</h3><p class="text2">Das gehört zu Schulplan Pro – zusammen mit Pro-Vorlagen, Generatoren für Rechenblätter und Rätsel, dem Klassensatz mit Namen, eigenen Vorlagen, QR-Codes und beliebig vielen Seiten.</p>
        <div class="btn-row center">${none ? `<button class="btn btn-primary" data-x="trial">${icon('gift')}${typeof PRO_SHOP !== 'undefined' ? PRO_SHOP.trialDays : 7} Tage gratis testen</button>` : ''}<button class="btn" data-x="more">Mehr erfahren</button></div></div>`,
      onMount: (sh, m) => {
        sh.addEventListener('click', (e) => {
          const b = e.target.closest('[data-x]');
          if (!b) return;
          m.close();
          if (b.dataset.x === 'trial') { Pro.startTrial(); if (Studio.isOpen()) Studio.renderAll(); } else { Studio.close(); App.navigate('/pro'); }
        });
      },
    });
    return false;
  },

  // ---------------------------------------------------------------- Designs verwalten
  newDoc(src = {}) {
    const st = Studio.st();
    const d = { id: uid(), name: src.name || 'Neues Design', fmt: ST_FMT[src.fmt] ? src.fmt : 'a4p', th: src.th || 'indigo', pages: (src.pages && src.pages.length ? src.pages : [{ bg: '@w', els: [] }]).map((p) => ({ ...stClone(p), els: (p.els || []).map((e) => ({ ...stClone(e), id: uid() })) })), tpl: src.tpl || '', created: Date.now(), updated: Date.now() };
    st.docs.unshift(d);
    save();
    return d;
  },
  get(id) { return Studio.st().docs.find((d) => d.id === id) || null; },
  fromTpl(id) {
    const t = Studio.tpls().find((x) => x.id === id);
    if (!t) return;
    if (t.pro && !Studio.needPro(`Die Vorlage „${t.l}“`)) return;
    let r;
    try { r = t.mine ? stClone(t) : t.build(); } catch (e) { console.error(e); UI.toast('Vorlage konnte nicht erstellt werden', { type: 'err' }); return; }
    const d = Studio.newDoc({ name: r.name || t.l, fmt: r.fmt || t.fmt, th: r.th || t.th, pages: r.pages, tpl: t.id });
    Studio.edit(d.id);
  },
  tpls() {
    const mine = Studio.st().mine.map((m) => ({ ...m, cat: 'mine', mine: true }));
    return [...(typeof ST_TPL !== 'undefined' ? ST_TPL : []), ...mine];
  },
  async rename(d) {
    const v = await UI.prompt('Name des Designs', { value: d.name, ok: 'Speichern' });
    if (v === null || !v.trim()) return false;
    d.name = v.trim().slice(0, 80); d.updated = Date.now(); save();
    return true;
  },
  dup(d) {
    const c = Studio.newDoc({ ...stClone(d), name: d.name + ' (Kopie)' });
    UI.toast('Kopie erstellt ✓');
    return c;
  },
  async remove(d) {
    if (!(await UI.confirm(`„${esc(d.name)}“ löschen?`, { danger: true, ok: 'Löschen' }))) return false;
    const st = Studio.st();
    st.docs = st.docs.filter((x) => x.id !== d.id);
    Studio.gcImages(); save();
    UI.toast('Design gelöscht');
    return true;
  },
  // nicht mehr benutzte Bilder entfernen
  gcImages() {
    const st = Studio.st();
    const used = new Set();
    const scan = (pages) => (pages || []).forEach((p) => (p.els || []).forEach((e) => { if (e.t === 'image' && String(e.src || '').startsWith('img:')) used.add(e.src.slice(4)); }));
    st.docs.forEach((d) => scan(d.pages)); st.mine.forEach((m) => scan(m.pages));
    if (Studio.doc) { scan(Studio.doc.pages); try { Studio.past.concat(Studio.fut).forEach((j) => scan(JSON.parse(j).pages)); } catch (e) { /* egal */ } }
    Object.keys(st.img).forEach((k) => { if (!used.has(k)) delete st.img[k]; });
  },
  exportObj(d) {
    const img = {};
    d.pages.forEach((p) => p.els.forEach((e) => { if (e.t === 'image' && String(e.src || '').startsWith('img:')) { const v = Studio.st().img[e.src.slice(4)]; if (v) img[e.src.slice(4)] = v; } }));
    return { schulplan: 'design', v: 1, app: '4.3', doc: { name: d.name, fmt: d.fmt, th: d.th, pages: d.pages }, img };
  },
  share(d) {
    const name = (d.name || 'Design').replace(/[^\wäöüÄÖÜß -]+/g, '').trim().replace(/\s+/g, '-') || 'Design';
    Files.shareFile(name + '.schulplan-design.json', 'application/json', JSON.stringify(Studio.exportObj(d)), `Design „${d.name}“ aus dem Schulplan-Designstudio`);
  },
  importObj(obj) {
    if (!Studio.avail()) return;
    if (!obj || obj.schulplan !== 'design' || !obj.doc || !Array.isArray(obj.doc.pages)) { UI.toast('Das ist keine Design-Datei', { type: 'err' }); return; }
    const st = Studio.st();
    const map = {};
    Object.entries(obj.img || {}).forEach(([k, v]) => { if (/^data:image\/(png|jpeg|gif|webp);base64,/.test(String(v))) { const n = uid(); st.img[n] = v; map[k] = n; } });
    const pages = obj.doc.pages.slice(0, 40).map((p) => ({ bg: p.bg, pat: p.pat, pc: p.pc, pg: p.pg, fr: p.fr, fc: p.fc, fm: p.fm, fbh: p.fbh, els: (Array.isArray(p.els) ? p.els : []).slice(0, 400).map((e) => {
      const c = stClone(e);
      if (c.t === 'image') c.src = String(c.src || '').startsWith('img:') && map[c.src.slice(4)] ? 'img:' + map[c.src.slice(4)] : '';
      return c;
    }) }));
    const d = Studio.newDoc({ name: String(obj.doc.name || 'Design').slice(0, 80), fmt: obj.doc.fmt, th: obj.doc.th, pages });
    UI.toast('Design übernommen ✓');
    if (App.path !== '/studio') App.navigate('/studio');
    Studio.edit(d.id);
  },
  async pickImport() {
    const f = await Files.pick('.json,application/json');
    if (!f) return;
    let obj = null;
    try { obj = JSON.parse(await Files.readText(f)); } catch (e) { obj = null; }
    Studio.importObj(obj);
  },

  // ---------------------------------------------------------------- Editor öffnen und schließen
  edit(id) {
    const d = Studio.get(id);
    if (!d) return;
    if (Studio.root) Studio.close(true);
    if (!d.pages || !d.pages.length) d.pages = [{ bg: '@w', els: [] }];
    Studio.doc = d; Studio.pi = 0; Studio.sel = null; Studio.editing = null; Studio.drag = null;
    Studio.past = []; Studio.fut = []; Studio.snap = Studio.json();
    Studio.tool = Studio.wide() ? 'text' : null; Studio.propsOpen = false; Studio.fitMode = true;
    const r = document.createElement('div');
    r.id = 'studio'; r.className = 'st-root';
    r.innerHTML = Studio.shellHTML();
    document.body.appendChild(r);
    document.body.classList.add('st-open');
    Studio.root = r;
    Studio.bind();
    Studio.renderAll();
    requestAnimationFrame(() => Studio.zoomFit());
  },
  close(silent) {
    if (!Studio.root) return;
    Studio.stopEdit();
    Studio.commit();
    Studio.unbind();
    Studio.root.remove();
    Studio.root = null;
    document.body.classList.remove('st-open');
    Studio.gcImages(); save();
    Studio.doc = null; Studio.sel = null;
    if (!silent && App.path === '/studio') App.refresh();
  },
  back() {
    if (!Studio.root) return false;
    if (Studio.editing) { Studio.stopEdit(); return true; }
    if (!Studio.wide() && Studio.propsOpen) { Studio.propsOpen = false; Studio.renderSide(); return true; }
    if (!Studio.wide() && Studio.tool) { Studio.tool = null; Studio.renderSide(); return true; }
    if (Studio.sel) { Studio.select(null); return true; }
    Studio.close();
    return true;
  },
  json() { return JSON.stringify({ ...Studio.doc, updated: 0 }); },
  commit() {
    if (!Studio.doc) return;
    const j = Studio.json();
    if (j === Studio.snap) return;
    Studio.past.push(Studio.snap);
    if (Studio.past.length > 80) Studio.past.shift();
    Studio.fut = [];
    Studio.snap = j;
    Studio.doc.updated = Date.now();
    save();
    Studio.renderTop();
  },
  loadSnap() {
    const d = JSON.parse(Studio.snap);
    d.updated = Date.now();
    const st = Studio.st();
    const i = st.docs.findIndex((x) => x.id === d.id);
    if (i >= 0) st.docs[i] = d;
    Studio.doc = d;
    if (Studio.pi >= d.pages.length) Studio.pi = d.pages.length - 1;
    if (Studio.sel && !Studio.selEl()) Studio.sel = null;
    save();
    Studio.renderAll();
  },
  undo() { Studio.stopEdit(); Studio.commit(); if (!Studio.past.length) return; Studio.fut.push(Studio.snap); Studio.snap = Studio.past.pop(); Studio.loadSnap(); },
  redo() { Studio.stopEdit(); if (!Studio.fut.length) return; Studio.past.push(Studio.snap); Studio.snap = Studio.fut.pop(); Studio.loadSnap(); },

  // ---------------------------------------------------------------- Auswahl
  page() { return Studio.doc.pages[Studio.pi] || Studio.doc.pages[0]; },
  fmt() { return ST_FMT[Studio.doc.fmt] || ST_FMT.a4p; },
  th() { return stTheme(Studio.doc); },
  selEl() { if (!Studio.sel || !Studio.doc) return null; const pg = Studio.doc.pages[Studio.sel.pi]; return (pg && pg.els.find((e) => e.id === Studio.sel.id)) || null; },
  select(pi, id) {
    if (Studio.editing) Studio.stopEdit();
    Studio.sel = id ? { pi, id } : null;
    if (id) Studio.pi = pi;
    if (!id) Studio.propsOpen = false;
    Studio.root.querySelectorAll('.st-pw').forEach((w) => w.classList.toggle('cur', +w.dataset.pi === Studio.pi));
    Studio.renderSel();
    Studio.renderSide();
  },
  elNode(id) { return Studio.root && Studio.root.querySelector(`.st-pg .se[data-id="${CSS.escape(id)}"]`); },

  // ---------------------------------------------------------------- Oberfläche
  shellHTML() {
    return `<div class="st-top">
      <button class="st-ib" data-sa="close" aria-label="Fertig" title="Fertig">${icon('arrow-left')}</button>
      <button class="st-title" data-sa="rename" title="Umbenennen"><b></b><small></small></button>
      <div class="st-top-r">
        <button class="st-ib" data-sa="undo" aria-label="Rückgängig" title="Rückgängig (Strg+Z)">${icon('undo-2')}</button>
        <button class="st-ib" data-sa="redo" aria-label="Wiederholen" title="Wiederholen (Strg+Y)">${icon('redo-2')}</button>
        <button class="btn btn-primary btn-sm st-print" data-sa="print">${icon('printer')}<span>Drucken</span></button>
        <button class="st-ib" data-sa="menu" aria-label="Mehr" title="Mehr">${icon('ellipsis-vertical')}</button>
      </div></div>
      <div class="st-main">
        <nav class="st-rail">${ST_TOOLS.map((t) => `<button data-sa="tool" data-v="${t.id}"${t.id === 'pro' ? ' class="st-rail-pro"' : t.id === 'ki' ? ' class="st-rail-ki"' : ''}><span>${icon(t.i)}</span><small>${t.l}</small></button>`).join('')}</nav>
        <section class="st-panel" id="st-panel" hidden></section>
        <div class="st-stage" id="st-stage"><div class="st-pages" id="st-pages"></div></div>
        <div class="st-zoom"><button data-sa="zout" aria-label="Verkleinern">${icon('zoom-out')}</button><button data-sa="zfit" id="st-zv" title="Einpassen">100 %</button><button data-sa="zin" aria-label="Vergrößern">${icon('zoom-in')}</button></div>
        <section class="st-props" id="st-props" hidden></section>
      </div>
      <div class="st-ctx" id="st-ctx" hidden></div>`;
  },
  renderAll() {
    if (!Studio.root) return;
    Studio.renderTop();
    Studio.renderPages();
    Studio.renderSide();
  },
  renderTop() {
    if (!Studio.root) return;
    const d = Studio.doc;
    const t = Studio.root.querySelector('.st-title');
    t.querySelector('b').textContent = d.name;
    t.querySelector('small').textContent = `${Studio.fmt().l} · ${plural(d.pages.length, 'Seite', 'Seiten')}${Studio.pro() ? ' · Pro' : ''}`;
    Studio.root.querySelector('[data-sa="undo"]').disabled = !Studio.past.length && Studio.json() === Studio.snap;
    Studio.root.querySelector('[data-sa="redo"]').disabled = !Studio.fut.length;
  },
  renderPages() {
    const d = Studio.doc, f = Studio.fmt(), z = Studio.z;
    const free = !Studio.pro() && d.pages.length >= ST_FREE_PAGES;
    Studio.root.querySelector('#st-pages').innerHTML = d.pages.map((pg, i) => `<div class="st-pw${i === Studio.pi ? ' cur' : ''}" data-pi="${i}" style="width:${(f.w * ST_MM * z).toFixed(1)}px;height:${(f.h * ST_MM * z).toFixed(1)}px">
        ${d.pages.length > 1 ? `<div class="st-pl">Seite ${i + 1}</div>` : ''}
        <div class="st-pg" data-pi="${i}" style="transform:scale(${z});--iz:${(1 / z).toFixed(4)}">${stPageHTML(d, pg, { edit: true })}<div class="st-ov" data-pi="${i}"></div></div></div>`).join('')
      + `<button class="st-addpg" data-sa="page-add">${icon(free ? 'gem' : 'file-plus')}Seite hinzufügen</button>`;
    Studio.renderSel();
    Studio.renderZoomLabel();
  },
  renderPage(pi) {
    const pgEl = Studio.root.querySelector(`.st-pg[data-pi="${pi}"]`);
    if (!pgEl) { Studio.renderPages(); return; }
    pgEl.innerHTML = stPageHTML(Studio.doc, Studio.doc.pages[pi], { edit: true }) + `<div class="st-ov" data-pi="${pi}"></div>`;
    Studio.renderSel();
  },
  updEl(el) {
    const n = Studio.elNode(el.id);
    if (!n) return;
    const tmp = document.createElement('div');
    tmp.innerHTML = stElHTML(el, Studio.th(), { edit: true });
    n.replaceWith(tmp.firstElementChild);
  },
  renderSel() {
    if (!Studio.root) return;
    Studio.root.querySelectorAll('.st-ov').forEach((o) => { o.innerHTML = ''; });
    Studio.root.querySelectorAll('.se.sel').forEach((n) => n.classList.remove('sel'));
    const el = Studio.selEl();
    const ctx = Studio.root.querySelector('#st-ctx');
    if (!el) { ctx.hidden = true; return; }
    const ov = Studio.root.querySelector(`.st-ov[data-pi="${Studio.sel.pi}"]`);
    const n = Studio.elNode(el.id);
    if (n) n.classList.add('sel');
    if (ov) {
      if (el.t === 'line') {
        ov.innerHTML = el.lock ? '' : `<i class="hd hp" data-h="p1" style="left:${el.x1}mm;top:${el.y1}mm"></i><i class="hd hp" data-h="p2" style="left:${el.x2}mm;top:${el.y2}mm"></i>`;
      } else {
        const small = el.w * ST_MM * Studio.z < 44 || el.h * ST_MM * Studio.z < 44;
        const hs = el.lock || Studio.editing ? '' : ['nw', 'ne', 'se', 'sw', ...(small ? [] : ['n', 'e', 's', 'w'])].map((h) => `<i class="hd hd-${h}" data-h="${h}"></i>`).join('') + `<i class="hd hd-rot" data-h="rot">${icon('rotate-cw')}</i>`;
        ov.innerHTML = `<div class="st-sel${el.lock ? ' lk' : ''}${Studio.editing ? ' ed' : ''}" style="left:${el.x}mm;top:${el.y}mm;width:${el.w}mm;height:${el.h}mm;${stN(el.r) ? `transform:rotate(${el.r}deg)` : ''}">${hs}${el.lock ? `<i class="st-lk">${icon('lock')}</i>` : ''}</div>`;
      }
    }
    Studio.renderCtx();
  },
  renderCtx() {
    const ctx = Studio.root.querySelector('#st-ctx');
    const el = Studio.selEl();
    if (!el || Studio.wide()) { ctx.hidden = true; return; }
    const txt = ['text', 'shape', 'table'].includes(el.t);
    ctx.hidden = false;
    ctx.innerHTML = Studio.editing
      ? `<div class="st-ctx-in"><span class="st-ctx-l">${icon('pencil')}Text bearbeiten</span><button class="btn btn-primary btn-sm" data-sa="edit-done">${icon('check')}Fertig</button></div>`
      : `<div class="st-ctx-in">
        ${txt && !el.lock ? `<button data-sa="edit">${icon('pencil')}<small>Text</small></button>` : ''}
        <button data-sa="props" class="${Studio.propsOpen ? 'on' : ''}">${icon('palette')}<small>Stil</small></button>
        <button data-sa="dup">${icon('copy')}<small>Kopie</small></button>
        <button data-sa="z" data-v="up">${icon('bring-to-front')}<small>Vorne</small></button>
        <button data-sa="lock">${icon(el.lock ? 'lock-open' : 'lock')}<small>${el.lock ? 'Lösen' : 'Sperren'}</small></button>
        <button data-sa="del" class="dn">${icon('trash-2')}<small>Löschen</small></button>
        <button data-sa="desel">${icon('check')}<small>Fertig</small></button></div>`;
  },
  renderSide() {
    if (!Studio.root) return;
    const wide = Studio.wide();
    const panel = Studio.root.querySelector('#st-panel');
    const props = Studio.root.querySelector('#st-props');
    Studio.root.querySelectorAll('.st-rail button').forEach((b) => b.classList.toggle('on', b.dataset.v === Studio.tool));
    const el = Studio.selEl();
    const showProps = !!el && (wide || Studio.propsOpen);
    const showPanel = !!Studio.tool && (wide || !showProps);
    panel.hidden = !showPanel;
    if (showPanel) { const sc = panel.scrollTop; panel.innerHTML = Studio.panelHTML(Studio.tool); panel.scrollTop = sc; }
    props.hidden = !showProps;
    if (showProps) { const sc = props.scrollTop; props.innerHTML = Studio.propsHTML(el); props.scrollTop = sc; }
    Studio.root.classList.toggle('st-sheet', !wide && (showPanel || showProps));
    Studio.renderCtx();
  },

  // ---------------------------------------------------------------- Zoom
  renderZoomLabel() { const z = Studio.root && Studio.root.querySelector('#st-zv'); if (z) z.textContent = Math.round(Studio.z * 100) + ' %'; },
  zoomFit() {
    if (!Studio.root) return;
    const stg = Studio.root.querySelector('#st-stage');
    const f = Studio.fmt();
    const w = stg.clientWidth - (Studio.wide() ? 64 : 24);
    Studio.z = Math.max(0.15, Math.min(1.4, w / (f.w * ST_MM)));
    Studio.fitMode = true;
    Studio.applyZoom();
  },
  setZoom(z, cx, cy) {
    const stg = Studio.root.querySelector('#st-stage');
    const old = Studio.z;
    z = Math.max(0.15, Math.min(4, z));
    if (Math.abs(z - old) < 0.001) return;
    const r = stg.getBoundingClientRect();
    const px = cx == null ? r.width / 2 : cx - r.left, py = cy == null ? r.height / 2 : cy - r.top;
    const sx = stg.scrollLeft + px, sy = stg.scrollTop + py;
    Studio.z = z; Studio.fitMode = false;
    Studio.applyZoom();
    stg.scrollLeft = (sx * z) / old - px;
    stg.scrollTop = (sy * z) / old - py;
  },
  applyZoom() {
    const f = Studio.fmt(), z = Studio.z;
    Studio.root.querySelectorAll('.st-pw').forEach((w) => { w.style.width = (f.w * ST_MM * z).toFixed(1) + 'px'; w.style.height = (f.h * ST_MM * z).toFixed(1) + 'px'; });
    Studio.root.querySelectorAll('.st-pg').forEach((p) => { p.style.transform = `scale(${z})`; p.style.setProperty('--iz', (1 / z).toFixed(4)); });
    Studio.renderZoomLabel();
    Studio.renderSel();
  },

  // ---------------------------------------------------------------- Ereignisse
  bind() {
    const r = Studio.root;
    const stg = r.querySelector('#st-stage');
    Studio.h = {
      click: (e) => Studio.onClick(e),
      down: (e) => Studio.onDown(e),
      move: (e) => Studio.onMove(e),
      up: (e) => Studio.onUp(e),
      dbl: (e) => { const se = e.target.closest('.se[data-id]'); if (se && !Studio.editing) { const el = Studio.selEl(); if (el && el.id === se.dataset.id) Studio.startEdit(el, e); } },
      key: (e) => Studio.onKey(e),
      input: (e) => Studio.onInput(e, false),
      change: (e) => Studio.onInput(e, true),
      wheel: (e) => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); Studio.setZoom(Studio.z * (e.deltaY < 0 ? 1.1 : 1 / 1.1), e.clientX, e.clientY); } },
      ts: (e) => Studio.onTouch(e),
      resize: () => { if (Studio.fitMode) Studio.zoomFit(); Studio.renderSide(); },
      paste: (e) => Studio.onPaste(e),
    };
    r.addEventListener('click', Studio.h.click);
    stg.addEventListener('pointerdown', Studio.h.down);
    window.addEventListener('pointermove', Studio.h.move);
    window.addEventListener('pointerup', Studio.h.up);
    window.addEventListener('pointercancel', Studio.h.up);
    stg.addEventListener('dblclick', Studio.h.dbl);
    window.addEventListener('keydown', Studio.h.key, true);
    r.addEventListener('input', Studio.h.input);
    r.addEventListener('change', Studio.h.change);
    stg.addEventListener('wheel', Studio.h.wheel, { passive: false });
    stg.addEventListener('touchstart', Studio.h.ts, { passive: false });
    stg.addEventListener('touchmove', Studio.h.ts, { passive: false });
    stg.addEventListener('touchend', Studio.h.ts);
    window.addEventListener('resize', Studio.h.resize);
    window.addEventListener('paste', Studio.h.paste);
  },
  unbind() {
    const h = Studio.h;
    if (!h) return;
    window.removeEventListener('pointermove', h.move);
    window.removeEventListener('pointerup', h.up);
    window.removeEventListener('pointercancel', h.up);
    window.removeEventListener('keydown', h.key, true);
    window.removeEventListener('resize', h.resize);
    window.removeEventListener('paste', h.paste);
    Studio.h = null;
  },
  toMM(e, pi) {
    const pg = Studio.root.querySelector(`.st-pg[data-pi="${pi}"]`);
    const r = pg.getBoundingClientRect();
    return { x: (e.clientX - r.left) / (Studio.z * ST_MM), y: (e.clientY - r.top) / (Studio.z * ST_MM) };
  },
  onDown(e) {
    if (e.button > 0 || Studio.pinch) return;
    const t = e.target;
    if (Studio.editing) {
      if (t.closest('.se.editing')) return;
      Studio.stopEdit();
    }
    const hd = t.closest('.hd');
    if (hd && Studio.sel) {
      const el = Studio.selEl();
      if (!el || el.lock) return;
      e.preventDefault();
      Studio.drag = { mode: hd.dataset.h, pi: Studio.sel.pi, el, start: stClone(el), sx: e.clientX, sy: e.clientY, pending: false, id: e.pointerId };
      return;
    }
    const pg = t.closest('.st-pg');
    const se = t.closest('.se[data-id]');
    if (se && pg) {
      const pi = +pg.dataset.pi;
      const was = Studio.sel && Studio.sel.id === se.dataset.id;
      if (!was) Studio.select(pi, se.dataset.id);
      const el = Studio.selEl();
      if (el && !el.lock) { e.preventDefault(); Studio.drag = { mode: 'move', pi, el, start: stClone(el), sx: e.clientX, sy: e.clientY, pending: true, was, id: e.pointerId }; }
      return;
    }
    if (pg) { Studio.pi = +pg.dataset.pi; Studio.select(null); return; }
    if (!t.closest('.st-addpg')) Studio.select(null);
  },
  onMove(e) {
    const d = Studio.drag;
    if (!d || e.pointerId !== d.id) return;
    const dxp = e.clientX - d.sx, dyp = e.clientY - d.sy;
    if (d.pending) { if (Math.hypot(dxp, dyp) < 5) return; d.pending = false; Studio.root.classList.add('st-dragging'); }
    const k = 1 / (Studio.z * ST_MM), el = d.el, s = d.start;
    const p = Studio.toMM(e, d.pi);
    let guides = [];
    if (d.mode === 'move') {
      const b = stBox(s);
      let nx = b.x + dxp * k, ny = b.y + dyp * k;
      if (Studio.snapOn && !e.altKey) { const r = Studio.snapBox(el.id, nx, ny, b.w, b.h); nx = r.x; ny = r.y; guides = r.g; }
      if (el.t === 'line') { el.x1 = stR(s.x1 + nx - b.x); el.x2 = stR(s.x2 + nx - b.x); el.y1 = stR(s.y1 + ny - b.y); el.y2 = stR(s.y2 + ny - b.y); } else { el.x = stR(nx); el.y = stR(ny); }
    } else if (d.mode === 'rot') {
      const cx = s.x + s.w / 2, cy = s.y + s.h / 2;
      let a = (Math.atan2(p.y - cy, p.x - cx) * 180) / Math.PI + 90;
      if (a > 180) a -= 360;
      const sn = Math.round(a / 15) * 15;
      if (e.shiftKey || Math.abs(a - sn) < 4) a = sn;
      el.r = Math.round(a);
      if (el.r === 360 || el.r === -360) el.r = 0;
    } else if (d.mode === 'p1' || d.mode === 'p2') {
      const o = d.mode === 'p1' ? { x: s.x2, y: s.y2 } : { x: s.x1, y: s.y1 };
      let x = p.x, y = p.y;
      const ang = Math.atan2(y - o.y, x - o.x), len = Math.hypot(x - o.x, y - o.y);
      const sn = Math.round(ang / (Math.PI / 4)) * (Math.PI / 4);
      if (e.shiftKey || Math.abs(ang - sn) < 0.05) { x = o.x + Math.cos(sn) * len; y = o.y + Math.sin(sn) * len; }
      if (d.mode === 'p1') { el.x1 = stR(x); el.y1 = stR(y); } else { el.x2 = stR(x); el.y2 = stR(y); }
    } else {
      Studio.resizeTo(d, el, s, p, e.shiftKey);
    }
    if (el.t === 'line' || el.t === 'ruled' || el.t === 'table' || d.mode !== 'move') Studio.updEl(el);
    else { const n = Studio.elNode(el.id); if (n) { n.style.left = el.x + 'mm'; n.style.top = el.y + 'mm'; } }
    const n = Studio.elNode(el.id);
    if (n) n.classList.add('sel');
    Studio.renderSel();
    Studio.showGuides(d.pi, guides);
  },
  resizeTo(d, el, s, p, shift) {
    const h = d.mode;
    const sx = h.includes('e') ? 1 : h.includes('w') ? -1 : 0, sy = h.includes('s') ? 1 : h.includes('n') ? -1 : 0;
    const th = (stN(s.r) * Math.PI) / 180, cos = Math.cos(th), sin = Math.sin(th);
    const cx = s.x + s.w / 2, cy = s.y + s.h / 2;
    // Anker = gegenüberliegende Kante/Ecke, bleibt beim Ziehen fest (auch bei gedrehten Elementen)
    const alx = (-sx * s.w) / 2, aly = (-sy * s.h) / 2;
    const ax = cx + alx * cos - aly * sin, ay = cy + alx * sin + aly * cos;
    const dx = p.x - ax, dy = p.y - ay;
    const lx = dx * cos + dy * sin, ly = -dx * sin + dy * cos;
    let w = sx ? Math.max(3, sx * lx) : s.w, hh = sy ? Math.max(3, sy * ly) : s.h;
    const keep = sx && sy && (shift || el.t === 'icon' || el.t === 'image' || el.t === 'qr' || (el.t === 'shape' && el.sh === 'ellipse' && Math.abs(s.w - s.h) < 0.5));
    if (keep) { const f = Math.max(w / s.w, hh / s.h); w = s.w * f; hh = s.h * f; }
    if (!stN(s.r) && Studio.snapOn && !keep) {
      const f = Studio.fmt(), tol = 5 / (Studio.z * ST_MM);
      const xs = [0, f.w / 2, f.w, 10, f.w - 10, 15, f.w - 15], ys = [0, f.h / 2, f.h, 10, f.h - 10, 15, f.h - 15];
      const near = (arr, v) => arr.find((c) => Math.abs(c - v) < tol);
      if (sx) { const c = near(xs, ax + sx * w); if (c != null) w = Math.max(3, sx * (c - ax)); }
      if (sy) { const c = near(ys, ay + sy * hh); if (c != null) hh = Math.max(3, sy * (c - ay)); }
    }
    const vx = (sx * w) / 2, vy = (sy * hh) / 2;
    const ncx = ax + vx * cos - vy * sin, ncy = ay + vx * sin + vy * cos;
    el.w = stR(w); el.h = stR(hh);
    el.x = stR(ncx - w / 2); el.y = stR(ncy - hh / 2);
  },
  snapBox(id, x, y, w, h) {
    const f = Studio.fmt(), tol = 5 / (Studio.z * ST_MM);
    const xs = [0, f.w / 2, f.w, 10, f.w - 10, 15, f.w - 15], ys = [0, f.h / 2, f.h, 10, f.h - 10, 15, f.h - 15];
    (Studio.doc.pages[Studio.drag ? Studio.drag.pi : Studio.pi].els || []).forEach((o) => {
      if (o.id === id || o.hide) return;
      const b = stBox(o);
      xs.push(b.x, b.x + b.w / 2, b.x + b.w); ys.push(b.y, b.y + b.h / 2, b.y + b.h);
    });
    const best = (cands, vals) => {
      let r = null;
      vals.forEach((v, i) => cands.forEach((c) => { const dd = Math.abs(c - v); if (dd < tol && (!r || dd < r.d)) r = { d: dd, off: c - v, line: c, i }; }));
      return r;
    };
    const g = [];
    const bx = best(xs, [x, x + w / 2, x + w]);
    if (bx) { x += bx.off; g.push({ x: bx.line }); }
    const by = best(ys, [y, y + h / 2, y + h]);
    if (by) { y += by.off; g.push({ y: by.line }); }
    return { x, y, g };
  },
  showGuides(pi, gs) {
    const ov = Studio.root.querySelector(`.st-ov[data-pi="${pi}"]`);
    if (!ov) return;
    ov.querySelectorAll('.st-g').forEach((n) => n.remove());
    gs.forEach((g) => { const i = document.createElement('i'); i.className = 'st-g ' + (g.x != null ? 'gx' : 'gy'); i.style[g.x != null ? 'left' : 'top'] = (g.x != null ? g.x : g.y) + 'mm'; ov.appendChild(i); });
  },
  onUp(e) {
    const d = Studio.drag;
    if (!d || (e && e.pointerId !== d.id)) return;
    Studio.drag = null;
    Studio.root.classList.remove('st-dragging');
    Studio.showGuides(d.pi, []);
    if (d.pending) {
      // Tippen auf schon ausgewähltes Element: Text bearbeiten
      if (d.was && d.mode === 'move' && e && e.type === 'pointerup' && ['text', 'shape', 'table'].includes(d.el.t)) Studio.startEdit(d.el, e);
      return;
    }
    if (d.el.t === 'text') Studio.fitText(d.el);
    Studio.commit();
    Studio.renderSel();
    Studio.renderSide();
  },
  onTouch(e) {
    const stg = Studio.root.querySelector('#st-stage');
    if (e.type === 'touchstart' && e.touches.length === 2) {
      const [a, b] = e.touches;
      Studio.pinch = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), z: Studio.z };
      if (Studio.drag) { const dd = Studio.drag; Studio.drag = null; Object.assign(dd.el, dd.start); Studio.updEl(dd.el); Studio.renderSel(); }
      e.preventDefault();
    } else if (e.type === 'touchmove' && Studio.pinch && e.touches.length === 2) {
      const [a, b] = e.touches;
      const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      Studio.setZoom(Studio.pinch.z * (dist / Studio.pinch.d), (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2);
      e.preventDefault();
    } else if (e.type === 'touchend' && e.touches.length < 2) {
      Studio.pinch = null;
    }
    void stg;
  },
  onKey(e) {
    if (!Studio.root) return;
    if (UI.stack.length) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); Studio.back(); return; }
    if (Studio.editing) return;
    const tg = e.target;
    if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.isContentEditable)) return;
    const mod = e.ctrlKey || e.metaKey;
    const el = Studio.selEl();
    if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) Studio.redo(); else Studio.undo(); return; }
    if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); Studio.redo(); return; }
    if (mod && e.key.toLowerCase() === 'p') { e.preventDefault(); Studio.print(); return; }
    if (!el) return;
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); Studio.act('del'); return; }
    if (mod && e.key.toLowerCase() === 'd') { e.preventDefault(); Studio.act('dup'); return; }
    if (mod && e.key.toLowerCase() === 'c') { Studio.clip = stClone(el); UI.toast('Kopiert'); return; }
    if (mod && e.key.toLowerCase() === 'x') { Studio.clip = stClone(el); Studio.act('del'); return; }
    if (e.key === 'Enter' && ['text', 'shape', 'table'].includes(el.t)) { e.preventDefault(); Studio.startEdit(el); return; }
    const mv = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (mv && !el.lock) { e.preventDefault(); const s = e.shiftKey ? 5 : 1; stMoveBy(el, mv[0] * s, mv[1] * s); Studio.updEl(el); Studio.renderSel(); clearTimeout(Studio._kt); Studio._kt = setTimeout(() => { Studio.commit(); Studio.renderSide(); }, 400); }
  },
  onPaste(e) {
    if (!Studio.root || Studio.editing || UI.stack.length) return;
    const tg = e.target;
    if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA')) return;
    const items = [...((e.clipboardData && e.clipboardData.items) || [])];
    const img = items.find((i) => i.type.startsWith('image/'));
    if (img) { e.preventDefault(); Studio.addImageFile(img.getAsFile()); return; }
    if (Studio.clip) { e.preventDefault(); const c = stClone(Studio.clip); c.id = uid(); stMoveBy(c, 5, 5); Studio.add(c, { keepPos: true }); }
  },

  // ---------------------------------------------------------------- Text bearbeiten
  startEdit(el, ev) {
    if (!el || el.lock || !['text', 'shape', 'table'].includes(el.t)) return;
    const n = Studio.elNode(el.id);
    if (!n) return;
    Studio.editing = el.id;
    n.classList.add('editing');
    const ce = (node) => { try { node.contentEditable = 'plaintext-only'; } catch (x) { node.contentEditable = 'true'; } if (node.contentEditable !== 'plaintext-only') node.contentEditable = 'true'; node.spellcheck = true; };
    let focus = null;
    if (el.t === 'table') {
      n.querySelectorAll('.tc > span').forEach((sp) => { const tc = sp.parentNode; sp.textContent = (el.cells[+tc.dataset.r] || [])[+tc.dataset.c] || ''; ce(sp); });
      const hit = ev && ev.clientX != null ? document.elementFromPoint(ev.clientX, ev.clientY) : null;
      focus = (hit && hit.closest('.tc') && hit.closest('.tc').querySelector('span')) || n.querySelector('.tc > span');
      n.addEventListener('keydown', Studio.tableKey);
    } else {
      const inn = n.querySelector('.se-in');
      inn.classList.remove('ls');
      inn.textContent = el.tx || '';
      ce(inn);
      focus = inn;
    }
    Studio.renderSel();
    Studio.renderSide();
    if (focus) {
      focus.focus();
      try {
        const sel = window.getSelection(), rg = document.createRange();
        rg.selectNodeContents(focus);
        if (!el.fresh) rg.collapse(false);
        sel.removeAllRanges(); sel.addRange(rg);
      } catch (x) { /* egal */ }
    }
    delete el.fresh;
  },
  tableKey(e) {
    if (e.key !== 'Tab') return;
    const sp = e.target.closest('.tc > span');
    if (!sp) return;
    e.preventDefault();
    const all = [...e.currentTarget.querySelectorAll('.tc > span')];
    const i = all.indexOf(sp) + (e.shiftKey ? -1 : 1);
    const nx = all[(i + all.length) % all.length];
    nx.focus();
    try { const rg = document.createRange(); rg.selectNodeContents(nx); const s = window.getSelection(); s.removeAllRanges(); s.addRange(rg); } catch (x) { /* egal */ }
  },
  stopEdit() {
    const id = Studio.editing;
    if (!id) return;
    Studio.editing = null;
    const pi = Studio.sel ? Studio.sel.pi : Studio.pi;
    const pg = Studio.doc.pages[pi];
    const el = pg && pg.els.find((x) => x.id === id);
    const n = Studio.elNode(id);
    const clean = (s) => String(s || '').replace(/\r/g, '').replace(/\u00a0/g, ' ').replace(/\n$/, '');
    if (el && n) {
      if (el.t === 'table') n.querySelectorAll('.tc').forEach((tc) => { const r = +tc.dataset.r, c = +tc.dataset.c; if (el.cells[r]) el.cells[r][c] = clean(tc.querySelector('span').innerText); });
      else el.tx = clean(n.querySelector('.se-in').innerText);
    }
    try { window.getSelection().removeAllRanges(); } catch (x) { /* egal */ }
    if (document.activeElement && Studio.root.contains(document.activeElement)) document.activeElement.blur();
    Studio.renderPage(pi);
    if (el && el.t === 'text') Studio.fitText(el);
    Studio.commit();
    Studio.renderSel();
    Studio.renderSide();
  },
  // Textfeld wächst mit, wenn der Text nicht hineinpasst
  fitText(el) {
    const n = Studio.elNode(el.id);
    const tx = n && n.querySelector('.se-tx');
    if (!tx) return;
    tx.style.height = 'auto';
    const need = tx.offsetHeight / ST_MM;
    tx.style.height = '';
    if (need > el.h + 0.3) { el.h = stR(Math.ceil(need * 10) / 10 + 0.5); Studio.updEl(el); Studio.renderSel(); }
  },

  // ---------------------------------------------------------------- Elemente hinzufügen und ändern
  viewCenter() {
    const f = Studio.fmt();
    const stg = Studio.root.querySelector('#st-stage');
    const pw = Studio.root.querySelector(`.st-pg[data-pi="${Studio.pi}"]`);
    if (!stg || !pw) return { x: f.w / 2, y: f.h / 2 };
    const r = stg.getBoundingClientRect(), p = pw.getBoundingClientRect();
    const x = ((r.left + r.right) / 2 - p.left) / (Studio.z * ST_MM), y = ((r.top + r.bottom) / 2 - p.top) / (Studio.z * ST_MM);
    return { x: Math.max(20, Math.min(f.w - 20, x)), y: Math.max(20, Math.min(f.h - 20, y)) };
  },
  add(el, opt = {}) {
    if (Studio.editing) Studio.stopEdit();
    const els = Array.isArray(el) ? el : [el];
    const pg = Studio.page();
    const f = Studio.fmt();
    if (!opt.keepPos) {
      const c = Studio.viewCenter();
      const bb = els.map(stBox);
      const minx = Math.min(...bb.map((b) => b.x)), miny = Math.min(...bb.map((b) => b.y));
      const maxx = Math.max(...bb.map((b) => b.x + b.w)), maxy = Math.max(...bb.map((b) => b.y + b.h));
      let dx = c.x - (minx + maxx) / 2, dy = c.y - (miny + maxy) / 2;
      dx = Math.max(-minx + 5, Math.min(f.w - 5 - maxx, dx)); dy = Math.max(-miny + 5, Math.min(f.h - 5 - maxy, dy));
      els.forEach((x) => stMoveBy(x, dx, dy));
    }
    els.forEach((x) => { x.id = x.id || uid(); pg.els.push(x); });
    if (!Studio.wide()) Studio.tool = null;
    Studio.renderPage(Studio.pi);
    Studio.commit();
    Studio.select(Studio.pi, els[els.length - 1].id);
    if (opt.edit) { const last = els[els.length - 1]; last.fresh = true; Studio.startEdit(last); }
  },
  set(k, v, live) {
    const el = Studio.selEl();
    const target = el || null;
    if (!target) return;
    if (k === 'bold') { target.fw = stN(target.fw, (ST_FONTS[target.ff] || {}).fw || 400) >= 600 ? 400 : 700; } else target[k] = v;
    if (k === 'ff' && v === 'display' && stN(target.fw) < 800) target.fw = 900;
    if (k === 'ff' && v !== 'display' && stN(target.fw) >= 900) target.fw = 700;
    Studio.updEl(target);
    Studio.renderSel();
    if (!live) { if (target.t === 'text' && ['fs', 'ff', 'lh', 'pad', 'ls', 'bold', 'fw'].includes(k)) Studio.fitText(target); Studio.commit(); Studio.renderSide(); }
  },
  setPage(k, v) {
    const pg = Studio.page();
    pg[k] = v;
    Studio.renderPage(Studio.pi);
    Studio.commit();
    Studio.renderSide();
  },
  act(a, v) {
    const el = Studio.selEl();
    const pg = Studio.sel ? Studio.doc.pages[Studio.sel.pi] : Studio.page();
    if (a === 'del' && el) { pg.els = pg.els.filter((x) => x.id !== el.id); Studio.sel = null; Studio.propsOpen = false; Studio.renderPage(Studio.pi); Studio.commit(); Studio.renderSide(); return; }
    if (a === 'dup' && el) { const c = stClone(el); c.id = uid(); stMoveBy(c, 5, 5); delete c.lock; pg.els.push(c); Studio.renderPage(Studio.pi); Studio.commit(); Studio.select(Studio.sel.pi, c.id); return; }
    if (a === 'lock' && el) { el.lock = !el.lock; if (!el.lock) delete el.lock; Studio.updEl(el); Studio.commit(); Studio.renderSel(); Studio.renderSide(); return; }
    if (a === 'z' && el) {
      const i = pg.els.indexOf(el);
      pg.els.splice(i, 1);
      const j = v === 'top' ? pg.els.length : v === 'bottom' ? 0 : v === 'up' ? Math.min(pg.els.length, i + 1) : Math.max(0, i - 1);
      pg.els.splice(j, 0, el);
      Studio.renderPage(Studio.pi); Studio.commit(); Studio.renderSide();
      return;
    }
    if (a === 'align' && el) {
      const f = Studio.fmt(), b = stBox(el);
      const dx = v === 'l' ? 15 - b.x : v === 'c' ? (f.w - b.w) / 2 - b.x : v === 'r' ? f.w - 15 - b.w - b.x : 0;
      const dy = v === 't' ? 15 - b.y : v === 'm' ? (f.h - b.h) / 2 - b.y : v === 'b' ? f.h - 15 - b.h - b.y : 0;
      stMoveBy(el, dx, dy); Studio.updEl(el); Studio.renderSel(); Studio.commit(); Studio.renderSide();
    }
  },
  tableOp(op) {
    const el = Studio.selEl();
    if (!el || el.t !== 'table') return;
    const rows = el.cells.length, cols = el.cells[0].length;
    if (op === 'row+') { el.cells.push(Array(cols).fill('')); el.h = stR(el.h + el.h / rows); }
    if (op === 'row-' && rows > 1) { el.cells.pop(); el.h = stR(el.h - el.h / rows); }
    if (op === 'col+') { el.cells.forEach((r) => r.push('')); if (el.cw) el.cw.push(1); }
    if (op === 'col-' && cols > 1) { el.cells.forEach((r) => r.pop()); if (el.cw) el.cw.pop(); }
    if (el.hl) Object.keys(el.hl).forEach((k) => { const [r, c] = k.split('_').map(Number); if (r >= el.cells.length || c >= el.cells[0].length) delete el.hl[k]; });
    Studio.updEl(el); Studio.renderSel(); Studio.commit(); Studio.renderSide();
  },
  // ---------------------------------------------------------------- Seiten
  pageAdd(dupOf) {
    const d = Studio.doc;
    if (d.pages.length >= ST_FREE_PAGES && !Studio.pro()) { Studio.needPro(`Mehr als ${ST_FREE_PAGES} Seiten`); return; }
    if (d.pages.length >= 40) { UI.toast('Höchstens 40 Seiten', { type: 'err' }); return; }
    const src = dupOf != null ? d.pages[dupOf] : null;
    const np = src ? { ...stClone(src), els: src.els.map((e) => ({ ...stClone(e), id: uid() })) } : { bg: Studio.page().bg || '@w', fr: Studio.page().fr, fc: Studio.page().fc, els: [] };
    const at = (dupOf != null ? dupOf : d.pages.length - 1) + 1;
    d.pages.splice(at, 0, np);
    Studio.pi = at; Studio.sel = null;
    Studio.renderPages(); Studio.commit(); Studio.renderTop(); Studio.renderSide();
    setTimeout(() => { const w = Studio.root && Studio.root.querySelector(`.st-pw[data-pi="${at}"]`); if (w) w.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
  },
  async pageDel(i) {
    const d = Studio.doc;
    if (d.pages.length < 2) { UI.toast('Ein Design braucht mindestens eine Seite'); return; }
    if (d.pages[i].els.length && !(await UI.confirm(`Seite ${i + 1} mit allem Inhalt löschen?`, { danger: true, ok: 'Löschen' }))) return;
    d.pages.splice(i, 1);
    Studio.pi = Math.min(Studio.pi, d.pages.length - 1); Studio.sel = null;
    Studio.renderPages(); Studio.commit(); Studio.renderTop(); Studio.renderSide();
  },
  pageMove(i, dir) {
    const d = Studio.doc, j = i + dir;
    if (j < 0 || j >= d.pages.length) return;
    [d.pages[i], d.pages[j]] = [d.pages[j], d.pages[i]];
    Studio.pi = j; Studio.sel = null;
    Studio.renderPages(); Studio.commit(); Studio.renderSide();
  },
  setFmt(f) {
    const d = Studio.doc, o = Studio.fmt();
    if (!ST_FMT[f] || f === d.fmt) return;
    const n = ST_FMT[f];
    const sx = n.w / o.w, sy = n.h / o.h, s = Math.min(sx, sy);
    d.pages.forEach((pg) => pg.els.forEach((el) => {
      if (el.t === 'line') { el.x1 = stR(el.x1 * sx); el.x2 = stR(el.x2 * sx); el.y1 = stR(el.y1 * sy); el.y2 = stR(el.y2 * sy); return; }
      el.x = stR(el.x * sx); el.y = stR(el.y * sy); el.w = stR(el.w * (el.t === 'icon' || el.t === 'image' || el.t === 'qr' ? s : sx)); el.h = stR(el.h * (el.t === 'icon' || el.t === 'image' || el.t === 'qr' ? s : sy));
      if (el.fs) el.fs = Math.max(6, Math.round(el.fs * Math.max(s, 0.75) * 2) / 2);
    }));
    d.fmt = f;
    Studio.renderPages(); Studio.commit(); Studio.renderTop(); Studio.renderSide();
    requestAnimationFrame(() => Studio.zoomFit());
  },

  // ---------------------------------------------------------------- Bilder
  async addImageFile(file) {
    if (!file) return;
    if (!/^image\//.test(file.type)) { UI.toast('Bitte ein Bild wählen (JPG, PNG …)', { type: 'err' }); return; }
    let url;
    try { url = await Studio.shrink(file, 1400); } catch (e) { UI.toast('Bild konnte nicht gelesen werden', { type: 'err' }); return; }
    const st = Studio.st();
    const id = uid();
    st.img[id] = url.data;
    const total = Object.values(st.img).reduce((a, v) => a + v.length, 0);
    if (total > 6e6 && !Native.has) UI.toast('Viele Bilder brauchen viel Speicher – sichere deine Daten regelmäßig.', { ms: 5000 });
    const w = 80, h = stR((80 * url.h) / url.w);
    Studio.add({ t: 'image', x: 0, y: 0, w, h: Math.min(h, 200), src: 'img:' + id, fit: 'cover', rad: 0 });
  },
  shrink(file, max) {
    return new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onerror = rej;
      fr.onload = () => {
        const im = new Image();
        im.onerror = rej;
        im.onload = () => {
          const k = Math.min(1, max / Math.max(im.width, im.height));
          const w = Math.max(1, Math.round(im.width * k)), h = Math.max(1, Math.round(im.height * k));
          const cv = document.createElement('canvas');
          cv.width = w; cv.height = h;
          const cx = cv.getContext('2d');
          const png = /png|gif|webp/.test(file.type);
          if (!png) { cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, h); }
          cx.drawImage(im, 0, 0, w, h);
          let data = cv.toDataURL(png ? 'image/png' : 'image/jpeg', 0.85);
          if (png && data.length > 900000) { cx.globalCompositeOperation = 'destination-over'; cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, h); data = cv.toDataURL('image/jpeg', 0.85); }
          res({ data, w, h });
        };
        im.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  },

  // ---------------------------------------------------------------- Drucken
  async print(opt = {}) {
    if (!Studio.doc) return;
    Studio.stopEdit(); Studio.commit();
    const d = Studio.doc;
    const copies = opt.copies || [null];
    const html = copies.map((vars) => d.pages.map((pg) => stPageHTML(d, pg, { print: true, vars: vars || undefined })).join('')).join('');
    Print.show(d.name, html, { raw: true, page: Studio.fmt().page });
  },
  async classSet() {
    if (!Studio.needPro('Klassensatz mit Namen')) return;
    const cid = await UI.pickClass('Klassensatz für welche Klasse?');
    if (!cid) return;
    const c = cls(cid);
    const studs = studentsOf(cid);
    if (!studs.length) { UI.toast('In dieser Klasse sind noch keine Schüler:innen', { type: 'err' }); return; }
    const has = Studio.doc.pages.some((pg) => pg.els.some((el) => /\{(Name|Vorname|Nachname|Klasse)\}/.test(el.tx || '') || (el.cells || []).some((r) => r.some((x) => /\{(Name|Vorname|Nachname|Klasse)\}/.test(x || '')))));
    if (!has && !(await UI.confirm(`Dein Design enthält noch keinen Platzhalter wie <b>{Name}</b>. Füge ihn unter <b>Daten</b> ein, damit auf jedem Blatt der Name steht.<br><br>Trotzdem ${studs.length} gleiche Exemplare drucken?`, { ok: 'Trotzdem drucken' }))) return;
    Studio.print({ copies: studs.map((s) => ({ Name: sName(s), Vorname: s.firstName || '', Nachname: s.lastName || '', Klasse: c ? c.name : '' })) });
  },
  async saveAsTpl() {
    if (!Studio.needPro('Eigene Vorlagen')) return;
    Studio.stopEdit(); Studio.commit();
    const v = await UI.prompt('Name der Vorlage', { value: Studio.doc.name, ok: 'Als Vorlage speichern' });
    if (v === null || !v.trim()) return;
    const d = Studio.doc;
    Studio.st().mine.unshift({ id: 'mine-' + uid(), l: v.trim().slice(0, 60), fmt: d.fmt, th: d.th, pages: stClone(d.pages), created: Date.now() });
    save();
    UI.toast('Vorlage gespeichert – du findest sie unter „Meine Vorlagen“ ✓', { ms: 4000 });
  },
  // Wasserzeichen an/aus – abschalten nur mit Schulplan Pro
  setWm(on) {
    if (!on && !Studio.needPro('Drucken ohne Wasserzeichen')) return;
    Studio.st().noWm = !on;
    save();
    if (Studio.root) { Studio.renderPages(); Studio.renderSide(); }
    UI.toast(on ? 'Wasserzeichen ist wieder an' : 'Deine Designs werden jetzt ohne Wasserzeichen gedruckt');
  },
  menu() {
    const d = Studio.doc;
    UI.menu(d.name, [
      { l: 'Umbenennen', i: 'pencil', fn: async () => { if (await Studio.rename(d)) Studio.renderTop(); } },
      { l: 'Drucken oder als PDF speichern', s: 'Im Druckdialog „Als PDF speichern“ wählen', i: 'printer', fn: () => Studio.print() },
      { l: 'Klassensatz mit Namen drucken', s: Studio.pro() ? 'Ein Blatt je Schüler:in' : 'Schulplan Pro', i: 'users', fn: () => Studio.classSet() },
      { l: 'Als eigene Vorlage speichern', s: Studio.pro() ? '' : 'Schulplan Pro', i: 'layout-template', fn: () => Studio.saveAsTpl() },
      { l: 'Design teilen', s: 'Als Datei für Kolleg:innen', i: 'share-2', fn: () => { Studio.stopEdit(); Studio.commit(); Studio.share(d); } },
      { l: 'Kopie erstellen', i: 'copy', fn: () => { Studio.stopEdit(); Studio.commit(); const c = Studio.dup(d); Studio.edit(c.id); } },
      { l: stWmOn() ? 'Ohne Wasserzeichen drucken' : 'Wasserzeichen wieder anzeigen', s: Studio.pro() ? 'Schulplan-Logo unten rechts' : 'Schulplan Pro', i: 'stamp', fn: () => Studio.setWm(!stWmOn()) },
      { l: Studio.snapOn ? 'Einrasten ausschalten' : 'Einrasten einschalten', s: 'Hilfslinien beim Verschieben', i: 'magnet', fn: () => { Studio.snapOn = !Studio.snapOn; UI.toast(Studio.snapOn ? 'Einrasten an' : 'Einrasten aus'); } },
      { l: 'Design löschen', i: 'trash-2', c: '#dc2626', fn: async () => { Studio.stopEdit(); Studio.commit(); const cur = Studio.doc; if (await Studio.remove(cur)) { Studio.close(true); App.refresh(); } } },
    ]);
  },

  // ---------------------------------------------------------------- Klicks
  onClick(e) {
    const b = e.target.closest('[data-sa]');
    if (!b || !Studio.root.contains(b) || b.disabled) return;
    const a = b.dataset.sa, v = b.dataset.v;
    const el = Studio.selEl();
    switch (a) {
      case 'close': Studio.close(); break;
      case 'rename': Studio.rename(Studio.doc).then((ok) => { if (ok) { Studio.snap = Studio.json(); Studio.renderTop(); } }); break;
      case 'undo': Studio.undo(); break;
      case 'redo': Studio.redo(); break;
      case 'print': Studio.print(); break;
      case 'menu': Studio.menu(); break;
      case 'tool':
        if (v === 'pro' && !Studio.pro()) { Studio.tool = 'pro'; Studio.propsOpen = false; Studio.renderSide(); break; }
        Studio.tool = Studio.tool === v && !Studio.wide() ? null : v;
        Studio.propsOpen = false;
        Studio.renderSide();
        break;
      case 'panel-close': Studio.tool = null; Studio.renderSide(); break;
      case 'wm-toggle': Studio.setWm(!stWmOn()); break;
      case 'props': Studio.propsOpen = !Studio.propsOpen; Studio.renderSide(); break;
      case 'props-close': if (Studio.wide()) Studio.select(null); else { Studio.propsOpen = false; Studio.renderSide(); } break;
      case 'edit': Studio.startEdit(el); break;
      case 'edit-done': Studio.stopEdit(); break;
      case 'desel': Studio.select(null); break;
      case 'dup': case 'del': case 'lock': Studio.act(a); break;
      case 'z': Studio.act('z', v); break;
      case 'align': Studio.act('align', v); break;
      case 'zin': Studio.setZoom(Studio.z * 1.2); break;
      case 'zout': Studio.setZoom(Studio.z / 1.2); break;
      case 'zfit': Studio.zoomFit(); break;
      case 'page-add': Studio.pageAdd(); break;
      case 'page-dup': Studio.pageAdd(+v); break;
      case 'page-del': Studio.pageDel(+v); break;
      case 'page-up': Studio.pageMove(+v, -1); break;
      case 'page-down': Studio.pageMove(+v, 1); break;
      case 'page-go': { Studio.pi = +v; Studio.select(null); const w = Studio.root.querySelector(`.st-pw[data-pi="${v}"]`); if (w) w.scrollIntoView({ behavior: 'smooth', block: 'start' }); break; }
      case 'fmt': Studio.setFmt(v); break;
      case 'theme': Studio.doc.th = v; Studio.renderPages(); Studio.commit(); Studio.renderSide(); break;
      case 'pset': Studio.setPage(b.dataset.k, b.dataset.num ? +v : v); break;
      case 'pcol': Studio.pickColor(Studio.page()[b.dataset.k], { none: b.dataset.k !== 'bg' }).then((c) => { if (c != null) Studio.setPage(b.dataset.k, c); }); break;
      case 'set': Studio.set(b.dataset.k, b.dataset.num ? +v : v === 'true' ? true : v === 'false' ? false : v); break;
      case 'tog': if (el) Studio.set(b.dataset.k, !el[b.dataset.k]); break;
      case 'bold': Studio.set('bold'); break;
      case 'inc': if (el) { const k = b.dataset.k; const cur = stN(el[k], +b.dataset.def || 0); const nv = Math.max(+b.dataset.min, Math.min(+b.dataset.max, Math.round((cur + +b.dataset.d) * 10) / 10)); Studio.set(k, nv); } break;
      case 'col': if (el) Studio.pickColor(el[b.dataset.k], { none: b.dataset.none === '1' }).then((c) => { if (c != null) Studio.set(b.dataset.k, c); }); break;
      case 'tb': Studio.tableOp(v); break;
      case 'sym-cat': Studio.ui.symCat = v; Studio.ui.symQ = ''; Studio.renderSide(); break;
      case 'layer': { const pg = Studio.page(); const x = pg.els.find((y) => y.id === v); if (x) Studio.select(Studio.pi, x.id); break; }
      case 'layer-lock': { const x = Studio.page().els.find((y) => y.id === v); if (x) { x.lock = !x.lock; if (!x.lock) delete x.lock; Studio.renderPage(Studio.pi); Studio.commit(); Studio.renderSide(); } break; }
      case 'layer-hide': { const x = Studio.page().els.find((y) => y.id === v); if (x) { x.hide = !x.hide; if (!x.hide) delete x.hide; if (x.hide && Studio.sel && Studio.sel.id === x.id) Studio.sel = null; Studio.renderPage(Studio.pi); Studio.commit(); Studio.renderSide(); } break; }
      case 'img-pick': Files.pick('image/*').then((f) => Studio.addImageFile(f)); break;
      case 'img-replace': if (el) Files.pick('image/*').then(async (f) => { if (!f) return; try { const u = await Studio.shrink(f, 1400); const id = uid(); Studio.st().img[id] = u.data; Studio.set('src', 'img:' + id); } catch (x) { UI.toast('Bild konnte nicht gelesen werden', { type: 'err' }); } }); break;
      case 'img-again': Studio.add({ t: 'image', x: 0, y: 0, w: 70, h: 50, src: 'img:' + v, fit: 'cover' }); break;
      default:
        if (typeof Studio.addAct === 'function') Studio.addAct(a, v, b);
    }
  },
  onInput(e, done) {
    const t = e.target;
    if (t.id === 'st-symq') { Studio.ui.symQ = t.value; const g = Studio.root.querySelector('#st-symgrid'); if (g) g.innerHTML = Studio.symGrid(); return; }
    const k = t.dataset && t.dataset.sk;
    if (!k) return;
    const el = Studio.selEl();
    if (!el) return;
    let v = t.type === 'range' || t.type === 'number' ? parseFloat(String(t.value).replace(',', '.')) : t.value;
    if (t.type === 'range' || t.type === 'number') { if (!isFinite(v)) return; if (t.dataset.div) v = v / +t.dataset.div; }
    if (t.dataset.geo) {
      if (!done && t.type === 'number') return;
      if (el.t === 'line') { const b = stBox(el); if (k === 'x') stMoveBy(el, v - b.x, 0); if (k === 'y') stMoveBy(el, 0, v - b.y); } else el[k] = Math.max(k === 'w' || k === 'h' ? 2 : -500, stR(v));
      Studio.updEl(el); Studio.renderSel(); Studio.commit();
      return;
    }
    Studio.set(k, v, !done);
    const out = t.parentNode && t.parentNode.querySelector('output');
    if (out) out.textContent = t.dataset.unit === '%' ? Math.round(v * 100) + ' %' : Math.round(v) + (t.dataset.unit || '');
  },

  // ---------------------------------------------------------------- Farbwahl
  pickColor(cur, { none = true } = {}) {
    return new Promise((res) => {
      const th = Studio.th();
      let done = false;
      const sw = (v, l) => `<button class="st-sw${cur === v ? ' on' : ''}" data-c="${v}" title="${esc(l || v)}" style="--c:${stCol(v, th)}">${v === '' ? icon('slash') : ''}</button>`;
      const m = UI.open({
        title: 'Farbe wählen',
        body: `<div class="st-cp"><div class="st-cp-l">Farbwelt „${esc(th.l)}“</div><div class="st-sws">${ST_TOKENS.map(([v, l]) => sw(v, l)).join('')}</div>
          <div class="st-cp-l">Farben</div><div class="st-sws">${none ? sw('', 'Keine Farbe') : ''}${ST_COLORS.map((c) => sw(c)).join('')}</div>
          <label class="st-cp-own"><input type="color" value="${/^#[0-9a-f]{6}$/i.test(cur || '') ? cur : stCol(cur || '@a', th).slice(0, 7)}"><span>Eigene Farbe wählen</span></label></div>`,
        onClose: () => { if (!done) res(null); },
        onMount: (s) => {
          s.addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (!b) return; done = true; res(b.dataset.c); m.close(); });
          s.querySelector('input[type=color]').addEventListener('change', (e) => { done = true; res(e.target.value); m.close(); });
        },
      });
    });
  },
};

// ------------------------------------------------------------------ Galerie: Vorlagen und eigene Designs
App.def('/studio', () => {
  if (!Studio.avail()) return { title: 'Designstudio', tab: 'more', html: UI.empty('palette', 'Das Designstudio gibt es in Schulplan und Schulplan Pro.') };
  const st = Studio.st();
  const ui = Studio.ui;
  const pro = Studio.pro();
  const cats = [['all', 'Alle'], ['ab', 'Arbeitsblätter'], ['plan', 'Planung'], ['klasse', 'Klasse'], ['brief', 'Briefe & Urkunden'], ['karte', 'Kärtchen & Plakate'], ['pro', 'Pro'], ...(st.mine.length ? [['mine', 'Meine Vorlagen']] : [])];
  let h = `<div class="stg-hero"><div class="stg-hero-ic">${icon('palette')}</div><div><b>Gestalten, drucken, fertig.</b><span>Arbeitsblätter, Wochen- und Arbeitspläne, Stundenpläne, Termine, Elternbriefe, Urkunden und mehr – mit vielen Vorlagen, Symbolen, Farben und deinen Schulplan-Daten.</span></div></div>
    ${typeof Studio.kiHeroHTML === 'function' ? Studio.kiHeroHTML() : ''}
    <div class="btn-row stg-new"><button class="btn btn-primary" data-act="st-blank" data-v="a4p">${icon('file-plus')}Leeres Blatt A4</button><button class="btn" data-act="st-blank" data-v="a4l">${icon('file-plus')}A4 quer</button><button class="btn" data-act="st-import">${icon('file-input')}Design-Datei öffnen</button></div>
    ${UI.seg([{ v: 'tpl', l: 'Vorlagen', i: 'layout-template' }, { v: 'mine', l: `Meine Designs${st.docs.length ? ' (' + st.docs.length + ')' : ''}`, i: 'folder' }], ui.tab, 'st-tab')}`;
  if (ui.tab === 'mine') {
    h += st.docs.length ? `<div class="stg-grid">${st.docs.slice().sort((a, b) => (b.updated || 0) - (a.updated || 0)).map((d) => {
      const f = ST_FMT[d.fmt] || ST_FMT.a4p;
      return `<div class="stg-card"><button class="stg-open" data-act="st-open" data-id="${d.id}"><div class="stg-thumb" style="aspect-ratio:${f.w}/${f.h}" data-w="${f.w}"><div class="stg-sc">${stPageHTML(d, d.pages[0] || { els: [] }, { preview: true, vars: typeof ST_PREVIEW_VARS !== 'undefined' ? ST_PREVIEW_VARS : undefined })}</div></div></button>
        <div class="stg-meta"><div class="stg-tx"><b>${esc(d.name)}</b><small>${esc(f.l)} · ${plural(d.pages.length, 'Seite', 'Seiten')} · ${esc(relDay(iso(new Date(d.updated || d.created || Date.now()))))}</small></div><button class="btn btn-icon btn-ghost" data-act="st-doc-menu" data-id="${d.id}" aria-label="Mehr">${icon('ellipsis-vertical')}</button></div></div>`;
    }).join('')}</div>` : UI.empty('palette', 'Noch keine eigenen Designs. Starte mit einer Vorlage oder einem leeren Blatt.', `<button class="btn btn-primary" data-act="st-tab-tpl">${icon('layout-template')}Vorlagen ansehen</button>`);
  } else {
    h += `<div class="chips stg-cats">${cats.map(([v, l]) => `<button class="chip${ui.cat === v ? ' on' : ''}" data-act="st-cat" data-v="${v}">${v === 'pro' ? icon('gem') : ''}${esc(l)}</button>`).join('')}</div>`;
    const list = Studio.tpls().filter((t) => ui.cat === 'all' ? t.cat !== 'mine' : ui.cat === 'pro' ? t.pro : t.cat === ui.cat);
    h += `<div class="stg-grid">${list.map((t) => {
      const f = ST_FMT[t.fmt] || ST_FMT.a4p;
      return `<button class="stg-card stg-tpl" data-act="st-tpl" data-id="${esc(t.id)}"><div class="stg-thumb" style="aspect-ratio:${f.w}/${f.h}" data-w="${f.w}" data-tpl="${esc(t.id)}"><div class="stg-sc"></div></div>
        <div class="stg-meta"><div class="stg-tx"><b>${esc(t.l)}</b><small>${esc(t.d || f.l)}</small></div>${t.pro ? `<span class="badge ${pro ? 'pro-b' : 'acc'} stg-pro">${icon('gem')}Pro</span>` : ''}</div></button>`;
    }).join('')}</div>`;
    if (ui.cat === 'all' || ui.cat === 'pro') {
      h += `<div class="section-title">${icon('wand-sparkles')}Generatoren${pro ? '' : ' <span class="badge acc">Pro</span>'}</div><div class="stg-gens">${(typeof ST_GEN !== 'undefined' ? ST_GEN : []).map((g) => `<button class="stg-gen" data-act="st-gen" data-id="${g.id}"><span class="stg-gen-ic" style="--dc:${g.c}">${icon(g.i)}</span><span><b>${esc(g.l)}</b><small>${esc(g.d)}</small></span>${pro ? icon('chevron-right', 'chev') : icon('gem', 'chev')}</button>`).join('')}</div>`;
    }
  }
  h += `<p class="small text2 stg-foot">${icon('shield-check')} Designs, Fotos und Bilder bleiben auf deinem Gerät und sind in deiner Datensicherung enthalten. Fotos von Schüler:innen nur mit Einwilligung verwenden.</p>`;
  return {
    title: 'Designstudio', icon: 'palette', tab: 'more', html: h, sub: typeof mxShell === 'function' && mxShell() ? 'Alle Vorlagen und Werkzeuge' : pro ? 'Mit Schulplan Pro' : '',
    actions: [{ icon: 'file-plus', act: 'st-blank', label: 'Neues Design' }],
    mount: () => Studio.mountGallery(),
  };
});
Studio.mountGallery = () => {
  const view = document.getElementById('view');
  if (!view) return;
  const tplMap = {};
  Studio.tpls().forEach((t) => { tplMap[t.id] = t; });
  Studio._thumbs = Studio._thumbs || {};
  const fill = (th) => {
    const sc = th.querySelector('.stg-sc');
    if (th.dataset.tpl && !sc.innerHTML) {
      const t = tplMap[th.dataset.tpl];
      if (!t) return;
      let html = Studio._thumbs[t.id];
      if (!html) {
        try { const r = t.mine ? t : t.build(); const d = { fmt: r.fmt || t.fmt, th: r.th || t.th, pages: r.pages }; html = stPageHTML(d, d.pages[0], { preview: true, wm: false, vars: typeof ST_PREVIEW_VARS !== 'undefined' ? ST_PREVIEW_VARS : undefined }); } catch (e) { console.error(e); html = ''; }
        if (!t.mine) Studio._thumbs[t.id] = html;
      }
      sc.innerHTML = html;
    }
    const k = th.clientWidth / (+th.dataset.w * ST_MM);
    sc.style.transform = `scale(${k})`;
  };
  const thumbs = [...view.querySelectorAll('.stg-thumb')];
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) { fill(en.target); io.unobserve(en.target); } }), { rootMargin: '400px' });
    thumbs.forEach((t) => { if (t.dataset.tpl) io.observe(t); else fill(t); });
  } else thumbs.forEach(fill);
  const ro = 'ResizeObserver' in window ? new ResizeObserver(() => thumbs.forEach((t) => { const sc = t.querySelector('.stg-sc'); if (sc.innerHTML) sc.style.transform = `scale(${t.clientWidth / (+t.dataset.w * ST_MM)})`; })) : null;
  if (ro) { ro.observe(view); return () => ro.disconnect(); }
  return null;
};
A['st-tab'] = (el) => { Studio.ui.tab = el.dataset.v || el.value; App.refresh(); };
A['st-tab-tpl'] = () => { Studio.ui.tab = 'tpl'; App.refresh(); };
A['st-cat'] = (el) => { Studio.ui.cat = el.dataset.v; App.refresh(); };
A['st-blank'] = (el) => { const d = Studio.newDoc({ name: 'Neues Design', fmt: (el && el.dataset.v) || 'a4p' }); Studio.edit(d.id); };
A['st-open'] = (el) => Studio.edit(el.dataset.id);
A['st-tpl'] = (el) => Studio.fromTpl(el.dataset.id);
A['st-import'] = () => Studio.pickImport();
A['st-gen'] = (el) => { if (typeof Studio.gen === 'function') Studio.gen(el.dataset.id); };
A['st-doc-menu'] = (el) => {
  const d = Studio.get(el.dataset.id);
  if (!d) return;
  UI.menu(d.name, [
    { l: 'Öffnen', i: 'pencil', fn: () => Studio.edit(d.id) },
    { l: 'Umbenennen', i: 'type', fn: async () => { if (await Studio.rename(d)) App.refresh(); } },
    { l: 'Drucken', i: 'printer', fn: () => { const html = d.pages.map((pg) => stPageHTML(d, pg, { print: true })).join(''); Print.show(d.name, html, { raw: true, page: (ST_FMT[d.fmt] || ST_FMT.a4p).page }); } },
    { l: 'Kopie erstellen', i: 'copy', fn: () => { Studio.dup(d); App.refresh(); } },
    { l: 'Teilen', s: 'Als Datei', i: 'share-2', fn: () => Studio.share(d) },
    { l: 'Löschen', i: 'trash-2', c: '#dc2626', fn: async () => { if (await Studio.remove(d)) App.refresh(); } },
  ]);
};
