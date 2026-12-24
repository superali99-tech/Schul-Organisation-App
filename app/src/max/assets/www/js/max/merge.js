/* Schulplan Max – zwei Stände zusammenführen (Drei-Wege-Vergleich). Reine Rechenlogik, ohne Oberfläche. */
'use strict';
const MxMerge = {
  plain: (x) => !!x && typeof x === 'object' && !Array.isArray(x),
  recs: (a) => Array.isArray(a) && a.every((x) => x && typeof x === 'object' && !Array.isArray(x) && x.id != null) && new Set(a.map((x) => x.id)).size === a.length,
  same(a, b) {
    if (a === b) return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    if (Array.isArray(a)) { if (a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (!MxMerge.same(a[i], b[i])) return false; return true; }
    for (const k in a) if (a[k] !== undefined && !MxMerge.same(a[k], b[k])) return false;
    for (const k in b) if (b[k] !== undefined && a[k] === undefined) return false;
    return true;
  },
  /* base: letzter gemeinsamer Stand (oder null), mine: dieses Gerät, theirs: anderes Gerät, newer: wer bei echtem Widerspruch gewinnt */
  run(base, mine, theirs, newer = 'mine') {
    const log = [], M = MxMerge, same = M.same;
    const m3 = (b, m, t, path) => {
      if (same(m, t)) return m;
      if (b !== undefined && same(b, m)) return t;
      if (b !== undefined && same(b, t)) return m;
      if (M.plain(m) && M.plain(t)) return obj(M.plain(b) ? b : {}, m, t, path);
      if (Array.isArray(m) && Array.isArray(t)) {
        if ((m.length || t.length) && M.recs(m) && M.recs(t)) return list(M.recs(b) ? b : [], m, t, path);
        if (!m.concat(t).some((x) => x && typeof x === 'object') && new Set(m).size === m.length && new Set(t).size === t.length) return set(Array.isArray(b) ? b : [], m, t);
      }
      log.push({ path, mine: m, theirs: t }); return newer === 'mine' ? m : t;
    };
    const obj = (b, m, t, path) => {
      const out = {};
      new Set([...Object.keys(m), ...Object.keys(t)]).forEach((k) => {
        const im = m[k] !== undefined, it = t[k] !== undefined, ib = b[k] !== undefined;
        if (im && it) out[k] = m3(b[k], m[k], t[k], path.concat(k));
        else { const v = im ? m[k] : t[k]; if (v === undefined) return; if (ib && same(b[k], v)) return; out[k] = v; } // unverändert und drüben gelöscht: bleibt gelöscht
      });
      return out;
    };
    // Listen mit Kennung: Eintrag für Eintrag. Die Reihenfolge kommt von der Seite, die umsortiert hat.
    const list = (b, m, t, path) => {
      const mb = new Map(b.map((x) => [x.id, x])), mm = new Map(m.map((x) => [x.id, x])), mt = new Map(t.map((x) => [x.id, x])), res = new Map();
      new Set([...mm.keys(), ...mt.keys()]).forEach((id) => {
        const x = mm.get(id), y = mt.get(id), z = mb.get(id);
        if (x && y) res.set(id, m3(z, x, y, path.concat(id)));
        else { const v = x || y; if (z && same(z, v)) return; res.set(id, v); }
      });
      const common = b.filter((x) => mm.has(x.id)).map((x) => x.id).join(), now = m.filter((x) => mb.has(x.id)).map((x) => x.id).join();
      const [first, second] = b.length && common === now ? [t, m] : [m, t], order = first.filter((x) => res.has(x.id)).map((x) => x.id), inOrder = new Set(order);
      second.forEach((x, i) => { if (!res.has(x.id) || inOrder.has(x.id)) return; let at = order.length; for (let j = i - 1; j >= 0; j--) { const k = order.indexOf(second[j].id); if (k >= 0) { at = k + 1; break; } } if (i === 0 && second.length > 1) { const k = order.indexOf(second[1].id); if (k >= 0) at = k; } order.splice(at, 0, x.id); inOrder.add(x.id); });
      return order.map((id) => res.get(id));
    };
    const set = (b, m, t) => { const B = new Set(b), Mi = new Set(m), T = new Set(t), out = m.filter((x) => T.has(x) || !B.has(x)); t.forEach((x) => { if (!Mi.has(x) && !B.has(x)) out.push(x); }); return out; };
    return { data: m3(base || undefined, mine, theirs, []), log };
  },
  // Doppelt angelegte Einträge derselben Stunde vereinen, jedes Kind nur einmal im Sitzplan
  tidy(d) {
    const one = (coll, key, join) => { if (!Array.isArray(d[coll])) return; const seen = new Map(); d[coll] = d[coll].filter((x) => { const k = key(x), o = seen.get(k); if (!o) { seen.set(k, x); return true; } join(o, x); return false; }); };
    one('attendance', (x) => `${x.classId}|${x.date}|${x.period == null ? '' : x.period}`, (o, x) => { o.e = { ...(x.e || {}), ...(o.e || {}) }; });
    one('lessons', (x) => (x.period == null ? x.id : `${x.classId}|${x.date}|${x.period}`), (o, x) => { Object.keys(x).forEach((k) => { if (k !== 'id' && !o[k] && x[k]) o[k] = x[k]; }); });
    Object.values(d.seating || {}).forEach((p) => { const seen = new Set(); Object.keys((p && p.seats) || {}).forEach((k) => { if (seen.has(p.seats[k])) delete p.seats[k]; else seen.add(p.seats[k]); }); });
    return d;
  },
  // Neuen Stand eintragen, ohne vorhandene Objekte auszutauschen (offene Seiten behalten ihre Verweise)
  apply(to, from) {
    const M = MxMerge;
    Object.keys(to).forEach((k) => { if (from[k] === undefined) delete to[k]; });
    Object.keys(from).forEach((k) => { to[k] = M.put(to[k], from[k]); });
    return to;
  },
  put(a, b) {
    const M = MxMerge;
    if (M.plain(a) && M.plain(b)) return M.apply(a, b);
    if (Array.isArray(a) && Array.isArray(b)) {
      if (b.length && M.recs(b) && M.recs(a)) { const old = new Map(a.map((x) => [x.id, x])); const n = b.map((x) => (old.has(x.id) ? M.apply(old.get(x.id), x) : x)); a.length = 0; n.forEach((x) => a.push(x)); return a; }
      a.length = 0; b.forEach((x) => a.push(x)); return a;
    }
    return b;
  },
  // Stand x hat alles gesehen, was in y steckt?
  covers: (x, y) => Object.keys(y || {}).every((k) => (x[k] || 0) >= y[k]),
};
if (typeof module !== 'undefined') module.exports = MxMerge;
