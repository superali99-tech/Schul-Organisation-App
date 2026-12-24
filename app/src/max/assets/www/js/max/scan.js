/* Schulplan Max – Ankreuztests: Bögen drucken, mit der Kamera lesen, Punkte und Noten eintragen */
'use strict';

// ---------------------------------------------------------------- Der Bogen: alle Maße in Millimetern auf A4. A5 ist derselbe Bogen, nur kleiner
const TS_PT = [[17, 17], [193, 17], [193, 280], [17, 280]], TS_U = 1.6; // Mitte der vier Ecken im Uhrzeigersinn, Breite eines Kästchens darin
const TS_ANY = 62, TS_KEY = 63; // Bogen ohne Namen, Lösungsbogen
const TsSheet = {
  L: (opt) => (opt === 2 ? ['R', 'F'] : ['A', 'B', 'C', 'D', 'E'].slice(0, opt)),
  geo(n, opt) {
    const cols = n <= 8 ? 1 : n <= 30 ? 2 : n <= 45 ? 3 : 4, rows = Math.ceil(n / cols), cw = 176 / cols, num = cols > 2 ? 9 : 14, hp = Math.min(13, (cw - num - 1) / opt), vp = Math.min(13.3, 200 / rows), r = Math.min(3.8, hp * 0.37), q = [];
    for (let i = 0; i < n; i++) { const x0 = 17 + Math.floor(i / rows) * cw; q.push({ y: 70 + (i % rows + 0.5) * vp, nx: x0 + num - 3.4, x: Array.from({ length: opt }, (_, j) => x0 + num + hp * (j + 0.5)) }); }
    return { cols, rows, r, hp, vp, q };
  },
  // 10 Bit Test, 6 Bit Kind, 8 Bit Prüfsumme
  crc(v) { let c = 0x5a; for (let i = 15; i >= 0; i--) { const b = ((v >> i) & 1) ^ (c >> 7); c = ((c << 1) & 255) ^ (b ? 7 : 0); } return c; },
  code(n, k) { const v = (n << 6) | k; return (v << 8) | TsSheet.crc(v); },
  svg(t, k, who) {
    const n = t.q.length, g = TsSheet.geo(n, t.opt), L = TsSheet.L(t.opt), bits = TsSheet.code(t.n, k), U = TS_U, p = [], key = k === TS_KEY, any = k === TS_ANY;
    TS_PT.forEach(([x, y]) => p.push(`M${x - 3.5 * U} ${y - 3.5 * U}h${7 * U}v${7 * U}h${-7 * U}zm${U} ${U}v${5 * U}h${5 * U}v${-5 * U}zm${U} ${U}h${3 * U}v${3 * U}h${-3 * U}z`));
    for (let i = 0; i < 24; i++) if ((bits >> (23 - i)) & 1) p.push(`M${33 + i * 6} 14h6v6h-6z`);
    const tx = (x, y, s, w, str, o = '') => `<text x="${x}" y="${y}" font-size="${s}" font-weight="${w}" ${o}>${esc(str)}</text>`, name = key ? 'Lösungsbogen' : who || '', sz = Math.min(8.6, 176 / Math.max(1, name.length * 0.6));
    const ex = (x, a) => `<circle cx="${x}" cy="55.5" r="2.5" fill="${a ? '#14181d' : 'none'}" stroke="#14181d" stroke-width=".35"/>${a ? '' : `<path d="M${x - 2} 53.5l4 4m0-4l-4 4" stroke="#14181d" stroke-width=".7"/>`}`;
    return `<svg class="ts-svg" viewBox="0 0 210 297" xmlns="http://www.w3.org/2000/svg" font-family="Figtree, Arial, sans-serif" fill="#14181d"><path d="${p.join('')}" fill="#000" fill-rule="evenodd"/>
      ${any ? `${tx(17, 40, 6.4, 700, 'Name')}<path d="M37 40.6H193" stroke="#14181d" stroke-width=".35"/>` : tx(17, 40, sz, 800, name)}${tx(17, 47.4, 4.3, 500, [cName(t.cid), t.title, t.date ? fmtD(t.date) : ''].filter(Boolean).join(', '))}
      ${key ? tx(17, 57, 4, 500, 'Kreuze hier die richtigen Antworten an und scanne den Bogen als Erstes.') : `${ex(19.5)}${tx(24, 57, 4, 500, t.multi ? 'Kreuze an. Es können mehrere Antworten richtig sein.' : 'Kreuze die richtige Antwort an.')}${ex(120.5, 1)}${tx(125, 57, 4, 500, 'Verschrieben? Ganz ausmalen.')}`}
      ${g.q.map((q, i) => `${tx(q.nx.toFixed(1), (q.y + 1.9).toFixed(1), 5.2, 700, String(i + 1), 'text-anchor="end"')}${q.x.map((x, j) => `<circle cx="${x.toFixed(2)}" cy="${q.y.toFixed(2)}" r="${g.r.toFixed(2)}" fill="none" stroke="#14181d" stroke-width=".35"/>${tx(x.toFixed(2), (q.y + g.r * 0.46).toFixed(2), (g.r * 1.3).toFixed(2), 600, L[j], 'text-anchor="middle" fill="#b9c0c8"')}`).join('')}`).join('')}
      ${tx(105, 281.4, 3.4, 500, `${any || key ? '' : `${name}, `}Schulplan Max, Test ${t.n}`, 'text-anchor="middle" fill="#56657a"')}</svg>`;
  },
};

// ---------------------------------------------------------------- Lesen: Ecken finden, gerade rechnen, Code und Kreuze messen
const TsRead = {
  _b: null,
  gray(c) {
    const w = c.width, h = c.height, d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, g = new Uint8Array(w * h);
    // Hell und dunkel, dazu der Rotwert: So sind auch blaue und rote Stifte dunkel genug
    for (let i = 0, j = 0; i < g.length; i++, j += 4) { const l = (d[j] * 77 + d[j + 1] * 151 + d[j + 2] * 28) >> 8; g[i] = d[j] < l ? d[j] : l; }
    return { w, h, g };
  },
  // Die Ecken sehen aus wie bei einem QR-Code: ein Ring mit einem Quadrat darin. Das erkennt man in jeder Drehung
  corners(im, F = 0.8) {
    const { w, h, g } = im, W = w + 1; let B = TsRead._b;
    if (!B || B.w !== w || B.h !== h) { const m = Math.ceil(w * h / 3) + w; B = TsRead._b = { w, h, I: new Uint32Array(W * (h + 1)), a: new Int32Array(m), b: new Int32Array(m), y: new Int32Array(m), p: new Int32Array(m), m }; }
    const { I, a: X0, b: X1, y: Y, p: P } = B;
    for (let y = 0; y < h; y++) { let s = 0; const r = y * w, o = (y + 1) * W, u = y * W; for (let x = 0; x < w; x++) { s += g[r + x]; I[o + x + 1] = I[u + x + 1] + s; } }
    const R = Math.max(8, Math.round(Math.max(w, h) / 22)), root = (i) => { while (P[i] !== i) { P[i] = P[P[i]]; i = P[i]; } return i; };
    let n = 0, ps = 0, pe = 0;
    for (let y = 0; y < h && n < B.m - w; y++) {
      const st = n, y0 = y > R ? y - R : 0, y1 = y + R < h ? y + R + 1 : h, o0 = y0 * W, o1 = y1 * W, r = y * w; let p = ps, a = -1;
      for (let x = 0; x <= w; x++) {
        let dark = false;
        if (x < w) { const x0 = x > R ? x - R : 0, x1 = x + R < w ? x + R + 1 : w, m = (I[o1 + x1] - I[o0 + x1] - I[o1 + x0] + I[o0 + x0]) / ((x1 - x0) * (y1 - y0)), v = g[r + x]; dark = v < m * F && m - v > 12; }
        if (dark) { if (a < 0) a = x; } else if (a >= 0) {
          const b = x - 1, id = n++; X0[id] = a; X1[id] = b; Y[id] = y; P[id] = id;
          while (p < pe && X1[p] < a - 1) p++;
          for (let q = p; q < pe && X0[q] <= b + 1; q++) { const i = root(id), j = root(q); if (i !== j) P[i > j ? i : j] = i > j ? j : i; }
          a = -1;
        }
      }
      ps = st; pe = n;
    }
    const C = new Map();
    for (let i = 0; i < n; i++) { const r = root(i), l = X1[i] - X0[i] + 1; let c = C.get(r); if (!c) C.set(r, c = { n: 0, x: 0, y: 0, a: w, b: 0, c: h, d: 0 }); c.n += l; c.x += (X0[i] + X1[i]) * l / 2; c.y += Y[i] * l; if (X0[i] < c.a) c.a = X0[i]; if (X1[i] > c.b) c.b = X1[i]; if (Y[i] < c.c) c.c = Y[i]; if (Y[i] > c.d) c.d = Y[i]; }
    const inn = [], ring = [];
    C.forEach((c) => { const bw = c.b - c.a + 1, bh = c.d - c.c + 1, f = c.n / (bw * bh), q = bw / bh; if (c.n < 9 || bw < 3 || bh < 3 || bw > w * 0.2 || bh > h * 0.2 || q < 0.4 || q > 2.5) return; c.x /= c.n; c.y /= c.n; c.s = Math.sqrt(bw * bh); if (f > 0.44) inn.push(c); if (f < 0.8 && bw > 6 && bh > 6) ring.push(c); });
    const out = [];
    inn.forEach((i) => { for (const r of ring) { if (r.a >= i.a || r.b <= i.b || r.c >= i.c || r.d <= i.d) continue; const q = r.s / i.s, k = r.n / i.n; if (q < 1.5 || q > 3.5 || k < 1.1 || k > 5.5 || Math.hypot(r.x - i.x, r.y - i.y) > r.s * 0.2) continue; out.push({ x: (r.x + i.x) / 2, y: (r.y + i.y) / 2, s: r.s }); break; } });
    return out;
  },
  quads(pts, w, h) {
    const P = sortBy(pts, (p) => -p.s).slice(0, 9), out = [];
    for (let a = 0; a < P.length; a++) for (let b = a + 1; b < P.length; b++) for (let c = b + 1; c < P.length; c++) for (let d = c + 1; d < P.length; d++) {
      const l = [P[a], P[b], P[c], P[d]], cx = sum(l.map((p) => p.x)) / 4, cy = sum(l.map((p) => p.y)) / 4, S0 = l.map((p) => p.s); if (Math.max(...S0) > 2.6 * Math.min(...S0)) continue;
      l.sort((p, q) => Math.atan2(p.y - cy, p.x - cx) - Math.atan2(q.y - cy, q.x - cx)); let ok = true, ar = 0;
      for (let i = 0; i < 4; i++) { const p = l[i], q = l[(i + 1) % 4], r = l[(i + 2) % 4]; if ((q.x - p.x) * (r.y - q.y) - (q.y - p.y) * (r.x - q.x) <= 0) ok = false; ar += p.x * q.y - q.x * p.y; }
      if (ok && ar / 2 > w * h * 0.03) out.push({ l, ar });
    }
    return sortBy(out, (q) => -q.ar).slice(0, 40).map((q) => q.l);
  },
  // Abbildung vom Bogen (mm) ins Bild (Pixel) aus vier Punkten
  hom(src, dst) {
    const M = []; src.forEach(([u, v], i) => { const { x, y } = dst[i]; M.push([u, v, 1, 0, 0, 0, -u * x, -v * x, x], [0, 0, 0, u, v, 1, -u * y, -v * y, y]); });
    for (let c = 0; c < 8; c++) { let p = c; for (let r = c + 1; r < 8; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; [M[c], M[p]] = [M[p], M[c]]; if (Math.abs(M[c][c]) < 1e-12) return null; for (let r = 0; r < 8; r++) { if (r === c) continue; const f = M[r][c] / M[c][c]; if (f) for (let k = c; k < 9; k++) M[r][k] -= f * M[c][k]; } }
    return [...M.map((r, i) => r[8] / r[i]), 1];
  },
  at(H, u, v) { const z = H[6] * u + H[7] * v + H[8]; return [(H[0] * u + H[1] * v + H[2]) / z, (H[3] * u + H[4] * v + H[5]) / z]; },
  px(im, x, y) { const a = Math.round(x), b = Math.round(y); return a < 0 || b < 0 || a >= im.w || b >= im.h ? 255 : im.g[b * im.w + a]; },
  bits(im, H) {
    let v = 0; const P = (x, y) => TsRead.px(im, ...TsRead.at(H, x, y));
    for (let i = 0; i < 24; i++) { const x = 36 + i * 6; let d = 0, p = 0; for (let a = -1; a <= 1; a++) { for (let b = -1; b <= 1; b++) d += P(x + a * 1.5, 17 + b * 1.5); p += P(x + a * 1.5, 11) + P(x + a * 1.5, 23.4); } v = v * 2 + (d / 9 < 0.68 * p / 6 ? 1 : 0); }
    return v;
  },
  marks(im, H, t) {
    const n = t.q.length, g = TsSheet.geo(n, t.opt), r = g.r, G = im.g, w = im.w, h = im.h, px = (x, y) => { const a = (x + 0.5) | 0, b = (y + 0.5) | 0; return a < 0 || b < 0 || a >= w || b >= h ? 255 : G[b * w + a]; };
    const ring = Array.from({ length: 14 }, (_, i) => [r * Math.cos(i * Math.PI / 7), r * Math.sin(i * Math.PI / 7)]), disc = [], pap = [];
    for (let a = -0.78; a <= 0.781; a += 0.13) for (let b = -0.78; b <= 0.781; b += 0.13) if (a * a + b * b <= 0.61) disc.push([a * r, b * r]);
    for (let i = 0; i < 8; i++) pap.push([1.34 * r * Math.cos((i + 0.5) * Math.PI / 4), 1.34 * r * Math.sin((i + 0.5) * Math.PI / 4)]); [-0.6, 0, 0.6].forEach((a) => pap.push([a * r, 1.62 * r], [a * r, -1.62 * r]));
    const loc = g.q.map((q) => { const mx = avg(q.x), c = TsRead.at(H, mx, q.y), a = TsRead.at(H, mx + 5, q.y), b = TsRead.at(H, mx, q.y + 5); return { xs: q.x.map((x) => TsRead.at(H, x, q.y)), J: [(a[0] - c[0]) / 5, (b[0] - c[0]) / 5, (a[1] - c[1]) / 5, (b[1] - c[1]) / 5] }; });
    // Papier liegt selten ganz flach: jede Zeile sucht ihre Kreise im Umkreis von gut zwei Millimetern
    const off = loc.map(({ xs, J }) => { let best = -1e9, o = [0, 0]; for (let dy = -2.5; dy <= 2.51; dy += 0.5) for (let dx = -2.5; dx <= 2.51; dx += 0.5) { let s = 0; for (const c of xs) for (const [a, b] of ring) { const u = a + dx, v = b + dy; s += 255 - px(c[0] + J[0] * u + J[1] * v, c[1] + J[2] * u + J[3] * v); } s = s / (xs.length * ring.length) - 1.1 * (dx * dx + dy * dy); if (s > best) { best = s; o = [dx, dy]; } } return o; });
    const med = (i, k) => { const c = Math.floor(i / g.rows), l = [i - 1, i, i + 1].filter((x) => x >= 0 && x < n && Math.floor(x / g.rows) === c).map((x) => off[x][k]).sort((a, b) => a - b); return l.length === 3 ? l[1] : off[i][k]; };
// Helligkeit des Papiers als schiefe Ebene rund um den Kreis: So stört auch eine Schattenkante nicht
    const plane = (P) => {
      let use = P, k = [0, 0, 0];
      for (let r0 = 0; r0 < 3; r0++) {
        let n0 = 0, u = 0, v = 0, uu = 0, vv = 0, uv = 0, z = 0, uz = 0, vz = 0; for (const [a, b, c] of use) { n0++; u += a; v += b; uu += a * a; vv += b * b; uv += a * b; z += c; uz += a * c; vz += b * c; }
        uu -= u * u / n0; vv -= v * v / n0; uv -= u * v / n0; uz -= u * z / n0; vz -= v * z / n0; const det = uu * vv - uv * uv; if (n0 < 5 || Math.abs(det) < 1e-6) break;
        const p = (uz * vv - vz * uv) / det, q = (vz * uu - uz * uv) / det; k = [(z - p * u - q * v) / n0, p, q]; const nx = P.filter(([a, b, c]) => c > (k[0] + k[1] * a + k[2] * b) * 0.93); if (nx.length < 6 || nx.length === use.length) break; use = nx;
      }
      return k;
    };
    const D = loc.map(({ xs, J }, i) => { const ox = med(i, 0), oy = med(i, 1); return xs.map((c) => { const P = (a, b) => px(c[0] + J[0] * (a + ox) + J[1] * (b + oy), c[1] + J[2] * (a + ox) + J[3] * (b + oy)), k = plane(pap.map(([a, b]) => [a, b, P(a, b)])); let s = 0; for (const [a, b] of disc) s += Math.min(1.02, P(a, b) / Math.max(24, k[0] + k[1] * a + k[2] * b)); return 1 - s / disc.length; }); });
    const all = D.flat().sort((a, b) => a - b), base = Math.min(0.14, all[Math.floor(all.length / 4)]), m = [], chk = [], qu = (l, q) => { const o = l.slice().sort((x, y) => x - y); return o[Math.min(o.length - 1, Math.floor(o.length * q))]; };
    // Wie dunkel ist hier ein leerer Kreis, wie dunkel ein Kreuz? Danach richtet sich die Grenze, so geht auch Bleistift
    const no = clamp(qu(D.map((l) => Math.min(...l) - base), 0.75), 0, 0.04), yes = qu(D.map((l) => Math.max(...l) - base), 0.5), T = clamp(no + 0.4 * (yes - no), 0.042, 0.085), Z = clamp(0.15 * (yes - no), 0.006, 0.018);
    D.forEach((l, i) => {
      const s = l.map((x) => x - base); let on = s.map((x, j) => j).filter((j) => s[j] > T); const top = Math.max(...s), vague = s.some((x) => x > Math.min(T - Z, Math.max(0.05, no + 0.02)) && x < T + Z && !(top > 2.2 * T && x < T));
      // Ganz ausgemalt neben einem Kreuz heißt: Diese Antwort zählt nicht mehr
      if (on.length > 1) { const lo = Math.min(...on.map((j) => s[j])), keep = on.filter((j) => !(s[j] > 0.34 && s[j] > 1.9 * lo)); if (keep.length) on = keep; }
      m.push(on.reduce((a, j) => a | (1 << j), 0)); if (vague || (on.length > 1 && !t.multi)) chk.push(i);
    });
    return { m, chk, D, base, T, Z };
  },
  read(c, find = (n) => MxTest.by(n)) {
    const im = TsRead.gray(c), out = { im, pts: TsRead.corners(im) }, near = (p) => out.pts.some((q) => Math.hypot(p.x - q.x, p.y - q.y) < q.s);
    // Fehlt eine Ecke, noch einmal mit anderer Grenze suchen (Schatten, Unschärfe)
    if (out.pts.length > 1 && out.pts.length < 4) [0.9, 0.66].forEach((f) => { if (out.pts.length < 4) out.pts.push(...TsRead.corners(im, f).filter((p) => !near(p))); });
    for (const q of TsRead.quads(out.pts, im.w, im.h)) for (let k = 0; k < 4; k++) {
      const l = [0, 1, 2, 3].map((i) => q[(i + k) % 4]), H = TsRead.hom(TS_PT, l); if (!H) continue; const v = TsRead.bits(im, H); if (TsSheet.crc(v >> 8) !== (v & 255)) continue;
      const t = find(v >> 14); if (!t) { out.n = v >> 14; out.quad = l; continue; }
      return Object.assign(out, { t, k: (v >> 8) & 63, H, quad: l }, TsRead.marks(im, H, t));
    }
    return out;
  },
  // Bogen gerade gerechnet, zum Aufheben und Nachsehen
  flat(r, W = 800) {
    const Hh = Math.round(W * 297 / 210), c = document.createElement('canvas'); c.width = W; c.height = Hh; const x = c.getContext('2d'), o = x.createImageData(W, Hh), d = o.data, { g, w, h } = r.im, H = r.H, k = 210 / W;
    for (let y = 0, i = 0; y < Hh; y++) { const v = (y + 0.5) * k; for (let q = 0; q < W; q++, i += 4) { const u = (q + 0.5) * k, z = H[6] * u + H[7] * v + H[8], a = (H[0] * u + H[1] * v + H[2]) / z, b = (H[3] * u + H[4] * v + H[5]) / z, X = a | 0, Y = b | 0; let s = 255; if (a >= 0 && b >= 0 && X < w - 1 && Y < h - 1) { const f = a - X, e = b - Y, j = Y * w + X; s = (g[j] * (1 - f) + g[j + 1] * f) * (1 - e) + (g[j + w] * (1 - f) + g[j + w + 1] * f) * e; } d[i] = d[i + 1] = d[i + 2] = s; d[i + 3] = 255; } }
    x.putImageData(o, 0, 0); return c;
  },
  // Kopierer schicken gern eine PDF: Darin steckt jede Seite als Foto
  async pdf(file) {
    const b = new Uint8Array(await file.arrayBuffer()), out = [], idx = (s, from) => { const c = [...s].map((x) => x.charCodeAt(0)); outer: for (let i = b.indexOf(c[0], from); i >= 0 && i <= b.length - c.length; i = b.indexOf(c[0], i + 1)) { for (let j = 1; j < c.length; j++) if (b[i + j] !== c[j]) continue outer; return i; } return -1; };
    for (let i = idx('/DCTDecode', 0); i >= 0; i = idx('/DCTDecode', i + 10)) {
      let s = idx('stream', i); if (s < 0) break; s += 6; if (b[s] === 13) s++; if (b[s] === 10) s++; const e = idx('endstream', s); if (e < 0) break; let d = b.subarray(s, e);
      if (d[0] !== 0xff && 'DecompressionStream' in window) { try { d = new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()); } catch (err) { continue; } }
      if (d[0] === 0xff && d[1] === 0xd8 && d.length > 20000) out.push(new Blob([d], { type: 'image/jpeg' })); i = e;
    }
    return out;
  },
};

// ---------------------------------------------------------------- Tests verwalten
const MxTest = {
  tab: 'kids',
  st: () => Max.part('tests', () => ({ list: [], n: Math.floor(Math.random() * 900) })),
  get: (id) => MxTest.st().list.find((t) => t.id === id),
  by: (n) => MxTest.st().list.find((t) => t.n === n),
  num() { const s = MxTest.st(); do s.n = (Number(s.n) || 0) % 1000 + 1; while (MxTest.by(s.n)); return s.n; },
  kids: (t) => studentsOf(t.cid),
  done: (t) => MxTest.kids(t).filter((s) => t.res[s.id]).length,
  keyed: (t) => t.q.filter((q) => q.a).length,
  bit: (m) => { let n = 0; for (; m; m &= m - 1) n++; return n; },
  max: (t) => round(sum(t.q.map((q) => q.p)), 2),
  pts(t, i, m) { const { a, p } = t.q[i]; if (!a || !m) return 0; if (m === a) return p; if (!t.part || MxTest.bit(a) < 2) return 0; return p * Math.max(0, MxTest.bit(m & a) - MxTest.bit(m & ~a)) / MxTest.bit(a); },
  sum: (t, r) => Math.round(2 * sum(t.q.map((q, i) => MxTest.pts(t, i, r.m[i] || 0)))) / 2,
  grade(t, p) { const mx = MxTest.max(t); return mx ? gradeFromPercent(gsOf(t.cid), 100 * p / mx, (byId('assessments', t.aid) || {}).key) : null; },
  mean(t) { const l = MxTest.kids(t).filter((s) => t.res[s.id]).map((s) => MxTest.grade(t, MxTest.sum(t, t.res[s.id]))).filter((v) => v != null); return l.length ? avg(l) : null; },
  checks: (t) => MxTest.kids(t).flatMap((s) => ((t.res[s.id] || {}).c || []).map((i) => ({ s, i }))),
  code(t, sid) { let k = t.nums.indexOf(sid); if (k < 0) { k = t.nums.length; t.nums.push(sid); } return k; },
  P: (n) => `${fmtNumShort(n)} ${n === 1 ? 'Punkt' : 'Punkte'}`, V: (n) => `${fmtNumShort(n)} ${n === 1 ? 'Punkt' : 'Punkten'}`, // „20 Punkte“, „von 20 Punkten“

  // ------------------------------------------------ Bilder der Bögen (nur auf diesem Gerät)
  key: (t, sid) => `scan:${t.id}:${sid}`,
  async keep(r, sid) { const b = await new Promise((f) => TsRead.flat(r).toBlob(f, 'image/jpeg', 0.55)); await MxDB.set('kv', MxTest.key(r.t, sid), b).catch(() => {}); },
  async drop(t, sid) { const ks = await MxDB.keys('kv').catch(() => []); for (const k of ks) if (String(k).startsWith(sid ? MxTest.key(t, sid) : `scan:${t.id}:`)) await MxDB.del('kv', k).catch(() => {}); },
  // Ausschnitt mit genau einer Frage
  paint(el) {
    $$('canvas[data-ts]', el).forEach(async (c) => {
      const [id, sid, i] = c.dataset.ts.split('|'), t = MxTest.get(id); if (!t) return; const b = await MxDB.get('kv', MxTest.key(t, sid)).catch(() => null); if (!b) { c.remove(); return; }
      const im = await createImageBitmap(b).catch(() => null); if (!im) { c.remove(); return; } if (i === '') { c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); return; }
      const g = TsSheet.geo(t.q.length, t.opt), q = g.q[Number(i)], k = im.width / 210, x = (q.nx - 7) * k, w = (q.x[q.x.length - 1] + g.r + 4 - q.nx + 7) * k, hh = Math.min(g.vp, g.r * 2 + 5) * k; c.width = Math.round(w * 2); c.height = Math.round(hh * 2); const o = c.getContext('2d'); o.imageSmoothingQuality = 'high'; o.drawImage(im, x, q.y * k - hh / 2, w, hh, 0, 0, c.width, c.height);
    });
  },

  // ------------------------------------------------ Ergebnis eintragen
  async put(r) {
    const { t, k } = r, at = new Date().toISOString();
    if (k === TS_KEY) { r.m.forEach((m, i) => { if (m) t.q[i].a = m; }); if (r.m.some((m) => MxTest.bit(m) > 1)) t.multi = true; MxTest.link(t); save(); return { t, key: true }; }
    if (k === TS_ANY) { const x = { id: uid(), m: r.m, c: r.chk, at }; (t.loose = t.loose || []).push(x); await MxTest.keep(r, x.id); save(); return { t, any: true }; }
    const s = stu(t.nums[k]); if (!s) return { t, none: true };
    t.res[s.id] = { m: r.m, c: r.chk, at }; await MxTest.keep(r, s.id); MxTest.link(t, s.id); save(); return { t, s, p: MxTest.sum(t, t.res[s.id]), c: r.chk.length };
  },
  // Sind die Noten schon übernommen, laufen Änderungen von selbst mit
  link(t, sid) {
    const a = t.aid && byId('assessments', t.aid); if (!a) return; a.maxPoints = MxTest.max(t);
    (sid ? [sid] : Object.keys(t.res)).forEach((id) => { if (!stu(id)) return; const p = t.res[id] ? MxTest.sum(t, t.res[id]) : null; if (p == null) return; a.grades[id] = { ...(a.grades[id] || {}), p }; }); recalcPoints(a);
  },
  give(t) {
    let a = t.aid && byId('assessments', t.aid); const isNew = !a;
    if (!a) { const k = S.categories.find((c) => /test|lernkontrolle/i.test(c.name)) || S.categories.find((c) => c.exam) || S.categories[0] || {}; a = upsert('assessments', { title: t.title, classId: t.cid, subjectId: t.sub || (subjectsOf(t.cid)[0] || {}).id || '', catId: k.id || '', date: t.date || today(), weight: 1, maxPoints: MxTest.max(t), notes: '', grades: {} }); t.aid = a.id; }
    MxTest.link(t); save(); App.render(false); return isNew;
  },

  // ------------------------------------------------ Drucken
  pages(t, l) { const f = (x) => TsSheet.svg(t, x.k, x.who), two = t.half && t.q.length <= 30, h = []; if (two) for (let i = 0; i < l.length; i += 2) h.push(`<section class="tsp two">${f(l[i])}${l[i + 1] ? f(l[i + 1]) : '<i></i>'}</section>`); else l.forEach((x) => h.push(`<section class="tsp">${f(x)}</section>`)); return { h: h.join(''), page: two ? 'A4 landscape' : 'A4' }; },
  async print(t) {
    const st = MxTest.kids(t), K = (s) => ({ k: MxTest.code(t, s.id), who: sName(s) }), rest = st.filter((s) => !t.res[s.id]); let l = [];
    if (st.length > TS_ANY) { UI.toast('Mehr als 62 Kinder gehen nicht in einen Test', { type: 'err' }); return; }
    const v = await UI.menu('Was möchtest du drucken?', [{ v: 'all', l: `Für alle ${st.length} Kinder`, s: 'Der Name steht schon drauf', i: 'users' }, t.pr && rest.length && rest.length < st.length ? { v: 'rest', l: `Nur für ${plural(rest.length, 'Kind', 'Kinder')} ohne Ergebnis`, s: 'Zum Beispiel zum Nachschreiben', i: 'user-round' } : null, { v: 'one', l: 'Für ein Kind', i: 'user-round' }, { v: 'any', l: 'Vier Bögen ohne Namen', s: 'Den Namen ordnest du nach dem Scannen zu', i: 'file-text' }, { v: 'key', l: 'Lösungsbogen', s: 'Selbst ankreuzen und scannen, statt zu tippen', i: 'key-round' }]); if (!v) return;
    if (v === 'all') l = st.map(K); if (v === 'rest') l = rest.map(K); if (v === 'any') l = Array.from({ length: 4 }, () => ({ k: TS_ANY })); if (v === 'key') l = [{ k: TS_KEY }];
    if (v === 'one') { const x = await UI.menu('Für wen?', st.map((s) => ({ v: s.id, l: sName(s), i: 'user-round' }))); if (!x) return; l = [K(stu(x))]; }
    if (v === 'all' || v === 'rest') t.pr = today(); save(); const { h, page } = MxTest.pages(t, l); Print.show(`${t.title} ${cName(t.cid)}`, h, { raw: true, page }); App.render(false);
  },

  // ------------------------------------------------ Scannen
  vote(buf) {
    const r = buf[buf.length - 1], m = [], c = []; r.m.forEach((x, i) => { const n = {}; buf.forEach((b) => { n[b.m[i]] = (n[b.m[i]] || 0) + 1; }); const [v, k] = Object.entries(n).sort((a, b) => b[1] - a[1])[0]; m.push(Number(v)); if (k < buf.length * 0.75 || buf.filter((b) => b.chk.includes(i)).length > buf.length / 2) c.push(i); }); return { ...r, m, chk: c };
  },
  opts(t0) {
    let buf = [], lock = '', idle = 0, cv = null, got = 0, miss = 0, last = null; const seen = new Set();
    const say = (el, d) => {
      const p = el && el.querySelector('.ts-p'); if (!p) return; let i = 'check', a = '', b = '', bad = false;
      if (d.key) { i = 'key-round'; a = 'Lösung übernommen'; b = d.t.title; } else if (d.any) { a = 'Bogen ohne Namen'; b = 'Den Namen ordnest du gleich zu'; } else if (d.none) { i = 'circle-help'; a = 'Dieses Kind gibt es nicht mehr'; bad = true; } else { a = sName(d.s); b = `${fmtNumShort(d.p)} von ${MxTest.V(MxTest.max(d.t))}${d.c ? `, ${plural(d.c, 'Frage', 'Fragen')} ansehen` : ''}`; if (d.t.id !== t0.id) b += `, ${d.t.title}`; }
      p.hidden = false; p.className = 'ts-p' + (bad ? ' bad' : '') + (d.c ? ' chk' : ''); p.innerHTML = `<i>${icon(i)}</i><span><b>${esc(a)}</b><small>${esc(b)}</small></span>`; p.style.animation = 'none'; void p.offsetWidth; p.style.animation = '';
      const n = MxTest.done(t0), k = el.querySelector('[data-c="ok"]'); k.classList.add('on'); k.querySelector('b').textContent = `${n}/${MxTest.kids(t0).length}`;
    };
    const take = async (r, el) => { const d = await MxTest.put(r); if (!d.none) { got++; seen.add(`${r.t.id}:${r.k}:${got}`); last = d; } Sound.beep(d.none ? 330 : 1318, 0.1, 0, 0.25); Native.call('vibrate', 40); say(el, d); };
    const read = async (blob) => { const c = await MxCam.canvas(blob, 2200), r = TsRead.read(c); if (r.t) { await take(r, MxCam.on && MxCam.on.el); return true; } miss++; return false; };
    return {
      multi: true, fast: true, cls: 'ts', every: 20, accept: 'image/*,application/pdf', hint: 'Halte die Kamera über einen Bogen', over: '<svg class="ts-q"><polygon points=""/></svg><div class="ts-p" hidden></div>',
      frame: async (v, el) => {
        const f = Math.min(1, 1400 / Math.max(v.videoWidth, v.videoHeight)), w = Math.round(v.videoWidth * f), h = Math.round(v.videoHeight * f); if (!cv) cv = document.createElement('canvas'); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
        cv.getContext('2d', { willReadFrequently: true }).drawImage(v, 0, 0, w, h); const r = TsRead.read(cv), poly = el.querySelector('.ts-q polygon'), tip = el.querySelector('.cam-t p');
        if (r.quad) { const W = el.clientWidth, H = el.clientHeight, s = Math.max(W / v.videoWidth, H / v.videoHeight), ox = (W - v.videoWidth * s) / 2, oy = (H - v.videoHeight * s) / 2; poly.setAttribute('points', r.quad.map((p) => `${(p.x / f * s + ox).toFixed(1)},${(p.y / f * s + oy).toFixed(1)}`).join(' ')); } else poly.setAttribute('points', '');
        if (!r.t) { if (++idle > 6) { lock = ''; buf = []; } const m = r.quad ? 'Dieser Bogen gehört zu keinem Test auf diesem Gerät' : r.pts.length > 1 && r.pts.length < 4 ? 'Etwas weiter weg: Alle vier Ecken müssen zu sehen sein' : got ? 'Und der nächste Bogen' : 'Halte die Kamera über einen Bogen'; if ((idle > 6 || r.quad) && tip.textContent !== m) tip.textContent = m; poly.classList.remove('ok'); return; }
        idle = 0; const id = `${r.t.id}:${r.k}`; if (id === lock) { poly.classList.add('ok'); return; } poly.classList.remove('ok');
        if (buf.length && `${buf[0].t.id}:${buf[0].k}` !== id) buf = []; buf.push(r); const a = buf[buf.length - 1], b = buf[buf.length - 2], same = b && a.m.join() === b.m.join();
        if (tip.textContent !== 'Kurz still halten') tip.textContent = 'Kurz still halten';
        if ((same && !a.chk.length && !b.chk.length) || buf.length > 5) { const x = same && !a.chk.length && !b.chk.length ? a : MxTest.vote(buf); lock = id; buf = []; poly.classList.add('ok'); await take(x, el); tip.textContent = 'Und der nächste Bogen'; }
      },
      shot: async (blob) => {
        const pdf = /pdf/i.test(blob.type || '') || /\.pdf$/i.test(blob.name || ''), l = pdf ? await TsRead.pdf(blob) : [blob]; if (pdf && !l.length) { UI.toast('In dieser PDF sind keine Fotos. Stell den Kopierer auf JPG oder fotografiere die Bögen.', { ms: 6500 }); return; }
        if (l.length > 3) UI.toast(`Ich lese ${l.length} Bögen …`); let ok = 0; for (const b of l) { if (await read(b).catch(() => false)) ok++; await new Promise((f) => setTimeout(f, 0)); } if (MxCam.on && !ok) UI.toast('Hier ist kein Bogen zu sehen. Alle vier Ecken müssen auf dem Bild sein.', { ms: 4500 });
      },
      close: () => { App.render(false); if (got) UI.toast(got === 1 && last && last.s ? `${sName(last.s)}: ${MxTest.P(last.p)}` : `${plural(got, 'Bogen', 'Bögen')} gelesen${miss && !got ? '' : miss ? `, auf ${plural(miss, 'Bild', 'Bildern')} war keiner zu finden` : ''}`); else if (miss) UI.toast('Auf den Bildern war kein Bogen zu finden. Alle vier Ecken müssen zu sehen sein.', { ms: 5500 }); },
    };
  },
  scan: (t) => MxCam.open(MxTest.opts(t)),

  // ------------------------------------------------ Seiten
  bub: (t, i, m, act, o = {}) => TsSheet.L(t.opt).map((l, j) => { const a = t.q[i].a, on = m >> j & 1, ri = o.key ? 0 : a >> j & 1; return `<button class="ts-b ${on ? 'on' : ''} ${o.key ? '' : on ? (ri ? 'ri' : 'wr') : ri ? 'mi' : ''}" data-act="${act}" data-id="${t.id}" data-s="${o.s || ''}" data-i="${i}" data-j="${j}" aria-pressed="${!!on}">${l}</button>`; }).join(''),
  form(t) {
    const fix = t && Object.keys(t.res).length, cid = t ? t.cid : MxMark.cid();
    UI.form({
      title: t ? 'Test bearbeiten' : 'Neuer Ankreuztest', submit: t ? 'Speichern' : 'Weiter',
      fields: [{ k: 'title', label: 'Titel', req: true, ph: 'zum Beispiel Vokabeltest Unit 3' }, { k: 'cid', label: 'Klasse', type: 'select', opts: classOptions(), half: true }, { k: 'sub', label: 'Fach', type: 'select', opts: subjectOptions(true), half: true }, { k: 'date', label: 'Datum', type: 'date', half: true },
        ...(fix ? [] : [{ k: 'n', label: 'Fragen', type: 'number', min: 1, max: 60, half: true, req: true }, { k: 'opt', label: 'Antworten', type: 'seg', opts: [{ v: '3', l: 'A bis C' }, { v: '4', l: 'A bis D' }, { v: '5', l: 'A bis E' }, { v: '2', l: 'Richtig, Falsch' }] }]),
        { k: 'half', label: 'Zwei Bögen auf ein Blatt', type: 'switch', hint: 'Spart Papier, geht bis 30 Fragen' }],
      values: t ? { title: t.title, cid: t.cid, sub: t.sub, date: t.date, n: t.q.length, opt: String(t.opt), half: !!t.half } : { cid, sub: (subjectsOf(cid)[0] || {}).id || '', date: today(), n: 20, opt: '4', half: true },
      onMount: (el) => { const c = el.querySelector('[name=cid]'), s = el.querySelector('[name=sub]'); if (c && s) c.addEventListener('change', () => { const l = subjectsOf(c.value); if (l.length && !l.some((x) => x.id === s.value)) s.value = l[0].id; }); },
      onSave: (v) => {
        const n = clamp(Math.round(Number(v.n) || 20), 1, 60), opt = Number(v.opt) || 4, q = (o) => Array.from({ length: n }, (_, i) => (o && o[i] ? { ...o[i], a: o[i].a & ((1 << opt) - 1) } : { a: 0, p: 1 }));
        if (!t) { const x = { id: uid(), n: MxTest.num(), title: v.title.trim(), cid: v.cid, sub: v.sub, date: v.date || today(), opt, half: !!v.half, q: q(), nums: [], res: {}, at: new Date().toISOString() }; MxTest.st().list.push(x); MxMark.cid(v.cid); MxTest.tab = 'key'; save(); App.navigate('/mx/test/' + x.id); return true; }
        const ch = !fix && (n !== t.q.length || opt !== t.opt || v.cid !== t.cid); Object.assign(t, { title: v.title.trim(), cid: v.cid, sub: v.sub, date: v.date || t.date, half: !!v.half }); if (!fix) { t.opt = opt; t.q = q(t.q); }
        // Gedruckte Bögen passen dann nicht mehr: neue Nummer, damit sie nicht falsch gelesen werden
        if (ch && t.pr) { t.n = MxTest.num(); t.nums = []; delete t.pr; UI.toast('Bitte druck die Bögen neu, die alten passen nicht mehr.', { ms: 5000 }); } const a = byId('assessments', t.aid); if (a) Object.assign(a, { title: t.title, date: t.date, subjectId: t.sub || a.subjectId }); save(); App.refresh(); return true;
      },
    });
  },
  home() {
    const l = sortBy(MxTest.st().list.filter((t) => cls(t.cid)), 'date').reverse(), step = (i, a, b) => `<div class="li"><div class="li-ic">${icon(i)}</div><div class="li-main"><div class="li-t">${a}</div><div class="li-s">${b}</div></div></div>`;
    return { title: 'Ankreuztests', sub: 'Drucken, scannen, Noten fertig', tab: 'more', back: true, fab: l.length ? { act: 'ts-new', label: 'Neuer Test', icon: 'plus' } : null,
      html: l.length ? `<div class="card pad0"><div class="list">${l.map((t) => { const c = cls(t.cid), n = MxTest.done(t), k = MxTest.kids(t).length, m = MxTest.mean(t), w = MxTest.checks(t).length; return `<div class="li tap" data-nav="/mx/test/${t.id}">${mxMark(c)}<div class="li-main"><div class="li-t wrap">${esc(t.title)}</div><div class="li-s">${esc(mxList([fmtDS(t.date), n ? `${n} von ${k} gescannt` : t.pr ? 'gedruckt' : MxTest.keyed(t) < t.q.length ? 'Lösung fehlt noch' : 'bereit zum Drucken', w ? `${w} ansehen` : '']))}</div></div>${m != null ? avgBadge(gsOf(t.cid), m) : ''}${icon('chevron-right', 'chev')}</div>`; }).join('')}</div></div>`
        : `<div class="card pad0"><div class="list">${step('list-checks', 'Lösung antippen', 'Für jede Frage die richtige Antwort')}${step('printer', 'Bögen drucken', 'Für jedes Kind einer, der Name steht schon drauf')}${step('scan-line', 'Kamera drüberhalten', 'Punkte und Noten rechnet die App sofort aus')}</div></div><button class="btn btn-primary ts-go" data-act="ts-new">${icon('plus')}Ersten Test anlegen</button>` };
  },
  page(t) {
    const c = cls(t.cid), st = MxTest.kids(t), n = MxTest.done(t), k = MxTest.keyed(t), N = t.q.length, gs = gsOf(t.cid), ch = MxTest.checks(t), m = MxTest.mean(t), B = (a, i, l, o = '') => `<button class="btn" data-act="${a}" data-id="${t.id}" ${o}>${icon(i)}${l}</button>`, full = k === N, a = byId('assessments', t.aid);
    const main = !full ? { b: `${k} von ${N}`, s: 'Lösungen', p: k / N, x: k ? '' : '' } : !t.pr && !n ? { b: 'Bereit', s: `${plural(N, 'Frage', 'Fragen')}, ${MxTest.P(MxTest.max(t))}`, p: 1, a: 'ts-print', i: 'printer', l: 'Bögen drucken' } : { b: `${n} von ${st.length}`, s: 'gescannt', p: st.length ? n / st.length : 0, ...(n && n >= st.length && !a ? { a: 'ts-give', i: 'check', l: 'Noten übernehmen' } : n >= st.length && a ? { nav: `/assessment/${a.id}`, i: 'chart-column', l: 'Zu den Noten' } : { a: 'ts-scan', i: 'scan-line', l: n ? 'Weiter scannen' : 'Bögen scannen' }) };
    const loose = (t.loose || []).map((x) => `<div class="ts-k"><div class="ts-kh"><b>Bogen ohne Namen</b><span>${fmtNumShort(MxTest.sum(t, x))} von ${MxTest.V(MxTest.max(t))}</span></div><div class="ts-kb"><button class="btn btn-primary sm" data-act="ts-who" data-id="${t.id}" data-x="${x.id}">${icon('user-round')}Zuordnen</button><button class="btn sm" data-act="ts-img" data-id="${t.id}" data-s="${x.id}">Ansehen</button></div></div>`).join('');
    const chk = ch.slice(0, 12).map(({ s, i }) => `<div class="ts-k"><div class="ts-kh"><b>${esc(sName(s))}</b><span>Frage ${i + 1}</span></div><canvas data-ts="${t.id}|${s.id}|${i}"></canvas><div class="ts-kb"><div class="ts-bs">${MxTest.bub(t, i, t.res[s.id].m[i], 'ts-mark', { s: s.id, key: 1 })}</div><button class="btn btn-primary sm" data-act="ts-ok" data-id="${t.id}" data-s="${s.id}" data-i="${i}">Passt so</button></div></div>`).join('');
    const kids = () => `<div class="card pad0"><div class="list">${st.map((s) => { const r = t.res[s.id], p = r ? MxTest.sum(t, r) : 0, e = r ? r.m.filter((x) => !x).length : 0; return `<div class="li tap" data-act="ts-open" data-id="${t.id}" data-s="${s.id}">${UI.avatar(s)}<div class="li-main"><div class="li-t">${esc(sName(s))}</div><div class="li-s">${r ? esc(mxList([`${fmtNumShort(p)} von ${MxTest.V(MxTest.max(t))}`, e ? `${e} leer` : '', r.c.length ? 'bitte ansehen' : ''])) : 'Noch kein Bogen'}</div></div>${r && full ? gradeBadge(gs, MxTest.grade(t, p)) : ''}</div>`; }).join('')}</div></div>`;
    const qs = () => {
      const R = st.map((s) => t.res[s.id]).filter(Boolean); if (!R.length) return UI.empty('chart-column', 'Sobald Bögen gescannt sind, siehst du hier, welche Fragen schwer waren.');
      return `<div class="card pad0"><div class="list">${sortBy(t.q.map((q, i) => { const ok = R.filter((r) => q.a && r.m[i] === q.a).length, w = {}; R.forEach((r) => { for (let j = 0; j < t.opt; j++) if ((r.m[i] >> j & 1) && !(q.a >> j & 1)) w[j] = (w[j] || 0) + 1; }); const top = Object.entries(w).sort((x, y) => y[1] - x[1])[0]; return { i, ok, top }; }), 'ok').map((x) => `<div class="li ts-qr"><b>${x.i + 1}</b><div class="li-main"><span class="ts-bar"><u style="width:${Math.round(100 * x.ok / R.length)}%"></u></span><div class="li-s">${x.ok} von ${R.length} richtig${x.top && x.top[1] > 1 ? `, oft falsch: ${TsSheet.L(t.opt)[x.top[0]]} (${x.top[1]})` : ''}</div></div></div>`).join('')}</div></div>`;
    };
    const key = () => `<div class="card ts-key"><div class="ts-ks">${t.q.map((q, i) => `<div class="ts-r"><b>${i + 1}</b><div class="ts-bs">${MxTest.bub(t, i, q.a, 'ts-key', { key: 1 })}</div><button class="ts-pt" data-act="ts-pt" data-id="${t.id}" data-i="${i}" aria-label="Punkte für Frage ${i + 1}">${fmtNumShort(q.p)}&thinsp;P.</button></div>`).join('')}</div>
        <label class="ts-sw"><span>Mehrere Antworten können richtig sein</span><input type="checkbox" class="switch" data-change="ts-multi" data-id="${t.id}" ${t.multi ? 'checked' : ''}></label>${t.multi ? `<label class="ts-sw"><span>Teilpunkte geben<small>Richtige minus falsche Kreuze</small></span><input type="checkbox" class="switch" data-change="ts-part" data-id="${t.id}" ${t.part ? 'checked' : ''}></label>` : ''}</div>`;
    const tab = !full ? 'key' : MxTest.tab;
    return { title: t.title, sub: `${c.name}, ${fmtD(t.date)}`, back: true, tab: 'more', hue: c.color, cls: 'tsv', actions: [{ icon: 'printer', act: 'ts-print', id: t.id, label: 'Drucken' }, { icon: 'ellipsis', act: 'ts-more', id: t.id, label: 'Mehr' }],
      html: `<div class="rp-top" style="${Max.floodCss(classColor(c))}"><div><b>${main.b}</b><span>${main.s}</span>${m != null && full ? `<em>Schnitt ${MxMark.num(gs, m)}</em>` : ''}</div><span class="rp-bar"><u style="width:${Math.round(100 * main.p)}%"></u></span>${main.l ? `<button ${main.nav ? `data-nav="${main.nav}"` : `data-act="${main.a}" data-id="${t.id}"`}>${icon(main.i)}${main.l}</button>` : ''}</div>
        <div class="rp-b">${full && main.a !== 'ts-scan' && (t.pr || n) ? B('ts-scan', 'scan-line', 'Scannen') : ''}${full && (t.pr || n) ? B('ts-files', 'image', 'Bilder oder PDF') : ''}${n && !a && main.a !== 'ts-give' && full ? B('ts-give', 'check', 'Noten übernehmen') : ''}${a && main.nav == null ? `<button class="btn" data-nav="/assessment/${a.id}">${icon('chart-column')}Zu den Noten</button>` : ''}${!full ? B('ts-keyscan', 'scan-line', 'Lösungsbogen scannen') : ''}</div>
        ${loose || chk ? `<div class="section-title">Bitte ansehen</div><div class="ts-c">${loose}${chk}</div>${ch.length > 12 ? `<p class="hint">Und ${ch.length - 12} weitere</p>` : ''}` : ''}
        ${full ? UI.seg([{ v: 'kids', l: 'Kinder' }, { v: 'qs', l: 'Fragen' }, { v: 'key', l: 'Lösung' }], tab, 'ts-tab') : '<div class="section-title">Tippe die richtigen Antworten an</div>'}${tab === 'key' ? key() : tab === 'qs' ? qs() : kids()}` };
  },
  // Ein Bogen im Einzelnen: alle Antworten, antippen zum Ändern
  sheet(t, s) {
    const r = t.res[s.id] || { m: t.q.map(() => 0), c: [] }, gs = gsOf(t.cid), p = MxTest.sum(t, r);
    return `<div class="ts-sum"><b>${fmtNumShort(p)}</b><span>von ${MxTest.V(MxTest.max(t))}</span>${MxTest.keyed(t) === t.q.length ? gradeBadge(gs, MxTest.grade(t, p)) : ''}</div><div class="ts-ks">${t.q.map((q, i) => `<div class="ts-r ${r.c.includes(i) ? 'q' : ''}"><b>${i + 1}</b><div class="ts-bs">${MxTest.bub(t, i, r.m[i] || 0, 'ts-mark', { s: s.id })}</div><em>${fmtNumShort(round(MxTest.pts(t, i, r.m[i] || 0), 2))}</em></div>`).join('')}</div><canvas class="ts-img" data-ts="${t.id}|${s.id}|"></canvas>`;
  },
  open(t, s) {
    const r = t.res[s.id]; let ch = false;
    UI.open({ title: sName(s), body: `<div id="ts-o" data-t="${t.id}" data-s="${s.id}">${MxTest.sheet(t, s)}</div>`, foot: `${r ? `<button class="btn btn-ghost" data-act="ts-del" data-id="${t.id}" data-s="${s.id}">${icon('trash-2')}Bogen löschen</button>` : ''}<button class="btn btn-primary" data-close>Fertig</button>`, onMount: (el) => MxTest.paint(el), onClose: () => { ch = true; App.render(false); } });
  },
};

if (Max.on()) {
  const T_ = (el) => MxTest.get(el.dataset.id), re = () => { save(); App.render(false); };
  Max.onDraw.push((el) => MxTest.paint(el));
  App.def('/mx/test', () => MxTest.home()); App.def('/mx/test/:id', (p) => { const t = MxTest.get(p.id); return t && cls(t.cid) ? MxTest.page(t) : { title: 'Ankreuztest', back: true, tab: 'more', html: UI.empty('list-checks', 'Diesen Test gibt es nicht mehr.') }; });
  A['ts-new'] = () => { if (!activeClasses().some((c) => studentsOf(c.id).length)) { UI.toast('Leg zuerst eine Klasse mit Kindern an'); return; } MxTest.form(); }; A['ts-tab'] = (el) => { MxTest.tab = el.dataset.v; App.render(false); };
  A['ts-print'] = (el) => MxTest.print(T_(el)); A['ts-scan'] = A['ts-keyscan'] = (el) => MxTest.scan(T_(el)); A['ts-files'] = (el) => MxCam.files(MxTest.opts(T_(el)));
  A['ts-give'] = async (el) => { const t = T_(el), w = MxTest.checks(t).length; if (w && !(await UI.confirm(`${plural(w, 'Frage ist', 'Fragen sind')} noch nicht angesehen. Trotzdem übernehmen?`, { ok: 'Übernehmen' }))) return; MxTest.give(t); UI.toast('Die Noten stehen jetzt in der Notenliste'); App.navigate('/assessment/' + t.aid); };
  A['ts-key'] = (el) => { const t = T_(el), q = t.q[el.dataset.i], b = 1 << el.dataset.j, was = MxTest.keyed(t); q.a = t.multi ? q.a ^ b : q.a === b ? 0 : b; MxTest.link(t); save(); const full = MxTest.keyed(t) === t.q.length; if (full !== (was === t.q.length)) { MxTest.tab = 'key'; App.render(false); } else { el.parentElement.innerHTML = MxTest.bub(t, Number(el.dataset.i), q.a, 'ts-key', { key: 1 }); const h = $('#view .rp-top b') && [...$$('.rp-top b')].pop(); if (!full && h) { const top = document.querySelector('.tsv .rp-top') || h.closest('.rp-top'); top.querySelector('b').textContent = `${MxTest.keyed(t)} von ${t.q.length}`; top.querySelector('u').style.width = `${100 * MxTest.keyed(t) / t.q.length}%`; } } };
  A['ts-pt'] = async (el) => { const t = T_(el), i = Number(el.dataset.i), v = await UI.menu(`Punkte für Frage ${i + 1}`, [0.5, 1, 1.5, 2, 3, 4, 5].map((n) => ({ v: String(n), l: MxTest.P(n), on: t.q[i].p === n })).concat([{ v: 'all', l: 'Für alle Fragen gleich viele', i: 'copy' }])); if (!v) return; if (v === 'all') t.q.forEach((q) => { q.p = t.q[i].p; }); else t.q[i].p = Number(v); MxTest.link(t); re(); };
  A['ts-multi'] = (el) => { const t = T_(el); t.multi = el.checked; if (!t.multi) { t.q.forEach((q) => { q.a &= -q.a; }); t.part = false; } MxTest.link(t); re(); }; A['ts-part'] = (el) => { const t = T_(el); t.part = el.checked; MxTest.link(t); re(); };
  A['ts-ok'] = (el) => { const r = T_(el).res[el.dataset.s]; r.c = r.c.filter((x) => x !== Number(el.dataset.i)); re(); };
  A['ts-mark'] = (el) => {
    const t = T_(el), s = stu(el.dataset.s), i = Number(el.dataset.i), b = 1 << el.dataset.j, r = t.res[s.id] || (t.res[s.id] = { m: t.q.map(() => 0), c: [], at: new Date().toISOString() });
    r.m[i] = t.multi ? r.m[i] ^ b : r.m[i] === b ? 0 : b; MxTest.link(t, s.id); const o = $('#ts-o'); if (o) { r.c = r.c.filter((x) => x !== i); save(); const c = o.querySelector('.ts-img'); o.innerHTML = MxTest.sheet(t, s); if (c) o.querySelector('.ts-img').replaceWith(c); else MxTest.paint(o); } else { save(); el.parentElement.innerHTML = MxTest.bub(t, i, r.m[i], 'ts-mark', { s: s.id, key: 1 }); }
  };
  A['ts-open'] = (el) => MxTest.open(T_(el), stu(el.dataset.s)); A['ts-img'] = (el) => UI.open({ title: 'Gescannter Bogen', body: `<canvas class="ts-img" data-ts="${el.dataset.id}|${el.dataset.s}|"></canvas>`, onMount: (e) => MxTest.paint(e) });
  A['ts-del'] = (el) => { const t = T_(el), sid = el.dataset.s, r = t.res[sid]; delete t.res[sid]; UI.closeAll(); re(); UI.toast('Bogen gelöscht', { undo: () => { t.res[sid] = r; re(); } }); };
  A['ts-who'] = async (el) => {
    const t = T_(el), x = t.loose.find((l) => l.id === el.dataset.x), st = MxTest.kids(t), v = await UI.menu('Wem gehört der Bogen?', [...st.filter((s) => !t.res[s.id]), ...st.filter((s) => t.res[s.id])].map((s) => ({ v: s.id, l: sName(s), s: t.res[s.id] ? 'hat schon ein Ergebnis' : '', i: 'user-round' })).concat([{ v: 'del', l: 'Bogen löschen', i: 'trash-2', danger: true, sep: true }])); if (!v) return;
    t.loose = t.loose.filter((l) => l !== x); const b = await MxDB.get('kv', MxTest.key(t, x.id)).catch(() => null); await MxTest.drop(t, x.id); if (v !== 'del') { t.res[v] = { m: x.m, c: x.c, at: x.at }; if (b) await MxDB.set('kv', MxTest.key(t, v), b).catch(() => {}); MxTest.link(t, v); } re();
  };
  A['ts-more'] = (el) => { const t = T_(el); UI.menu(t.title, [{ l: 'Bearbeiten', i: 'pencil', fn: () => MxTest.form(t) }, { l: 'Für eine andere Klasse kopieren', s: 'Gleiche Fragen, gleiche Lösung', i: 'copy', fn: async () => { const c = await UI.pickClass('Für welche Klasse?'); if (!c) return; const x = { ...deepCopy(t), id: uid(), n: MxTest.num(), cid: c, date: today(), nums: [], res: {}, at: new Date().toISOString() }; ['aid', 'pr', 'loose'].forEach((k) => { x[k] = undefined; }); MxTest.st().list.push(x); save(); App.navigate('/mx/test/' + x.id); } }, { l: 'Lösungsbogen scannen', i: 'scan-line', fn: () => MxTest.scan(t) }, { l: 'Test löschen', s: t.aid ? 'Die Noten in der Notenliste bleiben' : '', i: 'trash-2', danger: true, fn: async () => { if (!(await UI.confirm(`„${t.title}“ mit allen gescannten Bögen löschen?`, { ok: 'Löschen', danger: true }))) return; const l = MxTest.st(); l.list = l.list.filter((x) => x !== t); await MxTest.drop(t); save(); App.navigate('/mx/test', { replace: true }); } }]); };
  MX_TILES.test = { l: 'Ankreuztests', i: 'scan-line', g: 'Noten', sz: ['s', 'm'], nav: '/mx/test', draw: () => { const l = sortBy(MxTest.st().list.filter((t) => cls(t.cid)), 'date'), t = l[l.length - 1]; return t ? { t: t.title, sub: `${MxTest.done(t)} von ${MxTest.kids(t).length} gescannt`, nav: '/mx/test/' + t.id } : { sub: 'Mit der Kamera auswerten' }; } };
}
