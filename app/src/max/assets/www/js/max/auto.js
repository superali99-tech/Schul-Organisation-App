/* Schulplan Max – Automatik (Nr. 7): Regeln beobachten, der fertige Brief liegt bereit. Gesendet wird nie von selbst. */
'use strict';

// n: Schwelle. find(rule) liefert Funde {key, s?, l, sub, ...}
const AU_RULES = [
  { k: 'ha', i: 'book-open', c: '#8632dd', l: 'Hausaufgaben vergessen', u: 'Mal', n: 3, min: 2, max: 10, does: 'Elternbrief', subj: 'Vergessene Hausaufgaben von {Vorname}', x: '{Anrede},\n\n{Vorname} hatte zuletzt {n} Mal keine Hausaufgaben: am {Tage}.\n\nBitte schauen Sie abends gemeinsam nach, was aufgegeben ist. Wenn {Vorname} bei den Aufgaben nicht weiterkommt, sagen Sie mir gern Bescheid, dann helfe ich.' + LT_END },
  { k: 'mat', i: 'backpack', c: '#05728f', l: 'Material vergessen', u: 'Mal', n: 3, min: 2, max: 10, does: 'Elternbrief', subj: 'Fehlendes Material bei {Vorname}', x: '{Anrede},\n\n{Vorname} hatte zuletzt {n} Mal nicht alles dabei: am {Tage}.\n\nBitte schauen Sie mit {Vorname} am Abend vorher in die Schultasche. Fehlt etwas ganz, geben Sie mir kurz Bescheid.' + LT_END },
  { k: 'stoer', i: 'megaphone', c: '#c91c68', l: 'Störungen im Unterricht', u: 'Mal', n: 3, min: 2, max: 10, does: 'Einladung zum Gespräch', slip: true, subj: 'Gespräch über {Vorname}', x: '{Anrede},\n\nin den letzten Wochen ist es {Vorname} mehrmals schwergefallen, ruhig mitzuarbeiten, zuletzt am {letzter}. Ich möchte gern mit Ihnen sprechen, was {Vorname} hilft.\n\nMein Vorschlag: [Tag, Uhrzeit]' + LT_END },
  { k: 'fehl', i: 'user-x', c: '#cc1f2e', l: 'Entschuldigung fehlt', u: 'Tage danach', n: 3, min: 1, max: 14, does: 'Nachfrage an die Eltern', subj: 'Entschuldigung für {Vorname} fehlt noch', x: '{Anrede},\n\n{Vorname} hat am {Tage} gefehlt, und mir liegt noch keine Entschuldigung vor. Bitte reichen Sie sie in den nächsten Tagen nach, gern direkt in Schulplan Kids.' + LT_END },
  { k: 'viel', i: 'calendar-x', c: '#985300', l: 'Viele Fehltage', u: 'Tage im Halbjahr', n: 10, min: 4, max: 40, does: 'Einladung zum Gespräch', slip: true, subj: 'Fehlzeiten von {Vorname}', x: '{Anrede},\n\n{Vorname} hat im {Halbjahr} schon an {Fehltage} Tagen gefehlt, davon {unentschuldigt} Mal unentschuldigt. Dadurch fehlt viel Stoff. Ich möchte gern mit Ihnen besprechen, wie {Vorname} ihn nachholen kann.\n\nMein Vorschlag: [Tag, Uhrzeit]' + LT_END },
  { k: 'fuenf', i: 'triangle-alert', c: '#c9410c', l: 'Schlechte Note', u: '', n: 5, does: 'Brief zur Note', subj: 'Ergebnis der Arbeit „{Arbeit}“', x: '{Anrede},\n\nin der Arbeit „{Arbeit}“ hat {Vorname} die Note {Note} bekommen. Mir ist wichtig, dass Sie das früh wissen.\n\nDas hilft jetzt am meisten: die Arbeit gemeinsam berichtigen und die Lücken in kleinen Schritten üben. Ich gebe {Vorname} dazu gern Aufgaben mit.' + LT_END },
  { k: 'trend', i: 'trending-down', c: '#cc1f2e', l: 'Noten werden schlechter', u: '', does: 'Einladung zum Gespräch', slip: true, subj: 'Gespräch über {Vorname}', x: '{Anrede},\n\nmir ist aufgefallen, dass die Noten von {Vorname} in {Fach} zuletzt schlechter geworden sind. Ich möchte früh mit Ihnen darüber sprechen, damit {er/sie} den Anschluss behält.\n\nMein Vorschlag: [Tag, Uhrzeit]' + LT_END },
  { k: 'lob', i: 'star', c: '#5046e0', l: 'Viele Plus gesammelt', u: 'Plus', n: 5, min: 3, max: 20, does: 'Lob nach Hause', subj: 'Eine gute Nachricht über {Vorname}', x: '{Anrede},\n\nheute schreibe ich Ihnen einfach etwas Schönes: {Vorname} arbeitet sehr gut mit und hat schon wieder {n} Plus gesammelt. Bitte richten Sie {Vorname} aus, dass ich mich darüber freue.' + LT_END },
  { k: 'geb', i: 'cake', c: '#985300', l: 'Geburtstag', u: '', does: 'Glückwunsch ans Kind', kid: true, subj: 'Alles Gute zum Geburtstag', x: 'Liebe Glückwünsche, {Vorname}!\n\nIch wünsche dir einen wunderschönen Tag und ein tolles neues Lebensjahr.\n\n{Lehrkraft}' },
  { k: 'buch', i: 'notebook-pen', c: '#1d63c9', l: 'Klassenbuch nicht ausgefüllt', u: '', does: 'Direkt zur Stunde' },
  { k: 'korr', i: 'file-check', c: '#0b7f74', l: 'Arbeit wartet auf Noten', u: 'Tage', n: 14, min: 5, max: 40, does: 'Direkt zur Arbeit' },
];

const mxLow = (t) => (/^(Heute|Gestern|Morgen|Vorgestern|Übermorgen|Vor|In)\b/.test(t) ? t[0].toLowerCase() + t.slice(1) : t);

const MxAuto = {
  st() { const a = Max.part('auto', () => ({ rules: {}, done: {}, on: true })); a.rules = a.rules || {}; a.done = a.done || {}; return a; },
  r(k) { const d = AU_RULES.find((x) => x.k === k), o = MxAuto.st().rules[k] || {}; return { ...d, on: o.on !== false, n: o.n || d.n }; },
  days: (l) => { const u = [...new Set(l)].sort().map(fmtDS); return u.length > 1 ? u.slice(0, -1).join(', ') + ' und ' + u[u.length - 1] : u[0] || ''; },
  // Beobachtungen in Gruppen zu n: nach 3 kommt der erste Brief, nach 6 der nächste
  series(R, kinds) {
    const since = addDays(today(), -120), by = {}, out = [];
    S.observations.forEach((o) => { if (kinds.includes(o.kind) && o.date >= since) (by[o.studentId] = by[o.studentId] || []).push(o); });
    Object.entries(by).forEach(([sid, list]) => { const s = stu(sid); if (!s || !cls(s.classId) || cls(s.classId).archived) return; const l = sortBy(list, 'date', 'id'), full = Math.floor(l.length / R.n); if (!full) return; const g = l.slice((full - 1) * R.n, full * R.n), last = g[g.length - 1]; if (daysBetween(last.date, today()) > 21) return; out.push({ key: `${R.k}|${sid}|${last.id}`, s, d: last.date, sub: `${l.length} Mal, zuletzt ${mxLow(relDay(last.date))}`, x: { n: g.length, Tage: MxAuto.days(g.map((o) => o.date)), letzter: fmtDS(last.date) } }); });
    return out;
  },
  find: {
    ha: (R) => MxAuto.series(R, ['ha']), mat: (R) => MxAuto.series(R, ['mat']), stoer: (R) => MxAuto.series(R, ['stoer']), lob: (R) => MxAuto.series(R, ['plus', 'lob']),
    fehl(R) {
      const out = []; const lim = addDays(today(), -R.n), from = addDays(today(), -45);
      activeClasses().forEach((c) => studentsOf(c.id).forEach((s) => { const d = MxLetter.days(s, { from, to: lim }).dates; if (d.length) out.push({ key: `fehl|${s.id}|${d[d.length - 1]}`, s, d: d[d.length - 1], sub: `Am ${MxAuto.days(d.slice(-4))}`, x: { Tage: MxAuto.days(d.slice(-6)) } }); })); return out;
    },
    viel(R) { const o = MxLetter.span(), out = []; activeClasses().forEach((c) => studentsOf(c.id).forEach((s) => { const n = MxLetter.days(s, o).all; if (n >= R.n) out.push({ key: `viel|${s.id}|${o.t}|${Math.floor(n / R.n)}`, s, d: today(), sub: `${n} Tage im ${o.l}` }); })); return out; },
    fuenf() {
      const out = [], from = addDays(today(), -28);
      S.assessments.forEach((a) => { if (!a.date || a.date < from || !(cat(a.catId) || {}).exam) return; const gs = gsOf(a.classId); studentsOf(a.classId).forEach((s) => { const v = assessmentGrade(a, s.id); if (v == null || !(gs.low ? gs.whole(v) >= 5 : gs.whole(v) <= 4)) return; out.push({ key: `fuenf|${s.id}|${a.id}`, s, d: a.date, sub: `${gs.id === 'punkte' ? plural(v, 'Punkt', 'Punkte') : 'Note ' + gs.format(v)} in „${a.title}“`, x: { Arbeit: a.title, Note: gs.format(v) } }); }); }); return out;
    },
    trend: () => (typeof MxTrend !== 'undefined' ? MxTrend.warnings().map((w) => ({ key: `trend|${w.s.id}|${w.sub}|${w.last}`, s: w.s, d: w.last, sub: `${subName(w.sub)}: ${w.text}`, x: { Fach: subName(w.sub) } })) : []),
    geb: () => S.students.filter((s) => s.birthday && s.birthday.slice(5) === today().slice(5) && cls(s.classId) && !cls(s.classId).archived).map((s) => ({ key: `geb|${s.id}|${today().slice(0, 4)}`, s, d: today(), sub: `Wird heute ${age(s.birthday)}` })),
    buch() {
      const out = []; for (let i = 1; i <= 7; i++) { const d = addDays(today(), -i); lessonsOn(d).forEach((l) => { if (l.cancelled || l.holiday || !cls(l.classId)) return; const e = lessonEntry(l.classId, d, l.period); if (e && (e.topic || e.content || e.status === 'ausgefallen')) return; out.push({ key: `buch|${d}|${l.period}`, c: cls(l.classId), d, sub: `${relDay(d)}, ${l.period + 1}. Stunde ${subName(l.subjectId)}`, nav: `/lesson/${d}/${l.period}` }); }); } return out;
    },
    korr: (R) => S.assessments.filter((a) => a.date && cls(a.classId) && !cls(a.classId).archived && (cat(a.catId) || {}).exam && daysBetween(a.date, today()) >= R.n && daysBetween(a.date, today()) < 90 && !Object.values(a.grades || {}).some((g) => g && (g.v != null || g.p != null))).map((a) => ({ key: `korr|${a.id}`, c: cls(a.classId), d: a.date, sub: `${a.title}, geschrieben am ${fmtDS(a.date)}`, nav: `/assessment/${a.id}` })),
  },
  // Alles, was gerade bereitliegt (Ergebnis wird kurz gemerkt, damit die Startseite schnell bleibt)
  items() {
    return MxAuto.st().on ? MxAuto.all() : [];
  },
  all: Max.memo(() => {
    const st = MxAuto.st(), out = [];
    AU_RULES.forEach((d) => { const R = MxAuto.r(d.k); if (!R.on) return; let l = []; try { l = MxAuto.find[d.k](R) || []; } catch (e) { console.error('Automatik', d.k, e); } l.forEach((x) => { if (!st.done[x.key]) out.push({ ...x, r: R }); }); });
    return sortBy(out, (x) => (x.r.k === 'geb' ? 0 : x.s ? 1 : 2), (x) => -new Date(x.d || 0));
  }),
  count() { return MxAuto.items().length; },
  done(key, how = 'ok') { const st = MxAuto.st(); st.done[key] = today() + '|' + how; const old = addDays(today(), -400); Object.keys(st.done).forEach((k) => { if (st.done[k].slice(0, 10) < old) delete st.done[k]; }); save(); },
  undo(keys) { keys.forEach((k) => delete MxAuto.st().done[k]); save(); App.refresh(); },
  row(x, small) {
    const c = x.c || cls(x.s.classId);
    return `<div class="ax-i"><button class="ax-m" data-act="ax-open" data-id="${esc(x.key)}">${x.s ? UI.avatar(x.s, 'sm') : mxMark(c)}<span><b>${esc(x.s ? sName(x.s) : c.name)}</b><small>${esc(small ? `${x.r.l}: ${x.sub}` : x.sub)}</small></span>${icon(x.nav ? 'arrow-right' : 'file-text')}</button>${small ? '' : `<button class="ax-x" data-act="ax-skip" data-id="${esc(x.key)}" aria-label="Nicht nötig">${icon('x')}</button>`}</div>`;
  },
  page() {
    const st = MxAuto.st(), l = MxAuto.items(), g = {}, out = Max.part('out', { list: [] }).list.slice(-8).reverse();
    l.forEach((x) => { (g[x.r.k] = g[x.r.k] || []).push(x); });
    return { title: 'Automatik', sub: st.on ? (l.length ? `${l.length} liegen bereit` : 'Alles erledigt') : 'Ausgeschaltet', tab: 'more', cls: 'axp', html: `
      ${l.length ? AU_RULES.filter((r) => g[r.k]).map((r) => `<div class="section-title">${icon(r.i)}${r.l}<em>${g[r.k].length}</em></div><div class="card pad0">${g[r.k].slice(0, 30).map((x) => MxAuto.row(x)).join('')}${g[r.k].length > 1 && !['buch', 'korr', 'monat'].includes(r.k) ? `<button class="ax-all" data-act="ax-all" data-id="${r.k}">${icon('layers-2')}Alle ${g[r.k].length} auf einmal</button>` : ''}</div>`).join('') : `<div class="card ax-none">${icon('check-check')}<h3>${st.on ? 'Gerade liegt nichts bereit' : 'Die Automatik ist aus'}</h3><p>Sobald eine Regel zutrifft, findest du hier den fertigen Brief. Gesendet wird erst, wenn du es sagst.</p></div>`}
      <div class="section-title">Regeln</div><div class="card pad0">${AU_RULES.map((d) => { const r = MxAuto.r(d.k); return `<div class="ax-r">${mxIc(d.i, d.c)}<div><b>${d.l}</b><small>${d.does}</small></div>${d.u ? `<button class="ax-n" data-act="ax-n" data-id="${d.k}" ${r.on ? '' : 'disabled'}>${r.n} ${d.u}</button>` : ''}<input type="checkbox" class="switch" data-change="ax-on" data-id="${d.k}" ${r.on ? 'checked' : ''} aria-label="${d.l}"></div>`; }).join('')}</div>
      ${out.length ? `<div class="section-title">Zuletzt verschickt</div><div class="card pad0"><div class="list">${out.map((o) => { const s = stu(o.sid); return `<div class="li${s ? ' tap" data-nav="/student/' + s.id : ''}"><div class="li-ic">${icon({ print: 'printer', kids: 'send', mail: 'at-sign', share: 'share-2' }[o.how] || 'check')}</div><div class="li-main"><div class="li-t wrap">${esc(o.t)}</div><div class="li-s">${esc(s ? sName(s) : 'Gelöscht')}, ${relDay(o.at.slice(0, 10))}</div></div></div>`; }).join('')}</div></div>` : ''}` };
  },
  open(key) {
    const x = MxAuto.items().find((q) => q.key === key); if (!x) return;
    if (x.nav) { App.navigate(x.nav); return; }
    MxLetter.one(x.s, { title: x.r.l, subj: x.r.subj, text: x.r.x, x: x.x, slip: x.r.slip, kid: x.r.kid, done: (how) => { MxAuto.done(key, how); if (App.path === '/mx/auto' || App.path === '/today') App.refresh(); if (how !== 'kids') UI.toast('Erledigt', { undo: () => MxAuto.undo([key]) }); } });
  },
};

MX_TILES.bereit = { l: 'Liegt bereit', i: 'zap', g: 'Organisation', sz: ['l', 'x', 's', 'm'], nav: '/mx/auto', draw: () => {
  const l = MxAuto.items();
  return { n: l.length, dot: l.length > 0, sub: l.length ? 'fertig vorbereitet' : 'nichts zu tun', rows: l.map((x) => mxRow(x.s ? UI.avatar(x.s, 'sm') : mxMark(x.c), esc(x.s ? sName(x.s) : x.c.name), esc(x.r.l), `data-act="ax-open" data-id="${esc(x.key)}"`)), empty: 'Gerade nichts zu tun' };
} };

if (Max.on()) {
  App.def('/mx/auto', () => MxAuto.page());
  A['ax-open'] = (el) => MxAuto.open(el.dataset.id);
  A['ax-skip'] = (el) => { const k = el.dataset.id; MxAuto.done(k, 'nein'); App.refresh(); UI.toast('Ausgeblendet', { undo: () => MxAuto.undo([k]) }); };
  A['ax-on'] = (el) => { const r = MxAuto.st().rules; r[el.dataset.id] = { ...(r[el.dataset.id] || {}), on: el.checked }; save(); App.refresh(); };
  A['ax-n'] = async (el) => { const d = AU_RULES.find((x) => x.k === el.dataset.id), r = MxAuto.r(d.k), t = await UI.prompt(d.l, { value: r.n, type: 'number', label: d.u }), n = parseInt(t, 10); if (!n) return; const o = MxAuto.st().rules; o[d.k] = { ...(o[d.k] || {}), n: clamp(n, d.min || 1, d.max || 99) }; save(); App.refresh(); };
  // Alle Briefe einer Regel auf einmal: verbundene Eltern bekommen sie in Schulplan Kids, der Rest wird gedruckt
  A['ax-all'] = async (el) => {
    const l = MxAuto.items().filter((x) => x.r.k === el.dataset.id && x.s), mk = (x) => { const o = { x: x.x }; return { s: x.s, subj: MxLetter.fill(x.r.subj, x.s, o), text: MxLetter.fill(x.r.x, x.s, o), slip: x.r.slip, kid: x.r.kid }; }, all = l.map(mk), on = all.filter((x) => MxLetter.on(x.s)), off = all.filter((x) => !MxLetter.on(x.s)), keys = l.map((x) => x.key), title = l[0].r.l;
    const fin = (list, how) => { list.forEach((x) => MxLetter.log(x.s, x.subj, how, x.text)); };
    const v = await UI.menu(`${l.length} Briefe: ${title}`, [on.length ? { v: 'send', l: off.length ? `${on.length} senden, ${off.length} drucken` : 'Alle senden', s: 'Über Schulplan Kids', i: 'send' } : null, { v: 'print', l: 'Alle drucken', s: plural(l.length, 'Seite', 'Seiten'), i: 'printer' }, { v: 'skip', l: 'Alle ausblenden', i: 'x' }]); if (!v) return;
    keys.forEach((k) => { MxAuto.st().done[k] = today() + '|' + v; }); save();
    if (v === 'print') { fin(all, 'print'); MxLetter.print(all, title); } else if (v === 'send') { if (off.length) { fin(off, 'print'); MxLetter.print(off, title); } MxLetter.kids(on, title); }
    App.refresh(); UI.toast(v === 'skip' ? 'Ausgeblendet' : 'Erledigt', { undo: () => MxAuto.undo(keys) });
  };
}
