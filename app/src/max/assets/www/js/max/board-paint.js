/* Schulplan Max – Tafelbild malen: in der App, beim Drucken und im zweiten Fenster für den Beamer. Kennt keine Schuldaten. */
'use strict';

const WB_CHALK = ['#ffffff', '#ffe066', '#ff9f98', '#9ed3ff', '#a9ec9a', '#ffbf78', '#ddc5ff'];
const WB_LOOK = {
  gruen: { l: 'Grün', bg: '#1f4f3c', cover: '#173c2d', line: 'rgba(255,255,255,.15)', ax: 'rgba(255,255,255,.7)', mk: 0.36, ink: WB_CHALK, dark: true },
  dunkel: { l: 'Dunkel', bg: '#15191f', cover: '#262c35', line: 'rgba(255,255,255,.13)', ax: 'rgba(255,255,255,.66)', mk: 0.36, ink: WB_CHALK, dark: true },
  weiss: { l: 'Weiß', bg: '#ffffff', cover: '#dfe3e9', line: 'rgba(20,40,70,.15)', ax: 'rgba(20,30,45,.75)', mk: 0.3, ink: ['#14181d', '#c98a00', '#d0202f', '#1d63c9', '#15803d', '#d9480f', '#8632dd'], dark: false },
};
const WB_INK = ['Grundfarbe', 'Gelb', 'Rot', 'Blau', 'Grün', 'Orange', 'Lila'];
const WB_LINES = [{ v: 'leer', l: 'Leer' }, { v: 'karo', l: 'Kariert' }, { v: 'linien', l: 'Liniert' }, { v: 'schreib', l: 'Schreiblinien' }, { v: 'punkte', l: 'Punkte' }, { v: 'koord', l: 'Koordinatensystem' }, { v: 'strahl', l: 'Zahlenstrahl' }, { v: 'noten', l: 'Notenlinien' }];

const WB = {
  W: 1600, H: 900,
  // Aus rohen Punkten [x, y, Druck] eine glatte, dichte Linie machen
  smooth(raw, press) {
    const n = raw.length, out = []; let lx = NaN, ly = NaN;
    const put = (x, y, q, end) => { if (!end && Math.hypot(x - lx, y - ly) < 1.7) return; lx = x; ly = y; out.push(Math.round(x * 10) / 10, Math.round(y * 10) / 10); if (press) out.push(Math.round(q * 100) / 100); };
    if (!n) return out; put(raw[0][0], raw[0][1], raw[0][2], true); if (n === 1) return out;
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], seg = (a, b) => { const k = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 7); for (let i = 1; i <= k; i++) { const t = i / k; put(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t); } };
    let m = mid(raw[0], raw[1]); seg(raw[0], m);
    for (let i = 1; i < n - 1; i++) { const c = raw[i], e = mid(c, raw[i + 1]), k = Math.max(1, Math.ceil((Math.hypot(c[0] - m[0], c[1] - m[1]) + Math.hypot(e[0] - c[0], e[1] - c[1])) / 7)); for (let j = 1; j <= k; j++) { const t = j / k, u = 1 - t; put(u * u * m[0] + 2 * u * t * c[0] + t * t * e[0], u * u * m[1] + 2 * u * t * c[1] + t * t * e[1], u * u * m[2] + 2 * u * t * c[2] + t * t * e[2]); } m = e; }
    const z = raw[n - 1]; seg(m, z); put(z[0], z[1], z[2], true); return out;
  },
  // Eckpunkte zu einem dichten Linienzug (damit der Schwamm auch Formen teilen kann)
  poly(pts, closed) { const out = [], l = closed ? [...pts, pts[0]] : pts; l.forEach((b, i) => { if (!i) { out.push(b[0], b[1]); return; } const a = l[i - 1], k = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 8)); for (let j = 1; j <= k; j++) out.push(Math.round((a[0] + (b[0] - a[0]) * j / k) * 10) / 10, Math.round((a[1] + (b[1] - a[1]) * j / k) * 10) / 10); }); return out; },
  oval(cx, cy, rx, ry) { const n = Math.max(24, Math.ceil((rx + ry) * 3.2 / 8)), out = []; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i / n * 2 * Math.PI; out.push(Math.round((cx + rx * Math.cos(a)) * 10) / 10, Math.round((cy + ry * Math.sin(a)) * 10) / 10); } return out; },
  press: (q) => 0.32 + 1.15 * q,
  stroke(g, o, L) {
    const p = o.p, k = o.v ? 3 : 2, n = p.length / k; if (!n) return; g.save(); g.strokeStyle = g.fillStyle = L.ink[o.c] || L.ink[0]; g.lineCap = g.lineJoin = 'round'; if (o.m) g.globalAlpha = L.mk;
    if (n === 1) { g.beginPath(); g.arc(p[0], p[1], o.w / 2 * (o.v ? Math.max(0.6, WB.press(p[2])) : 1.15), 0, 7); g.fill(); } else if (o.v) for (let i = 1; i < n; i++) { g.lineWidth = o.w * WB.press((p[i * 3 - 1] + p[i * 3 + 2]) / 2); g.beginPath(); g.moveTo(p[i * 3 - 3], p[i * 3 - 2]); g.lineTo(p[i * 3], p[i * 3 + 1]); g.stroke(); } else { g.lineWidth = o.w; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 1; i < n; i++) g.lineTo(p[i * 2], p[i * 2 + 1]); g.stroke(); }
    g.restore();
  },
  font: (z) => `620 ${z}px Figtree, system-ui, sans-serif`,
  _c: null,
  size(o) { if (!WB._c) WB._c = document.createElement('canvas').getContext('2d'); WB._c.font = WB.font(o.z); const l = String(o.s).split('\n'); return { w: Math.max(10, ...l.map((x) => WB._c.measureText(x).width)), h: l.length * o.z * 1.22 }; },
  im: new Map(),
  img(k, src, cb) { let i = WB.im.get(k); if (!i && src) { i = new Image(); i.src = src; WB.im.set(k, i); } if (i && !i.complete && cb) i.addEventListener('load', cb, { once: true }); return i && i.complete && i.naturalWidth ? i : null; },
  obj(g, o, L, P, cb) {
    if (o.t === 's') WB.stroke(g, o, L);
    else if (o.t === 't') { g.save(); g.fillStyle = L.ink[o.c] || L.ink[0]; g.font = WB.font(o.z); g.textBaseline = 'alphabetic'; String(o.s).split('\n').forEach((x, i) => g.fillText(x, o.x, o.y + o.z * (0.93 + i * 1.22))); g.restore(); }
    else if (o.t === 'i') { const i = WB.img(o.k, P.im && P.im[o.k], cb); if (i) g.drawImage(i, o.x, o.y, o.w, o.h); else { g.save(); g.fillStyle = L.line; g.fillRect(o.x, o.y, o.w, o.h); g.restore(); } }
  },
  _b: new WeakMap(),
  bb(o) {
    let b = WB._b.get(o); if (b) return b;
    if (o.t === 's') { const k = o.v ? 3 : 2, p = o.p; let a = 1e9, c = 1e9, d = -1e9, e = -1e9; for (let i = 0; i < p.length; i += k) { if (p[i] < a) a = p[i]; if (p[i] > d) d = p[i]; if (p[i + 1] < c) c = p[i + 1]; if (p[i + 1] > e) e = p[i + 1]; } const h = o.w / 2; b = [a - h, c - h, d + h, e + h]; } else if (o.t === 't') { const s = WB.size(o); b = [o.x, o.y, o.x + s.w, o.y + s.h]; } else b = [o.x, o.y, o.x + o.w, o.y + o.h];
    WB._b.set(o, b); return b;
  },
  // Was muss auf das Bild? Die ganze Tafel und alles, was darüber hinausragt
  box(P) { const b = [0, 0, WB.W, WB.H]; P.o.forEach((o) => { const q = WB.bb(o); b[0] = Math.min(b[0], q[0] - 24); b[1] = Math.min(b[1], q[1] - 24); b[2] = Math.max(b[2], q[2] + 24); b[3] = Math.max(b[3], q[3] + 24); }); return b; },
  lines(g, ln, L, r, s) {
    if (!ln || ln === 'leer') return; const lw = Math.max(1.6, 1 / s), S0 = (v, st) => Math.floor(v / st) * st, H = (y, a = r[0], b = r[2]) => { g.moveTo(a, y); g.lineTo(b, y); }, V = (x, a = r[1], b = r[3]) => { g.moveTo(x, a); g.lineTo(x, b); }; g.save(); g.strokeStyle = g.fillStyle = L.line; g.lineWidth = lw; g.beginPath();
    if (ln === 'karo' || ln === 'koord') { for (let x = S0(r[0], 50); x <= r[2]; x += 50) V(x); for (let y = S0(r[1], 50); y <= r[3]; y += 50) H(y); g.stroke(); }
    if (ln === 'linien') { for (let y = S0(r[1], 75); y <= r[3]; y += 75) H(y); g.stroke(); }
    if (ln === 'punkte') { for (let x = S0(r[0], 50); x <= r[2]; x += 50) for (let y = S0(r[1], 50); y <= r[3]; y += 50) { g.moveTo(x + 2.6, y); g.arc(x, y, 2.6, 0, 7); } g.fillStyle = L.ax; g.globalAlpha = 0.5; g.fill(); }
    if (ln === 'schreib') { for (let y = S0(r[1], 225) - 225; y <= r[3]; y += 225) { g.fillStyle = L.line; g.globalAlpha = 0.55; g.fillRect(r[0], y + 90, r[2] - r[0], 50); g.globalAlpha = 1; [40, 90, 140, 190].forEach((d) => H(y + d)); } g.stroke(); }
    if (ln === 'noten') { for (let y = S0(r[1], 225) - 225; y <= r[3]; y += 225) for (let i = 0; i < 5; i++) H(y + 68 + i * 22); g.strokeStyle = L.ax; g.globalAlpha = 0.7; g.stroke(); }
    if (ln === 'koord' || ln === 'strahl') {
      g.strokeStyle = g.fillStyle = L.ax; g.lineWidth = 4; g.lineCap = 'round'; g.font = '600 25px Figtree, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'top'; g.beginPath(); const tip = (x, y, a, b) => { g.moveTo(x - 16 * a - 9 * b, y - 16 * b - 9 * a); g.lineTo(x, y); g.lineTo(x - 16 * a + 9 * b, y - 16 * b + 9 * a); };
      if (ln === 'koord') { H(450, 60, 1540); V(800, 40, 860); tip(1540, 450, 1, 0); g.moveTo(791, 56); g.lineTo(800, 40); g.lineTo(809, 56); g.stroke(); g.lineWidth = 3; g.beginPath(); for (let i = -7; i <= 7; i++) if (i) { V(800 + i * 100, 443, 457); g.fillText(String(i).replace('-', '−'), 800 + i * 100, 464); } for (let i = -3; i <= 3; i++) if (i) { H(450 - i * 100, 793, 807); g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(String(i).replace('-', '−'), 784, 450 - i * 100); } g.stroke(); g.textAlign = 'left'; g.fillText('x', 1530, 418); g.fillText('y', 822, 48); } else { H(450, 60, 1540); tip(1540, 450, 1, 0); for (let i = 0; i <= 10; i++) { V(100 + i * 138, 432, 468); g.fillText(String(i), 100 + i * 138, 482); } g.stroke(); g.lineWidth = 2.5; g.beginPath(); for (let i = 0; i < 100; i++) if (i % 10) V(100 + i * 13.8, i % 5 ? 442 : 437, i % 5 ? 458 : 463); g.stroke(); }
    }
    g.restore();
  },
  // Seite malen. g ist schon so eingestellt, dass eine Einheit eine Tafel-Einheit ist, r ist der sichtbare Ausschnitt
  page(g, P, L, r, s, o = {}) { if (!o.clear) { g.fillStyle = L.bg; g.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]); } WB.lines(g, P.l, L, r, s); P.o.forEach((x) => { if (o.skip && o.skip.has(x)) return; const b = WB.bb(x); if (b[2] < r[0] || b[0] > r[2] || b[3] < r[1] || b[1] > r[3]) return; WB.obj(g, x, L, P, o.cb); }); if (o.cover != null && o.cover < r[3]) { g.fillStyle = L.cover; g.fillRect(r[0], o.cover, r[2] - r[0], r[3] - o.cover); } },
  // Bild einer Seite als Canvas, auf eine Breite gebracht
  pic(P, look, w, o = {}) { const L = WB_LOOK[look] || WB_LOOK.gruen, b = WB.box(P), s = w / (b[2] - b[0]), c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round((b[3] - b[1]) * s); const g = c.getContext('2d'); g.setTransform(s, 0, 0, s, -b[0] * s, -b[1] * s); WB.page(g, P, L, b, s, o); return c; },
  // Fläche an ihre Größe anpassen
  fit(c) { const d = Math.min(2, window.devicePixelRatio || 1), w = Math.round(c.clientWidth * d), h = Math.round(c.clientHeight * d); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return d; },
  // Beamer: T = { look, l, o, im, cover }, dazu live die Striche, die gerade entstehen
  screen(root, T, live) {
    const a = root && root.querySelector('.wb-a'), z = root && root.querySelector('.wb-z'); if (!a || !T) return; const L = WB_LOOK[T.look] || WB_LOOK.gruen, d = WB.fit(a); WB.fit(z); const W = a.width, H = a.height; if (!W || !H) return; const b = WB.box(T), s = Math.min(W / (b[2] - b[0]), H / (b[3] - b[1])), x = (W - (b[2] - b[0]) * s) / 2 - b[0] * s, y = (H - (b[3] - b[1]) * s) / 2 - b[1] * s, r = [-x / s, -y / s, (W - x) / s, (H - y) / s];
    if (!live) { const g = a.getContext('2d'); g.setTransform(s, 0, 0, s, x, y); WB.page(g, T, L, r, s, { cover: T.cover, cb: () => WB.screen(root, T) }); }
    const g = z.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.setTransform(s, 0, 0, s, x, y); (live || []).forEach((o) => { if (T.cover == null || WB.bb(o)[1] < T.cover) WB.stroke(g, o, L); }); return d;
  },
};
