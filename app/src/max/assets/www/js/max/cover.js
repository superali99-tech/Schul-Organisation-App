/* Schulplan Max – Vertretungs-Vorschlag (Nr. 9): Wer hat in der Stunde frei, und wer ist an der Reihe? */
'use strict';

const MxCover = {
  st() { const c = Max.part('cover', { tt: {} }); c.tt = c.tt || {}; return c; },
  times(mid) { const m = memberById(mid); if (!m) return null; if (mid === S.team.me) return TeamTimes.build(); return m.tt || MxCover.st().tt[mid] || null; },
  // Belegte Stunden an einem Tag: { Stunde: Klasse } oder null, wenn die Unterrichtszeiten nicht bekannt sind
  busy(mid, date) {
    if (mid === S.team.me) { const o = {}; lessonsOn(date).forEach((l) => { if (!l.cancelled && !l.holiday) o[l.period] = cName(l.classId) || (l.teamSub && l.teamSub.className) || 'Unterricht'; }); return o; }
    const t = MxCover.times(mid); if (!t) return null;
    const o = { ...((t[weekType(date) || 'A'] || {})[dow(date)] || {}) };
    S.team.subs.forEach((x) => { if (x.date === date && x.sub === mid) o[Number(x.period)] = x.className || 'Vertretung'; }); return o;
  },
  // Alle Stunden, für die noch jemand fehlt
  open() {
    if (!Team.on()) return []; const t = S.team, td = today(), out = [], key = (x) => `${x.date}|${Number(x.period)}|${String(x.className || '').toLowerCase()}|${x.absent || ''}`, have = new Set();
    t.subs.forEach((x) => { if (x.date < td) return; have.add(key(x)); if (!x.sub && subVisible(x)) out.push({ date: x.date, period: Number(x.period), className: x.className || '', subject: x.subject || '', room: x.room || '', absent: x.absent || '', note: x.note || '', x }); });
    (t.absences || []).forEach((a) => { if ((t.removed || {})[a.member]) return; (a.lessons || []).forEach((l) => { const q = { date: l.date, period: Number(l.period), className: l.className || '', subject: l.subject || '', room: l.room || '', absent: a.member, note: a.note ? a.note.slice(0, 80) : '' }; if (l.date < td || have.has(key(q))) return; have.add(key(q)); out.push(q); }); });
    return sortBy(out.filter((q) => q.date > td || !periodTime(q.period) || tmin(periodTime(q.period).e) > nowMin()), 'date', 'period', 'className').map((q) => ({ ...q, k: key(q) }));
  },
  count(mid) { const from = S.settings.yearStart || addDays(today(), -180); return S.team.subs.filter((x) => x.sub === mid && x.date >= from).length; },
  words: (t) => String(t || '').toLowerCase().split(/[^a-zäöüß0-9]+/).filter(Boolean),
  teaches(m, subject) { if (!subject) return false; const w = MxCover.words(m.subjects), s = String(subject).toLowerCase(), o = S.subjects.find((x) => x.name.toLowerCase() === s), sh = o && o.short ? o.short.toLowerCase() : ''; return w.some((x) => x === s || x === sh || (x.length > 3 && s.startsWith(x)) || (s.length > 3 && x.startsWith(s))); },
  // Bewertung einer Person für eine Stunde. extra: schon verplante Stunden dieses Vorschlags
  rate(m, q, extra = []) {
    const b = MxCover.busy(m.id, q.date); if (!b) return { m, state: 'unknown', why: ['Unterrichtszeiten nicht bekannt'], n: MxCover.count(m.id), p: -500 };
    extra.forEach((e) => { if (e.sub === m.id && e.date === q.date) b[e.period] = e.className; });
    const n = MxCover.count(m.id) + extra.filter((e) => e.sub === m.id).length, hrs = Object.keys(b).map(Number).sort((x, y) => x - y);
    if (b[q.period] != null) return { m, state: 'busy', why: [`unterrichtet ${b[q.period]}`], n, p: -1000 };
    let p = 0; const why = [], before = hrs.some((h) => h < q.period), after = hrs.some((h) => h > q.period);
    if (before && after) { p += 30; why.push('Freistunde'); } else if (hrs.length) { const near = hrs.includes(q.period - 1) || hrs.includes(q.period + 1); p += near ? 14 : 2; why.push(near ? (before ? 'bleibt eine Stunde länger' : 'kommt eine Stunde früher') : 'ist an dem Tag im Haus'); } else { p -= 40; why.push('hat an dem Tag frei'); }
    const t = MxCover.times(m.id) || {}, cl = String(q.className || '').toLowerCase(), knows = cl && [...Object.values(t.A || {}), ...Object.values(t.B || {})].some((d) => Object.values(d).some((c) => String(c).toLowerCase() === cl));
    if (knows) { p += 18; why.push(`kennt die ${q.className}`); } if (MxCover.teaches(m, q.subject)) { p += 20; why.push(`unterrichtet ${q.subject}`); }
    const pt = periodTime(q.period), duty = pt && dutiesOn(q.date).some((d) => d.member === m.id && d.start && tmin(d.start) < tmin(pt.e) && tmin(d.end || d.start) > tmin(pt.s)); if (duty) { p -= 30; why.push('hat Aufsicht'); }
    const day = extra.filter((e) => e.sub === m.id && e.date === q.date).length + S.team.subs.filter((x) => x.sub === m.id && x.date === q.date).length; if (day) { p -= 16 * day; why.push('vertritt an dem Tag schon'); }
    if (hrs.length >= 6) p -= 10; p -= n * 6;
    return { m, state: hrs.length ? 'free' : 'off', why, n, p };
  },
  list(q, extra) { const out = new Set(absencesOn(q.date).map((a) => a.member)); return sortBy(teamMembersAlive().filter((m) => m.id !== q.absent && !out.has(m.id)).map((m) => MxCover.rate(m, q, extra)), (r) => ({ free: 0, off: 1, unknown: 2, busy: 3 })[r.state], (r) => -r.p, (r) => r.n, (r) => (r.m.name || '').toLowerCase()); },
  // Mehrere Stunden fair verteilen: die schwierigste zuerst
  plan(items) {
    const res = {}, extra = []; let left = [...items];
    while (left.length) { const c = left.map((q) => ({ q, l: MxCover.list(q, extra).filter((r) => r.state === 'free') })); c.sort((a, b) => a.l.length - b.l.length); const { q, l } = c[0]; left = left.filter((x) => x !== q); if (l[0]) { res[q.k] = l[0]; extra.push({ sub: l[0].m.id, date: q.date, period: q.period, className: q.className || 'Vertretung' }); } }
    return res;
  },
  assign(q, mid) {
    const me = S.team.me; let o = q.x;
    if (o) { o.sub = mid; o.audience = 'person'; Team.touch(o); } else { o = Team.touch({ id: uid(), creator: me, date: q.date, period: q.period, className: q.className, subject: q.subject, room: q.room, absent: q.absent, note: q.note, sub: mid, audience: 'person' }); S.team.subs.push(o); }
    return o;
  },
  undo(list) { list.forEach(({ o, isNew }) => { if (isNew) { S.team.subs = S.team.subs.filter((x) => x.id !== o.id); Team.markDeleted(o.id); } else { o.sub = ''; Team.touch(o); } }); Team.changed(); App.refresh(); },
  when(q) { const p = periodTime(q.period); return `${q.period + 1}. Stunde${p ? `, ${p.s} bis ${p.e}` : ''}`; },
  person(r, q, first) { return `<div class="cv-p"><button class="cv-m" data-act="cv-more" data-id="${esc(q.k)}" data-m="${r.m.id}">${memberAvatar(r.m, 'sm')}<span><b>${esc(r.m.id === S.team.me ? 'Du' : memberFull(r.m.id))}</b><small>${esc([...r.why, r.n ? plural(r.n, 'Vertretung', 'Vertretungen') + ' bisher' : r.state === 'busy' ? '' : 'noch keine Vertretung'].filter(Boolean).join(', '))}</small></span></button>${r.state === 'busy' ? '' : `<button class="btn btn-sm${first ? ' btn-primary' : ''}" data-act="cv-do" data-id="${esc(q.k)}" data-m="${r.m.id}">Zuweisen</button>`}</div>`; },
  day: null,
  page() {
    if (!Team.on()) return { title: 'Vertretungs-Vorschlag', tab: 'more', html: `<div class="card ax-none">${icon('users-round')}<h3>Verbinde zuerst dein Kollegium</h3><p>Dann sieht Schulplan Max, wer in einer Stunde frei hat, und schlägt dir die passende Vertretung vor.</p><button class="btn btn-primary mt" data-nav="/team">Kollegium verbinden</button></div>` };
    const all = MxCover.open(), days = [...new Set(all.map((q) => q.date))]; if (!days.includes(MxCover.day)) MxCover.day = days[0] || null; const l = all.filter((q) => q.date === MxCover.day), mem = sortBy(teamMembersAlive(), (m) => (m.id === S.team.me ? 0 : 1), (m) => (m.name || '').toLowerCase()), known = mem.filter((m) => m.id === S.team.me || MxCover.times(m.id));
    return { title: 'Vertretungs-Vorschlag', sub: all.length ? plural(all.length, 'Stunde ist offen', 'Stunden sind offen') : 'Alles versorgt', tab: 'more', cls: 'cvp', actions: [{ icon: 'plus', act: 'cv-add', label: 'Eintragen' }], html: `
      ${days.length > 1 ? `<div class="chips cv-days">${days.map((d) => `<button class="chip${d === MxCover.day ? ' on' : ''}" data-act="cv-day" data-v="${d}">${relDay(d).replace(/^in .*/, fmtDW(d))} <small>${all.filter((q) => q.date === d).length}</small></button>`).join('')}</div>` : ''}
      ${l.length > 1 ? `<button class="cv-all" data-act="cv-plan">${icon('wand-sparkles')}<span><b>Ganzen Tag verteilen</b><small>${l.length} Stunden, fair auf alle verteilt</small></span>${icon('arrow-right')}</button>` : ''}
      ${l.map((q) => { const r = MxCover.list(q), free = r.filter((x) => x.state === 'free'), rest = r.filter((x) => x.state === 'off').concat(r.filter((x) => x.state === 'unknown')), show = (free.length ? free : rest).slice(0, 3); return `<div class="card pad0 cv-c"><div class="cv-h"><i class="mk"${S.classes.some((c) => c.name === q.className) ? ` style="background:${classColor(S.classes.find((c) => c.name === q.className))};color:${mxInk(classColor(S.classes.find((c) => c.name === q.className)))}"` : ''}>${esc(mxShort(q.className || '?'))}</i><div><b>${esc(mxList([q.className || 'Klasse offen', q.subject]))}</b><span>${esc(MxCover.when(q))}${days.length === 1 ? ', ' + mxLow(relDay(q.date)) : ''}${q.room ? ', Raum ' + esc(q.room) : ''}</span>${q.absent ? `<span>für ${esc(memberDat(q.absent))}</span>` : ''}</div></div>${free.length ? '' : `<p class="cv-no">${show.length ? (show[0].state === 'off' ? 'Im Haus hat niemand frei. Diese Personen haben an dem Tag keinen Unterricht:' : 'Von diesen Personen kennt die App die Unterrichtszeiten nicht:') : 'In dieser Stunde hat niemand frei.'}</p>`}${show.map((x, i) => MxCover.person(x, q, !i && x.state === 'free')).join('')}<button class="ax-all cv-w" data-act="cv-who" data-id="${esc(q.k)}">${icon('users')}Alle ansehen</button></div>`; }).join('')}
      ${all.length ? '' : `<div class="card ax-none">${icon('check-check')}<h3>Keine Stunde offen</h3><p>Meldet sich jemand ab, stehen die Stunden sofort hier, mit einem Vorschlag, wer übernehmen kann.</p><button class="btn mt" data-act="absence-add">${icon('user-x')}Abwesenheit melden</button></div>`}
      <div class="section-title">Wer unterrichtet wann?</div><div class="card pad0">${mem.map((m) => { const me = m.id === S.team.me, k = me ? !!m.tt : !!MxCover.times(m.id), own = !me && !m.tt && k; return `<div class="ax-r">${memberAvatar(m, 'sm')}<div><b>${esc(me ? 'Du' : memberFull(m.id))}</b><small>${me ? (k ? 'Dein Kollegium sieht deine Unterrichtszeiten' : 'Nur du siehst deine Unterrichtszeiten') : k ? (own ? 'von dir eingetragen' : 'selbst freigegeben') : 'nicht bekannt'}</small></div>${me ? `<input type="checkbox" class="switch" data-change="cv-share" ${k ? 'checked' : ''} aria-label="Unterrichtszeiten zeigen">` : `<button class="ax-n" data-act="cv-grid" data-id="${m.id}">${k ? 'Ansehen' : 'Eintragen'}</button>`}</div>`; }).join('')}</div>
      ${known.length < mem.length ? `<p class="sy-hint">${icon('info')}Kolleginnen und Kollegen geben ihre Zeiten selbst frei: in Schulplan unter Kollegium, Mein Profil. Das geht auch ohne Schulplan Max.</p>` : ''}` };
  },
  find(k) { return MxCover.open().find((q) => q.k === k); },
  // Wochenraster zum Antippen
  grid(mid) {
    const m = memberById(mid), ro = !!m.tt, src = MxCover.times(mid) || { A: {}, B: {} }, t = deepCopy(src), ab = S.settings.abWeeks; let w = 'A'; const P = S.settings.periods.length, D = Math.min(6, S.settings.days || 5);
    const draw = () => `${ab ? UI.seg([{ v: 'A', l: 'Woche A' }, { v: 'B', l: 'Woche B' }], w, 'cv-w') : ''}<table class="cv-g"><tr><th></th>${WDS.slice(0, D).map((d) => `<th>${d}</th>`).join('')}</tr>${Array.from({ length: P }, (_, p) => `<tr><th>${p + 1}</th>${Array.from({ length: D }, (_, d) => { const v = (t[w][d] || {})[p]; return `<td><button data-d="${d}" data-p="${p}" class="${v != null ? 'on' : ''}" ${ro ? 'disabled' : ''} aria-label="${WD[d]}, ${p + 1}. Stunde">${v != null ? esc(v === 'Unterricht' ? '' : v) || icon('check') : ''}</button></td>`; }).join('')}</tr>`).join('')}</table>`;
    UI.open({ title: memberFull(mid), body: `<p class="muted" style="margin-top:0">${ro ? 'Diese Zeiten hat die Person selbst freigegeben.' : 'Tippe an, wann diese Person unterrichtet. Das siehst nur du.'}</p><div id="cv-g">${draw()}</div>`, foot: ro ? '<button class="btn btn-primary btn-block" data-close>Fertig</button>' : `<button class="btn" data-x="clr">Leeren</button><button class="btn btn-primary sp" data-x="ok">Speichern</button>`, onMount: (el, x) => {
      el.addEventListener('click', (e) => { const b = e.target.closest('.cv-g button, [data-act="cv-w"], [data-x]'); if (!b) return; if (b.dataset.act === 'cv-w') { e.stopPropagation(); w = b.dataset.v; } else if (b.dataset.x === 'ok') { if (!ab) t.B = deepCopy(t.A); MxCover.st().tt[mid] = t; save(); x.close(); App.refresh(); UI.toast('Gespeichert'); return; } else if (b.dataset.x === 'clr') { t[w] = {}; } else { const d = b.dataset.d, p = b.dataset.p; t[w][d] = t[w][d] || {}; if (t[w][d][p] != null) delete t[w][d][p]; else t[w][d][p] = 'Unterricht'; } el.querySelector('#cv-g').innerHTML = draw(); }, true);
    } });
  },
};

if (Max.on()) {
  App.def('/mx/vertretung', () => MxCover.page());
  A['cv-day'] = (el) => { MxCover.day = el.dataset.v; App.render(false); };
  A['cv-share'] = (el) => { const m = Team.me(); m.tt = el.checked ? TeamTimes.build() : null; m.updatedAt = Date.now(); m.by = m.id; Team.changed(); App.refresh(); };
  A['cv-grid'] = (el) => MxCover.grid(el.dataset.id);
  A['cv-add'] = () => { if (!Team.on()) { App.navigate('/team'); return; } UI.menu('Eintragen', [{ l: 'Abwesenheit melden', s: 'Die betroffenen Stunden kommen automatisch dazu', i: 'user-x', fn: () => A['absence-add']() }, { l: 'Einzelne Stunde', s: 'Für die noch jemand fehlt', i: 'plus', fn: () => editSub(null, { sub: '', audience: 'all' }) }]); };
  A['cv-do'] = (el) => { const q = MxCover.find(el.dataset.id); if (!q) return; const isNew = !q.x, o = MxCover.assign(q, el.dataset.m); Team.changed(); UI.closeAll(); App.refresh(); if (o.sub === S.team.me) { UI.toast('Du übernimmst die Stunde. Sie steht in deinem Stundenplan.', { undo: () => MxCover.undo([{ o, isNew }]) }); return; } UI.toast(`${memberFull(o.sub)} übernimmt`, { undo: () => MxCover.undo([{ o, isNew }]) }); setTimeout(() => SubNotice.offer(o), 380); };
  A['cv-who'] = (el) => { const q = MxCover.find(el.dataset.id); if (!q) return; const l = MxCover.list(q), g = (s, t) => { const x = l.filter((r) => r.state === s); return x.length ? `<div class="section-title">${t}</div>${x.map((r) => MxCover.person(r, q)).join('')}` : ''; }; UI.open({ title: `${q.className || 'Stunde'}, ${q.period + 1}. Stunde`, body: `<div class="cv-l">${g('free', 'Hat frei')}${g('off', 'Kein Unterricht an dem Tag')}${g('unknown', 'Zeiten nicht bekannt')}${g('busy', 'Hat Unterricht')}</div>` }); };
  A['cv-more'] = (el) => { const q = MxCover.find(el.dataset.id), m = memberById(el.dataset.m); if (!q || !m) return; UI.menu(m.id === S.team.me ? 'Du' : memberFull(m.id), [{ l: 'Stunde zuweisen', i: 'check', fn: () => A['cv-do'](el) }, m.phone ? { l: 'Anrufen', s: m.phone, i: 'phone', fn: () => { window.location.href = 'tel:' + m.phone.replace(/\s/g, ''); } } : null, { l: 'Unterrichtszeiten ansehen', i: 'calendar-days', fn: () => (m.id === S.team.me ? App.navigate('/timetable') : MxCover.grid(m.id)) }]); };
  A['cv-plan'] = () => {
    const items = MxCover.open().filter((q) => q.date === MxCover.day), res = MxCover.plan(items), no = items.filter((q) => !res[q.k]);
    UI.open({ title: `Vorschlag für ${mxLow(relDay(MxCover.day)).replace(/^in .*/, fmtDW(MxCover.day))}`, body: `<div class="cv-pl">${items.map((q) => { const r = res[q.k]; return `<label class="${r ? '' : 'no'}"><input type="checkbox" value="${esc(q.k)}" ${r ? 'checked' : 'disabled'}><b>${q.period + 1}.</b><span><strong>${esc(mxList([q.className, q.subject]))}</strong><small>${r ? esc(`${r.m.id === S.team.me ? 'Du' : memberFull(r.m.id)}: ${r.why.join(', ')}`) : 'niemand im Haus hat frei'}</small></span></label>`; }).join('')}</div>${no.length ? `<p class="muted">${plural(no.length, 'Stunde bleibt', 'Stunden bleiben')} offen.</p>` : ''}`, foot: '<button class="btn btn-primary btn-block" data-x="ok">So übernehmen</button>', onMount: (el, x) => { el.querySelector('[data-x="ok"]').onclick = () => {
      const on = new Set([...el.querySelectorAll('input:checked')].map((i) => i.value)), done = items.filter((q) => on.has(q.k) && res[q.k]).map((q) => ({ isNew: !q.x, o: MxCover.assign(q, res[q.k].m.id) })); x.close(); if (!done.length) return; Team.changed(); App.refresh();
      UI.toast(`${plural(done.length, 'Stunde', 'Stunden')} verteilt${Sync.connected() ? '. Alle bekommen beim nächsten Abgleich Bescheid.' : ''}`, { undo: () => MxCover.undo(done), ms: 6000 });
      if (!Sync.connected()) setTimeout(async () => { const v = await UI.menu('Kollegium informieren', [{ v: 'go', l: 'Vertretungsplan teilen', s: 'Als Nachricht mit Team-Datei', i: 'send' }, { v: 'x', l: 'Später', i: 'x' }]); if (v === 'go') { const json = await Team.buildUpdate(); S.team.lastShared = new Date().toISOString(); save(); Files.shareFile(`Schulplan-Vertretungsplan-${done[0].o.date}.json`, 'application/json', json, `Vertretungsplan für ${fmtDW(done[0].o.date)}\n${done.map(({ o }) => `${Number(o.period) + 1}. Stunde, ${mxList([o.className, o.subject])}: ${memberFull(o.sub)}`).join('\n')}\n\nÖffne die angehängte Datei in Schulplan, dann stehen die Stunden im Stundenplan.`); } }, 500);
    }; } });
  };
  MX_TILES.vertretung = { l: 'Vertretungen', i: 'replace', g: 'Unterricht', sz: ['s', 'l', 'm'], nav: '/mx/vertretung', draw: () => { const l = MxCover.open(); return { n: l.length, warn: l.length > 0, sub: l.length ? 'Stunden offen' : 'alles versorgt', rows: l.map((q) => mxRow(mxIc('replace', '#56657a'), esc(mxList([q.className, q.subject])), esc(`${relDay(q.date)}, ${q.period + 1}. Stunde`))), empty: 'Alles versorgt' }; } };
}
