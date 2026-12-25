/* Schulplan Max – Sitzplan und Gruppen mit Regeln: „Ben nicht neben Tim“ */
'use strict';

const MX_RULES = {
  weg: { l: 'nicht neben', i: 'user-x', two: true, t: (a, b) => `${a} nicht neben ${b}`, g: (a, b) => `${a} und ${b} in verschiedene Gruppen` },
  zus: { l: 'neben', i: 'users', two: true, t: (a, b) => `${a} neben ${b}`, g: (a, b) => `${a} und ${b} in eine Gruppe` },
  vorn: { l: 'sitzt vorne', i: 'arrow-up', t: (a) => `${a} sitzt vorne` },
  hint: { l: 'sitzt hinten', i: 'arrow-down', t: (a) => `${a} sitzt hinten` },
  rand: { l: 'sitzt am Rand', i: 'move-horizontal', t: (a) => `${a} sitzt am Rand` },
  allein: { l: 'sitzt allein', i: 'user-round', t: (a) => `${a} sitzt allein` },
  fest: { l: 'bleibt auf dem Platz', i: 'lock', t: (a) => `${a} bleibt auf dem Platz` },
};
const MX_ROOMS = [
  { v: 'zwei', l: 'Zweiertische', f: (n) => ({ cols: 8, rows: Math.ceil(n / 6), off: (r, c) => c === 2 || c === 5 }) },
  { v: 'drei', l: 'Dreiertische', f: (n) => ({ cols: 7, rows: Math.ceil(n / 6), off: (r, c) => c === 3 }) },
  { v: 'vier', l: 'Gruppentische', f: (n) => ({ cols: 8, rows: 3 * Math.ceil(n / 12) - 1, off: (r, c) => c === 2 || c === 5 || r % 3 === 2 }) },
  { v: 'u', l: 'U-Form', f: (n) => { const c = n > 24 ? 10 : n > 16 ? 8 : 6, r = Math.max(2, Math.ceil((n - c + 2) / 2)); return { cols: c, rows: r, off: (a, b) => b > 0 && b < c - 1 && a < r - 1 }; } },
  { v: 'eins', l: 'Einzeltische', f: (n) => ({ cols: n > 24 ? 11 : 9, rows: Math.ceil(n / (n > 24 ? 6 : 5)), off: (r, c) => c % 2 === 1 }) },
];

const MxRules = {
  tab: 'sitz', sel: '',
  st(cid) { const a = Max.part('rules', {}); const r = a[cid] = a[cid] || { l: [] }; r.l = r.l || []; r.mix = r.mix || { g: false, n: false, neu: true }; r.gr = r.gr || { by: 'size', n: 4, list: null }; r.hist = r.hist || []; return r; },
  live: (cid) => MxRules.st(cid).l.filter((r) => { const a = stu(r.a), b = !MX_RULES[r.k] || !MX_RULES[r.k].two || stu(r.b); return MX_RULES[r.k] && a && b && a.classId === cid; }),
  // Vorname, bei doppelten Vornamen mit dem ersten Buchstaben des Nachnamens
  nm(s) { const l = studentsOf(s.classId).filter((x) => x.firstName === s.firstName); return l.length > 1 ? `${s.firstName} ${(s.lastName || '').slice(0, 1)}.` : s.firstName || sName(s); },
  text(r, grp) { const K = MX_RULES[r.k], a = MxRules.nm(stu(r.a)), b = r.b && stu(r.b) ? MxRules.nm(stu(r.b)) : ''; return grp && K.g ? K.g(a, b) : K.t(a, b); },

  // ------------------------------------------------ Regeln aus normaler Sprache: „Ben, Tim und Leon nicht nebeneinander“
  parse(cid, text) {
    const st = studentsOf(cid), N = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss'), out = [], miss = [];
    String(text || '').split(/[\n;.]+/).map((x) => x.trim()).filter(Boolean).forEach((line) => {
      const t = N(line), W = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); let hit = [], rest = ` ${t} `;
      const take = (s, n) => { const re = new RegExp(`(^|[^a-z])${W(n)}(?=$|[^a-z])`); const m = rest.match(re); if (!m) return; hit.push({ s, i: m.index }); rest = rest.replace(re, (x, a) => a + '_'.repeat(n.length)); };
      st.forEach((s) => { const f = N(`${s.firstName} ${s.lastName}`); if (f.length > 3) take(s, f); }); st.forEach((s) => { const f = N(s.firstName), l = st.filter((x) => N(x.firstName) === f); if (!f || hit.some((h) => h.s === s)) return; if (l.length > 1) { const q = N(`${s.firstName} ${(s.lastName || '').slice(0, 1)}`); take(s, q); } else take(s, f); }); st.forEach((s) => { const f = N(s.lastName); if (f.length > 2 && !hit.some((h) => h.s === s) && st.filter((x) => N(x.lastName) === f).length === 1) take(s, f); });
      hit = sortBy(hit, 'i').map((h) => h.s); const k = /nicht|nie|kein|ohne|auseinander|getrennt|trennen|weg von|weit weg|streit|\bvs\b|gegen/.test(rest) ? 'weg' : /neben|zusammen|bei\b|\bmit\b|beieinander/.test(rest) ? 'zus' : /vorn|erste reihe|nah an der tafel|brille|sieht schlecht|hort schlecht/.test(rest) ? 'vorn' : /hinten|letzte reihe/.test(rest) ? 'hint' : /rand|gang\b|aussen|tur\b/.test(rest) ? 'rand' : /allein|einzeln/.test(rest) ? 'allein' : /bleib|fest|behalt/.test(rest) ? 'fest' : '';
      // „nicht hinten“ heißt vorne, „nicht vorne“ heißt hinten
      const kk = k === 'weg' && hit.length === 1 ? (/hinten/.test(rest) ? 'vorn' : /vorn/.test(rest) ? 'hint' : '') : k; if (!kk || !hit.length || (MX_RULES[kk].two && hit.length < 2)) { miss.push(line); return; }
      if (!MX_RULES[kk].two) hit.forEach((s) => out.push({ k: kk, a: s.id })); else if (/^\s*_+\s+(?:nicht|nie)?\s*(?:neben|bei|zu)/.test(rest) || kk === 'zus') hit.slice(1).forEach((s) => out.push({ k: kk, a: hit[0].id, b: s.id })); else for (let i = 0; i < hit.length; i++) for (let j = i + 1; j < hit.length; j++) out.push({ k: kk, a: hit[i].id, b: hit[j].id });
    });
    return { out, miss };
  },
  add(cid, l) { const st = MxRules.st(cid); let n = 0; l.forEach((r) => { const same = (q) => (q.a === r.a && q.b === r.b) || (q.a === r.b && q.b === r.a), i = st.l.findIndex((q) => (MX_RULES[r.k].two ? MX_RULES[q.k].two && same(q) : q.a === r.a && !MX_RULES[q.k].two && (q.k === r.k || (['vorn', 'hint'].includes(q.k) && ['vorn', 'hint'].includes(r.k))))); if (i >= 0) st.l.splice(i, 1); st.l.push({ id: uid(), ...r }); n++; }); return n; },

  // ------------------------------------------------ Sitzplan
  cells(p) { const l = []; for (let r = 0; r < p.rows; r++) for (let c = 0; c < p.cols; c++) if (!p.off[`${r}_${c}`]) l.push({ k: `${r}_${c}`, r, c, f: p.front === 'top' ? r : p.rows - 1 - r }); const min = Math.min(...l.map((x) => x.f)), has = new Set(l.map((x) => x.k)), st = l.some((x) => has.has(`${x.r}_${x.c + 1}`)) ? 1 : 2; l.forEach((x) => { x.f -= min; x.q = x.c / st; x.st = st; }); return l; },
  grades(st) { const o = {}; st.forEach((s) => { const v = studentAverage(s.id, s.classId, {}).avg; if (v != null) o[s.id] = gsOf(s.classId).low ? v : (15 - v) / 3 + 1; }); return o; },
  // Prüft einen Plan (Platz → Kind) gegen die Regeln
  test(cid, seats) {
    const p = seatPlan(cid), at = {}, C = MxRules.cells(p), M = Math.max(0, ...C.map((x) => x.f)), has = new Set(C.map((x) => x.k)); C.forEach((x) => { if (seats[x.k]) at[seats[x.k]] = x; });
    return MxRules.live(cid).map((r) => {
      const a = at[r.a], b = at[r.b], side = (x, n = 1) => [`${x.r}_${x.c - n}`, `${x.r}_${x.c + n}`]; let ok = true; if (!a || (MX_RULES[r.k].two && !b)) return { r, ok: true, off: true };
      if (r.k === 'weg') ok = !(Math.abs(a.r - b.r) <= 1 && Math.abs(a.q - b.q) <= 1); if (r.k === 'zus') ok = a.r === b.r && Math.abs(a.q - b.q) === 1; if (r.k === 'vorn') ok = a.f === 0 || (M > 3 && a.f === 1); if (r.k === 'hint') ok = a.f >= M - 1; if (r.k === 'rand') ok = side(a, a.st).some((k) => !has.has(k)); if (r.k === 'allein') ok = !side(a).some((k) => seats[k]);
      return { r, ok, near: r.k === 'weg' && !ok && a.r === b.r };
    });
  },
  // Verteilt die Kinder neu und sucht dabei den Plan mit den wenigsten Verstößen (Tauschen mit Abkühlen)
  solve(cid, o = {}) {
    const p = seatPlan(cid), S0 = MxRules.st(cid), st = studentsOf(cid), C = MxRules.cells(p), n = st.length, m = C.length; if (m < n) return { need: n - m };
    const id = st.map((s) => s.id), ix = Object.fromEntries(id.map((x, i) => [x, i])), at = new Map(C.map((x, i) => [x.k, i])), old = {}; Object.entries(p.seats).forEach(([k, s]) => { if (ix[s] != null && at.has(k)) old[ix[s]] = at.get(k); });
    const rl = MxRules.live(cid), M = Math.max(0, ...C.map((x) => x.f)), L = C.map((x) => at.get(`${x.r}_${x.c - x.st}`)), R = C.map((x) => at.get(`${x.r}_${x.c + x.st}`)), solo = m > 0 && C[0].st === 2, two = rl.filter((r) => MX_RULES[r.k].two).map((r) => [r.k === 'weg', ix[r.a], ix[r.b]]), one = rl.filter((r) => !MX_RULES[r.k].two && r.k !== 'fest').map((r) => [r.k, ix[r.a]]), lock = new Set(rl.filter((r) => r.k === 'fest' && old[ix[r.a]] != null).map((r) => ix[r.a]));
    const g = st.map((s) => s.gender), gr = S0.mix.n ? MxRules.grades(st) : {}, v = id.map((x) => gr[x]), was = new Set(); if (S0.mix.neu) Object.entries(old).forEach(([s, c]) => { const q = R[c], t = q != null && Object.keys(old).find((x) => old[x] === q); if (t != null) { was.add(`${s}|${t}`); was.add(`${t}|${s}`); } });
    const cost = (occ, pos) => {
      let e = 0;
      for (const [weg, a, b] of two) { const x = C[pos[a]], y = C[pos[b]], dr = Math.abs(x.r - y.r), dc = Math.abs(x.q - y.q); if (weg) e += dr === 0 && dc === 1 ? 130 : dr <= 1 && dc <= 1 ? 80 : dr === 0 && dc === 2 ? 4 : 0; else e += dr === 0 && dc === 1 ? 0 : 40 + 5 * (dr + dc); }
      for (const [k, a] of one) { const i = pos[a], x = C[i]; if (k === 'vorn') e += x.f * 34; else if (k === 'hint') e += (M - x.f) * 24; else if (k === 'rand') e += L[i] == null || R[i] == null ? 0 : 50; else if (k === 'allein' && !solo) e += (L[i] != null && occ[L[i]] >= 0 ? 60 : 0) + (R[i] != null && occ[R[i]] >= 0 ? 60 : 0); }
      for (let i = 0; i < m; i++) { const a = occ[i]; if (a < 0) continue; e += C[i].f * 0.7; if (S0.mix.neu && old[a] === i) e += 3; const j = R[i], b = j == null ? -1 : occ[j]; if (b < 0) continue; if (S0.mix.g && g[a] && g[a] === g[b]) e += 5; if (S0.mix.n && v[a] != null && v[b] != null) e += 4 * Math.max(0, 1.5 - Math.abs(v[a] - v[b])); if (was.has(`${a}|${b}`)) e += 9; }
      return e;
    };
    let best = null; const T = Math.max(1, Number(o.tries) || 3);
    for (let t = 0; t < T && !(best && best.e < 25 && !rl.length); t++) {
      const occ = new Array(m).fill(-1), pos = new Array(n).fill(-1); lock.forEach((a) => { occ[old[a]] = a; pos[a] = old[a]; }); const free = shuffle(C.map((x, i) => i).filter((i) => occ[i] < 0)).sort((a, b) => C[a].f - C[b].f), rest = shuffle(id.map((x, i) => i).filter((i) => !lock.has(i))); rest.forEach((a, i) => { occ[free[i]] = a; pos[a] = free[i]; });
      let e = cost(occ, pos), top = { e, occ: occ.slice() }; const N = o.steps || 9000, mv = C.map((x, i) => i).filter((i) => !lock.has(occ[i]) || occ[i] < 0);
      for (let s = 0; s < N && mv.length > 1; s++) { const i = mv[(Math.random() * mv.length) | 0], j = mv[(Math.random() * mv.length) | 0], a = occ[i], b = occ[j]; if (i === j || (a < 0 && b < 0)) continue; occ[i] = b; occ[j] = a; if (a >= 0) pos[a] = j; if (b >= 0) pos[b] = i; const f = cost(occ, pos), K = 30 * Math.pow(0.012, s / N); if (f <= e || Math.random() < Math.exp((e - f) / K)) { e = f; if (e < top.e) top = { e, occ: occ.slice() }; } else { occ[i] = a; occ[j] = b; if (a >= 0) pos[a] = i; if (b >= 0) pos[b] = j; } }
      if (!best || top.e < best.e) best = top;
    }
    const seats = {}; best.occ.forEach((a, i) => { if (a >= 0) seats[C[i].k] = id[a]; }); return { seats, e: best.e };
  },
  room(cid, k) { const p = seatPlan(cid), n = studentsOf(cid).length, R = MX_ROOMS.find((x) => x.v === k).f(Math.max(4, n)), old = MxRules.cells(p).map((x) => p.seats[x.k]).filter(Boolean); p.rows = clamp(R.rows, 1, 12); p.cols = R.cols; p.off = {}; for (let r = 0; r < p.rows; r++) for (let c = 0; c < p.cols; c++) if (R.off(r, c)) p.off[`${r}_${c}`] = true; p.seats = {}; MxRules.cells(p).sort((a, b) => a.f - b.f || a.c - b.c).forEach((x, i) => { if (old[i]) p.seats[x.k] = old[i]; }); },

  // ------------------------------------------------ Gruppen
  groups(cid, o = {}) {
    const S0 = MxRules.st(cid), st = studentsOf(cid).filter((s) => !(o.without && o.without.has(s.id))), n = st.length; if (!n) return []; const k = clamp(o.count ? Math.round(o.count) : Math.max(1, Math.round(n / (o.size || 4))), 1, n);
    const ix = Object.fromEntries(st.map((s, i) => [s.id, i])), two = MxRules.live(cid).filter((r) => MX_RULES[r.k].two && ix[r.a] != null && ix[r.b] != null).map((r) => [r.k === 'weg', ix[r.a], ix[r.b]]), gr = S0.mix.n ? MxRules.grades(st) : {}, v = st.map((s) => gr[s.id]), vm = avg(v.filter((x) => x != null)) || 0, g = st.map((s) => (s.gender === 'w' ? 1 : 0)), H = {};
    if (S0.mix.neu) S0.hist.slice(-8).forEach((l) => l.forEach((q) => q.forEach((a, i) => q.slice(i + 1).forEach((b) => { if (ix[a] != null && ix[b] != null) { const w = `${Math.min(ix[a], ix[b])}|${Math.max(ix[a], ix[b])}`; H[w] = (H[w] || 0) + 1; } }))));
    const P = Object.entries(H).map(([w, c]) => [...w.split('|').map(Number), c]), cost = (z) => { let e = 0; for (const [weg, a, b] of two) if (weg === (z[a] === z[b])) e += weg ? 100 : 70; for (const [a, b, c] of P) if (z[a] === z[b]) e += 1.6 * c; if (S0.mix.g || S0.mix.n) { const c = new Array(k).fill(0), w = new Array(k).fill(0), q = new Array(k).fill(0); z.forEach((x, i) => { c[x]++; w[x] += g[i]; q[x] += (v[i] == null ? vm : v[i]) - vm; }); const mw = sum(g) / n; for (let i = 0; i < k; i++) { if (S0.mix.g) e += 6 * Math.pow(w[i] - mw * c[i], 2); if (S0.mix.n) e += 5 * Math.pow(q[i], 2) / Math.max(1, c[i]); } } return e; };
    let best = null; for (let t = 0; t < 3 && !(best && best.e < 0.01); t++) { const z = new Array(n), od = shuffle(st.map((s, i) => i)); od.forEach((a, i) => { z[a] = i % k; }); let e = cost(z), top = { e, z: z.slice() }; const N = two.length || P.length || S0.mix.g || S0.mix.n ? 7000 : 0; for (let s = 0; s < N; s++) { const a = (Math.random() * n) | 0, b = (Math.random() * n) | 0; if (z[a] === z[b]) continue; [z[a], z[b]] = [z[b], z[a]]; const f = cost(z), K = 20 * Math.pow(0.01, s / N); if (f <= e || Math.random() < Math.exp((e - f) / K)) { e = f; if (e < top.e) top = { e, z: z.slice() }; } else [z[a], z[b]] = [z[b], z[a]]; } if (!best || top.e < best.e) best = top; }
    const out = Array.from({ length: k }, () => []); best.z.forEach((x, i) => out[x].push(st[i].id)); return out;
  },
  gcheck: (cid, l) => { const at = {}; l.forEach((g, i) => g.forEach((s) => { at[s] = i; })); return MxRules.live(cid).filter((r) => MX_RULES[r.k].two).map((r) => ({ r, ok: at[r.a] == null || at[r.b] == null || (r.k === 'weg') === (at[r.a] !== at[r.b]) })); },
  gtext: (cid, l) => `Gruppen ${cName(cid)}, ${fmtD(today())}\n\n` + l.map((g, i) => `Gruppe ${i + 1}: ${g.map((s) => sName(stu(s))).join(', ')}`).join('\n'),

  // ------------------------------------------------ Seite
  grid(cid) {
    const p = seatPlan(cid), T = MxRules.test(cid, p.seats), bad = new Set(T.filter((x) => !x.ok).flatMap((x) => [x.r.a, x.r.b])), ab = absentOn(cid, today()), ed = App.seatOff, cw = [], rh = []; for (let c = 0; c < p.cols; c++) cw.push(Array.from({ length: p.rows }, (_, r) => p.off[`${r}_${c}`]).every(Boolean)); for (let r = 0; r < p.rows; r++) rh.push(Array.from({ length: p.cols }, (_, c) => p.off[`${r}_${c}`]).every(Boolean));
    let h = ''; for (let r = 0; r < p.rows; r++) for (let c = 0; c < p.cols; c++) { const k = `${r}_${c}`, off = p.off[k], s = stu(p.seats[k]); h += off && !ed ? '<i></i>' : `<button class="sz-s ${s ? 'has' : ''} ${off ? 'gap' : ''} ${MxRules.sel === k ? 'sel' : ''} ${s && bad.has(s.id) ? 'bad' : ''} ${s && ab.has(s.id) ? 'abs' : ''}" data-act="sz-tap" data-k="${k}" ${s ? `data-sid="${s.id}"` : ''}>${s && !off ? `<span lang="de">${esc(MxRules.nm(s))}</span>` : ''}</button>`; }
    const b = '<div class="sz-b">Tafel</div>'; return `<div class="sz-w">${p.front === 'top' ? b : ''}<div class="sz-g" style="grid-template-columns:${cw.map((x) => (x && !ed ? 'minmax(8px,.3fr)' : 'minmax(0,1fr)')).join(' ')};grid-template-rows:${rh.map((x) => (x && !ed ? '14px' : 'auto')).join(' ')}">${h}</div>${p.front === 'top' ? '' : b}</div>`;
  },
  rules(cid, grp) {
    const T = grp ? (MxRules.st(cid).gr.list ? MxRules.gcheck(cid, MxRules.st(cid).gr.list) : MxRules.live(cid).filter((r) => MX_RULES[r.k].two).map((r) => ({ r, ok: null }))) : MxRules.test(cid, seatPlan(cid).seats), mx = MxRules.st(cid).mix, sw = (k, l, s) => `<label class="ts-sw"><span>${l}${s ? `<small>${s}</small>` : ''}</span><input type="checkbox" class="switch" data-change="sz-mix" data-k="${k}" ${mx[k] ? 'checked' : ''}></label>`;
    return `<div class="card sz-r"><div class="card-h"><h3>Regeln</h3><button class="btn sm" data-act="sz-rule">${icon('plus')}Auswählen</button></div><form class="sz-f" data-submit="sz-say"><input class="inline-input" id="sz-say" placeholder="Ben nicht neben Tim" autocomplete="off" enterkeyhint="done"><button class="btn btn-primary" data-act="sz-say" aria-label="Regel hinzufügen">${icon('arrow-right')}</button></form>
      ${T.length ? `<div class="list">${T.map(({ r, ok }) => `<div class="li sz-l"><span class="sz-i ${ok === false ? 'no' : ok ? 'ja' : ''}">${icon(ok === false ? 'x' : ok ? 'check' : MX_RULES[r.k].i)}</span><div class="li-main"><div class="li-t wrap">${esc(MxRules.text(r, grp))}</div></div><button class="btn btn-icon sm" data-act="sz-del" data-r="${r.id}" aria-label="Regel löschen">${icon('trash-2')}</button></div>`).join('')}</div>` : ''}
      ${sw('g', 'Mädchen und Jungen mischen')}${sw('n', 'Starke und Schwächere mischen', 'nach den Noten')}${sw('neu', grp ? 'Möglichst neue Gruppen' : 'Neue Nachbarn', grp ? 'wer schon zusammen war, kommt seltener zusammen' : 'nicht wieder dieselben nebeneinander')}</div>`;
  },
  gcards(cid) { const l = MxRules.st(cid).gr.list; if (!l) return ''; const c = classColor(cls(cid)); return `<div class="gq">${l.map((g, i) => `<div class="gq-c" style="${Max.floodCss(c)}"><b>Gruppe ${i + 1}</b>${g.filter((s) => stu(s)).map((s) => `<button data-act="sz-move" data-g="${i}" data-s="${s}">${esc(sName(stu(s)))}</button>`).join('')}</div>`).join('')}</div>`; },
  say(cid) { const T = MxRules.test(cid, seatPlan(cid).seats), bad = T.filter((x) => !x.ok).length, l = Object.values(seatPlan(cid).seats).filter((s) => stu(s)).length; return !l ? 'Noch sitzt niemand' : !T.length ? `${l} Kinder sitzen` : bad ? `${bad} von ${plural(T.length, 'Regel', 'Regeln')} ${bad === 1 ? 'passt' : 'passen'} nicht` : T.length === 1 ? 'Die Regel passt' : `Alle ${T.length} Regeln passen`; },
  // Kopfzeile: Ergebnis der Regeln oder, wenn ein Platz ausgewählt ist, was man jetzt tun kann
  top(cid) {
    const p = seatPlan(cid), k = MxRules.sel, s = k && stu(k.startsWith('s:') ? k.slice(2) : p.seats[k]); if (s) return `<b>${esc(MxRules.nm(s))}: neuen Platz antippen</b>${k.startsWith('s:') ? '' : `<button class="btn" data-act="sz-kid" data-s="${s.id}">${icon('ellipsis')}Mehr</button>`}`;
    return `<b id="sz-say2" class="${MxRules.test(cid, p.seats).some((x) => !x.ok) ? 'no' : ''}">${MxRules.say(cid)}</b><button class="btn btn-primary" data-act="sz-go">${icon('shuffle')}Neu verteilen</button>`;
  },
  body(cid) {
    const p = seatPlan(cid), S0 = MxRules.st(cid), grp = MxRules.tab === 'gr', st = studentsOf(cid), free = st.filter((s) => !Object.values(p.seats).includes(s.id)), G = S0.gr, D = (k, l) => `<span class="sz-n">${l}<button data-act="seat-dim" data-id="${cid}" data-k="${k}" data-d="-1" aria-label="weniger">${icon('minus')}</button><b>${p[k]}</b><button data-act="seat-dim" data-id="${cid}" data-k="${k}" data-d="1" aria-label="mehr">${icon('plus')}</button></span>`;
    const left = grp ? `<div class="card sz-gm"><div class="sz-gs">${UI.seg([{ v: 'size', l: 'Kinder je Gruppe' }, { v: 'count', l: 'Anzahl Gruppen' }], G.by, 'sz-by')}<span class="sz-n big"><button data-act="sz-gn" data-d="-1" aria-label="weniger">${icon('minus')}</button><b>${G.n}</b><button data-act="sz-gn" data-d="1" aria-label="mehr">${icon('plus')}</button></span></div><button class="btn btn-primary sz-go" data-act="sz-group">${icon('shuffle')}Gruppen bilden</button></div>${MxRules.gcards(cid)}${G.list ? `<div class="rp-b"><button class="btn" data-act="sz-beam">${icon('projector')}Auf den Beamer</button><button class="btn" data-act="sz-gprint">${icon('printer')}Drucken</button><button class="btn" data-act="sz-gcopy">${icon('copy')}Kopieren</button></div>` : ''}`
      : `<div class="sz-h">${MxRules.top(cid)}</div>${App.seatOff ? '<p class="hint sz-hint">Tippe Plätze an, die es nicht gibt. So entstehen Gänge.</p>' : ''}${MxRules.grid(cid)}${free.length && !App.seatOff ? `<div class="sz-p"><span>Ohne Platz</span>${free.map((s) => `<button class="chip ${MxRules.sel === 's:' + s.id ? 'on' : ''}" data-act="sz-pool" data-s="${s.id}">${esc(MxRules.nm(s))}</button>`).join('')}</div>` : ''}
        <div class="sz-t"><button class="btn" data-act="sz-room">${icon('layout-grid')}Tische</button><button class="btn ${App.seatOff ? 'btn-primary' : ''}" data-act="seat-offmode">${App.seatOff ? 'Fertig' : 'Gänge'}</button>${D('rows', 'Reihen')}${D('cols', 'Plätze')}</div>`;
    return `${UI.seg([{ v: 'sitz', l: 'Sitzplan' }, { v: 'gr', l: 'Gruppen' }], MxRules.tab, 'sz-tab')}${st.length ? `<div class="sz-x"><div id="sz-l">${left}</div><div id="sz-r">${MxRules.rules(cid, grp)}</div></div>` : UI.empty('users', 'In dieser Klasse sind noch keine Kinder.')}`;
  },
  acts: (cid) => (MxRules.tab === 'gr' ? [] : [{ icon: 'arrow-up-down', act: 'seat-front', id: cid, label: 'Tafel auf die andere Seite' }, { icon: 'printer', act: 'seat-print', id: cid, label: 'Sitzplan drucken' }]),
  page(cid) {
    const c = cls(cid), grp = MxRules.tab === 'gr';
    return { title: grp ? 'Gruppen' : 'Sitzplan', sub: 'mit Regeln', back: true, tab: 'more', hue: c.color, cls: 'szp', actions: MxRules.acts(cid),
      html: `${activeClasses().length > 1 ? `<div class="chips mx-kc">${activeClasses().map((x) => `<button class="chip ${x.id === cid ? 'on' : ''}" data-act="sz-class" data-v="${x.id}">${esc(x.name)}</button>`).join('')}</div>` : ''}${MxRules.body(cid)}` };
  },
  // Kinder gleiten von ihrem alten auf den neuen Platz
  slide(fn) {
    const old = {}; $$('.sz-s[data-sid]').forEach((b) => { const r = b.getBoundingClientRect(); if (r.width) old[b.dataset.sid] = r; }); fn(); if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    $$('.sz-s[data-sid]').forEach((b, i) => { const a = old[b.dataset.sid], r = b.getBoundingClientRect(); if (a && r.width && (a.left !== r.left || a.top !== r.top) && b.animate) b.animate([{ transform: `translate(${a.left - r.left}px,${a.top - r.top}px)`, zIndex: 3 }, { transform: 'none', zIndex: 3 }], { duration: 520, delay: i * 7, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }); });
  },
};

if (Max.on()) {
  const C_ = () => { const m = String(App.path).match(/^\/(?:mx\/sitz|class)\/([^/?]+)/); return m && cls(m[1]) ? m[1] : MxMark.cid(); }, re = () => { save(); App.render(false); };
  App.def('/mx/sitz/:cid?', (p) => { const cid = p.cid && cls(p.cid) ? p.cid : MxMark.cid(); if (!cid) return { title: 'Sitzplan', back: true, tab: 'more', html: UI.empty('armchair', 'Leg zuerst eine Klasse an.') }; return MxRules.page(cid); });
  A['sz-class'] = (el) => { MxMark.cid(el.dataset.v); MxRules.sel = ''; App.navigate('/mx/sitz/' + el.dataset.v, { replace: true }); }; A['sz-tab'] = (el) => { MxRules.tab = el.dataset.v; MxRules.sel = ''; App.seatOff = false; App.render(false); };
  A['sz-go'] = () => {
    const cid = C_(), p = seatPlan(cid), old = { ...p.seats }, r = MxRules.solve(cid); if (r.need) { UI.toast(`Es fehlen ${plural(r.need, 'Platz', 'Plätze')}. Stell mehr Reihen oder Plätze ein.`, { type: 'err' }); return; }
    p.seats = r.seats; MxRules.sel = ''; MxRules.slide(re); Native.call('vibrate', 25); UI.toast(MxRules.say(cid), { undo: () => { p.seats = old; MxRules.slide(re); } });
  };
  A['sz-tap'] = (el) => {
    const cid = C_(), p = seatPlan(cid), k = el.dataset.k; if (App.seatOff) { if (p.off[k]) delete p.off[k]; else { p.off[k] = true; delete p.seats[k]; } re(); return; } const s = MxRules.sel;
    if (!s) { if (p.seats[k]) MxRules.sel = k; App.render(false); return; } if (s === k) { MxRules.sel = ''; App.render(false); return; } MxRules.sel = '';
    if (s.startsWith('s:')) { Object.keys(p.seats).forEach((q) => { if (p.seats[q] === s.slice(2)) delete p.seats[q]; }); p.seats[k] = s.slice(2); } else { const a = p.seats[s], b = p.seats[k]; if (b) p.seats[s] = b; else delete p.seats[s]; if (a) p.seats[k] = a; else delete p.seats[k]; } MxRules.slide(re);
  };
  A['sz-pool'] = (el) => { const k = 's:' + el.dataset.s; MxRules.sel = MxRules.sel === k ? '' : k; App.render(false); };
  A['sz-room'] = async () => { const cid = C_(), p = seatPlan(cid), old = deepCopy(p), v = await UI.menu('Wie stehen die Tische?', MX_ROOMS.map((r) => ({ v: r.v, l: r.l, i: 'layout-grid' }))); if (!v) return; MxRules.room(cid, v); MxRules.slide(re); UI.toast('Tische umgestellt', { undo: () => { Object.assign(p, old); re(); } }); };
  A['sz-say'] = () => { const i = [...$$('#sz-say')].pop(), cid = C_(); if (!i || !i.value.trim()) return; const { out, miss } = MxRules.parse(cid, i.value); if (!out.length) { UI.toast('Das habe ich nicht verstanden. Schreib zum Beispiel „Ben nicht neben Tim“ oder „Mia sitzt vorne“.', { ms: 5000 }); return; } MxRules.add(cid, out); re(); if (miss.length) UI.toast(`Nicht verstanden: ${miss.join(', ')}`, { ms: 5000 }); if (matchMedia('(pointer: fine)').matches) { const n = [...$$('#sz-say')].pop(); if (n) n.focus(); } };
  A['sz-rule'] = () => { const cid = C_(), o = studentsOf(cid).map((s) => ({ v: s.id, l: sName(s) })); UI.form({ title: 'Neue Regel', submit: 'Hinzufügen', fields: [{ k: 'a', label: 'Wer', type: 'select', opts: o }, { k: 'k', label: 'Regel', type: 'select', opts: Object.entries(MX_RULES).map(([v, x]) => ({ v, l: x.l })) }, { k: 'b', label: 'Wen', type: 'select', opts: o, if: 'k=weg|zus' }], values: { a: (o[0] || {}).v, k: 'weg', b: (o[1] || {}).v }, onSave: (v) => { if (MX_RULES[v.k].two && v.a === v.b) { UI.toast('Bitte zwei verschiedene Kinder wählen', { type: 'err' }); return false; } MxRules.add(cid, [{ k: v.k, a: v.a, ...(MX_RULES[v.k].two ? { b: v.b } : {}) }]); re(); return true; } }); };
  A['sz-del'] = (el) => { const st = MxRules.st(C_()), i = st.l.findIndex((r) => r.id === el.dataset.r); if (i < 0) return; const [x] = st.l.splice(i, 1); re(); UI.toast('Regel gelöscht', { undo: () => { st.l.splice(i, 0, x); re(); } }); };
  A['sz-mix'] = (el) => { MxRules.st(C_()).mix[el.dataset.k] = el.checked; save(); };
  A['sz-by'] = (el) => { const G = MxRules.st(C_()).gr; G.by = el.dataset.v; G.n = G.by === 'size' ? 4 : 6; re(); }; A['sz-gn'] = (el) => { const G = MxRules.st(C_()).gr; G.n = clamp(G.n + Number(el.dataset.d), G.by === 'size' ? 2 : 1, 20); re(); };
  A['sz-group'] = () => { const cid = C_(), st = MxRules.st(cid), G = st.gr, ab = absentOn(cid, today()), old = G.list; G.list = MxRules.groups(cid, { [G.by === 'size' ? 'size' : 'count']: G.n, without: ab }); if (old && G.at === today()) st.hist.pop(); st.hist = [...st.hist, G.list].slice(-8); G.at = today(); re(); Native.call('vibrate', 25); const bad = MxRules.gcheck(cid, G.list).filter((x) => !x.ok).length, m = [ab.size ? `${plural(ab.size, 'Kind fehlt', 'Kinder fehlen')} heute` : '', bad ? `${plural(bad, 'Regel passt', 'Regeln passen')} nicht` : ''].filter(Boolean).join(', '); if (m) UI.toast(m); };
  A['sz-move'] = async (el) => { const cid = C_(), G = MxRules.st(cid).gr, i = Number(el.dataset.g), sid = el.dataset.s, v = await UI.menu(sName(stu(sid)), G.list.map((g, j) => (j === i ? null : { v: String(j), l: `In Gruppe ${j + 1}`, s: g.map((x) => (stu(x) || {}).firstName).join(', '), i: 'arrow-right' })).filter(Boolean)); if (v == null) return; G.list[i] = G.list[i].filter((x) => x !== sid); G.list[Number(v)].push(sid); G.list = G.list.filter((g) => g.length); re(); };
  A['sz-beam'] = () => { const cid = C_(), G = MxRules.st(cid).gr; MxBeamer.push({ cid, groups: G.list.map((g) => g.filter((x) => stu(x)).map((x) => MxRules.nm(stu(x)))), gn: 0, pick: '' }); UI.toast('Die Gruppen stehen auf dem Beamer'); };
  A['sz-gcopy'] = () => Files.copy(MxRules.gtext(C_(), MxRules.st(C_()).gr.list)); A['sz-gprint'] = () => { const cid = C_(), l = MxRules.st(cid).gr.list; Print.show(`Gruppen ${cName(cid)}`, `<div class="mr gq-p">${l.map((g, i) => `<section class="k"><h3>Gruppe ${i + 1}</h3><p>${g.map((s) => esc(sName(stu(s)))).join('<br>')}</p></section>`).join('')}</div>`); };
  document.addEventListener('submit', (e) => { const f = e.target.closest('.sz-f'); if (f) { e.preventDefault(); A['sz-say'](); } });
  Max.page('/class/:id/:tab?', (p, old) => { const v = old(p), c = cls(p.id); if (c && App.lastClassTab === 'seating') { v.html = v.html.replace(/(<div class="tabs">[\s\S]*?<\/button><\/div>)[\s\S]*$/, (x, t) => t + MxRules.body(c.id)); v.cls = `${v.cls || ''} szp`; v.actions = [...MxRules.acts(c.id), ...(v.actions || [])]; } return v; });
  A['sz-kid'] = (el) => { const cid = C_(), s = stu(el.dataset.s), p = seatPlan(cid), k = Object.keys(p.seats).find((x) => p.seats[x] === s.id); MxRules.sel = ''; App.render(false); const obs = (kind) => { upsert('observations', { studentId: s.id, classId: cid, date: today(), kind, text: '' }); save(); UI.toast(`${OBS_KINDS[kind].l}: ${sShort(s)}`); }, fix = MxRules.st(cid).l.find((r) => r.k === 'fest' && r.a === s.id); UI.menu(sName(s), [{ l: 'Mitarbeit gut', i: 'thumbs-up', fn: () => obs('plus') }, { l: 'Mitarbeit schwach', i: 'thumbs-down', fn: () => obs('minus') }, { l: 'Profil öffnen', i: 'user', fn: () => App.navigate('/student/' + s.id) }, { l: fix ? 'Platz wieder freigeben' : 'Bleibt immer auf diesem Platz', i: fix ? 'lock-open' : 'lock', fn: () => { const st = MxRules.st(cid); if (fix) st.l.splice(st.l.indexOf(fix), 1); else MxRules.add(cid, [{ k: 'fest', a: s.id }]); re(); } }, { l: 'Vom Platz nehmen', i: 'x', sep: true, fn: () => { delete p.seats[k]; re(); } }]); };
}
