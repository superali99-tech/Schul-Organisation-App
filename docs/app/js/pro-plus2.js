/* Schulplan Pro – Pro-Werkzeuge, Teil 2 (ab Version 4.2)
   Vertretungsmappe, Wochenbericht, Fehlzeiten-Wächter, Strichliste, Stundenentwurf, verschlüsselte Sicherung
   sowie die Übersicht „Pro-Werkzeuge". Das Öffnen verschlüsselter Sicherungen klappt immer – auch ohne Pro. */
'use strict';

// ================================================================== 7. Vertretungsmappe
function mpInfo(c) {
  const td = today();
  return {
    tt: sortBy(S.timetable.filter((t) => t.classId === c.id), 'day', 'period'),
    topics: S.lessons.filter((l) => l.classId === c.id && (l.topic || l.content) && l.date <= td && l.status !== 'ausgefallen')
      .sort((a, b) => String(b.date).localeCompare(String(a.date)) || (b.period || 0) - (a.period || 0)).slice(0, 6),
    hw: sortBy(S.homework.filter((x) => x.classId === c.id && !x.done && (!x.due || x.due >= td)), 'due'),
    exams: sortBy(S.assessments.filter((a) => a.classId === c.id && a.date && a.date >= td && (cat(a.catId) || {}).exam), 'date').slice(0, 5),
    events: sortBy(S.events.filter((e) => e.classId === c.id && e.date >= td && e.date <= addDays(td, 28)), 'date'),
    studs: studentsOf(c.id),
  };
}
const mpSlot = (t) => `${WDS[t.day] || ''} ${t.period + 1}. Std.${t.week && t.week !== 'all' ? ' (' + String(t.week).toUpperCase() + ')' : ''}`;
App.def('/pro/mappe', () => PP.page('mappe', () => {
  const c = PP.cls();
  if (!c) return { html: PP.noClass() };
  const m = PP.st().mappe[c.id] || {};
  const x = mpInfo(c);
  const sec = (ic, t, body) => `<div class="card"><div class="card-h"><h3>${icon(ic)}${esc(t)}</h3></div>${body}</div>`;
  const ul = (arr) => `<ul class="pp-ul">${arr.join('')}</ul>`;
  let h = PP.clsBar(c);
  h += `<div class="pp-intro">${icon('briefcase')}<div><b>Wenn du einmal fehlst</b><span>Ein Blatt mit allem, was die Vertretung braucht: Stundenplan, letzte Themen, Hausaufgaben, Termine, Regeln und Ansprechpartner.</span></div></div>
    <div class="btn-row"><button class="btn btn-primary btn-sm" data-act="pp-mp-print">${icon('printer')}Drucken</button><button class="btn btn-sm" data-act="pp-mp-share">${icon('share-2')}Als Text</button><button class="btn btn-sm" data-act="pp-mp-edit">${icon('pencil')}Hinweise</button></div>`;
  h += sec('calendar-days', 'Deine Stunden in der Klasse', x.tt.length ? ul(x.tt.map((t) => `<li><b>${esc(mpSlot(t))}</b> ${esc(subName(t.subjectId))}${t.room ? ' · Raum ' + esc(t.room) : ''}</li>`)) : '<p class="muted">Keine Stunden im Stundenplan.</p>');
  h += sec('notebook-pen', 'Zuletzt behandelt', x.topics.length ? ul(x.topics.map((l) => `<li><b>${esc(fmtDS(l.date))}</b> ${esc(subName(l.subjectId))}: ${esc(l.topic || l.content)}</li>`)) : '<p class="muted">Noch keine Themen im Klassenbuch.</p>');
  h += sec('book-open', 'Offene Hausaufgaben', x.hw.length ? ul(x.hw.map((w) => `<li>${w.due ? `<b>bis ${esc(fmtDS(w.due))}</b> ` : ''}${esc(w.title || '')}${w.subjectId ? ' (' + esc(subName(w.subjectId)) + ')' : ''}</li>`)) : '<p class="muted">Keine.</p>');
  if (x.exams.length || x.events.length) h += sec('calendar-check', 'Demnächst', ul([...x.exams.map((a) => `<li><b>${esc(fmtDS(a.date))}</b> ${esc(a.title)}</li>`), ...x.events.map((e) => `<li><b>${esc(fmtDS(e.date))}</b> ${esc(e.title)}</li>`)]));
  h += sec('clipboard-list', 'Hinweise für die Vertretung', m.rules || m.tasks || m.contacts || m.notes
    ? `${m.rules ? `<div class="pp-sec"><h4>Regeln und Rituale</h4><p>${PP.nl(m.rules)}</p></div>` : ''}${m.tasks ? `<div class="pp-sec"><h4>Material und Aufgaben</h4><p>${PP.nl(m.tasks)}</p></div>` : ''}${m.contacts ? `<div class="pp-sec"><h4>Ansprechpartner:innen</h4><p>${PP.nl(m.contacts)}</p></div>` : ''}${m.notes ? `<div class="pp-sec"><h4>Besonderheiten</h4><p>${PP.nl(m.notes)}</p></div>` : ''}`
    : `<p class="muted">Noch nichts eingetragen.</p><button class="btn btn-sm" data-act="pp-mp-edit">${icon('pencil')}Hinweise eintragen</button>`);
  h += sec('users', `Klassenliste (${x.studs.length})`, `<p class="small text2" style="margin:0">${x.studs.map((s) => esc(sName(s))).join(', ') || '–'}</p>`);
  return { sub: c.name, html: h };
}));
A['pp-mp-edit'] = () => {
  const c = PP.cls();
  if (!c) return;
  const p = PP.st();
  UI.form({
    title: `Hinweise für ${c.name}`,
    fields: [
      { k: 'rules', label: 'Regeln und Rituale', type: 'textarea', rows: 3, ph: 'z. B. Handys in die Box, Melden mit Handzeichen, Ordnungsdienst: …' },
      { k: 'tasks', label: 'Material und Aufgaben für die Vertretung', type: 'textarea', rows: 3, ph: 'z. B. Arbeitsblätter im Fach im Lehrerzimmer, Buch S. 52–54' },
      { k: 'contacts', label: 'Ansprechpartner:innen', type: 'textarea', rows: 2, ph: 'z. B. Parallelklasse: Herr Beispiel, Sekretariat' },
      { k: 'notes', label: 'Besonderheiten', type: 'textarea', rows: 2, hint: 'Nur, was die Vertretung wirklich wissen muss.' },
    ],
    values: p.mappe[c.id] || {},
    onSave: (v) => { p.mappe[c.id] = { rules: v.rules || '', tasks: v.tasks || '', contacts: v.contacts || '', notes: v.notes || '', at: Date.now() }; save(); App.refresh(); return true; },
  });
};
function mpText(c) {
  const m = PP.st().mappe[c.id] || {};
  const x = mpInfo(c);
  const st = S.settings;
  const L = [`Vertretungsmappe ${c.name}${st.teacher ? ' – ' + PP.me() : ''}`, `Stand: ${fmtD(today())}`, ''];
  if (x.tt.length) L.push('Stunden:', ...x.tt.map((t) => `• ${mpSlot(t)} ${subName(t.subjectId)}${t.room ? ', Raum ' + t.room : ''}`), '');
  if (x.topics.length) L.push('Zuletzt behandelt:', ...x.topics.map((l) => `• ${fmtDS(l.date)} ${subName(l.subjectId)}: ${l.topic || l.content}`), '');
  if (x.hw.length) L.push('Offene Hausaufgaben:', ...x.hw.map((w) => `• ${w.due ? 'bis ' + fmtDS(w.due) + ' ' : ''}${w.title || ''}`), '');
  if (x.exams.length || x.events.length) L.push('Demnächst:', ...x.exams.map((a) => `• ${fmtDS(a.date)} ${a.title}`), ...x.events.map((e) => `• ${fmtDS(e.date)} ${e.title}`), '');
  if (m.rules) L.push('Regeln und Rituale:', m.rules, '');
  if (m.tasks) L.push('Material und Aufgaben:', m.tasks, '');
  if (m.contacts) L.push('Ansprechpartner:innen:', m.contacts, '');
  if (m.notes) L.push('Besonderheiten:', m.notes, '');
  return L.join('\n').trim();
}
A['pp-mp-share'] = () => { const c = PP.cls(); if (c) PP.textModal(`Vertretungsmappe ${c.name}`, mpText(c)); };
A['pp-mp-print'] = () => {
  const c = PP.cls();
  if (!c) return;
  const m = PP.st().mappe[c.id] || {};
  const x = mpInfo(c);
  const tbl = (head, rows) => (rows.length ? `<table><tr>${head.map((t) => `<th>${esc(t)}</th>`).join('')}</tr>${rows.map((r) => `<tr>${r.map((v) => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</table>` : '<p>–</p>');
  const box = (t, v) => (v ? `<h3>${esc(t)}</h3><p>${PP.nl(v)}</p>` : '');
  Print.show(`Vertretungsmappe ${c.name}`, `<h3>Stunden in der Klasse</h3>${tbl(['Wann', 'Fach', 'Raum'], x.tt.map((t) => [mpSlot(t), subName(t.subjectId), t.room || '']))}
    <h3>Zuletzt behandelt</h3>${tbl(['Datum', 'Fach', 'Thema'], x.topics.map((l) => [fmtD(l.date), subName(l.subjectId), l.topic || l.content]))}
    <h3>Offene Hausaufgaben</h3>${tbl(['Bis', 'Aufgabe'], x.hw.map((w) => [w.due ? fmtD(w.due) : '', w.title || '']))}
    ${x.exams.length || x.events.length ? `<h3>Demnächst</h3>${tbl(['Datum', 'Was'], [...x.exams.map((a) => [fmtD(a.date), a.title]), ...x.events.map((e) => [fmtD(e.date), e.title])])}` : ''}
    ${box('Regeln und Rituale', m.rules)}${box('Material und Aufgaben', m.tasks)}${box('Ansprechpartner:innen', m.contacts)}${box('Besonderheiten', m.notes)}
    <h3>Klassenliste (${x.studs.length})</h3><table><tr><th>Nr.</th><th>Name</th><th>anwesend</th><th>Bemerkung</th></tr>${x.studs.map((s, i) => `<tr><td>${i + 1}</td><td>${esc(sNameRev(s))}</td><td></td><td></td></tr>`).join('')}</table>`);
};

// ================================================================== 8. Wochenbericht
function wbData(ws) {
  const we = addDays(ws, 6);
  const inW = (x) => !!x && x >= ws && x <= we;
  const lessons = S.lessons.filter((l) => inW(l.date));
  const held = sortBy(lessons.filter((l) => l.status !== 'ausgefallen' && (l.topic || l.content)), 'date', 'period');
  const fell = lessons.filter((l) => l.status === 'ausgefallen');
  const hw = sortBy(S.homework.filter((h) => inW(h.given)), 'given');
  const graded = S.assessments.filter((a) => inW(a.date));
  const nGrades = sum(graded.map((a) => Object.values(a.grades || {}).filter((g) => g && g.v != null).length));
  let abs = 0, unex = 0, late = 0;
  S.attendance.filter((r) => inW(r.date)).forEach((r) => Object.values(r.e || {}).forEach((e) => {
    if (e.s === 'f') { abs++; unex++; } else if (e.s === 'e') abs++; else if (e.s === 'v') late++;
  }));
  const obs = S.observations.filter((o) => inW(o.date));
  const doneDay = (t) => (typeof t.doneAt === 'number' ? iso(new Date(t.doneAt)) : String(t.doneAt || '').slice(0, 10));
  const tasks = S.tasks.filter((t) => t.done && inW(doneDay(t)));
  const events = sortBy(S.events.filter((e) => inW(e.date) && e.type !== 'ferien' && e.type !== 'feiertag'), 'date');
  const nws = addDays(ws, 7), nwe = addDays(ws, 13);
  const inN = (x) => !!x && x >= nws && x <= nwe;
  return {
    ws, we, held, fell, hw, graded, nGrades, abs, unex, late, obs, tasks, events,
    next: {
      exams: sortBy(S.assessments.filter((a) => inN(a.date) && (cat(a.catId) || {}).exam), 'date'),
      events: sortBy(S.events.filter((e) => inN(e.date) && e.type !== 'ferien'), 'date'),
      hw: sortBy(S.homework.filter((h) => !h.done && inN(h.due)), 'due'),
    },
  };
}
function wbText(r) {
  const L = [`Wochenbericht ${fmtD(r.ws)} – ${fmtD(r.we)}${S.settings.teacher ? ' · ' + PP.me() : ''}`, '',
    `Stunden dokumentiert: ${r.held.length}${r.fell.length ? ` · ausgefallen: ${r.fell.length}` : ''}`,
    `Hausaufgaben gestellt: ${r.hw.length} · Noten eingetragen: ${r.nGrades}`,
    `Fehlstunden: ${r.abs}${r.unex ? ` (davon unentschuldigt: ${r.unex})` : ''} · Verspätungen: ${r.late} · Beobachtungen: ${r.obs.length}`];
  if (r.held.length) {
    L.push('', 'Unterricht:');
    activeClasses().forEach((c) => {
      const list = r.held.filter((l) => l.classId === c.id);
      if (list.length) L.push(`${c.name}:`, ...list.map((l) => `• ${fmtDW(l.date)} ${subName(l.subjectId)}: ${l.topic || l.content}`));
    });
  }
  if (r.hw.length) L.push('', 'Hausaufgaben:', ...r.hw.map((h) => `• ${cName(h.classId)}: ${h.title || ''}${h.due ? ' (bis ' + fmtDS(h.due) + ')' : ''}`));
  if (r.tasks.length) L.push('', 'Erledigt:', ...r.tasks.map((t) => `• ${t.title || t.text || ''}`));
  if (r.events.length) L.push('', 'Termine:', ...r.events.map((e) => `• ${fmtDW(e.date)} ${e.title}`));
  const n = r.next;
  if (n.exams.length || n.events.length || n.hw.length) {
    L.push('', 'Nächste Woche:', ...n.exams.map((a) => `• ${fmtDW(a.date)} ${a.title} (${cName(a.classId)})`), ...n.events.map((e) => `• ${fmtDW(e.date)} ${e.title}`), ...n.hw.map((h) => `• bis ${fmtDW(h.due)}: ${cName(h.classId)} – ${h.title || ''}`));
  }
  return L.join('\n');
}
App.def('/pro/woche/:d?', ({ d }) => PP.page('woche', () => {
  const ws = weekStart(d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : today());
  const r = wbData(ws);
  const cur = weekStart(today());
  let h = `<div class="pp-week"><button class="btn btn-ghost btn-icon" data-act="pp-wb-go" data-d="${addDays(ws, -7)}" aria-label="Vorige Woche">${icon('chevron-left')}</button>
    <div><b>${esc(fmtDS(ws))} – ${esc(fmtDS(r.we))}</b><small>${ws === cur ? 'Diese Woche' : ws < cur ? `vor ${plural(Math.round(daysBetween(ws, cur) / 7), 'Woche', 'Wochen')}` : 'kommende Woche'}</small></div>
    <button class="btn btn-ghost btn-icon" data-act="pp-wb-go" data-d="${addDays(ws, 7)}" aria-label="Nächste Woche">${icon('chevron-right')}</button></div>`;
  h += UI.stats([{ v: r.held.length, l: 'Stunden dokumentiert' }, { v: r.hw.length, l: 'Hausaufgaben' }, { v: r.nGrades, l: 'Noten' }, { v: r.abs, l: 'Fehlstunden', c: r.unex ? '#dc2626' : '' }, { v: r.obs.length, l: 'Beobachtungen' }, { v: r.tasks.length, l: 'Aufgaben erledigt' }]);
  h += `<div class="btn-row"><button class="btn btn-sm" data-act="pp-wb-copy" data-d="${ws}">${icon('copy')}Kopieren</button><button class="btn btn-sm" data-act="pp-wb-share" data-d="${ws}">${icon('share-2')}Teilen</button><button class="btn btn-sm" data-act="pp-wb-print" data-d="${ws}">${icon('printer')}Drucken</button>${ws !== cur ? `<button class="btn btn-sm" data-act="pp-wb-go" data-d="${cur}">${icon('calendar')}Heute</button>` : ''}</div>`;
  const by = activeClasses().map((c) => [c, r.held.filter((l) => l.classId === c.id)]).filter(([, l]) => l.length);
  h += `<div class="section-title">${icon('notebook-pen')}Unterricht</div>`;
  h += by.length ? by.map(([c, list]) => `<div class="card"><div class="card-h"><h3><i class="dot" style="background:${classColor(c)}"></i>${esc(c.name)}</h3><span class="muted small">${plural(list.length, 'Stunde', 'Stunden')}</span></div><ul class="pp-ul">${list.map((l) => `<li><b>${esc(fmtDW(l.date))}</b> ${esc(subName(l.subjectId))}: ${esc(l.topic || l.content)}</li>`).join('')}</ul></div>`).join('')
    : `<div class="card"><p class="muted" style="margin:0">Keine Themen im Klassenbuch in dieser Woche.</p></div>`;
  if (r.hw.length) h += `<div class="section-title">${icon('book-open')}Hausaufgaben gestellt</div><div class="card"><ul class="pp-ul">${r.hw.map((x) => `<li><b>${esc(cName(x.classId))}</b> ${esc(x.title || '')}${x.due ? ` <span class="muted">bis ${esc(fmtDS(x.due))}</span>` : ''}</li>`).join('')}</ul></div>`;
  if (r.events.length) h += `<div class="section-title">${icon('calendar')}Termine</div><div class="card"><ul class="pp-ul">${r.events.map((e) => `<li><b>${esc(fmtDW(e.date))}</b> ${esc(e.title)}</li>`).join('')}</ul></div>`;
  const n = r.next;
  const nx = [...n.exams.map((a) => `<li><b>${esc(fmtDW(a.date))}</b> ${esc(a.title)} <span class="muted">${esc(cName(a.classId))}</span></li>`), ...n.events.map((e) => `<li><b>${esc(fmtDW(e.date))}</b> ${esc(e.title)}</li>`), ...n.hw.map((x) => `<li><b>bis ${esc(fmtDW(x.due))}</b> ${esc(cName(x.classId))}: ${esc(x.title || '')}</li>`)];
  h += `<div class="section-title">${icon('calendar-range')}Ausblick nächste Woche</div><div class="card">${nx.length ? `<ul class="pp-ul">${nx.join('')}</ul>` : '<p class="muted" style="margin:0">Nichts Besonderes geplant.</p>'}</div>`;
  return { sub: `KW ${isoWeek(ws)}`, html: h };
}));
function isoWeek(s) {
  const d = pd(s);
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t - y0) / 86400000 + 1) / 7);
}
A['pp-wb-go'] = (el) => App.navigate('/pro/woche/' + el.dataset.d, { replace: true });
A['pp-wb-copy'] = (el) => Files.copy(wbText(wbData(el.dataset.d)));
A['pp-wb-share'] = (el) => Files.share('Wochenbericht', wbText(wbData(el.dataset.d)));
A['pp-wb-print'] = (el) => {
  const r = wbData(el.dataset.d);
  Print.show(`Wochenbericht ${fmtD(r.ws)} – ${fmtD(r.we)}`, `<p>${PP.nl(wbText(r).split('\n').slice(2).join('\n'))}</p>`);
};

// ================================================================== 9. Fehlzeiten-Wächter
function fzRange(r) {
  const td = today();
  if (r === '30') return [addDays(td, -30), td];
  if (r === 'year') return termRange(null);
  return termRange(PP.term());
}
function fzData() {
  const cfg = PP.st().fz;
  const [from, to] = fzRange(cfg.r);
  const list = [];
  for (const c of activeClasses()) {
    const recs = S.attendance.filter((r) => r.classId === c.id && inRange(r.date, from, to));
    for (const s of studentsOf(c.id)) {
      const days = new Map();
      let late = 0, lateMin = 0, hours = 0;
      for (const r of recs) {
        const e = r.e && r.e[s.id];
        if (!e) continue;
        if (e.s === 'f' || e.s === 'e') { hours++; if (!days.has(r.date) || e.s === 'f') days.set(r.date, e.s); } else if (e.s === 'v') { late++; lateMin += Number(e.m) || 0; }
      }
      const dU = [...days.values()].filter((x) => x === 'f').length;
      const dAll = days.size;
      const moFr = [...days.keys()].filter((d) => dow(d) === 0 || dow(d) === 4).length;
      const flags = [];
      if (dU && dU >= cfg.u) flags.push({ l: `${plural(dU, 'Tag', 'Tage')} unentschuldigt`, c: 'red', w: 3 });
      if (dAll && dAll >= cfg.t) flags.push({ l: plural(dAll, 'Fehltag', 'Fehltage'), c: 'orange', w: 2 });
      if (late && late >= cfg.v) flags.push({ l: `${late}× verspätet${lateMin ? ` (${lateMin} Min.)` : ''}`, c: 'orange', w: 1 });
      if (dAll >= 3 && moFr / dAll >= 0.6) flags.push({ l: 'oft Montag/Freitag', c: '', w: 1 });
      list.push({ s, c, dU, dAll, hours, late, lateMin, flags, score: sum(flags.map((f) => f.w)) });
    }
  }
  return { list, from, to, cfg };
}
App.def('/pro/fehlzeiten', () => PP.page('fehlzeiten', () => {
  if (!activeClasses().length) return { html: PP.noClass() };
  const r = fzData();
  const hits = r.list.filter((x) => x.score).sort((a, b) => b.score - a.score || b.dU - a.dU || b.dAll - a.dAll);
  let h = `<div class="pp-intro">${icon('shield-alert')}<div><b>Fehlzeiten im Blick</b><span>Zeigt, wer deine Grenzen erreicht: unentschuldigte Tage, viele Fehltage, Verspätungen oder ein Muster an Montagen und Freitagen.</span></div></div>`;
  h += UI.seg([{ v: 'term', l: 'Halbjahr' }, { v: 'year', l: 'Schuljahr' }, { v: '30', l: '30 Tage' }], r.cfg.r, 'pp-fz-r');
  h += `<div class="card pp-fz-cfg"><label>Unentschuldigt ab<input class="inline-input" inputmode="numeric" value="${esc(r.cfg.u)}" data-change="pp-fz-set" data-k="u"><small>Tagen</small></label><label>Fehltage ab<input class="inline-input" inputmode="numeric" value="${esc(r.cfg.t)}" data-change="pp-fz-set" data-k="t"><small>Tagen</small></label><label>Verspätungen ab<input class="inline-input" inputmode="numeric" value="${esc(r.cfg.v)}" data-change="pp-fz-set" data-k="v"><small>mal</small></label></div>`;
  h += PP.stats([{ v: hits.length, l: 'auffällig', c: hits.length ? '#dc2626' : '#16a34a' }, { v: sum(r.list.map((x) => x.dU)), l: 'Tage unentschuldigt' }, { v: sum(r.list.map((x) => x.dAll)), l: 'Fehltage gesamt' }, { v: sum(r.list.map((x) => x.late)), l: 'Verspätungen' }]);
  h += `<div class="btn-row"><button class="btn btn-sm" data-act="pp-fz-print">${icon('printer')}Drucken</button><button class="btn btn-sm" data-act="pp-fz-csv">${icon('file-down')}CSV (alle)</button></div>`;
  h += hits.length ? `<div class="card pad0 mt"><div class="list">${hits.map((x) => `<div class="li tap" data-act="pp-fz-menu" data-s="${x.s.id}">${UI.avatar(x.s)}<div class="li-main"><div class="li-t">${esc(sName(x.s))} <span class="muted small">${esc(x.c.name)}</span></div><div class="pp-flags">${x.flags.map((f) => `<span class="badge ${f.c}">${esc(f.l)}</span>`).join('')}</div></div>${icon('chevron-right', 'chev')}</div>`).join('')}</div></div>`
    : `<div class="card mt">${UI.empty('shield-check', 'Keine Auffälligkeiten in diesem Zeitraum 🎉')}</div>`;
  h += `<p class="muted small" style="margin:8px 4px">Zeitraum ${esc(fmtD(r.from))} – ${esc(fmtD(r.to))}. Gezählt werden Tage mit mindestens einer Fehlstunde aus deiner Anwesenheitsliste.</p>`;
  return { html: h };
}));
A['pp-fz-r'] = (el) => { PP.st().fz.r = el.dataset.v; save(); App.refresh(); };
A['pp-fz-set'] = (el) => {
  const n = Math.round(parseNum(el.value));
  if (!(n >= 1 && n <= 200)) { el.classList.add('invalid'); UI.toast('Bitte eine Zahl von 1 bis 200', { type: 'err' }); return; }
  PP.st().fz[el.dataset.k] = n; save(); App.refresh();
};
function fzLetter(x, r) {
  const s = x.s;
  const parts = [`im Zeitraum vom ${fmtD(r.from)} bis ${fmtD(r.to)} hat ${s.firstName || sName(s)} an ${plural(x.dAll, 'Tag', 'Tagen')} im Unterricht gefehlt${x.dU ? `, davon an ${plural(x.dU, 'Tag', 'Tagen')} unentschuldigt` : ''}.`];
  if (x.late) parts.push(`Außerdem kam ${s.firstName || sName(s)} ${x.late}-mal zu spät.`);
  return `Sehr geehrte Eltern von ${sName(s)},\n\n${parts.join(' ')}\n\nBitte achten Sie auf einen regelmäßigen und pünktlichen Schulbesuch${x.dU ? ' und reichen Sie fehlende Entschuldigungen bitte umgehend nach' : ''}. Gern können wir auch in einem Gespräch darüber sprechen.\n\nMit freundlichen Grüßen\n${PP.me()}`;
}
A['pp-fz-menu'] = (el) => {
  const r = fzData();
  const x = r.list.find((y) => y.s.id === el.dataset.s);
  if (!x) return;
  UI.menu(sName(x.s), [
    { l: 'Elternbrief zu den Fehlzeiten', s: 'Text zum Kopieren oder Teilen', i: 'mail', fn: () => PP.textModal('Elternbrief', fzLetter(x, r)) },
    { l: 'Zur Schülerseite', i: 'user', fn: () => App.navigate('/student/' + x.s.id) },
    { l: 'Anwesenheit der Klasse', i: 'user-check', fn: () => App.navigate(`/class/${x.c.id}/attendance`) },
  ]);
};
function fzTable(all) {
  const r = fzData();
  const list = all ? r.list : r.list.filter((x) => x.score);
  return [['Klasse', 'Name', 'Fehltage', 'davon unentschuldigt', 'Fehlstunden', 'Verspätungen', 'Minuten', 'Hinweise'],
    ...list.map((x) => [x.c.name, sNameRev(x.s), x.dAll, x.dU, x.hours, x.late, x.lateMin, x.flags.map((f) => f.l).join(', ')])];
}
A['pp-fz-print'] = () => {
  const r = fzData();
  const rows = fzTable(false);
  Print.show('Fehlzeiten-Wächter', `<p>Zeitraum ${esc(fmtD(r.from))} – ${esc(fmtD(r.to))} · Grenzen: ab ${r.cfg.u} Tagen unentschuldigt, ab ${r.cfg.t} Fehltagen, ab ${r.cfg.v} Verspätungen</p>
    ${rows.length > 1 ? `<table>${rows.map((row, i) => `<tr>${row.map((v) => (i ? `<td>${esc(v)}</td>` : `<th>${esc(v)}</th>`)).join('')}</tr>`).join('')}</table>` : '<p>Keine Auffälligkeiten.</p>'}`, { landscape: true });
};
A['pp-fz-csv'] = () => Files.csv(`Fehlzeiten-${today()}.csv`, fzTable(true));

// ================================================================== 10. Strichliste mit Ampel
const SL_KINDS = ['ha', 'mat', 'plus', 'minus', 'stoer', 'lob'];
const SL_BAD = { ha: 'die Hausaufgaben nicht dabeigehabt', mat: 'das Arbeitsmaterial nicht dabeigehabt', minus: 'sich kaum am Unterricht beteiligt', stoer: 'den Unterricht gestört' };
function slRange(r) {
  const td = today();
  if (r === 'day') return [td, td];
  if (r === 'week') return [weekStart(td), addDays(weekStart(td), 6)];
  return termRange(PP.term());
}
const slCount = (sid, kind, from, to) => S.observations.filter((o) => o.studentId === sid && o.kind === kind && inRange(o.date, from, to)).length;
function slAmp(n, cfg, kind) {
  if (!SL_BAD[kind]) return n ? 'g' : '';
  return n >= cfg.r ? 'r' : n >= cfg.g ? 'y' : n ? 'g' : '';
}
App.def('/pro/strichliste', () => PP.page('strichliste', () => {
  const c = PP.cls();
  if (!c) return { html: PP.noClass() };
  const cfg = PP.st().stl;
  const kind = SL_KINDS.includes(cfg.kind) ? cfg.kind : 'ha';
  const [from, to] = slRange(cfg.range);
  const studs = studentsOf(c.id);
  if (!studs.length) return { html: PP.clsBar(c) + PP.noClass() };
  let h = PP.clsBar(c);
  h += UI.chips(SL_KINDS.map((k) => ({ v: k, l: OBS_KINDS[k].l, c: OBS_KINDS[k].c })), kind, 'pp-sl-k');
  h += UI.seg([{ v: 'day', l: 'Heute' }, { v: 'week', l: 'Woche' }, { v: 'term', l: 'Halbjahr' }], cfg.range, 'pp-sl-r');
  const rows = studs.map((s) => [s, slCount(s.id, kind, from, to)]);
  const red = rows.filter(([, n]) => slAmp(n, cfg, kind) === 'r').length;
  h += `<div class="pp-sl-info">${icon(OBS_KINDS[kind].i)}<span>Tippe auf einen Namen für <b>+1 ${esc(OBS_KINDS[kind].l)}</b>.${SL_BAD[kind] ? ` Ampel: gelb ab ${cfg.g}, rot ab ${cfg.r}.` : ''}</span>${SL_BAD[kind] ? `<button class="link" data-act="pp-sl-cfg">Ampel</button>` : ''}</div>`;
  if (red) h += `<div class="banner err">${icon('triangle-alert')}<div><b>${plural(red, 'Kind steht', 'Kinder stehen')} auf Rot</b><br><span class="text2">Tippe auf „…“ für eine Nachricht an die Eltern.</span></div></div>`;
  h += `<div class="card pad0"><div class="list">${rows.map(([s, n]) => {
    const amp = slAmp(n, cfg, kind);
    return `<div class="li tap pp-sl" data-act="pp-sl-add" data-s="${s.id}">${UI.avatar(s)}<div class="li-main"><div class="li-t">${esc(sName(s))}</div><div class="li-s">${n ? `${'|'.repeat(Math.min(n, 12))}${n > 12 ? ' …' : ''}` : '–'}</div></div>
      <span class="pp-amp ${amp}">${n}</span><button class="btn btn-ghost btn-icon btn-sm" data-act="pp-sl-menu" data-s="${s.id}" aria-label="Mehr">${icon('ellipsis')}</button></div>`;
  }).join('')}</div></div>
  <p class="muted small" style="margin:8px 4px">Die Striche landen bei den Beobachtungen der Schüler:innen – du findest sie auch auf der Schülerseite.</p>`;
  return { sub: `${c.name} · ${OBS_KINDS[kind].l}`, html: h };
}));
A['pp-sl-k'] = (el) => { PP.st().stl.kind = el.dataset.v; save(); App.refresh(); };
A['pp-sl-r'] = (el) => { PP.st().stl.range = el.dataset.v; save(); App.refresh(); };
A['pp-sl-add'] = (el) => {
  const c = PP.cls();
  const s = stu(el.dataset.s);
  if (!c || !s) return;
  const cfg = PP.st().stl;
  const kind = SL_KINDS.includes(cfg.kind) ? cfg.kind : 'ha';
  const o = { id: uid(), studentId: s.id, classId: s.classId, date: today(), kind, text: '' };
  S.observations.push(o);
  save(); Native.call('vibrate', 15); App.refresh();
  const [from, to] = slRange(cfg.range);
  const n = slCount(s.id, kind, from, to);
  UI.toast(`${sShort(s)}: ${OBS_KINDS[kind].s} ${n}×${slAmp(n, cfg, kind) === 'r' && n === cfg.r ? ' – jetzt Rot' : ''}`, { undo: () => { S.observations = S.observations.filter((x) => x.id !== o.id); save(); App.refresh(); } });
};
A['pp-sl-menu'] = (el) => {
  const s = stu(el.dataset.s);
  if (!s) return;
  const cfg = PP.st().stl;
  const kind = SL_KINDS.includes(cfg.kind) ? cfg.kind : 'ha';
  const [from, to] = slRange(cfg.range);
  const n = slCount(s.id, kind, from, to);
  const good = kind === 'plus' || kind === 'lob';
  UI.menu(sName(s), [
    ...(n ? [{ l: 'Letzten Strich entfernen', i: 'undo-2', fn: () => {
      const list = S.observations.filter((o) => o.studentId === s.id && o.kind === kind && inRange(o.date, from, to));
      const last = list[list.length - 1];
      if (last) { S.observations = S.observations.filter((o) => o !== last); save(); App.refresh(); UI.toast('Entfernt'); }
    } }] : []),
    ...(n ? [{ l: good ? 'Lob an die Eltern' : 'Nachricht an die Eltern', s: 'Text zum Kopieren oder Teilen', i: 'mail', fn: () => {
      const since = from === to ? 'heute' : `seit dem ${fmtD(from)}`;
      const name = s.firstName || sName(s);
      const text = good
        ? `Liebe Eltern von ${sName(s)},\n\nich möchte Ihnen eine schöne Rückmeldung geben: ${name} hat sich ${since} ${n}-mal besonders gut eingebracht (${OBS_KINDS[kind].l}). Darüber freue ich mich sehr!\n\nViele Grüße\n${PP.me()}`
        : `Liebe Eltern von ${sName(s)},\n\n${name} hat ${since} ${n}-mal ${SL_BAD[kind]}. Bitte sprechen Sie mit ${name} darüber und unterstützen Sie sie oder ihn dabei, das zu ändern. Gern können wir uns auch dazu austauschen.\n\nViele Grüße\n${PP.me()}`;
      PP.textModal(good ? 'Lob an die Eltern' : 'Nachricht an die Eltern', text);
    } }] : []),
    { l: 'Zur Schülerseite', i: 'user', fn: () => App.navigate('/student/' + s.id) },
  ]);
};
A['pp-sl-cfg'] = () => {
  const cfg = PP.st().stl;
  UI.form({
    title: 'Ampel einstellen',
    fields: [{ k: 'g', label: 'Gelb ab', type: 'number', half: true, min: 1, max: 50 }, { k: 'r', label: 'Rot ab', type: 'number', half: true, min: 1, max: 50 }],
    values: { g: cfg.g, r: cfg.r },
    onSave: (v) => {
      const g = Math.round(v.g), r = Math.round(v.r);
      if (!(g >= 1 && r > g && r <= 50)) { UI.toast('Rot muss größer als Gelb sein (1–50)', { type: 'err' }); return false; }
      cfg.g = g; cfg.r = r; save(); App.refresh();
      return true;
    },
  });
};

// ================================================================== 11. Stundenentwurf
const EN_PHASES = ['Einstieg', 'Erarbeitung', 'Sicherung', 'Vertiefung', 'Übung', 'Transfer', 'Reflexion', 'Abschluss'];
const EN_SOZ = ['Lehrervortrag', 'Unterrichtsgespräch', 'Einzelarbeit', 'Partnerarbeit', 'Gruppenarbeit', 'Stationenarbeit', 'Schülervortrag', 'Plenum'];
const enGet = (id) => PP.st().ent.find((x) => x.id === id);
function enDefault(min) {
  const parts = [['Einstieg', 0.1, 'Unterrichtsgespräch'], ['Erarbeitung', 0.45, 'Einzelarbeit'], ['Sicherung', 0.3, 'Plenum'], ['Abschluss', 0.15, 'Unterrichtsgespräch']];
  const out = parts.map(([ph, f, soz]) => ({ id: uid(), ph, m: Math.max(5, Math.round((min * f) / 5) * 5), act: '', soz, med: '' }));
  out[out.length - 1].m = Math.max(5, min - sum(out.slice(0, -1).map((x) => x.m)));
  return out;
}
const enSum = (e) => sum((e.phases || []).map((x) => Number(x.m) || 0));
function enTimes(e) {
  let t = 0;
  const base = tmin(e.start);
  return (e.phases || []).map((x) => {
    const a = t, b = t + (Number(x.m) || 0);
    t = b;
    return base != null ? `${mint(base + a)}–${mint(base + b)}` : `${a}–${b}′`;
  });
}
function enCheck(e) {
  const s = enSum(e), m = Number(e.min) || 45;
  return s === m ? `<span class="badge green">${icon('check')}${s} von ${m} Min.</span>` : s < m ? `<span class="badge orange">${s} von ${m} Min. · ${m - s} frei</span>` : `<span class="badge red">${s} von ${m} Min. · ${s - m} zu viel</span>`;
}
App.def('/pro/entwurf', () => PP.page('entwurf', () => {
  const list = [...PP.st().ent].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || (b.created || 0) - (a.created || 0));
  let h = `<div class="pp-intro">${icon('presentation')}<div><b>Stunden planen wie im Referendariat – nur schneller</b><span>Lernziel, Phasen mit Minuten, Sozialformen und Medien. Die App prüft die Zeit und druckt den Verlaufsplan.</span></div></div>
    <button class="btn btn-primary btn-block" data-act="pp-en-new">${icon('plus')}Neuer Stundenentwurf</button>`;
  if (!list.length) return { html: h + UI.empty('presentation', 'Noch keine Stundenentwürfe.') };
  h += `<div class="card pad0 mt"><div class="list">${list.map((e) => `<div class="li" data-nav="/pro/entwurf/${e.id}"><div class="li-ic set-ic" style="--lc:${e.classId && cls(e.classId) ? classColor(cls(e.classId)) : '#0d9488'}">${icon('presentation')}</div><div class="li-main"><div class="li-t">${esc(e.title)}</div><div class="li-s">${esc([e.classId ? cName(e.classId) : '', e.subjectId ? subName(e.subjectId) : '', e.date ? fmtD(e.date) : ''].filter(Boolean).join(' · ') || 'ohne Klasse')}</div></div>
    <div class="li-end">${enSum(e) === Number(e.min) ? `<span class="badge green">${esc(e.min)} Min.</span>` : `<span class="badge orange">${enSum(e)}/${esc(e.min)} Min.</span>`}${icon('chevron-right', 'chev')}</div></div>`).join('')}</div></div>`;
  return { html: h };
}));
App.def('/pro/entwurf/:id', ({ id }) => PP.page('entwurf', () => {
  const e = enGet(id);
  if (!e) return { html: UI.empty('presentation', 'Diesen Stundenentwurf gibt es nicht mehr.') };
  const times = enTimes(e);
  const opt = (list, v) => [...new Set([...list, ...(v && !list.includes(v) ? [v] : [])])].map((x) => `<option ${x === v ? 'selected' : ''}>${esc(x)}</option>`).join('');
  let h = `<div class="card"><dl class="kv">${e.classId ? `<dt>Klasse</dt><dd>${esc(cName(e.classId))}${e.subjectId ? ' · ' + esc(subName(e.subjectId)) : ''}</dd>` : ''}${e.date ? `<dt>Datum</dt><dd>${esc(fmtDL(e.date))}${e.start ? ', ' + esc(e.start) + ' Uhr' : ''}</dd>` : ''}<dt>Dauer</dt><dd>${esc(e.min)} Minuten</dd>${e.goal ? `<dt>Lernziel</dt><dd><b>${PP.nl(e.goal)}</b></dd>` : ''}${e.goals ? `<dt>Teilziele</dt><dd>${PP.nl(e.goals)}</dd>` : ''}</dl>
    <div class="btn-row mt"><button class="btn btn-sm" data-act="pp-en-edit" data-id="${e.id}">${icon('pencil')}Ändern</button><button class="btn btn-sm" data-act="pp-en-print" data-id="${e.id}">${icon('printer')}Drucken</button><button class="btn btn-sm" data-act="pp-en-more" data-id="${e.id}">${icon('ellipsis')}Mehr</button></div></div>`;
  h += `<div class="pp-en-head"><b>Verlauf</b><span id="pp-en-check">${enCheck(e)}</span></div>`;
  h += (e.phases || []).map((x, i) => `<div class="card pp-phase">
    <div class="pp-ph-top"><span class="pp-ph-n">${i + 1}</span><select class="inline-input" data-change="pp-en-f" data-id="${e.id}" data-i="${i}" data-k="ph" aria-label="Phase">${opt(EN_PHASES, x.ph)}</select>
      <label class="pp-min"><input class="inline-input" inputmode="numeric" value="${esc(x.m)}" data-change="pp-en-f" data-id="${e.id}" data-i="${i}" data-k="m" aria-label="Minuten"><small>Min.</small></label>
      <span class="pp-ph-t" data-pt="${i}">${esc(times[i])}</span></div>
    <textarea class="inline-input" rows="2" placeholder="Was passiert? Lehrkraft und Schüler:innen" data-change="pp-en-f" data-id="${e.id}" data-i="${i}" data-k="act">${esc(x.act || '')}</textarea>
    <div class="pp-ph-bot"><select class="inline-input" data-change="pp-en-f" data-id="${e.id}" data-i="${i}" data-k="soz" aria-label="Sozialform">${opt(EN_SOZ, x.soz)}</select><input class="inline-input" placeholder="Material" value="${esc(x.med || '')}" data-change="pp-en-f" data-id="${e.id}" data-i="${i}" data-k="med">
      <button class="btn btn-ghost btn-icon btn-sm" data-act="pp-en-ph" data-id="${e.id}" data-i="${i}" aria-label="Phase verschieben oder löschen">${icon('ellipsis')}</button></div></div>`).join('');
  h += `<div class="btn-row"><button class="btn" data-act="pp-en-add" data-id="${e.id}">${icon('plus')}Phase</button><button class="btn" data-act="pp-en-method" data-id="${e.id}">${icon('lightbulb')}Methode einfügen</button></div>`;
  if (e.notes) h += `<div class="card mt"><div class="pp-sec"><h4>Notizen</h4><p>${PP.nl(e.notes)}</p></div></div>`;
  return { title: e.title, sub: [e.classId ? cName(e.classId) : '', e.date ? fmtDS(e.date) : ''].filter(Boolean).join(' · '), html: h };
}));
A['pp-en-new'] = () => enForm(null);
A['pp-en-edit'] = (el) => { const e = enGet(el.dataset.id); if (e) enForm(e); };
function enForm(e) {
  const p = PP.st();
  const c = PP.cls();
  UI.form({
    title: e ? 'Stundenentwurf ändern' : 'Neuer Stundenentwurf',
    fields: [
      { k: 'title', label: 'Thema der Stunde', req: true, ph: 'z. B. Einführung in lineare Funktionen' },
      { k: 'classId', label: 'Klasse', type: 'select', half: true, opts: [{ v: '', l: '–' }, ...activeClasses().map((x) => ({ v: x.id, l: x.name }))] },
      { k: 'subjectId', label: 'Fach', type: 'select', half: true, opts: [{ v: '', l: '–' }, ...S.subjects.map((x) => ({ v: x.id, l: x.name }))] },
      { k: 'date', label: 'Datum', type: 'date', half: true },
      { k: 'start', label: 'Beginn (optional)', type: 'time', half: true },
      { k: 'min', label: 'Dauer in Minuten', type: 'seg', opts: ['45', '60', '67', '90'].map((v) => ({ v, l: v })) },
      { k: 'goal', label: 'Lernziel', type: 'textarea', rows: 2, ph: 'Die Schüler:innen können …' },
      { k: 'goals', label: 'Teilziele (optional)', type: 'textarea', rows: 2 },
      { k: 'notes', label: 'Notizen (optional)', type: 'textarea', rows: 2, ph: 'z. B. Differenzierung, Tafelbild, Hausaufgabe' },
    ],
    values: e ? { ...e, min: String(e.min) } : { classId: c ? c.id : '', subjectId: c ? (subjectsOf(c.id)[0] || {}).id || '' : '', date: today(), min: '45' },
    submit: e ? 'Speichern' : 'Anlegen',
    onDelete: e ? async () => {
      if (!(await UI.confirm(`„${esc(e.title)}“ löschen?`, { danger: true, ok: 'Löschen' }))) return false;
      p.ent = p.ent.filter((x) => x !== e); save();
      App.navigate('/pro/entwurf', { replace: true }); UI.toast('Stundenentwurf gelöscht');
      return true;
    } : null,
    onSave: (v) => {
      const data = { title: v.title, classId: v.classId || '', subjectId: v.subjectId || '', date: v.date || '', start: v.start || '', min: Number(v.min) || 45, goal: v.goal || '', goals: v.goals || '', notes: v.notes || '' };
      if (e) Object.assign(e, data);
      else { const n = { id: uid(), created: Date.now(), phases: enDefault(data.min), ...data }; p.ent.push(n); setTimeout(() => App.navigate('/pro/entwurf/' + n.id), 50); }
      save(); App.refresh();
      return true;
    },
  });
}
A['pp-en-f'] = (el) => {
  const e = enGet(el.dataset.id);
  const x = e && e.phases[Number(el.dataset.i)];
  if (!x) return;
  const k = el.dataset.k;
  if (k === 'm') {
    const n = Math.round(parseNum(el.value));
    if (!(n >= 1 && n <= 300)) { el.classList.add('invalid'); UI.toast('Minuten: 1 bis 300', { type: 'err' }); return; }
    el.classList.remove('invalid');
    x.m = n;
  } else x[k] = el.value;
  save();
  if (k === 'm') {
    const times = enTimes(e);
    document.querySelectorAll('[data-pt]').forEach((t) => { t.textContent = times[Number(t.dataset.pt)] || ''; });
    const chk = document.getElementById('pp-en-check');
    if (chk) chk.innerHTML = enCheck(e);
  }
};
A['pp-en-add'] = (el) => {
  const e = enGet(el.dataset.id);
  if (!e) return;
  const left = Math.max(5, (Number(e.min) || 45) - enSum(e));
  e.phases.push({ id: uid(), ph: 'Übung', m: left, act: '', soz: 'Einzelarbeit', med: '' });
  save(); App.refresh();
};
A['pp-en-ph'] = async (el) => {
  const e = enGet(el.dataset.id);
  const i = Number(el.dataset.i);
  if (!e || !e.phases[i]) return;
  const v = await UI.menu(`${i + 1}. ${e.phases[i].ph}`, [
    ...(i > 0 ? [{ l: 'Nach oben', i: 'chevron-up', v: 'up' }] : []),
    ...(i < e.phases.length - 1 ? [{ l: 'Nach unten', i: 'chevron-down', v: 'down' }] : []),
    { l: 'Duplizieren', i: 'copy', v: 'dup' },
    { l: 'Löschen', i: 'trash-2', danger: true, v: 'del' },
  ]);
  if (!v) return;
  const ph = e.phases;
  if (v === 'up') [ph[i - 1], ph[i]] = [ph[i], ph[i - 1]];
  if (v === 'down') [ph[i + 1], ph[i]] = [ph[i], ph[i + 1]];
  if (v === 'dup') ph.splice(i + 1, 0, { ...ph[i], id: uid() });
  if (v === 'del') ph.splice(i, 1);
  save(); App.refresh();
};
A['pp-en-method'] = async (el) => {
  const e = enGet(el.dataset.id);
  if (!e || typeof PRO_METHODS === 'undefined') return;
  const v = await UI.menu('Methode einfügen', PRO_METHODS.map((m, i) => ({ l: m[0], s: `${m[3]} · ${m[1]} · ${m[2]}`, i: 'lightbulb', v: String(i) })));
  if (v == null) return;
  const m = PRO_METHODS[Number(v)];
  const nums = (String(m[2]).match(/\d+/g) || []).map(Number);
  const min = nums.length ? Math.max(5, Math.round(avg(nums.slice(0, 2)) / 5) * 5) : 10;
  const ph = EN_PHASES.find((p) => String(m[3]).includes(p)) || 'Erarbeitung';
  const soz = /Gruppe/.test(m[1]) ? 'Gruppenarbeit' : /Partner|Paar/.test(m[1]) ? 'Partnerarbeit' : /Einzel/.test(m[1]) ? 'Einzelarbeit' : /Plenum|Klasse/.test(m[1]) ? 'Plenum' : m[1];
  e.phases.push({ id: uid(), ph, m: min, act: `${m[0]}: ${m[4]}`, soz, med: '' });
  save(); App.refresh();
  UI.toast(`„${m[0]}“ eingefügt`);
};
A['pp-en-more'] = (el) => {
  const e = enGet(el.dataset.id);
  if (!e) return;
  UI.menu(e.title, [
    { l: 'Duplizieren', s: 'z. B. für die Parallelklasse', i: 'copy', fn: () => { const n = { ...JSON.parse(JSON.stringify(e)), id: uid(), created: Date.now(), title: e.title + ' (Kopie)' }; n.phases.forEach((x) => { x.id = uid(); }); PP.st().ent.push(n); save(); App.navigate('/pro/entwurf/' + n.id, { replace: true }); } },
    { l: 'Als Text teilen', i: 'share-2', fn: () => Files.share(e.title, enText(e)) },
    ...(e.classId && e.date ? [{ l: 'Thema ins Klassenbuch', s: `${cName(e.classId)} · ${fmtDW(e.date)}`, i: 'notebook-pen', fn: () => enToBook(e) }] : []),
  ]);
};
function enText(e) {
  const times = enTimes(e);
  return [`Stundenentwurf: ${e.title}`, [e.classId ? cName(e.classId) : '', e.subjectId ? subName(e.subjectId) : '', e.date ? fmtD(e.date) : '', `${e.min} Min.`].filter(Boolean).join(' · '),
    e.goal ? `\nLernziel: ${e.goal}` : '', e.goals ? `Teilziele: ${e.goals}` : '', '\nVerlauf:',
    ...(e.phases || []).map((x, i) => `${times[i]} ${x.ph} (${x.soz || ''}${x.med ? ', ' + x.med : ''})${x.act ? ': ' + x.act : ''}`), e.notes ? `\nNotizen: ${e.notes}` : ''].filter((x) => x !== '').join('\n');
}
function enToBook(e) {
  const l = S.lessons.find((x) => x.classId === e.classId && x.date === e.date);
  if (l) {
    if (l.topic && l.topic !== e.title) { UI.confirm(`Im Klassenbuch steht schon „${esc(l.topic)}“. Ersetzen?`, { ok: 'Ersetzen' }).then((ok) => { if (ok) { l.topic = e.title; save(); UI.toast('Ins Klassenbuch übernommen ✓'); } }); return; }
    l.topic = e.title;
  } else {
    const tt = S.timetable.find((t) => t.classId === e.classId && t.day === dow(e.date) && (!e.subjectId || t.subjectId === e.subjectId));
    S.lessons.push({ id: uid(), classId: e.classId, subjectId: e.subjectId || (tt ? tt.subjectId : ''), date: e.date, period: tt ? tt.period : 0, topic: e.title, content: '', homework: '', status: 'geplant' });
  }
  save();
  UI.toast('Ins Klassenbuch übernommen ✓');
}
A['pp-en-print'] = (el) => {
  const e = enGet(el.dataset.id);
  if (!e) return;
  const times = enTimes(e);
  Print.show(`Stundenentwurf: ${e.title}`, `<table><tr><th>Klasse</th><td>${esc(e.classId ? cName(e.classId) : '')}</td><th>Fach</th><td>${esc(e.subjectId ? subName(e.subjectId) : '')}</td></tr>
    <tr><th>Datum</th><td>${esc(e.date ? fmtDL(e.date) : '')}${e.start ? ', ' + esc(e.start) + ' Uhr' : ''}</td><th>Dauer</th><td>${esc(e.min)} Minuten</td></tr></table>
    ${e.goal ? `<h3>Lernziel</h3><p>${PP.nl(e.goal)}</p>` : ''}${e.goals ? `<h3>Teilziele</h3><p>${PP.nl(e.goals)}</p>` : ''}
    <h3>Verlaufsplan</h3><table><tr><th style="width:12%">Zeit</th><th style="width:13%">Phase</th><th>Unterrichtsgeschehen</th><th style="width:15%">Sozialform</th><th style="width:15%">Medien</th></tr>
    ${(e.phases || []).map((x, i) => `<tr><td>${esc(times[i])}</td><td>${esc(x.ph)}</td><td>${PP.nl(x.act)}</td><td>${esc(x.soz || '')}</td><td>${esc(x.med || '')}</td></tr>`).join('')}</table>
    ${e.notes ? `<h3>Notizen</h3><p>${PP.nl(e.notes)}</p>` : ''}`, { landscape: true });
};

// ================================================================== 12. Verschlüsselte Sicherung
// AES-256-GCM, Schlüssel aus dem Passwort über PBKDF2-SHA-256. Das Passwort wird nirgends gespeichert.
const Vault = {
  ITER: 310000,
  AAD: 'schulplan-backup-enc-v1',
  b64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); },
  unb64(s) { const bin = atob(String(s)); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return u8; },
  async pipe(bytes, stream) { return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer()); },
  async key(pw, salt, it) {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: it }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  },
  async encrypt(obj, pw) {
    let data = new TextEncoder().encode(JSON.stringify(obj));
    let gz = false;
    if (typeof CompressionStream === 'function') { try { data = await Vault.pipe(data, new CompressionStream('gzip')); gz = true; } catch (e) { gz = false; data = new TextEncoder().encode(JSON.stringify(obj)); } }
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const k = await Vault.key(pw, salt, Vault.ITER);
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(Vault.AAD) }, k, data));
    return { schulplan: 'backup-enc', v: 1, created: new Date().toISOString(), kdf: 'PBKDF2-SHA256', it: Vault.ITER, alg: 'AES-256-GCM', gz, salt: Vault.b64(salt), iv: Vault.b64(iv), d: Vault.b64(ct) };
  },
  async decrypt(f, pw) {
    if (!f || f.schulplan !== 'backup-enc' || f.v !== 1 || typeof f.d !== 'string' || !(f.it >= 10000 && f.it <= 10000000)) return { err: 'bad' };
    let salt, iv, ct;
    try { salt = Vault.unb64(f.salt); iv = Vault.unb64(f.iv); ct = Vault.unb64(f.d); } catch (e) { return { err: 'bad' }; }
    let data;
    try {
      const k = await Vault.key(pw, salt, f.it);
      data = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(Vault.AAD) }, k, ct));
    } catch (e) { return { err: 'pw' }; }
    try {
      if (f.gz) {
        if (typeof DecompressionStream !== 'function') return { err: 'gz' };
        data = await Vault.pipe(data, new DecompressionStream('gzip'));
      }
      return { d: JSON.parse(new TextDecoder().decode(data)) };
    } catch (e) { return { err: 'bad' }; }
  },
};
// Wird von „Sicherung wiederherstellen" aufgerufen – funktioniert ohne Pro
async function vaultOpen(f) {
  for (let i = 0; i < 5; i++) {
    const pw = await UI.prompt('Passwort der Sicherung', { type: 'password', label: i ? 'Das Passwort stimmt nicht. Bitte noch einmal versuchen.' : 'Diese Sicherung ist mit einem Passwort verschlüsselt.', ok: 'Entschlüsseln' });
    if (pw == null || pw === '') return null;
    UI.toast('Entschlüssele …', { ms: 1500 });
    const r = await Vault.decrypt(f, pw);
    if (r.d) return r.d;
    if (r.err === 'gz') { UI.toast('Dieses Gerät kann die Sicherung nicht entpacken – bitte die App aktualisieren.', { type: 'err', ms: 5000 }); return null; }
    if (r.err === 'bad') { UI.toast('Die verschlüsselte Sicherung ist beschädigt', { type: 'err' }); return null; }
  }
  UI.toast('Zu viele Versuche', { type: 'err' });
  return null;
}
App.def('/pro/tresor', () => PP.page('tresor', () => {
  const at = PP.st().ui.vaultAt;
  let h = `<div class="pp-intro">${icon('shield-check')}<div><b>Sicherung mit Passwort</b><span>Deine Sicherung wird vor dem Speichern mit AES-256 verschlüsselt. Ohne dein Passwort kann niemand sie lesen – auch wir nicht.</span></div></div>
    <div class="banner ${at ? 'ok' : ''}">${icon(at ? 'circle-check' : 'info')}<div>${at ? `Letzte verschlüsselte Sicherung: <b>${esc(new Date(at).toLocaleDateString('de-DE'))}</b>` : 'Noch keine verschlüsselte Sicherung erstellt.'}</div></div>
    <button class="btn btn-primary btn-block" data-act="pp-vault-save">${icon('lock')}Verschlüsselte Sicherung erstellen</button>
    <button class="btn btn-block" data-act="backup-import">${icon('lock-open')}Sicherung wiederherstellen</button>
    <div class="card mt"><ul class="pp-ul">
      <li><b>Verfahren:</b> AES-256-GCM, Schlüssel aus dem Passwort mit PBKDF2-SHA-256 und ${Vault.ITER.toLocaleString('de-DE')} Durchläufen.</li>
      <li><b>Dein Passwort</b> wird nicht gespeichert und nicht übertragen. Ist es weg, ist die Sicherung nicht mehr zu öffnen.</li>
      <li><b>Speicherort:</b> Lege die Datei z. B. in deine Cloud oder auf einen USB-Stick – sie ist ohne Passwort nutzlos.</li>
      <li><b>Wiederherstellen</b> geht immer, auch ohne Pro: Einstellungen → Datensicherung → Sicherung wiederherstellen.</li></ul></div>`;
  return { html: h };
}));
A['pp-vault-save'] = () => {
  UI.form({
    title: 'Verschlüsselte Sicherung',
    fields: [
      { k: 'pw', label: 'Passwort (mindestens 8 Zeichen)', type: 'password', req: true },
      { k: 'pw2', label: 'Passwort wiederholen', type: 'password', req: true },
      { k: 'ok', label: 'Ich habe mir das Passwort sicher notiert', type: 'switch', hint: 'Ohne Passwort kann die Sicherung nicht wiederhergestellt werden.' },
    ],
    submit: 'Verschlüsseln und speichern',
    onSave: async (v) => {
      if (String(v.pw).length < 8) { UI.toast('Das Passwort braucht mindestens 8 Zeichen', { type: 'err' }); return false; }
      if (v.pw !== v.pw2) { UI.toast('Die Passwörter stimmen nicht überein', { type: 'err' }); return false; }
      if (!v.ok) { UI.toast('Bitte bestätige, dass du das Passwort notiert hast', { type: 'err' }); return false; }
      const ui = PP.st().ui;
      const before = [ui.vaultAt, S.settings.lastBackup];
      try {
        ui.vaultAt = Date.now();
        S.settings.lastBackup = new Date().toISOString();
        save();
        Store.save.flush();
        const enc = await Vault.encrypt(S, v.pw);
        Files.save(`Schulplan-Sicherung-verschluesselt-${today()}.json`, 'application/json', JSON.stringify(enc));
        setTimeout(() => App.refresh(), 400);
        return true;
      } catch (e) {
        [ui.vaultAt, S.settings.lastBackup] = before;
        save();
        UI.toast('Verschlüsseln hat nicht geklappt', { type: 'err' });
        return false;
      }
    },
  });
};

// ================================================================== Übersicht „Pro-Werkzeuge"
PP.badge = (id) => {
  try {
    const p = PP.st();
    if (id === 'ruecklauf') { const n = p.rl.filter((l) => cls(l.classId) && rlStats(l).open && l.due && l.due < today()).length; return n ? { v: n, cls: 'red' } : null; }
    if (id === 'foerder') { const n = p.fp.filter((f) => stu(f.studentId) && fpDue(f)).length; return n ? { v: n, cls: 'red' } : null; }
    if (id === 'sprechtag') return p.sp && p.sp.date && p.sp.date >= today() ? { v: fmtDS(p.sp.date), cls: 'acc' } : null;
  } catch (e) { /* egal */ }
  return null;
};
PP.moreSection = (tile) => {
  if (typeof Pro === 'undefined' || !Pro.active()) return '';
  const inApp = typeof ProApp !== 'undefined' && ProApp.on();
  return `<div class="section-title">${icon('gem')}${inApp ? 'Pro: Klassenleitung & Unterricht' : 'Pro-Werkzeuge'}</div><div class="tiles">${PRO_TOOLS.map((t) => tile('/pro/' + t.id, t.ic, t.t, t.c, PP.badge(t.id))).join('')}</div>`;
};
PP.fpFor = (s) => {
  const f = PP.st().fp.find((x) => x.studentId === s.id && x.status === 'aktiv');
  if (f) { App.navigate('/pro/foerder/' + f.id); return; }
  App.ppFpS = s.id;
  App.navigate('/pro/foerder');
  setTimeout(() => A['pp-fp-edit']({ dataset: {} }), 120);
};
App.def('/pro/werkzeuge', () => {
  const base = { title: 'Pro-Werkzeuge', icon: 'gem', tab: 'more', back: true };
  if (!Pro.avail()) return { ...base, html: UI.empty('gem', `Die Pro-Werkzeuge gibt es mit ${esc(PRO_SHOP.name)} in der Vollversion von Schulplan.`) };
  let h = '';
  if (!Pro.active()) {
    h += `<div class="banner">${icon('gem')}<div><b>Teil von ${esc(PRO_SHOP.name)}</b><br><span class="text2">${Pro.status() === 'none' ? `Alle ${PRO_TOOLS.length} Werkzeuge ${PRO_SHOP.trialDays} Tage kostenlos testen – ohne Zahlungsdaten.` : 'Mit einem aktiven Abo oder der Pro-App sind alle Werkzeuge freigeschaltet.'}</span></div></div>`;
    if (Pro.status() === 'none' && !Pro.app()) h += `<button class="btn btn-primary btn-block" data-act="pro-trial">${icon('gift')}${PRO_SHOP.trialDays} Tage gratis testen</button>`;
  }
  h += `<div class="card pad0 ${Pro.active() ? '' : 'mt'}"><div class="list">${PRO_TOOLS.map((t) => {
    const b = Pro.active() ? PP.badge(t.id) : null;
    return `<div class="li" data-nav="/pro/${t.id}"><div class="li-ic set-ic" style="--lc:${t.c}">${icon(t.ic)}</div><div class="li-main"><div class="li-t">${esc(t.l)}</div><div class="li-s">${esc(t.s)}</div></div><div class="li-end">${b ? `<span class="badge ${b.cls}">${esc(b.v)}</span>` : ''}${Pro.active() ? '' : icon('lock')}${icon('chevron-right', 'chev')}</div></div>`;
  }).join('')}</div></div>
  <p class="muted small" style="margin:8px 4px">Alle Daten bleiben auf deinem Gerät und sind in der Datensicherung enthalten.</p>`;
  return { ...base, html: h };
});
