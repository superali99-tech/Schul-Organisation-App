/* Schulplan Max – Warnung, wenn Noten schlechter werden (Nr. 13) */
'use strict';

const MxTrend = {
  st() { const t = Max.part('trend', { off: {} }); t.off = t.off || {}; return t; },
  // Klassenschnitt je Arbeit: War die Arbeit für alle schwer, ist das keine Warnung für ein einzelnes Kind
  mean: new Map(),
  one(s, sub) {
    const c = cls(s.classId), gs = gsOf(c.id), u = gs.low ? 1 : -3, p = MxMark.points(s.id, c.id, sub, addDays(today(), -400), today()), n = p.length;
    if (n < 3) return null;
    const k = n >= 6 ? 3 : n >= 4 ? 2 : 1, lim = { 1: 1.5, 2: 0.9, 3: 0.7 }[k], now = p.slice(-k), old = p.slice(0, -k).slice(-5), m = (l) => avg(l.map((x) => x.v)), rel = (l) => { const q = l.map((x) => { const y = MxTrend.mean.get(x.a.id); return y == null ? null : x.v - y; }).filter((x) => x != null); return q.length ? avg(q) : null; };
    const d = (m(now) - m(old)) / u, a = rel(now), b = rel(old), r = a == null || b == null ? d : (a - b) / u;
    const dir = d >= lim && r >= lim * 0.6 ? 'down' : d <= -lim && r <= -lim * 0.6 ? 'up' : ''; if (!dir) return null;
    const f = (v) => fmtNum(v, 1), last = p[n - 1];
    return { s, c, sub: sub || '', gs, dir, d: Math.abs(d), now: m(now), old: m(old), pts: p, last: last.d, key: `${s.id}|${sub || ''}|${last.a.id}`, text: `${k === 1 ? 'zuletzt' : `die letzten ${k} im Schnitt`} ${f(m(now))}, davor ${f(m(old))}` };
  },
  all: Max.memo(() => {
    const out = []; MxTrend.mean = new Map();
    S.assessments.forEach((a) => { const v = Object.values(a.grades || {}).map((g) => g && g.v).filter((x) => x != null); if (v.length >= 5) MxTrend.mean.set(a.id, avg(v)); });
    activeClasses().forEach((c) => studentsOf(c.id).forEach((s) => MxMark.subs(c.id).forEach((x) => { const t = MxTrend.one(s, x.id); if (t) out.push(t); })));
    return sortBy(out, (x) => -x.d);
  }),
  list(dir) { const off = MxTrend.st().off; return MxTrend.all().filter((x) => x.dir === dir && !off[x.key] && daysBetween(x.last, today()) <= 60); },
  warnings: () => MxTrend.list('down'),
  // Ganze Klasse: letzte Arbeit deutlich schlechter als die davor
  classes() {
    const out = [];
    activeClasses().forEach((c) => MxMark.subs(c.id).forEach((x) => {
      const gs = gsOf(c.id), l = sortBy(assessmentsOf(c.id, { subjectId: MxMark.q(c.id, x.id), from: addDays(today(), -400), to: today() }).filter((a) => a.date && (cat(a.catId) || {}).exam), 'date').map((a) => ({ a, ...assessmentStats(a) })).filter((q) => q.n >= 5);
      if (l.length < 2) return; const z = l[l.length - 1], b = avg(l.slice(0, -1).slice(-3).map((q) => q.avg)), d = (z.avg - b) / (gs.low ? 1 : -3);
      if (d >= 0.6 && daysBetween(z.a.date, today()) <= 60) out.push({ c, sub: x, gs, a: z.a, now: z.avg, old: b });
    }));
    return out;
  },
  card(x) {
    return `<div class="card tr-c"><button class="tr-h" data-nav="/mx/akte/${x.s.id}">${UI.avatar(x.s, 'sm')}<span><b>${esc(sName(x.s))}</b><small>${esc(x.c.name)}, ${esc(subName(x.sub) || 'Noten')}</small></span>${MxMark.spark(x.pts, x.gs)}</button>
      <p>${icon(x.dir === 'down' ? 'trending-down' : 'trending-up')}${esc(x.text[0].toUpperCase() + x.text.slice(1))}</p>
      <div class="tr-b"><button class="btn btn-sm" data-act="tr-mail" data-id="${esc(x.key)}">${icon('file-text')}${x.dir === 'down' ? 'Brief' : 'Lob'}</button>${x.dir === 'down' ? `<button class="btn btn-sm" data-act="talk-add" data-sid="${x.s.id}">${icon('messages-square')}Gespräch</button>` : ''}<button class="btn btn-sm tr-x" data-act="tr-off" data-id="${esc(x.key)}">Ausblenden</button></div></div>`;
  },
  page() {
    const dn = MxTrend.warnings(), up = MxTrend.list('up'), cl = MxTrend.classes();
    return { title: 'Noten-Warnung', sub: dn.length ? `Bei ${plural(dn.length, 'Kind', 'Kindern')} werden Noten schlechter` : 'Gerade gibt es keine Warnung', tab: 'more', cls: 'trp', html: `
      ${cl.length ? `<div class="section-title">Ganze Klasse</div><div class="card pad0"><div class="list">${cl.map((x) => `<div class="li tap" data-nav="/assessment/${x.a.id}">${mxMark(x.c)}<div class="li-main"><div class="li-t wrap">${esc(x.a.title)}</div><div class="li-s wrap">${esc(x.sub.name)}, Schnitt ${MxMark.num(x.gs, x.now)}, davor ${MxMark.num(x.gs, x.old)}</div></div>${icon('chevron-right', 'chev')}</div>`).join('')}</div></div>` : ''}
      ${dn.length ? `<div class="section-title">Wird schlechter</div><div class="tr-g">${dn.map(MxTrend.card).join('')}</div>` : `<div class="card ax-none">${icon('check-check')}<h3>Alles stabil</h3><p>Sobald die Noten eines Kindes deutlich schlechter werden, steht es hier. War eine Arbeit für alle schwer, zählt das nicht als Warnung.</p></div>`}
      ${up.length ? `<div class="section-title">Wird besser</div><div class="tr-g">${up.map(MxTrend.card).join('')}</div>` : ''}
      <p class="sy-hint">${icon('info')}Verglichen werden die letzten Noten mit denen davor, ab drei Noten in einem Fach.</p>` };
  },
};

if (Max.on()) {
  App.def('/mx/verlauf', () => MxTrend.page());
  A['tr-off'] = (el) => { const k = el.dataset.id; MxTrend.st().off[k] = today(); save(); App.render(false); UI.toast('Ausgeblendet, bis eine neue Note dazukommt', { undo: () => { delete MxTrend.st().off[k]; save(); App.refresh(); } }); };
  A['tr-mail'] = (el) => {
    const x = MxTrend.all().find((q) => q.key === el.dataset.id); if (!x) return;
    const R = x.dir === 'down' ? AU_RULES.find((q) => q.k === 'trend') : { does: 'Lob nach Hause', subj: 'Eine gute Nachricht über {Vorname}', x: '{Anrede},\n\nheute habe ich eine schöne Nachricht: {Vorname} hat sich in {Fach} deutlich verbessert. Die Mühe zahlt sich aus.\n\nBitte richten Sie {Vorname} aus, dass ich mich darüber freue.' + LT_END };
    MxLetter.one(x.s, { title: R.does, subj: R.subj, text: R.x, slip: R.slip, x: { Fach: subName(x.sub) || 'meinem Fach' }, done: () => { if (x.dir === 'down') MxAuto.done(`trend|${x.s.id}|${x.sub}|${x.last}`); } });
  };
  MX_TILES.verlauf = { l: 'Noten-Warnung', i: 'trending-down', g: 'Noten', sz: ['s', 'l', 'm'], nav: '/mx/verlauf', draw: () => { const l = MxTrend.warnings(); return { n: l.length, warn: l.length > 0, sub: l.length ? 'werden schlechter' : 'alles stabil', rows: l.map((x) => mxRow(UI.avatar(x.s, 'sm'), esc(sName(x.s)), esc(`${subName(x.sub) || 'Noten'}: ${fmtNum(x.now, 1)}, davor ${fmtNum(x.old, 1)}`), `data-nav="/mx/akte/${x.s.id}"`)), empty: 'Alles stabil' }; } };
}
