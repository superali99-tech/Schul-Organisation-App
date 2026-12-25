/* Schulplan Max – Digitale Tafel: schreiben, zeichnen, mehrere Seiten, gleichzeitig auf dem Beamer. Die Tafeln liegen auf diesem Gerät. */
'use strict';

const WB_TOOLS = [{ v: 'stift', l: 'Stift', i: 'pen', k: 'p' }, { v: 'marker', l: 'Marker', i: 'highlighter', k: 'm' }, { v: 'schwamm', l: 'Schwamm', i: 'eraser', k: 'e' }, { v: 'wahl', l: 'Auswählen', i: 'lasso', k: 'a' }, { v: 'form', l: 'Formen', i: 'shapes', k: 'f' }, { v: 'text', l: 'Text', i: 'type', k: 't' }];
const WB_FORMS = [{ v: 'linie', l: 'Linie', i: 'slash' }, { v: 'pfeil', l: 'Pfeil', i: 'arrow-up-right' }, { v: 'eck', l: 'Rechteck', i: 'square' }, { v: 'kreis', l: 'Kreis', i: 'circle' }, { v: 'drei', l: 'Dreieck', i: 'triangle' }];
const WB_WIDE = { stift: [4, 7.5, 14], marker: [24, 42, 70], schwamm: [16, 40, 90], form: [4, 7.5, 14], text: [42, 66, 104] };

const MxBoard = {
  cur: null, tool: 'stift', pen: false, finger: false, on: false, sel: new Set(), ops: new Map(), tp: new Map(), th: new Map(), skip: null, ed: null,
  st() { const s = Max.part('boards', { list: [] }); s.list = s.list || []; s.o = s.o || { bg: 'gruen', ln: 'leer', bar: 'unten', many: false, t: {} }; s.o.t = s.o.t || {}; return s; },
  t(k = MxBoard.tool) { const t = MxBoard.st().o.t; t[k] = t[k] || { c: k === 'marker' ? 1 : 0, w: 1, f: 'linie' }; return t[k]; },
  get: (id) => MxBoard.st().list.find((b) => b.id === id),
  name: (b) => b.n || (b.on && cls(b.on.c) ? mxList([cName(b.on.c), b.on.s ? subName(b.on.s) : '']) : 'Tafel'),
  day: (b) => (b.on && b.on.d) || b.at.slice(0, 10),
  look: () => WB_LOOK[(MxBoard.cur && MxBoard.cur.b.bg) || 'gruen'] || WB_LOOK.gruen,
  // Läuft gerade eine Stunde, gehört die Tafel dazu
  now_() { const { cur } = nowNext(), l = cur && cur.l; return l && cls(l.classId) ? { k: 'lesson', d: today(), p: l.period, c: l.classId, s: l.subjectId || '' } : null; },
  make(on) { const s = MxBoard.st(), b = { id: uid(), n: '', on: on || null, at: new Date(now()).toISOString(), bg: s.o.bg, pg: 1, k: 0 }; s.list.push(b); save(); return b; },
  async load(id) { const r = await MxDB.get('kv', 'board:' + id).catch(() => null); return r && r.p && r.p.length ? { p: r.p, im: r.im || {} } : { p: [{ l: MxBoard.st().o.ln, o: [] }], im: {} }; },
  pg: () => MxBoard.cur.rec.p[MxBoard.cur.pi],
  hist() { const c = MxBoard.cur, p = MxBoard.pg(); let h = c.H.get(p); if (!h) { h = { u: [], r: [] }; c.H.set(p, h); } return h; },
  set(list, from) { const h = MxBoard.hist(), p = MxBoard.pg(); h.u.push(from || p.o); if (h.u.length > 80) h.u.shift(); h.r = []; p.o = list; MxBoard.changed(); },
  // Einen Strich dazunehmen, ohne alles neu zu malen
  add(o) { MxBoard.set([...MxBoard.pg().o, o]); const c = MxBoard.cur, a = document.querySelector('#wb-mid .wb-a'); if (!a) return; const d = WB.fit(a), g = a.getContext('2d'); g.setTransform(c.v.s * d, 0, 0, c.v.s * d, c.v.x * d, c.v.y * d); WB.obj(g, o, MxBoard.look(), { im: c.rec.im }, MxBoard.draw); },
  changed() { const c = MxBoard.cur; if (!c.dirty) { c.dirty = true; if (!c.seen) { c.seen = true; c.b.at = new Date(now()).toISOString(); save(); } } clearTimeout(MxBoard._s); MxBoard._s = setTimeout(MxBoard.flush, 900); MxBoard.keys(); MxBoard.cast(); },
  async flush() {
    const c = MxBoard.cur; if (!c || !c.dirty || !c.rec) return; c.dirty = false; clearTimeout(MxBoard._s); const used = new Set(c.rec.p.flatMap((p) => p.o.filter((o) => o.t === 'i').map((o) => o.k))), im = Object.fromEntries(Object.entries(c.rec.im).filter(([k]) => used.has(k)));
    c.b.pg = c.rec.p.length; c.b.k = sum(c.rec.p.map((p) => p.o.length)); try { await MxDB.set('kv', 'board:' + c.id, { p: c.rec.p.map((p) => ({ l: p.l, o: p.o })), im }); const P = { ...(c.rec.p.find((p) => p.o.length) || c.rec.p[0]), im }, th = WB.pic(P, c.b.bg, 480).toDataURL('image/jpeg', 0.82); MxBoard.th.set(c.id, th); await MxDB.set('kv', 'boardth:' + c.id, th); MxDB.keep(); } catch (e) { console.error(e); UI.toast('Der Speicher auf diesem Gerät ist voll. Die Tafel ist nicht gesichert.', { type: 'err', ms: 6000 }); }
  },
  remove(ids) { const s = MxBoard.st(), old = s.list.filter((b) => ids.includes(b.id)); s.list = s.list.filter((b) => !ids.includes(b.id)); save(); setTimeout(() => ids.forEach((id) => { if (!MxBoard.get(id)) { MxDB.del('kv', 'board:' + id).catch(() => {}); MxDB.del('kv', 'boardth:' + id).catch(() => {}); } }), 9000); return () => { s.list.push(...old); save(); App.refresh(); }; },

  // ------------------------------------------------ Ausschnitt und Malen
  space_() { const q = (i) => { const e = document.getElementById(i); return e ? e.getBoundingClientRect() : { width: 0, height: 0 }; }, m = q('wb-mid'), b = q('wb-bar'), side = MxBoard.side(); return { w: m.width, h: m.height, t: q('wb-top').height, b: side ? 12 : b.height + 14, l: side === 'links' ? b.width + 14 : 0, r: side === 'rechts' ? b.width + 14 : 0 }; },
  side: () => { const b = MxBoard.st().o.bar; return window.innerWidth >= 900 && b !== 'unten' ? b : ''; },
  fit() { const c = MxBoard.cur, q = MxBoard.space_(); if (!c || !q.w) return; const w = q.w - q.l - q.r, h = q.h - q.t - q.b, s = q.w < 640 && q.h > q.w ? w / 900 : Math.min(w / WB.W, h / WB.H); c.v = { s, x: q.l + w / 2 - 800 * s, y: q.t + h / 2 - 450 * s }; c.f = s; MxBoard.keys(); },
  rect() { const m = document.getElementById('wb-mid'), v = MxBoard.cur.v; return [-v.x / v.s, -v.y / v.s, (m.clientWidth - v.x) / v.s, (m.clientHeight - v.y) / v.s]; },
  vir: (x, y) => { const v = MxBoard.cur.v; return [(x - v.x) / v.s, (y - v.y) / v.s]; },
  zoom(s, x, y) { const c = MxBoard.cur, v = c.v, n = clamp(s, c.f * 0.5, c.f * 9), k = n / v.s; c.v = { s: n, x: x - (x - v.x) * k, y: y - (y - v.y) * k }; MxBoard.keys(); MxBoard.draw(); },
  draw() { if (!MxBoard._d) MxBoard._d = requestAnimationFrame(MxBoard.paint); },
  paint() {
    MxBoard._d = 0; const m = document.getElementById('wb-mid'), c = MxBoard.cur; if (!m || !c || !c.rec || !c.v) return; const a = m.querySelector('.wb-a'), d = WB.fit(a), v = c.v, g = a.getContext('2d'), P = MxBoard.pg(); g.setTransform(v.s * d, 0, 0, v.s * d, v.x * d, v.y * d); WB.page(g, { l: P.l, o: P.o, im: c.rec.im }, MxBoard.look(), MxBoard.rect(), v.s, { skip: MxBoard.skip, cb: MxBoard.draw }); MxBoard.over(); MxBoard.cover(); MxBoard.place();
  },
  over() { if (!MxBoard._o) MxBoard._o = requestAnimationFrame(MxBoard.top_); },
  // Obere Fläche: was gerade entsteht, der Rahmen der Auswahl und der Schwamm
  top_() {
    MxBoard._o = 0; const m = document.getElementById('wb-mid'), c = MxBoard.cur; if (!m || !c || !c.rec || !c.v) return; const z = m.querySelector('.wb-z'), d = WB.fit(z), v = c.v, g = z.getContext('2d'), L = MxBoard.look(), live = []; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, z.width, z.height); const T = () => g.setTransform(v.s * d, 0, 0, v.s * d, v.x * d, v.y * d); T(); let f = null;
    MxBoard.ops.forEach((q) => { const o = MxBoard.obj_(q); if (o) { WB.stroke(g, o, L); live.push(o); } if (q.k === 'wisch') { g.beginPath(); g.arc(q.x, q.y, q.r, 0, 7); g.lineWidth = 2 / v.s; g.strokeStyle = L.ax; g.fillStyle = L.line; g.fill(); g.stroke(); } if (q.k === 'wahl') f = q; });
    if (f && f.m === 'band') { g.strokeStyle = L.ax; g.fillStyle = L.line; g.lineWidth = 2 / v.s; g.setLineDash([10 / v.s, 7 / v.s]); g.beginPath(); g.rect(Math.min(f.a[0], f.b[0]), Math.min(f.a[1], f.b[1]), Math.abs(f.a[0] - f.b[0]), Math.abs(f.a[1] - f.b[1])); g.fill(); g.stroke(); g.setLineDash([]); }
    if (MxBoard.sel.size) { const X = f && f.X ? f.X : null, l = [...MxBoard.sel]; if (X) l.forEach((o) => WB.obj(g, MxBoard.map(o, X), L, { im: c.rec.im }, MxBoard.over)); const b = MxBoard.sbox(X), p = 10 / v.s, h = 7 / v.s; g.strokeStyle = L.dark ? '#ffd23f' : '#14181d'; g.fillStyle = L.dark ? '#ffd23f' : '#14181d'; g.lineWidth = 2.5 / v.s; g.strokeRect(b[0] - p, b[1] - p, b[2] - b[0] + 2 * p, b[3] - b[1] + 2 * p); [[b[0] - p, b[1] - p], [b[2] + p, b[1] - p], [b[0] - p, b[3] + p], [b[2] + p, b[3] + p]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, h, 0, 7); g.fill(); }); }
    if (MxBoard.on && (live.length || MxBoard._lv)) { MxBoard._lv = live.length; MxBeamer.strokes(live); }
  },
  // Aus einem laufenden Vorgang das Objekt machen, das er ergibt
  obj_(q) { if (q.k === 'strich') { if (q.shape) return { ...q.o, v: 0, p: q.shape }; const raw = q.tip ? [...q.raw, q.tip] : q.raw; return { ...q.o, p: WB.smooth(raw, q.o.v) }; } if (q.k === 'form') { const p = MxBoard.shape(q.f, q.a, q.b); return p ? { ...q.o, p } : null; } return null; },

  // ------------------------------------------------ Formen
  shape(f, a, b) {
    let w = b[0] - a[0], h = b[1] - a[1]; const D = Math.hypot(w, h); if (D < 8) return null;
    if (f === 'linie' || f === 'pfeil') { const an = Math.atan2(h, w), sn = Math.round(an / (Math.PI / 4)) * Math.PI / 4, k = Math.abs(an - sn) < 0.055 ? sn : an, e = [a[0] + D * Math.cos(k), a[1] + D * Math.sin(k)]; if (f === 'linie') return WB.poly([a, e]); const l = clamp(D * 0.22, 22, 58), H = (q) => [e[0] - l * Math.cos(k + q), e[1] - l * Math.sin(k + q)]; return WB.poly([a, e, H(0.48), e, H(-0.48)]); }
    const m = Math.max(Math.abs(w), Math.abs(h)); if (Math.abs(Math.abs(w) - Math.abs(h)) < 0.07 * m && f !== 'drei') { w = Math.sign(w || 1) * m; h = Math.sign(h || 1) * m; } const x = a[0] + w, y = a[1] + h;
    if (f === 'eck') return WB.poly([a, [x, a[1]], [x, y], [a[0], y]], true); if (f === 'drei') return WB.poly([[a[0] + w / 2, a[1]], [x, y], [a[0], y]], true); return WB.oval(a[0] + w / 2, a[1] + h / 2, Math.abs(w) / 2, Math.abs(h) / 2);
  },
  // Stift kurz still halten: aus der Zeichnung wird eine saubere Form
  guess(raw) {
    const n = raw.length; if (n < 5) return null; const D2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), a = raw[0], z = raw[n - 1]; let L = 0; for (let i = 1; i < n; i++) L += D2(raw[i], raw[i - 1]); const X = raw.map((p) => p[0]), Y = raw.map((p) => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), D = Math.hypot(x1 - x0, y1 - y0), gap = D2(a, z); if (D < 34) return null;
    const sd = (p, u, w) => { const q = D2(u, w); return q < 1e-6 ? D2(p, u) : Math.abs((w[0] - u[0]) * (u[1] - p[1]) - (u[0] - p[0]) * (w[1] - u[1])) / q; };
    if (gap > 0.72 * L && Math.max(...raw.map((p) => sd(p, a, z))) < 0.085 * gap) { const p = MxBoard.shape('linie', a, z); return p && { k: 'linie', p }; }
    if (gap > 0.3 * D && gap > 0.16 * L) return null; const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2, ry = (y1 - y0) / 2; if (Math.min(rx, ry) < 0.12 * Math.max(rx, ry)) return null;
    const dev = avg(raw.map((p) => Math.abs(Math.hypot((p[0] - cx) / rx, (p[1] - cy) / ry) - 1))); if (dev < 0.085) { const r = (rx + ry) / 2, e = Math.abs(rx - ry) < 0.17 * Math.max(rx, ry); return { k: 'kreis', p: e ? WB.oval(cx, cy, r, r) : WB.oval(cx, cy, rx, ry) }; }
    // Ecken suchen (Linienzug vereinfachen), angefangen am entferntesten Punkt
    let far = 0; raw.forEach((p, i) => { if (D2(p, [cx, cy]) > D2(raw[far], [cx, cy])) far = i; }); const l = [...raw.slice(far), ...raw.slice(0, far + 1)], keep = new Set([0, l.length - 1]), cut = (i, j) => { let m = 0, k = -1; for (let q = i + 1; q < j; q++) { const e = sd(l[q], l[i], l[j]); if (e > m) { m = e; k = q; } } if (m > 0.09 * D) { keep.add(k); cut(i, k); cut(k, j); } }; cut(0, l.length - 1);
    let C = [...keep].sort((p, q) => p - q).slice(0, -1).map((i) => l[i]); C = C.filter((p, i) => D2(p, C[(i + 1) % C.length]) > 0.16 * D); if (C.length === 3) return { k: 'drei', p: WB.poly(C, true) };
    if (C.length === 4) { const B = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], near = B.every((b) => C.some((p) => D2(p, b) < 0.2 * D)); if (!near) return { k: 'eck', p: WB.poly(C, true) }; const s = Math.max(rx, ry), q = Math.abs(rx - ry) < 0.13 * s ? (rx + ry) / 2 : 0, U = q || rx, V = q || ry; return { k: 'eck', p: WB.poly([[cx - U, cy - V], [cx + U, cy - V], [cx + U, cy + V], [cx - U, cy + V]], true) }; }
    return C.length === 5 || C.length === 6 ? { k: 'eck', p: WB.poly(C, true) } : dev < 0.13 ? { k: 'kreis', p: WB.oval(cx, cy, rx, ry) } : null;
  },

  // ------------------------------------------------ Schwamm: nimmt nur weg, worüber er fährt
  wipe(list, x0, y0, x1, y1, r) {
    let hit = false; const dx = x1 - x0, dy = y1 - y0, q = dx * dx + dy * dy, ds = (x, y) => { const t = q ? clamp(((x - x0) * dx + (y - y0) * dy) / q, 0, 1) : 0; return Math.hypot(x - x0 - t * dx, y - y0 - t * dy); }, out = [];
    list.forEach((o) => {
      const b = WB.bb(o); if (Math.max(x0, x1) + r < b[0] || Math.min(x0, x1) - r > b[2] || Math.max(y0, y1) + r < b[1] || Math.min(y0, y1) - r > b[3]) { out.push(o); return; }
      if (o.t === 't') { const cx = clamp(x1, b[0], b[2]), cy = clamp(y1, b[1], b[3]); if (Math.hypot(cx - x1, cy - y1) < r * 0.6) hit = true; else out.push(o); return; } if (o.t !== 's') { out.push(o); return; }
      const k = o.v ? 3 : 2, R = r + o.w * 0.25, runs = []; let run = null, cut = false; for (let i = 0; i < o.p.length; i += k) { if (ds(o.p[i], o.p[i + 1]) < R) { cut = true; run = null; } else { if (!run) runs.push(run = []); run.push(...o.p.slice(i, i + k)); } }
      if (!cut) { out.push(o); return; } hit = true; runs.forEach((p) => { if (p.length > k * 2) out.push({ ...o, p }); });
    });
    return hit ? out : list;
  },

  // ------------------------------------------------ Auswahl
  map(o, X) { const f = (x, y) => [X.ox + (x - X.ox) * X.s + X.dx, X.oy + (y - X.oy) * X.s + X.dy], R = (n) => Math.round(n * 10) / 10; if (o.t === 's') { const k = o.v ? 3 : 2, p = o.p.slice(); for (let i = 0; i < p.length; i += k) { const q = f(p[i], p[i + 1]); p[i] = R(q[0]); p[i + 1] = R(q[1]); } return { ...o, p, w: R(o.w * X.s) }; } const [x, y] = f(o.x, o.y); return o.t === 't' ? { ...o, x: R(x), y: R(y), z: R(o.z * X.s) } : { ...o, x: R(x), y: R(y), w: R(o.w * X.s), h: R(o.h * X.s) }; },
  sbox(X) { const b = [1e9, 1e9, -1e9, -1e9]; MxBoard.sel.forEach((o) => { const q = WB.bb(X ? MxBoard.map(o, X) : o); b[0] = Math.min(b[0], q[0]); b[1] = Math.min(b[1], q[1]); b[2] = Math.max(b[2], q[2]); b[3] = Math.max(b[3], q[3]); }); return b; },
  hit(P, tol) { const l = MxBoard.pg().o; for (let i = l.length - 1; i >= 0; i--) { const o = l[i], b = WB.bb(o); if (P[0] < b[0] - tol || P[0] > b[2] + tol || P[1] < b[1] - tol || P[1] > b[3] + tol) continue; if (o.t !== 's') return o; const k = o.v ? 3 : 2; for (let j = 0; j < o.p.length; j += k) if (Math.hypot(o.p[j] - P[0], o.p[j + 1] - P[1]) < o.w / 2 + tol) return o; } return null; },
  pick(l) { MxBoard.sel = new Set(l); MxBoard.ui(); MxBoard.over(); },
  // Ausgewähltes durch neue Fassungen ersetzen
  swap(fn) { const s = MxBoard.sel, neu = new Set(); const l = MxBoard.pg().o.map((o) => { if (!s.has(o)) return o; const n = fn(o); neu.add(n); return n; }); MxBoard.set(l); MxBoard.sel = neu; MxBoard.draw(); },
  del() { const s = MxBoard.sel; if (!s.size) return; MxBoard.set(MxBoard.pg().o.filter((o) => !s.has(o))); MxBoard.pick([]); MxBoard.draw(); },
  dup() { const l = [...MxBoard.sel].map((o) => MxBoard.map(o, { ox: 0, oy: 0, s: 1, dx: 40, dy: 40 })); if (!l.length) return; MxBoard.set([...MxBoard.pg().o, ...l]); MxBoard.pick(l); MxBoard.draw(); },

  // ------------------------------------------------ Finger, Stift und Maus
  begin(T, P, e) {
    const t = MxBoard.t(T), v = MxBoard.cur.v;
    if (T === 'stift' || T === 'marker') { if (MxBoard.sel.size) MxBoard.pick([]); const pr = e.pointerType === 'pen' && T === 'stift'; return { k: 'strich', raw: [[P[0], P[1], pr ? e.pressure || 0.5 : 0.5]], o: { t: 's', c: t.c, w: WB_WIDE[T][t.w], m: T === 'marker' ? 1 : 0, v: pr ? 1 : 0 } }; }
    if (T === 'schwamm') { const r = WB_WIDE.schwamm[t.w] * MxBoard.cur.f / v.s, q = { k: 'wisch', from: MxBoard.pg().o, x: P[0], y: P[1], r }; MxBoard.rub(q, P); return q; }
    if (T === 'form') return { k: 'form', f: t.f, a: P, b: P, o: { t: 's', c: t.c, w: WB_WIDE.form[t.w], m: 0, v: 0 } };
    if (T === 'text') return { k: 'text', a: P };
    if (MxBoard.sel.size) { const b = MxBoard.sbox(), p = 10 / v.s, H = [[b[0] - p, b[1] - p, b[2], b[3]], [b[2] + p, b[1] - p, b[0], b[3]], [b[0] - p, b[3] + p, b[2], b[1]], [b[2] + p, b[3] + p, b[0], b[1]]].find((h) => Math.hypot(h[0] - P[0], h[1] - P[1]) < 24 / v.s); if (H) return { k: 'wahl', m: 'scale', a: P, H }; if (P[0] > b[0] - p && P[0] < b[2] + p && P[1] > b[1] - p && P[1] < b[3] + p) return { k: 'wahl', m: 'move', a: P, again: true }; }
    const o = MxBoard.hit(P, 12 / v.s); if (o) { MxBoard.pick([o]); return { k: 'wahl', m: 'move', a: P }; } if (MxBoard.sel.size) MxBoard.pick([]); return { k: 'wahl', m: 'band', a: P, b: P };
  },
  rub(q, P) { const p = MxBoard.pg(), l = MxBoard.wipe(p.o, q.x, q.y, P[0], P[1], q.r); q.x = P[0]; q.y = P[1]; if (l !== p.o) { p.o = l; MxBoard.draw(); } else MxBoard.over(); },
  xy(e) { const r = document.getElementById('wb-mid').getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; },
  down(e) {
    const c = MxBoard.cur; if (!c || !c.rec || !c.v) return; e.preventDefault(); if (MxBoard.ed) { MxBoard.ed.blur(); return; } const el = e.currentTarget, [x, y] = MxBoard.xy(e), touch = e.pointerType === 'touch', many = MxBoard.st().o.many; try { el.setPointerCapture(e.pointerId); } catch (q) { /* nur im Test */ }
    if (e.pointerType === 'pen') MxBoard.pen = true; if (touch) { if (e.isPrimary) MxBoard.tp.clear(); MxBoard.tp.set(e.pointerId, { x, y }); if (!many && MxBoard.tp.size === 2) { MxBoard.pinch0(); return; } if (!many && (MxBoard.tp.size > 2 || MxBoard.hold)) return; }
    if (e.button === 1 || MxBoard.space || (touch && MxBoard.pen && !MxBoard.finger && !many)) { MxBoard.ops.set(e.pointerId, { k: 'pan', x, y, v: { ...c.v } }); return; }
    const T = e.button === 5 || (e.buttons & 32) || e.button === 2 ? 'schwamm' : MxBoard.tool, q = MxBoard.begin(T, MxBoard.vir(x, y), e); Object.assign(q, { touch, t: performance.now(), sx: x, sy: y, far: 0 }); MxBoard.ops.set(e.pointerId, q); if (q.k === 'strich') MxBoard.still(q, x, y); MxBoard.over();
  },
  // Wartet, ob der Stift am Ende still steht
  still(q, x, y) { clearTimeout(q.h); q.hx = x; q.hy = y; q.h = setTimeout(() => { if (q.shape || q.o.m || ![...MxBoard.ops.values()].includes(q)) return; const g = MxBoard.guess(q.tip ? [...q.raw, q.tip] : q.raw); if (!g) return; q.shape = g.p; q.sk = g.k; Native.call('vibrate', 12); MxBoard.over(); }, 560); },
  move(e) {
    const c = MxBoard.cur; if (!c || !c.rec) return; const [x, y] = MxBoard.xy(e); if (e.pointerType === 'touch' && MxBoard.tp.has(e.pointerId)) { const p = MxBoard.tp.get(e.pointerId); p.x = x; p.y = y; if (MxBoard.pi) { MxBoard.pinch(); return; } }
    const q = MxBoard.ops.get(e.pointerId); if (!q) return; q.far = Math.max(q.far || 0, Math.hypot(x - q.sx, y - q.sy)); const P = MxBoard.vir(x, y);
    if (q.k === 'pan') { c.v = { ...q.v, x: q.v.x + x - q.x, y: q.v.y + y - q.y }; MxBoard.draw(); return; }
    if (q.k === 'strich') {
      if (q.shape) { if (q.sk === 'linie') { const s = MxBoard.shape('linie', q.raw[0], P); if (s) q.shape = s; } MxBoard.over(); return; } const pen = e.pointerType === 'pen', f = pen ? 0.8 : 0.62; let l = e.getCoalescedEvents ? e.getCoalescedEvents() : []; if (!l.length) l = [e];
      l.forEach((k) => { const [a, b] = MxBoard.xy(k), p = MxBoard.vir(a, b), z = q.raw[q.raw.length - 1], pr = q.o.v ? k.pressure || 0.5 : 0.5; q.tip = [p[0], p[1], pr]; if (Math.hypot(p[0] - z[0], p[1] - z[1]) * c.v.s < 1.1) return; q.raw.push([z[0] + (p[0] - z[0]) * f, z[1] + (p[1] - z[1]) * f, z[2] + (pr - z[2]) * 0.5]); }); if (Math.hypot(x - q.hx, y - q.hy) > 5) MxBoard.still(q, x, y);
    } else if (q.k === 'wisch') { MxBoard.rub(q, P); return; } else if (q.k === 'form') q.b = P; else if (q.k === 'wahl') {
      if (q.m === 'band') q.b = P; else if (q.far > 3) { if (!MxBoard.skip) { MxBoard.skip = MxBoard.sel; MxBoard.draw(); } if (q.m === 'move') q.X = { ox: 0, oy: 0, s: 1, dx: P[0] - q.a[0], dy: P[1] - q.a[1] }; else { const w = q.H[0] - q.H[2], h = q.H[1] - q.H[3], n = w * w + h * h; q.X = { ox: q.H[2], oy: q.H[3], dx: 0, dy: 0, s: clamp(((P[0] - q.H[2]) * w + (P[1] - q.H[3]) * h) / n, 0.12, 12) }; } }
    }
    MxBoard.over();
  },
  up(e) {
    MxBoard.tp.delete(e.pointerId); if (MxBoard.pi) { MxBoard.pinch1(); return; } if (!MxBoard.tp.size) MxBoard.hold = false; const q = MxBoard.ops.get(e.pointerId); if (!q) return; MxBoard.ops.delete(e.pointerId); if (e.type === 'pointercancel') { MxBoard.drop(q); return; } MxBoard.done(q, MxBoard.vir(...MxBoard.xy(e)));
  },
  drop(q) { clearTimeout(q.h); if (q.k === 'wisch' && MxBoard.pg().o !== q.from) { MxBoard.pg().o = q.from; MxBoard.draw(); } if (q.k === 'wahl') { MxBoard.skip = null; MxBoard.draw(); } MxBoard.over(); },
  done(q, P) {
    clearTimeout(q.h);
    if (q.k === 'strich' || q.k === 'form') { const o = MxBoard.obj_(q); if (o && o.p.length) MxBoard.add(o); } else if (q.k === 'wisch') { const l = MxBoard.pg().o; if (l !== q.from) { MxBoard.pg().o = q.from; MxBoard.set(l); } } else if (q.k === 'text') { if (q.far < 14) { const o = MxBoard.hit(P, 6); MxBoard.edit(o && o.t === 't' ? o : null, P); } } else if (q.k === 'wahl') {
      if (q.m === 'band') { const b = [Math.min(q.a[0], q.b[0]), Math.min(q.a[1], q.b[1]), Math.max(q.a[0], q.b[0]), Math.max(q.a[1], q.b[1])]; MxBoard.pick(MxBoard.pg().o.filter((o) => { const r = WB.bb(o), x = (r[0] + r[2]) / 2, y = (r[1] + r[3]) / 2; return x > b[0] && x < b[2] && y > b[1] && y < b[3]; })); } else if (q.X) { MxBoard.skip = null; MxBoard.swap((o) => MxBoard.map(o, q.X)); } else if (q.again && q.far < 6) { const [o] = MxBoard.sel; if (MxBoard.sel.size === 1 && o.t === 't') { MxBoard.pick([]); MxBoard.edit(o); } else { const h = MxBoard.hit(P, 12 / MxBoard.cur.v.s); MxBoard.pick(h ? [h] : []); } }
    }
    MxBoard.over();
  },
  // Zwei Finger: vergrößern und schieben. Kurz antippen macht den letzten Strich rückgängig
  pinch0() { const [a, b] = [...MxBoard.tp.values()]; MxBoard.ops.forEach((q, id) => { if (!q.touch) return; MxBoard.ops.delete(id); if (q.k === 'strich' && performance.now() - q.t > 450 && q.far > 60) MxBoard.done(q, [0, 0]); else MxBoard.drop(q); }); MxBoard.hold = true; MxBoard.pi = { d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, v: { ...MxBoard.cur.v }, t: performance.now(), far: 0 }; MxBoard.over(); },
  pinch() { const l = [...MxBoard.tp.values()]; if (l.length < 2) return; const [a, b] = l, p = MxBoard.pi, c = MxBoard.cur, d = Math.hypot(a.x - b.x, a.y - b.y), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, s = clamp(p.v.s * d / p.d, c.f * 0.5, c.f * 9), k = s / p.v.s; p.far = Math.max(p.far, Math.abs(d - p.d), Math.hypot(x - p.x, y - p.y)); c.v = { s, x: x - (p.x - p.v.x) * k, y: y - (p.y - p.v.y) * k }; MxBoard.draw(); },
  pinch1() { const p = MxBoard.pi, c = MxBoard.cur; MxBoard.pi = null; if (!MxBoard.tp.size) MxBoard.hold = false; if (p.far < 9 && performance.now() - p.t < 320) { c.v = p.v; MxBoard.undo(); return; } if (Math.abs(c.v.s / c.f - 1) < 0.06) MxBoard.fit(); MxBoard.keys(); MxBoard.draw(); },
  undo() { const h = MxBoard.hist(), p = MxBoard.pg(); if (!h.u.length) return; h.r.push(p.o); p.o = h.u.pop(); MxBoard.sel.clear(); MxBoard.changed(); MxBoard.ui(); MxBoard.draw(); },
  redo() { const h = MxBoard.hist(), p = MxBoard.pg(); if (!h.r.length) return; h.u.push(p.o); p.o = h.r.pop(); MxBoard.sel.clear(); MxBoard.changed(); MxBoard.ui(); MxBoard.draw(); },

  // ------------------------------------------------ Text und Bilder
  edit(o, P) {
    const m = document.getElementById('wb-mid'), t = MxBoard.t('text'), z = o ? o.z : WB_WIDE.text[t.w], q = o || { t: 't', x: Math.round(P[0]), y: Math.round(P[1] - z * 0.62), z, c: t.c, s: '' }, a = document.createElement('textarea'); a.className = 'wb-tx'; a.value = q.s; a.rows = 1; a.spellcheck = false; a.setAttribute('aria-label', 'Text'); a.style.color = MxBoard.look().ink[q.c]; a.o = q; m.appendChild(a); MxBoard.ed = a; if (o) { MxBoard.skip = new Set([o]); MxBoard.draw(); } MxBoard.place();
    const end = () => { if (a.end) return; a.end = true; const s = a.value.replace(/\s+$/, ''), l = MxBoard.pg().o; MxBoard.ed = null; MxBoard.skip = null; a.remove(); if (o ? s !== o.s : s) MxBoard.set(o ? (s ? l.map((x) => (x === o ? { ...o, s } : x)) : l.filter((x) => x !== o)) : [...l, { ...q, s }]); if (MxBoard._rs) { MxBoard._rs = false; MxBoard.fit(); } MxBoard.draw(); };
    a.addEventListener('input', () => MxBoard.place()); a.addEventListener('blur', end); a.addEventListener('pointerdown', (e) => e.stopPropagation()); a.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); a.blur(); } }); a.focus();
  },
  place() { const a = MxBoard.ed, c = MxBoard.cur; if (!a || !c || !c.v) return; const q = a.o, s = WB.size({ z: q.z, s: a.value || 'Text' }), v = c.v; Object.assign(a.style, { left: `${v.x + q.x * v.s}px`, top: `${v.y + q.y * v.s}px`, fontSize: `${q.z * v.s}px`, width: `${s.w * v.s + q.z * v.s}px`, height: `${s.h * v.s + 4}px` }); },
  async image(blob, at) { try { const k = uid(), cv = await MxCam.canvas(blob, 1500), src = cv.toDataURL(/png|svg|webp/.test(blob.type) && cv.width * cv.height < 5e5 ? 'image/png' : 'image/jpeg', 0.86), r = MxBoard.rect(), c = MxBoard.cur, w = Math.min((r[2] - r[0]) * 0.46, 760, cv.width), h = w * cv.height / cv.width, z = Math.min(1, (r[3] - r[1]) * 0.5 / h), P = at || [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2]; c.rec.im[k] = src; await new Promise((ok) => { if (WB.img(k, src, ok)) ok(); }); const o = { t: 'i', k, x: Math.round(P[0] - w * z / 2), y: Math.round(P[1] - h * z / 2), w: Math.round(w * z), h: Math.round(h * z) }; MxBoard.set([...MxBoard.pg().o, o]); MxBoard.tool = 'wahl'; MxBoard.pick([o]); MxBoard.draw(); } catch (e) { console.error(e); UI.toast('Dieses Bild lässt sich nicht öffnen', { type: 'err' }); } },

  // ------------------------------------------------ Abdecken
  cover() { const e = document.getElementById('wb-cov'), c = MxBoard.cur; if (!e || !c) return; const on = c.cov != null; e.hidden = !on; if (on) { e.style.top = `${Math.max(0, c.v.y + c.cov * c.v.s)}px`; e.style.background = MxBoard.look().cover; } },
  drag(e) { const c = MxBoard.cur, y0 = e.clientY, c0 = c.cov, el = e.currentTarget; e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (x) { /* nur im Test */ } const mv = (v) => { const r = MxBoard.rect(); c.cov = clamp(c0 + (v.clientY - y0) / c.v.s, r[1], r[3] - 60 / c.v.s); MxBoard.cover(); MxBoard.cast(); }, up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); }; el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); },

  // ------------------------------------------------ Beamer
  cast() { if (!MxBoard.on || MxBoard._c) return; MxBoard._c = requestAnimationFrame(() => { MxBoard._c = 0; const c = MxBoard.cur; if (!c || !c.rec || !MxBoard.on) return; const P = MxBoard.pg(); MxBeamer.tafel = { look: c.b.bg, l: P.l, o: P.o, im: c.rec.im, cover: c.cov == null ? null : c.cov }; MxBeamer.push(); }); },

  // ------------------------------------------------ Leisten
  topbar() { const c = MxBoard.cur, b = c.b, n = c.rec ? c.rec.p.length : 1, zoomed = c.v && c.f && Math.abs(c.v.s / c.f - 1) > 0.03, B = (act, i, l, on) => `<button class="wb-b ${on ? 'on' : ''}" data-act="${act}" aria-label="${l}" title="${l}">${icon(i)}</button>`; return `${B('wb-exit', 'arrow-left', 'Zurück')}${zoomed && window.innerWidth < 480 ? '' : `<button class="wb-n" data-act="wb-name"><b>${esc(MxBoard.name(b).replace(/[A-Za-zÄÖÜäöüß]{10,}/g, (x) => HY_MAP.get(x) || x))}</b><small>${esc(mxLow(relDay(MxBoard.day(b))))}</small></button>`}<span class="wb-sp"></span>${zoomed ? `<button class="wb-b wb-full" data-act="wb-fit">Ganz</button>` : ''}<span class="wb-pg"><button data-act="wb-pg" data-v="-1" ${c.pi ? '' : 'disabled'} aria-label="Vorige Seite">${icon('chevron-left')}</button><b>${c.pi + 1}<i>/${n}</i></b><button data-act="wb-pg" data-v="1" aria-label="${c.pi + 1 < n ? 'Nächste Seite' : 'Neue Seite'}">${icon(c.pi + 1 < n ? 'chevron-right' : 'plus')}</button></span>${MxBeamer.canWin() ? B('wb-cast', 'projector', MxBoard.on ? 'Läuft auf dem Beamer' : 'Auf dem Beamer zeigen', MxBoard.on) : ''}${window.innerWidth > 480 ? B('mx-full', 'maximize', 'Vollbild') : ''}${B('wb-more', 'ellipsis', 'Mehr')}`; },
  bar() {
    const T = MxBoard.tool, t = MxBoard.t(), L = MxBoard.look(), h = MxBoard.cur.rec ? MxBoard.hist() : { u: [], r: [] }, s1 = MxBoard.sel.size === 1 ? [...MxBoard.sel][0] : null, col = T === 'wahl' ? (s1 && s1.t !== 'i' ? s1.c : -1) : t.c; const ink = WB_INK.map((n, i) => `<button class="wb-i ${col === i ? 'on' : ''}" data-act="wb-ink" data-v="${i}" style="--k:${L.ink[i]}" aria-label="${n}"></button>`).join(''), w = [0, 1, 2].map((i) => `<button class="wb-s ${t.w === i ? 'on' : ''}" data-act="wb-size" data-v="${i}" aria-label="${['dünn', 'mittel', 'dick'][i]}">${T === 'text' ? `<b style="font-size:${[0.85, 1.12, 1.45][i]}rem">A</b>` : `<i style="--d:${(T === 'schwamm' ? [12, 19, 27] : [5, 10, 17])[i]}px"></i>`}</button>`).join(''), X = (act, i, l) => `<button class="wb-k" data-act="${act}" aria-label="${l}" title="${l}">${icon(i)}</button>`;
    const g = T === 'schwamm' ? `${w}<button class="wb-l" data-act="wb-wipe">Alles wischen</button>` : T === 'wahl' ? (MxBoard.sel.size ? `${[...MxBoard.sel].some((o) => o.t !== 'i') ? ink : ''}${X('wb-dup', 'copy', 'Verdoppeln')}${X('wb-del', 'trash-2', 'Löschen')}` : '<span class="wb-h">Etwas antippen oder einen Rahmen ziehen</span>') : `${T === 'form' ? WB_FORMS.map((f) => `<button class="wb-k ${t.f === f.v ? 'on' : ''}" data-act="wb-form" data-v="${f.v}" aria-label="${f.l}" title="${f.l}">${icon(f.i)}</button>`).join('') + '<u></u>' : ''}${ink}<u></u>${w}`;
    return `<div class="wb-g" role="radiogroup" aria-label="Werkzeug">${WB_TOOLS.map((q) => `<button class="wb-k ${T === q.v ? 'on' : ''}" role="radio" aria-checked="${T === q.v}" data-act="wb-tool" data-v="${q.v}" aria-label="${q.l}" title="${q.l}">${icon(q.i)}</button>`).join('')}${X('wb-img', 'image', 'Bild einfügen')}</div><div class="wb-g wb-g2">${g}</div><div class="wb-g wb-g3"><button class="wb-k" id="wb-u" data-act="wb-undo" aria-label="Rückgängig" title="Rückgängig" ${h.u.length ? '' : 'disabled'}>${icon('undo-2')}</button><button class="wb-k" id="wb-r" data-act="wb-redo" aria-label="Wiederholen" title="Wiederholen" ${h.r.length ? '' : 'disabled'}>${icon('redo-2')}</button></div>`;
  },
  ui() { const t = document.getElementById('wb-top'), b = document.getElementById('wb-bar'), c = MxBoard.cur; if (!t || !b || !c) return; t.innerHTML = MxBoard.topbar(); const g = b.querySelector('.wb-g2'), x = g ? g.scrollLeft : 0; b.innerHTML = MxBoard.bar(); const n = b.querySelector('.wb-g2'); if (n) n.scrollLeft = x; MxBoard._z = c.v && Math.abs(c.v.s / c.f - 1) > 0.03; },
  keys() { const c = MxBoard.cur; if (!c || !c.rec) return; const h = MxBoard.hist(), u = document.getElementById('wb-u'), r = document.getElementById('wb-r'); if (u) u.disabled = !h.u.length; if (r) r.disabled = !h.r.length; const z = !!(c.v && Math.abs(c.v.s / c.f - 1) > 0.03); if (z !== !!MxBoard._z) { MxBoard._z = z; const t = document.getElementById('wb-top'); if (t) t.innerHTML = MxBoard.topbar(); } },
  root() { const c = MxBoard.cur, w = document.getElementById('wb'), L = MxBoard.look(); if (!w) return; w.className = `wb ${L.dark ? '' : 'hell'} ${MxBoard.side()}`; w.style.setProperty('--wb', L.bg); },

  // ------------------------------------------------ Seiten der App
  page(id) {
    const b = MxBoard.get(id); if (!b) return { title: 'Digitale Tafel', back: true, tab: 'more', html: UI.empty('pen-tool', 'Diese Tafel gibt es nicht mehr.', '<button class="btn btn-primary" data-nav="/mx/tafel">Zu den Tafeln</button>') };
    if (!MxBoard.cur || MxBoard.cur.id !== id) { const old = MxBoard.cur; if (old) MxBoard.flush(); MxBoard.cur = { id, b, rec: null, pi: 0, H: new Map(), v: null, f: 1, cov: null }; MxBoard.sel = new Set(); MxBoard.skip = null; MxBoard.tool = 'stift'; } else MxBoard.cur.b = b; MxBoard.on = MxBoard.on && MxBeamer.open;
    return { title: MxBoard.name(b), stage: true, cls: 'wbx', tab: 'more', html: `<div class="wb" id="wb"><div class="wb-mid" id="wb-mid"><canvas class="wb-a"></canvas><canvas class="wb-z"></canvas><div class="wb-cov" id="wb-cov" hidden><span>${icon('grip')}Ziehen zum Aufdecken</span></div></div><div class="wb-top" id="wb-top"></div><div class="wb-bar" id="wb-bar"></div></div>`, mount: () => MxBoard.mount(), unmount: () => MxBoard.gone() };
  },
  async mount() {
    const c = MxBoard.cur, m = document.getElementById('wb-mid'); if (!c || !m) return; MxFull.awake(true); MxBoard.ops.clear(); MxBoard.tp.clear(); MxBoard.pi = null; MxBoard.root(); MxBoard.ui();
    const z = m.querySelector('.wb-z'); z.addEventListener('pointerdown', MxBoard.down); z.addEventListener('pointermove', MxBoard.move); z.addEventListener('pointerup', MxBoard.up); z.addEventListener('pointercancel', MxBoard.up); m.addEventListener('contextmenu', (e) => e.preventDefault()); m.querySelector('#wb-cov').addEventListener('pointerdown', MxBoard.drag);
    m.addEventListener('wheel', (e) => { if (!c.v) return; e.preventDefault(); const [x, y] = MxBoard.xy(e); if (e.ctrlKey || e.metaKey) MxBoard.zoom(c.v.s * Math.exp(-e.deltaY * 0.0022 * (e.deltaMode ? 20 : 1)), x, y); else { c.v = { ...c.v, x: c.v.x - (e.shiftKey ? e.deltaY : e.deltaX), y: c.v.y - (e.shiftKey ? 0 : e.deltaY) }; MxBoard.draw(); } }, { passive: false });
    m.addEventListener('dragover', (e) => e.preventDefault()); m.addEventListener('drop', (e) => { e.preventDefault(); const f = [...(e.dataTransfer.files || [])].find((x) => /^image\//.test(x.type)); if (f) MxBoard.image(f, MxBoard.vir(...MxBoard.xy(e))); });
    if (MxBoard.ro) MxBoard.ro.disconnect(); if (window.ResizeObserver) { MxBoard.ro = new ResizeObserver(() => MxBoard.size()); MxBoard.ro.observe(m); } if (!c.rec) { const r = await MxBoard.load(c.id); if (MxBoard.cur !== c) return; c.rec = r; Object.entries(r.im).forEach(([k, s]) => WB.img(k, s, MxBoard.draw)); } if (!document.getElementById('wb-mid')) return; MxBoard.ui(); MxBoard.fit(); MxBoard.paint(); if (MxBoard.on) MxBoard.cast(); if (document.fonts) document.fonts.load(WB.font(60)).then(() => { WB._b = new WeakMap(); MxBoard.draw(); }).catch(() => {});
  },
  size() { const c = MxBoard.cur; if (!c || !c.rec || !document.getElementById('wb-mid')) return; if (MxBoard.ed) { MxBoard._rs = true; const m = document.getElementById('wb-mid'), a = MxBoard.ed.getBoundingClientRect(), r = m.getBoundingClientRect(), d = a.bottom + 24 - (r.bottom - MxBoard.space_().b); if (d > 0) c.v = { ...c.v, y: c.v.y - d }; MxBoard.draw(); return; } const z = c.v && Math.abs(c.v.s / c.f - 1) > 0.03; MxBoard.root(); if (!z) MxBoard.fit(); else { const v = c.v; MxBoard.fit(); c.v = v; } MxBoard.ui(); MxBoard.paint(); },
  // Seite verlassen: sichern, leere Tafeln wegräumen
  gone() { if (MxBoard.ed) MxBoard.ed.blur(); if (MxBoard.ro) MxBoard.ro.disconnect(); setTimeout(async () => { const c = MxBoard.cur; if (!c || document.getElementById('wb-mid')) return; if (!Timer.running) MxFull.awake(false); await MxBoard.flush(); if (MxBoard.cur !== c || document.getElementById('wb-mid')) return; MxBoard.cur = null; if (!c.b.n && c.rec && !c.rec.p.some((p) => p.o.length) && MxBoard.get(c.id)) MxBoard.remove([c.id]); else save(); if (/^\/mx\/tafel$/.test(App.path) || /^\/lesson\//.test(App.path)) App.render(false); }, 0); },
  open(b) { App.navigate('/mx/tafel/' + b.id); },
  thumbs(root) { (root || document).querySelectorAll('[data-wb]:not(.ok)').forEach(async (e) => { e.classList.add('ok'); const id = e.dataset.wb; let t = MxBoard.th.get(id); if (!t) { t = await MxDB.get('kv', 'boardth:' + id).catch(() => null); if (t) MxBoard.th.set(id, t); } if (t) e.style.backgroundImage = `url(${t})`; else e.classList.add('away'); }); },
  cell: (b, meta) => `<div class="wb-c"><button class="wb-t" data-nav="/mx/tafel/${b.id}" data-wb="${b.id}" style="background-color:${(WB_LOOK[b.bg] || WB_LOOK.gruen).bg}" aria-label="${esc(MxBoard.name(b))}"><em>${icon('smartphone')}anderes Gerät</em></button><div class="wb-cl"><span><b>${esc(MxBoard.name(b))}</b><small>${meta || esc(mxList([mxLow(relDay(MxBoard.day(b))), b.pg > 1 ? `${b.pg} Seiten` : '']))}</small></span><button class="btn btn-icon sm" data-act="wb-menu" data-id="${b.id}" aria-label="Mehr">${icon('ellipsis')}</button></div></div>`,
  q: '',
  list() {
    const all = sortBy(MxBoard.st().list, (b) => MxBoard.day(b) + b.at).reverse(), cs = activeClasses().filter((c) => all.some((b) => b.on && b.on.c === c.id)), l = all.filter((b) => !MxBoard.q || (b.on && b.on.c === MxBoard.q));
    return { title: 'Digitale Tafel', sub: all.length ? plural(all.length, 'Tafel', 'Tafeln') : 'Schreiben, zeichnen, zeigen', back: true, tab: 'more', cls: 'wbl', fab: all.length ? { act: 'wb-new', label: 'Neue Tafel', icon: 'plus' } : null, html: `${cs.length > 1 ? `<div class="chips"><button class="chip ${MxBoard.q ? '' : 'on'}" data-act="wb-q" data-v="">Alle</button>${cs.map((c) => `<button class="chip ${MxBoard.q === c.id ? 'on' : ''}" data-act="wb-q" data-v="${c.id}">${esc(c.name)}</button>`).join('')}</div>` : ''}${l.length ? `<div class="wb-ls">${l.map((b) => MxBoard.cell(b)).join('')}</div>` : `<div class="card ax-none wb-none">${icon('pen-tool')}<h3>Noch keine Tafel</h3><p>Schreib mit Stift, Finger oder Maus. Die Klasse sieht es am Beamer, und jede Tafel bleibt gespeichert.</p><button class="btn btn-primary mt" data-act="wb-new">${icon('plus')}Neue Tafel</button></div>`}${l.length ? `<p class="sy-hint">${icon('info')}Die Tafeln liegen auf diesem Gerät. Über „Mehr“ kannst du sie drucken oder in die Ablage legen.</p>` : ''}`, mount: (el) => MxBoard.thumbs(el) };
  },
  // In der Karte „Fotos und Dateien“ einer Stunde
  inCard: (on) => (on && on.k === 'lesson' ? sortBy(MxBoard.st().list.filter((b) => b.on && b.on.d === on.d && b.on.p === on.p), 'at') : []),
  async pics(id, look, w = 2000) { const b = MxBoard.get(id), c = MxBoard.cur && MxBoard.cur.id === id && MxBoard.cur.rec ? MxBoard.cur.rec : await MxBoard.load(id); await Promise.all(Object.entries(c.im).map(([k, s]) => new Promise((ok) => { if (WB.img(k, s, ok)) ok(); setTimeout(ok, 3000); }))); if (document.fonts) await document.fonts.load(WB.font(60)).catch(() => {}); return c.p.filter((p, i) => p.o.length || (c.p.length === 1 && !i)).map((p) => WB.pic({ ...p, im: c.im }, look || b.bg, w)); },
  async print(id) { const l = await MxBoard.pics(id, 'weiss'); if (!l.length) { UI.toast('Diese Tafel ist noch leer'); return; } Print.show(MxBoard.name(MxBoard.get(id)), l.map((c) => `<div class="wbq"><img src="${c.toDataURL('image/png')}" alt=""></div>`).join(''), { raw: true, page: 'A4 landscape' }); },
  async file(id) { const b = MxBoard.get(id), l = await MxBoard.pics(id), n = `Tafel ${MxBoard.name(b)} ${fmtDS(MxBoard.day(b)).replace(/\./g, '-').replace(/-$/, '')}`.replace(/[\\/:*?"<>|]/g, ' '); if (!l.length) { UI.toast('Diese Tafel ist noch leer'); return; } const f = await Promise.all(l.map((c, i) => new Promise((r) => c.toBlob((x) => r(new File([x], `${n}${l.length > 1 ? ` Seite ${i + 1}` : ''}.jpg`, { type: 'image/jpeg' })), 'image/jpeg', 0.9)))); await MxFiles.add(f, b.on ? { ...b.on } : null); },
  menu(id) {
    const b = MxBoard.get(id), here = MxBoard.cur && MxBoard.cur.id === id && !!document.getElementById('wb-mid'), c = MxBoard.cur, o = MxBoard.st().o, touch = navigator.maxTouchPoints > 0;
    UI.menu(MxBoard.name(b), [
      here && window.innerWidth <= 480 ? { l: 'Vollbild', i: 'maximize', fn: () => MxFull.toggle() } : null,
      here ? { l: 'Linien im Hintergrund', s: WB_LINES.find((x) => x.v === MxBoard.pg().l).l, i: 'rows-3', fn: async () => { const v = await UI.menu('Linien im Hintergrund', WB_LINES.map((x) => ({ ...x, on: MxBoard.pg().l === x.v }))); if (v == null) return; MxBoard.pg().l = v; if (v !== 'koord' && v !== 'strahl') o.ln = v; MxBoard.changed(); MxBoard.draw(); } } : null,
      here ? { l: 'Farbe der Tafel', s: MxBoard.look().l, i: 'palette', fn: async () => { const v = await UI.menu('Farbe der Tafel', Object.entries(WB_LOOK).map(([k, x]) => ({ v: k, l: x.l, c: x.bg, i: 'presentation', on: b.bg === k }))); if (!v) return; b.bg = v; o.bg = v; MxBoard.root(); MxBoard.ui(); MxBoard.changed(); MxBoard.draw(); } } : null,
      here ? { l: c.cov == null ? 'Unteren Teil abdecken' : 'Abdeckung wegnehmen', i: 'eye-off', fn: () => { const r = MxBoard.rect(); c.cov = c.cov == null ? (r[1] + r[3]) / 2 : null; MxBoard.cover(); MxBoard.cast(); } } : null,
      here ? { l: 'Seite verdoppeln', i: 'copy', sep: true, fn: () => { const p = MxBoard.pg(); c.rec.p.splice(c.pi + 1, 0, { l: p.l, o: p.o }); c.pi++; MxBoard.pick([]); MxBoard.changed(); MxBoard.draw(); } } : null,
      here && c.rec.p.length > 1 ? { l: 'Seite löschen', i: 'trash-2', fn: () => { const i = c.pi, [p] = c.rec.p.splice(i, 1); c.pi = Math.max(0, i - 1); MxBoard.pick([]); MxBoard.changed(); MxBoard.draw(); UI.toast('Seite gelöscht', { undo: () => { if (MxBoard.cur !== c) return; c.rec.p.splice(i, 0, p); c.pi = i; MxBoard.pick([]); MxBoard.changed(); MxBoard.draw(); } }); } } : null,
      { l: 'Drucken oder als PDF', i: 'printer', sep: true, fn: () => MxBoard.print(id) }, { l: 'Als Bild in die Ablage', s: b.on && cls(b.on.c) ? 'zur passenden Stunde' : '', i: 'files', fn: () => MxBoard.file(id) }, { l: 'Umbenennen', i: 'pencil', fn: () => MxBoard.rename(id) },
      here && touch ? { l: o.many ? 'Nur einer schreibt' : 'Mehrere Kinder schreiben gleichzeitig', i: 'users', sep: true, fn: () => { o.many = !o.many; save(); UI.toast(o.many ? 'Jetzt können mehrere gleichzeitig schreiben' : 'Zwei Finger vergrößern die Tafel wieder'); } } : null,
      here && MxBoard.pen ? { l: MxBoard.finger ? 'Finger schieben nur die Tafel' : 'Auch mit dem Finger schreiben', i: 'hand', fn: () => { MxBoard.finger = !MxBoard.finger; } } : null,
      here && window.innerWidth >= 900 ? { l: 'Werkzeugleiste', s: { unten: 'unten', links: 'links', rechts: 'rechts' }[o.bar || 'unten'], i: 'panel-bottom', fn: async () => { const v = await UI.menu('Wo soll die Leiste sein?', ['unten', 'links', 'rechts'].map((x) => ({ v: x, l: capFirst(x), on: (o.bar || 'unten') === x }))); if (!v) return; o.bar = v; save(); MxBoard.root(); MxBoard.ui(); MxBoard.fit(); MxBoard.draw(); } } : null,
      { l: 'Tafel löschen', i: 'trash-2', danger: true, sep: true, fn: () => { const back = MxBoard.remove([id]); if (here) { c.dirty = false; A['wb-exit'](); } else App.render(false); UI.toast('Tafel gelöscht', { undo: back }); } }]);
  },
  async rename(id) { const b = MxBoard.get(id), v = await UI.prompt('Name der Tafel', { value: b.n || '', ph: MxBoard.name(b), ok: 'Speichern' }); if (v == null) return; b.n = v.trim(); save(); if (document.getElementById('wb-top')) MxBoard.ui(); else App.render(false); },
  key(e) {
    if (!document.getElementById('wb-mid') || UI.stack.length || MxCmd.el || MxBoard.ed || !MxBoard.cur || !MxBoard.cur.rec || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || '')) return; const c = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), no = () => { e.preventDefault(); e.stopPropagation(); };
    if (e.type === 'keyup') { if (k === ' ') MxBoard.space = false; return; } if (c && k === 'z') { no(); if (e.shiftKey) MxBoard.redo(); else MxBoard.undo(); return; } if (c && k === 'y') { no(); MxBoard.redo(); return; } if (c && k === 'a') { no(); MxBoard.tool = 'wahl'; MxBoard.pick(MxBoard.pg().o); return; } if (c && k === 'd') { no(); MxBoard.dup(); return; } if (c || e.altKey) return;
    if (k === ' ') { no(); MxBoard.space = true; return; } if ((k === 'delete' || k === 'backspace') && MxBoard.sel.size) { no(); MxBoard.del(); return; } if (k === 'escape' && MxBoard.sel.size) { no(); MxBoard.pick([]); return; } const T = WB_TOOLS.find((x) => x.k === k); if (T) { no(); A['wb-tool']({ dataset: { v: T.v } }); return; } if (/^[1-7]$/.test(k)) { no(); A['wb-ink']({ dataset: { v: String(k - 1) } }); return; } if (k === '0') { no(); MxBoard.fit(); MxBoard.draw(); return; } if (k === '+' || k === '-') { no(); const m = document.getElementById('wb-mid'); MxBoard.zoom(MxBoard.cur.v.s * (k === '+' ? 1.25 : 0.8), m.clientWidth / 2, m.clientHeight / 2); return; }
    const ar = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k]; if (ar && MxBoard.sel.size) { no(); const n = e.shiftKey ? 40 : 8; MxBoard.swap((o) => MxBoard.map(o, { ox: 0, oy: 0, s: 1, dx: ar[0] * n, dy: ar[1] * n })); return; } if (k === 'pagedown' || k === 'arrowright') { no(); MxBoard.go(1, true); } else if (k === 'pageup' || k === 'arrowleft') { no(); MxBoard.go(-1); }
  },
  go(d, only) { const c = MxBoard.cur, n = c.pi + d; if (n < 0 || (only && n >= c.rec.p.length)) return; if (n >= c.rec.p.length) { c.rec.p.push({ l: MxBoard.pg().l, o: [] }); MxBoard.changed(); } c.pi = n; c.cov = null; MxBoard.sel = new Set(); MxBoard.ui(); MxBoard.fit(); MxBoard.draw(); MxBoard.cast(); },
};

if (Max.on()) {
  App.def('/mx/tafel', () => MxBoard.list()); App.def('/mx/tafel/:id', (p) => MxBoard.page(p.id));
  A['wb-new'] = (el) => { let on = null; try { on = el && el.dataset && el.dataset.on ? JSON.parse(el.dataset.on) : MxBoard.now_(); } catch (e) { /* dann ohne Stunde */ } MxBoard.open(MxBoard.make(on)); };
  // Tafel von heute weiterschreiben, sonst eine neue
  A['wb-go'] = (el) => { const id = el && el.dataset && el.dataset.id, on = id && Cockpit.c && Cockpit.c.id === id && Cockpit.l ? { k: 'lesson', d: Cockpit.d, p: Cockpit.l.period, c: id, s: Cockpit.l.subjectId || '' } : MxBoard.now_(), l = MxBoard.st().list.filter((b) => (on ? b.on && b.on.d === on.d && b.on.p === on.p : !b.on && MxBoard.day(b) === today())); MxBoard.open(sortBy(l, 'at').pop() || MxBoard.make(on)); };
  A['wb-q'] = (el) => { MxBoard.q = el.dataset.v; App.render(false); }; A['wb-menu'] = (el) => MxBoard.menu(el.dataset.id); A['wb-more'] = () => MxBoard.menu(MxBoard.cur.id); A['wb-name'] = () => MxBoard.rename(MxBoard.cur.id);
  A['wb-exit'] = () => { if (MxFull.is() && !/^\/mx\/cockpit/.test(App.stack[App.stack.length - 2] || '')) MxFull.off(); if (App.stack.length > 1) App.back(); else App.navigate('/mx/tafel', { replace: true }); };
  A['wb-fit'] = () => { MxBoard.fit(); MxBoard.draw(); }; A['wb-pg'] = (el) => MxBoard.go(Number(el.dataset.v)); A['wb-undo'] = () => MxBoard.undo(); A['wb-redo'] = () => MxBoard.redo(); A['wb-del'] = () => MxBoard.del(); A['wb-dup'] = () => MxBoard.dup();
  A['wb-tool'] = (el) => { MxBoard.tool = el.dataset.v; if (MxBoard.tool !== 'wahl') MxBoard.sel = new Set(); MxBoard.ui(); MxBoard.over(); };
  A['wb-ink'] = (el) => { const v = Number(el.dataset.v); if (MxBoard.tool === 'wahl' && MxBoard.sel.size) { MxBoard.swap((o) => (o.t === 'i' ? o : { ...o, c: v })); MxBoard.ui(); return; } if (MxBoard.tool === 'schwamm' || MxBoard.tool === 'wahl') MxBoard.tool = 'stift'; MxBoard.t().c = v; save(); MxBoard.ui(); };
  A['wb-size'] = (el) => { MxBoard.t().w = Number(el.dataset.v); save(); MxBoard.ui(); }; A['wb-form'] = (el) => { MxBoard.t('form').f = el.dataset.v; save(); MxBoard.ui(); };
  A['wb-wipe'] = () => { if (!MxBoard.pg().o.length) return; MxBoard.set([]); MxBoard.tool = 'stift'; MxBoard.sel = new Set(); MxBoard.ui(); MxBoard.draw(); UI.toast('Tafel gewischt', { undo: () => MxBoard.undo() }); };
  A['wb-img'] = async () => { const l = MxFiles.st().list.filter((f) => /^image\//.test(f.t)), cam = MxCam.has(); let v = 'pick'; if (cam || l.length) v = await UI.menu('Bild einfügen', [cam ? { v: 'cam', l: 'Foto machen', i: 'camera' } : null, { v: 'pick', l: 'Bild auswählen', i: 'image' }, ...sortBy(l, 'at').reverse().slice(0, 6).map((f) => ({ v: 'f:' + f.id, l: f.n.replace(/\.[a-z0-9]{1,5}$/i, ''), s: `Ablage, ${MxFiles.place(f.on).t}`, i: 'files' }))]); if (!v) return; if (v === 'cam') MxCam.open({ shot: async (b, k) => { k.close(); await MxBoard.image(b); } }); else if (v === 'pick') { const [f] = await MxCam.pick('image/*'); if (f) await MxBoard.image(f); } else { const b = await MxFiles.blob(v.slice(2)); if (b) await MxBoard.image(b); else UI.toast('Dieses Bild liegt auf einem anderen Gerät'); } };
  A['wb-cast'] = () => { if (MxBoard.on) { MxBoard.on = false; MxBeamer.tafel = null; MxBeamer.push(); MxBoard.ui(); UI.toast('Die Tafel ist vom Beamer genommen'); return; } MxBoard.on = true; MxBoard.ui(); MxBoard.cast(); if (!MxBeamer.open) MxBeamer.second(); };
  A['wb-off'] = () => { MxBeamer.tafel = null; MxBoard.on = false; MxBeamer.push(); App.render(false); };
  document.addEventListener('keydown', MxBoard.key, true); document.addEventListener('keyup', MxBoard.key, true); document.addEventListener('paste', (e) => { if (!document.getElementById('wb-mid') || UI.stack.length || MxBoard.ed) return; const f = [...((e.clipboardData || {}).files || [])].find((x) => /^image\//.test(x.type)); if (f) { e.preventDefault(); MxBoard.image(f); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) MxBoard.flush(); }); window.addEventListener('pagehide', () => MxBoard.flush());
  Max.onDraw.push((el) => MxBoard.thumbs(el));
  MX_TILES.tafel = { l: 'Tafel', i: 'pen-tool', g: 'Unterricht', sz: ['k', 's'], act: 'wb-go' };
}
