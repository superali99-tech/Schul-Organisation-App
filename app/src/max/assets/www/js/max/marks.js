/* Schulplan Max – Bausteine rund um Noten: Zeugnisnoten lesen und setzen, Notenverlauf zeichnen */
'use strict';

const MxMark = {
  TERMS: [{ v: '1', l: '1. Halbjahr' }, { v: '2', l: '2. Halbjahr' }, { v: 'year', l: 'Schuljahr' }],
  term: (t) => (MxMark.TERMS.find((x) => x.v === t) || MxMark.TERMS[2]).l,
  span(t) { const [from, to] = termRange(t === 'year' ? null : t); return { t, from, to, l: MxMark.term(t) }; },
  subs(cid) { const l = subjectsOf(cid); return l.length ? l : [{ id: '', name: 'Noten' }]; },
  // Hat eine Klasse nur ein Fach, zählen alle Noten; genauso rechnet die Notentabelle der Klasse
  q: (cid, sub) => (subjectsOf(cid).length > 1 ? sub || undefined : undefined),
  key: (cid, sub, t) => `${cid}|${MxMark.q(cid, sub) || ''}|${t}`,
  final(cid, sub, t, sid) { const f = S.finals || {}, a = (f[MxMark.key(cid, sub, t)] || {})[sid], b = (f[`${cid}|${sub || ''}|${t}`] || {})[sid]; return a != null ? a : b != null ? b : null; },
  set(cid, sub, t, sid, v) {
    S.finals = S.finals || {}; const k = MxMark.key(cid, sub, t), o = S.finals[`${cid}|${sub || ''}|${t}`];
    if (v == null) { if (S.finals[k]) delete S.finals[k][sid]; if (o) delete o[sid]; return; }
    S.finals[k] = S.finals[k] || {}; S.finals[k][sid] = v;
  },
  avg: (sid, cid, sub, o = {}) => studentAverage(sid, cid, { subjectId: MxMark.q(cid, sub), from: o.from, to: o.to }).avg,
  num: (gs, v) => (v == null ? '–' : fmtNum(v, gs.id === 'punkte' ? 1 : 2)),
  word: (gs, v) => (v == null ? '' : gs.id === 'punkte' ? plural(v, 'Punkt', 'Punkte') : ['', 'sehr gut', 'gut', 'befriedigend', 'ausreichend', 'mangelhaft', 'ungenügend'][v] || ''),
  // a ist besser als b
  better: (gs, a, b) => (gs.low ? a < b : a > b),
  // Alle Noten eines Kindes der Reihe nach
  points(sid, cid, sub, from, to) {
    return sortBy(assessmentsOf(cid, { subjectId: MxMark.q(cid, sub), from, to }).filter((a) => a.date), 'date').map((a) => ({ a, v: assessmentGrade(a, sid), d: a.date })).filter((x) => x.v != null);
  },
  // 0 = beste Note (oben), 1 = schlechteste
  pos: (gs, v) => clamp(gs.low ? (v - 1) / 5 : (15 - v) / 15, 0, 1),
  // Kleine Linie ohne Achsen
  spark(pts, gs, w = 88, h = 36) {
    const p = pts.slice(-8); if (p.length < 2) return '';
    const x = (i) => round(6 + ((w - 12) * i) / (p.length - 1), 1), y = (v) => round(6 + (h - 12) * MxMark.pos(gs, v), 1), z = p.length - 1;
    return `<svg class="mg-s" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Verlauf: ${p.map((q) => gs.format(q.v)).join(', ')}"><polyline points="${p.map((q, i) => `${x(i)},${y(q.v)}`).join(' ')}"/><circle cx="${x(z)}" cy="${y(p[z].v)}" r="4.5"/></svg>`;
  },
  // Großes Diagramm; ein Punkt zeigt beim Antippen, welche Arbeit es war
  chart(pts, gs, o = {}) {
    if (!pts.length) return '<p class="mg-no">Noch keine Noten in diesem Zeitraum.</p>';
    const n = pts.length, x = (i) => (n === 1 ? 50 : round((100 * i) / (n - 1), 2)), y = (v) => round(100 * MxMark.pos(gs, v), 2), ticks = gs.low ? [1, 2, 3, 4, 5, 6] : [15, 10, 5, 0];
    const show = n <= 6 ? pts.map((_, i) => i) : [0, Math.round((n - 1) / 2), n - 1];
    return `<div class="mg"><div class="mg-p">${ticks.map((t) => `<i class="mg-y" style="top:${y(t)}%"><b>${t}</b></i>`).join('')}
      ${o.avg != null ? `<i class="mg-a" style="top:${y(o.avg)}%"></i>` : ''}${n > 1 ? `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts.map((p, i) => `${x(i)},${y(p.v)}`).join(' ')}" vector-effect="non-scaling-stroke"/></svg>` : ''}
      ${pts.map((p, i) => `<button class="mg-d${x(i) > 62 ? ' r' : ''}${MxMark.pos(gs, p.v) < 0.3 ? ' u' : ''}" style="left:${x(i)}%;top:${y(p.v)}%" data-act="mg-dot" aria-label="${esc(p.a.title)}, ${fmtDS(p.d)}: ${esc(gs.format(p.v))}"><span class="mg-t"><b>${esc(gs.format(p.v))}</b>${esc(p.a.title)}<small>${fmtDS(p.d)}</small></span></button>`).join('')}</div>
      <div class="mg-x">${show.map((i) => `<span style="left:${x(i)}%">${fmtDS(pts[i].d)}</span>`).join('')}</div></div>`;
  },
  // Kind auswählen: Klassen als Reiter, darunter die Kinder. row(s) liefert den rechten Teil
  pick(o) {
    const cl = activeClasses(), cid = cls(o.cid) && !cls(o.cid).archived ? o.cid : (cl[0] || {}).id;
    if (!cid) return UI.empty('users', 'Lege zuerst eine Klasse an.', '<button class="btn btn-primary" data-act="class-add">Klasse anlegen</button>');
    const st = studentsOf(cid);
    return `<div class="chips mx-kc">${cl.map((c) => `<button class="chip${c.id === cid ? ' on' : ''}" data-act="${o.act}" data-v="${c.id}">${esc(c.name)}</button>`).join('')}</div>${o.top || ''}
      ${st.length ? `<div class="card pad0"><div class="list">${(o.sort ? o.sort(st) : st).map((s) => { const r = o.row(s); return `<div class="li tap" data-nav="${r.nav}">${UI.avatar(s, 'sm')}<div class="li-main"><div class="li-t wrap">${esc(sName(s))}</div>${r.sub ? `<div class="li-s wrap">${r.sub}</div>` : ''}</div>${r.end || ''}${icon('chevron-right', 'chev')}</div>`; }).join('')}</div></div>` : UI.empty('users', 'In dieser Klasse sind noch keine Kinder.', `<button class="btn btn-primary" data-nav="/class/${cid}">Kinder eintragen</button>`)}`;
  },
  // Zuletzt gewählte Klasse, gilt für alle Noten-Seiten
  cid(v) { const m = Max.part('marks', {}); if (v) { m.cid = v; save(); } const c = cls(m.cid) || cls(MxCmd.ctx().cid); return c && !c.archived ? c.id : (activeClasses()[0] || {}).id || ''; },
};
A['mg-dot'] = (el) => { const on = el.classList.contains('on'); el.closest('.mg').querySelectorAll('.mg-d.on').forEach((x) => x.classList.remove('on')); el.classList.toggle('on', !on); };
