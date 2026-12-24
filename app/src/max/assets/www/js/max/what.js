/* Schulplan Max – Notenvorschau „Was wäre, wenn …“ (Nr. 12). Es wird nur gerechnet, eingetragen wird nichts. */
'use strict';

const MxWhat = {
  mem: {}, // Planspiel je Kind, nur bis zum Schließen der App
  cur: { sub: '', t: '' },
  term: () => MxWhat.cur.t || currentTerm() || '1',
  g(s) {
    const subs = MxMark.subs(s.classId), sub = subs.some((x) => x.id === MxWhat.cur.sub) ? MxWhat.cur.sub : subs[0].id, k = `${s.id}|${sub}|${MxWhat.term()}`;
    if (!MxWhat.mem[k]) { const ex = S.categories.find((x) => x.exam) || S.categories[0] || { id: '' }; MxWhat.mem[k] = { sub, t: MxWhat.term(), add: [], mod: {}, goal: null, gc: ex.id }; }
    return MxWhat.mem[k];
  },
  // Schnitt mit geänderten, weggelassenen und zusätzlichen Noten; rechnet genau wie die Notentabelle
  calc(s, g, more = []) {
    const c = s.classId, o = MxMark.span(g.t), by = {}, put = (k, v, w) => { const b = (by[k] = by[k] || { s: 0, w: 0 }); b.s += v * w; b.w += w; };
    assessmentsOf(c, { subjectId: MxMark.q(c, g.sub), from: o.from, to: o.to }).forEach((a) => { const m = g.mod[a.id], v = m === 'x' ? null : m != null ? m : assessmentGrade(a, s.id); if (v != null) put(a.catId, v, Number(a.weight) || 1); });
    g.add.concat(more).forEach((x) => put(x.c, x.v, 1));
    let t = 0, w = 0; const ks = Object.keys(by); ks.forEach((k) => { const q = catWeight(cat(k) || { id: k, weight: 1 }, c); t += (by[k].s / by[k].w) * q; w += q; });
    return w ? t / w : ks.length ? avg(ks.map((k) => by[k].s / by[k].w)) : null;
  },
  vals: (gs) => gs.buttons.map((b) => gs.parse(b)), // beste zuerst
  // Schlechteste Note, die in n weiteren Leistungen noch für das Ziel reicht; null = geht nicht
  need(s, g, goal, n = 1, k = g.gc) {
    const gs = gsOf(s.classId), l = MxWhat.vals(gs);
    for (let i = l.length - 1; i >= 0; i--) { const a = MxWhat.calc(s, g, Array.from({ length: n }, () => ({ c: k, v: l[i] }))); if (a != null && !MxMark.better(gs, goal, gs.whole(a))) return l[i]; }
    return null;
  },
  catN: (k) => String((cat(k) || { name: 'Leistung' }).name).split(/\s*[/(]/)[0].trim() || 'Leistung', // „Klassenarbeit / Klausur“ → „Klassenarbeit“
  // Antwort in einem Satz
  say(s, g) {
    const gs = gsOf(s.classId), V = s.firstName || sName(s), G = g.goal, a = MxWhat.calc(s, g), q = `„${MxWhat.catN(g.gc)}“`, p = (v) => (gs.id === 'punkte' ? plural(v, 'Punkt', 'Punkte') : `eine ${gs.format(v)}`), worst = MxWhat.vals(gs).slice(-1)[0];
    const has = a != null && !MxMark.better(gs, G, gs.whole(a)), n1 = MxWhat.need(s, g, G);
    if (has) return n1 === worst ? `${V} hat dieses Ziel sicher. Selbst die schlechteste Note in ${q} ändert daran nichts.` : `${V} steht schon dort. Damit es so bleibt, reicht als nächste Note in ${q} ${p(n1)}.`;
    if (n1 != null) return `${V} braucht als nächste Note in ${q} mindestens ${p(n1)}.`;
    for (const n of [2, 3]) { const v = MxWhat.need(s, g, G, n); if (v != null) return `Eine Note in ${q} reicht dafür nicht. Mit ${n === 2 ? 'zwei' : 'drei'} Noten klappt es, wenn jede mindestens ${gs.id === 'punkte' ? plural(v, 'Punkt', 'Punkte') + ' hat' : `eine ${gs.format(v)} ist`}.`; }
    return `Allein mit Noten in ${q} ist dieses Ziel im Moment nicht zu schaffen.`;
  },
  // Klassenliste: Wer steht auf der Kippe?
  edge(s) {
    const g = { ...MxWhat.g(s), add: [], mod: {} }, gs = gsOf(s.classId), a = MxWhat.calc(s, g); if (a == null) return { a: null, d: 99 };
    const w = gs.whole(a), up = gs.low ? w - 1 : w + 1, ok = gs.low ? up >= 1 : up <= 15, d = ok ? (gs.low ? a - (w - 0.5) : w + 0.5 - a) : 99;
    return { a, w, up: ok ? up : null, d, v: ok ? MxWhat.need(s, g, up) : null, gs };
  },
  home() {
    const cid = MxMark.cid(), subs = cid ? MxMark.subs(cid) : [], sub = subs.some((x) => x.id === MxWhat.cur.sub) ? MxWhat.cur.sub : (subs[0] || {}).id, e = {}, ex = S.categories.find((x) => x.exam) || S.categories[0];
    if (cid) studentsOf(cid).forEach((s) => { e[s.id] = MxWhat.edge(s); });
    return { title: 'Was wäre, wenn …', sub: 'Noten vorausberechnen', tab: 'more', cls: 'wip', html: MxMark.pick({ cid, act: 'wi-class',
      top: `<div class="wi-opt">${UI.seg(MxMark.TERMS, MxWhat.term(), 'wi-term')}${subs.length > 1 ? `<div class="chips">${subs.map((x) => `<button class="chip${x.id === sub ? ' on' : ''}" data-act="wi-sub" data-v="${x.id}">${esc(x.name)}</button>`).join('')}</div>` : ''}</div>`,
      sort: (l) => sortBy(l, (s) => e[s.id].d, (s) => sNameRev(s)),
      row: (s) => { const x = e[s.id]; return { nav: `/mx/was/${s.id}`, sub: x.a == null ? 'Noch keine Noten' : x.up == null ? 'Besser geht es nicht' : x.v == null ? `Für ${x.gs.id === 'punkte' ? plural(x.up, 'Punkt', 'Punkte') : `eine ${x.up}`} reicht eine Note nicht` : `Für ${x.gs.id === 'punkte' ? plural(x.up, 'Punkt', 'Punkte') : `eine ${x.up}`}: ${esc(ex ? MxWhat.catN(ex.id) : 'nächste Note')} ${x.v === MxWhat.vals(x.gs)[0] ? x.gs.format(x.v) : `${x.gs.format(x.v)} oder besser`}`, end: x.a == null ? '' : avgBadge(x.gs, x.a) }; } }) };
  },
  page(p) {
    const s = stu(p.sid), c = s && cls(s.classId); if (!c) return { title: 'Was wäre, wenn …', tab: 'more', html: UI.empty('user', 'Dieses Kind gibt es nicht mehr.') };
    const gs = gsOf(c.id), g = MxWhat.g(s), o = MxMark.span(g.t), subs = MxMark.subs(c.id), list = sortBy(assessmentsOf(c.id, { subjectId: MxMark.q(c.id, g.sub), from: o.from, to: o.to }).filter((a) => assessmentGrade(a, s.id) != null), 'date').reverse(), l = MxWhat.vals(gs), now = MxWhat.calc(s, { ...g, add: [], mod: {} });
    if (g.goal == null) g.goal = now == null ? (gs.low ? 2 : 10) : clamp(gs.whole(now) + (gs.low ? -1 : 1), gs.low ? 1 : 0, gs.low ? 6 : 15);
    return { title: sName(s), sub: 'Was wäre, wenn …', tab: 'more', cls: 'wip', hue: classColor(c), actions: [{ icon: 'share-2', act: 'wi-share', id: s.id, label: 'Teilen' }, { icon: 'rotate-ccw', act: 'wi-reset', id: s.id, label: 'Zurücksetzen' }], html: `
      <div class="wi-now" id="wi-now" style="${Max.floodCss(classColor(c))}">${MxWhat.head(s, g)}</div>
      <div class="wi-opt">${UI.seg(MxMark.TERMS, g.t, 'wi-term')}${subs.length > 1 ? `<div class="chips">${subs.map((x) => `<button class="chip${x.id === g.sub ? ' on' : ''}" data-act="wi-sub" data-v="${x.id}">${esc(x.name)}</button>`).join('')}</div>` : ''}</div>
      <div class="card"><div class="card-h"><h3>Neue Noten ausprobieren</h3></div>
        ${g.add.map((x) => `<div class="wi-a"><div class="wi-l"><span>${esc(MxWhat.catN(x.c))}</span><b>${esc(gs.format(x.v))}</b><button data-act="wi-del" data-id="${s.id}" data-k="${x.id}" aria-label="Entfernen">${icon('x')}</button></div><input type="range" min="0" max="${l.length - 1}" step="1" value="${l.length - 1 - l.indexOf(x.v)}" data-input="wi-set" data-id="${s.id}" data-k="${x.id}" aria-label="Note"></div>`).join('')}
        <div class="chips wi-add">${S.categories.map((k) => `<button class="chip" data-act="wi-add" data-id="${s.id}" data-v="${k.id}">${icon('plus')}${esc(MxWhat.catN(k.id))}</button>`).join('')}</div></div>
      <div class="card"><div class="card-h"><h3>Ziel</h3></div><div class="wi-z">${(gs.low ? [1, 2, 3, 4, 5] : [15, 13, 12, 10, 9, 7, 6, 5]).map((v) => `<button class="${v === g.goal ? 'on' : ''}" data-act="wi-goal" data-id="${s.id}" data-v="${v}">${v}</button>`).join('')}</div>
        <p class="wi-say" id="wi-say">${esc(MxWhat.say(s, g))}</p><div class="chips">${S.categories.map((k) => `<button class="chip${k.id === g.gc ? ' on' : ''}" data-act="wi-cat" data-id="${s.id}" data-v="${k.id}">${esc(MxWhat.catN(k.id))}</button>`).join('')}</div></div>
      ${list.length ? `<div class="section-title">Bisherige Noten</div><div class="card pad0"><div class="list">${list.map((a) => { const m = g.mod[a.id], v = assessmentGrade(a, s.id); return `<div class="li tap${m != null ? ' wi-m' : ''}" data-act="wi-mod" data-id="${s.id}" data-k="${a.id}"><div class="li-main"><div class="li-t wrap">${esc(a.title)}</div><div class="li-s">${esc(mxList([MxWhat.catN(a.catId), a.date ? fmtDS(a.date) : '', m === 'x' ? 'zählt hier nicht' : m != null ? `eigentlich ${gs.format(v)}` : '']))}</div></div>${m === 'x' ? '<span class="gb gb-empty">–</span>' : gradeBadge(gs, m != null ? m : v)}</div>`; }).join('')}</div></div><p class="sy-hint">${icon('info')}Tippe auf eine Note, um sie zu ändern oder wegzulassen. Das gilt nur hier, eingetragen wird nichts.</p>` : ''}` };
  },
  head(s, g) {
    const gs = gsOf(s.classId), a = MxWhat.calc(s, { ...g, add: [], mod: {} }), b = MxWhat.calc(s, g), ch = g.add.length || Object.keys(g.mod).length, z = (v) => (v == null ? '' : gs.id === 'punkte' ? `gerundet ${gs.whole(v)}` : `Note ${gs.whole(v)}`);
    return `<div><span>Jetzt</span><b>${MxMark.num(gs, a)}</b><em>${z(a)}</em></div>${ch ? `${icon('arrow-right')}<div class="dann"><span>Dann</span><b>${MxMark.num(gs, b)}</b><em>${z(b)}</em></div>` : '<p>Probier unten neue Noten aus. Der Schnitt ändert sich sofort.</p>'}`;
  },
  live(s, g) { const h = $('#wi-now'), t = $('#wi-say'); if (h) h.innerHTML = MxWhat.head(s, g); if (t) t.textContent = MxWhat.say(s, g); },
};

if (Max.on()) {
  App.def('/mx/was', () => MxWhat.home()); App.def('/mx/was/:sid', (p) => MxWhat.page(p));
  const S_ = (el) => stu(el.dataset.id), G_ = (el) => MxWhat.g(S_(el));
  A['wi-class'] = (el) => { MxMark.cid(el.dataset.v); App.render(false); }; A['wi-term'] = (el) => { MxWhat.cur.t = el.dataset.v; App.render(false); }; A['wi-sub'] = (el) => { MxWhat.cur.sub = el.dataset.v; App.render(false); };
  A['wi-add'] = (el) => { const g = G_(el), gs = gsOf(S_(el).classId), a = MxWhat.calc(S_(el), g); g.add.push({ id: uid(), c: el.dataset.v, v: a == null ? (gs.low ? 2 : 10) : gs.whole(a) }); App.render(false); };
  A['wi-set'] = (el) => { const s = S_(el), g = G_(el), gs = gsOf(s.classId), l = MxWhat.vals(gs), x = g.add.find((q) => q.id === el.dataset.k); x.v = l[l.length - 1 - Number(el.value)]; el.closest('.wi-a').querySelector('b').textContent = gs.format(x.v); MxWhat.live(s, g); };
  A['wi-del'] = (el) => { const g = G_(el); g.add = g.add.filter((x) => x.id !== el.dataset.k); App.render(false); };
  A['wi-goal'] = (el) => { G_(el).goal = Number(el.dataset.v); App.render(false); }; A['wi-cat'] = (el) => { G_(el).gc = el.dataset.v; App.render(false); };
  A['wi-reset'] = (el) => { const g = G_(el); g.add = []; g.mod = {}; App.render(false); };
  A['wi-mod'] = async (el) => {
    const s = S_(el), g = G_(el), gs = gsOf(s.classId), k = el.dataset.k, a = byId('assessments', k), m = g.mod[k];
    const v = await UI.menu(a.title, [m != null ? { v: 'r', l: 'Wieder die echte Note nehmen', i: 'rotate-ccw' } : null, { v: 'x', l: 'Weglassen', i: 'eye-off' }, { sep: true }, ...gs.buttons.map((b) => ({ v: 'n' + b, l: gs.id === 'punkte' ? plural(Number(b), 'Punkt', 'Punkte') : 'Note ' + b }))]);
    if (v == null) return; if (v === 'r') delete g.mod[k]; else g.mod[k] = v === 'x' ? 'x' : gs.parse(v.slice(1)); App.render(false);
  };
  A['wi-share'] = (el) => { const s = S_(el), g = G_(el), gs = gsOf(s.classId), a = MxWhat.calc(s, { ...g, add: [], mod: {} }), n = subName(g.sub) || 'meinem Fach'; Files.share('Dein Ziel', `Hallo ${s.firstName || sName(s)}, in ${n} stehst du ${a == null ? 'noch ohne Note da' : `gerade auf ${MxMark.num(gs, a)}`}. Dein Ziel: ${gs.id === 'punkte' ? plural(g.goal, 'Punkt', 'Punkte') : `eine ${g.goal}`}. ${MxWhat.say(s, g)}`); };
}
