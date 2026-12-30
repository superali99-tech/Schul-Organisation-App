/* Schulplan Pro-App: Pro-Zentrale, Arbeitszeit, Klassenarbeiten-Planer, Korrekturen und Auswertungen.
   Nur in der eigenen App „Schulplan Pro“. Alles wird auf diesem Gerät gespeichert und berechnet. */
'use strict';

const PRO_TIME_CATS = [
  { v: 'unterricht', l: 'Unterricht', c: '#4f46e5', i: 'presentation' },
  { v: 'vorbereitung', l: 'Vorbereitung', c: '#0891b2', i: 'notebook-pen' },
  { v: 'korrektur', l: 'Korrektur', c: '#ea580c', i: 'pen-line' },
  { v: 'konferenz', l: 'Konferenz & Team', c: '#7c3aed', i: 'users' },
  { v: 'eltern', l: 'Eltern & Beratung', c: '#db2777', i: 'handshake' },
  { v: 'verwaltung', l: 'Verwaltung', c: '#64748b', i: 'folder' },
  { v: 'sonst', l: 'Sonstiges', c: '#16a34a', i: 'coffee' },
];
const pzCat = (v) => PRO_TIME_CATS.find((c) => c.v === v) || PRO_TIME_CATS[PRO_TIME_CATS.length - 1];
function pzHM(min) { const m = Math.max(0, Math.round(min || 0)); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; }
function pzHMS(ms) { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; }
const pzClock = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
const pzExam = (a) => !!(a && a.date && (cat(a.catId) || {}).exam && cls(a.classId) && !cls(a.classId).archived);
const pzCsv = (rows) => '\uFEFF' + rows.map((r) => r.map((x) => { const t = String(x ?? ''); return /[;"\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; }).join(';')).join('\r\n');

const ProApp = {
  wk: 0, cls: '', tick: 0,
  on() { return edOwn() || mxShell(); }, // auch in der Max-Ansicht: Max enthält alles aus der Pro-App
  // Beim ersten Start: eigene Farbwelt (Aurora, Violett)
  init() {
    const st = S.settings;
    if (st.proInit || mxShell()) return;
    st.proInit = true;
    st.themeColor = 'aurora';
    save();
    applyTheme();
  },
  st() {
    if (!S.proTools || typeof S.proTools !== 'object') S.proTools = {};
    const p = S.proTools;
    if (!p.time || typeof p.time !== 'object') p.time = {};
    if (!Array.isArray(p.time.entries)) p.time.entries = [];
    if (p.time.target == null) p.time.target = 41;
    if (!p.corr || typeof p.corr !== 'object') p.corr = {};
    p.rules = { day: 1, week: 3, corrDays: 14, ...(p.rules || {}) };
    return p;
  },

  // ---------------------------------------------------------------- Arbeitszeit
  entryMin(e) { const a = tmin(e.s), b = tmin(e.e); return a == null || b == null ? 0 : Math.max(0, b - a); },
  runMin() { const r = ProApp.st().time.run; return r ? Math.max(0, (Date.now() - r.start) / 60000) : 0; },
  minutesIn(from, to, catV) {
    const t = ProApp.st().time;
    let m = sum(t.entries.filter((e) => inRange(e.d, from, to) && (!catV || e.cat === catV)).map(ProApp.entryMin));
    const r = t.run;
    if (r && inRange(iso(new Date(r.start)), from, to) && (!catV || r.cat === catV)) m += ProApp.runMin();
    return m;
  },
  start(catV, note = '') {
    const t = ProApp.st().time;
    if (t.run) ProApp.stop(true);
    t.run = { cat: catV, start: Date.now(), note: String(note || '').slice(0, 120) };
    save();
    Native.call('vibrate', 30);
  },
  stop(silent) {
    const t = ProApp.st().time;
    const r = t.run;
    if (!r) return null;
    t.run = null;
    const a = new Date(r.start);
    const b = new Date();
    if (b - a < 60000) { save(); if (!silent) UI.toast('Kürzer als eine Minute – nicht gespeichert'); return null; }
    const d = iso(a);
    const e = { id: uid(), cat: r.cat, d, s: pzClock(a), e: iso(b) === d ? pzClock(b) : '23:59', note: r.note || '' };
    t.entries.push(e);
    save();
    if (!silent) UI.toast(`${pzCat(e.cat).l}: ${pzHM(ProApp.entryMin(e))} h gespeichert`);
    return e;
  },
  timerCard() {
    const r = ProApp.st().time.run;
    if (r) {
      const c = pzCat(r.cat);
      return `<div class="card pz-run" style="--c:${c.c}"><div class="pz-run-h"><span class="pz-dot"></span><span>Läuft seit ${pzClock(new Date(r.start))} · ${esc(c.l)}${r.note ? ' · ' + esc(r.note) : ''}</span></div>
        <div class="pz-clock" id="pz-clock">${pzHMS(Date.now() - r.start)}</div>
        <div class="btn-row"><button class="btn btn-primary" data-act="pz-stop">${icon('square')}Stopp & speichern</button><button class="btn btn-ghost" data-act="pz-discard">Verwerfen</button></div></div>`;
    }
    return `<div class="card"><div class="pz-start-h">${icon('play')}<span>Zeit erfassen – tippe auf einen Bereich</span></div>
      <div class="pz-cats">${PRO_TIME_CATS.map((c) => `<button class="pz-cat" data-act="pz-start" data-v="${c.v}" style="--c:${c.c}">${icon(c.i)}<span>${esc(c.l)}</span></button>`).join('')}</div></div>`;
  },
  // Laufende Uhr jede Sekunde aktualisieren
  mountClock() {
    clearInterval(ProApp.tick);
    ProApp.tick = setInterval(() => {
      const el = document.getElementById('pz-clock');
      const r = ProApp.st().time.run;
      if (!el || !r) { clearInterval(ProApp.tick); return; }
      el.textContent = pzHMS(Date.now() - r.start);
    }, 1000);
  },

  // ---------------------------------------------------------------- Klassenarbeiten
  conflicts() {
    const r = ProApp.st().rules;
    const byDay = {};
    const byWeek = {};
    S.assessments.filter(pzExam).forEach((a) => {
      (byDay[a.classId + '|' + a.date] = byDay[a.classId + '|' + a.date] || []).push(a);
      const w = weekStart(a.date);
      (byWeek[a.classId + '|' + w] = byWeek[a.classId + '|' + w] || []).push(a);
    });
    const out = [];
    Object.values(byDay).forEach((l) => { if (l.length > r.day) out.push({ kind: 'day', classId: l[0].classId, date: l[0].date, list: sortBy(l, 'date') }); });
    Object.values(byWeek).forEach((l) => { if (l.length > r.week) out.push({ kind: 'week', classId: l[0].classId, date: weekStart(l[0].date), list: sortBy(l, 'date') }); });
    return sortBy(out, 'date');
  },
  conflictOf(a) { return ProApp.conflicts().filter((x) => x.list.some((y) => y.id === a.id)); },
  // Freie Termine: Schultage mit Unterricht in der Klasse, keine Ferien, Regeln eingehalten
  suggest(classId, from, n = 6) {
    const r = ProApp.st().rules;
    const ex = S.assessments.filter((a) => pzExam(a) && a.classId === classId);
    const myDays = new Set(S.timetable.filter((t) => t.classId === classId).map((t) => t.day));
    const days = S.settings.days || 5;
    const res = [];
    let d = from;
    for (let i = 0; i < 120 && res.length < n; i++, d = addDays(d, 1)) {
      if (dow(d) >= days || holidayOn(d)) continue;
      if (myDays.size && !myDays.has(dow(d))) continue;
      if (ex.filter((a) => a.date === d).length >= r.day) continue;
      if (ex.filter((a) => weekStart(a.date) === weekStart(d)).length >= r.week) continue;
      res.push(d);
    }
    return res;
  },
  examLi(a, conf) {
    const k = cat(a.catId) || {};
    const c = cls(a.classId);
    return `<div class="li" data-nav="/assessment/${a.id}"><div class="li-ic set-ic" style="--lc:${classColor(c)}">${icon(conf ? 'triangle-alert' : 'file-text')}</div>
      <div class="li-main"><div class="li-t">${esc(cName(a.classId))} · ${esc(a.title)}</div><div class="li-s">${fmtDW(a.date)} · ${esc([subName(a.subjectId), (k.name || '').split(' ')[0]].filter(Boolean).join(' · '))}</div></div>
      <div class="li-end">${conf ? '<span class="badge red">Konflikt</span>' : `<span class="badge acc">${esc(relDay(a.date))}</span>`}</div></div>`;
  },

  // ---------------------------------------------------------------- Korrekturen
  corrections() {
    const p = ProApp.st();
    const td = today();
    const from = addDays(td, -200);
    return sortBy(S.assessments.filter((a) => pzExam(a) && a.date <= td && a.date >= from).map((a) => {
      const studs = studentsOf(a.classId);
      const g = studs.filter((s) => assessmentGrade(a, s.id) != null).length;
      const c = p.corr[a.id] || {};
      const due = c.due || addDays(a.date, p.rules.corrDays || 14);
      const done = !!c.done || (studs.length > 0 && g >= studs.length);
      return { a, n: studs.length, g, due, done, doneAt: c.doneAt || null, late: !done && due < td };
    }), (x) => x.due);
  },

  // ---------------------------------------------------------------- Pro-Zentrale (oben auf der Startseite)
  zentrale() {
    const td = today();
    const ws = weekStart(td);
    const t = ProApp.st().time;
    const week = ProApp.minutesIn(ws, addDays(ws, 6));
    const target = (Number(t.target) || 41) * 60;
    const exams = S.assessments.filter((a) => pzExam(a) && a.date >= td && a.date <= addDays(td, 14));
    const conf = ProApp.conflicts().filter((x) => (x.kind === 'day' ? x.date : addDays(x.date, 6)) >= td).length;
    const corr = ProApp.corrections().filter((x) => !x.done);
    const late = corr.filter((x) => x.late).length;
    const grades = S.assessments.filter((a) => a.date && inRange(a.date, S.settings.yearStart, S.settings.yearEnd)).reduce((n, a) => n + Object.values(a.grades || {}).filter((g) => g && g.v != null).length, 0);
    const r = t.run;
    const tile = (nav, ic, c, v, l, extra = '') => `<button class="pz-t" data-nav="${nav}" style="--c:${c}"><span class="pz-ic">${icon(ic)}</span><b>${v}</b><small>${l}</small>${extra}</button>`;
    return `<div class="pz">
      <div class="pz-h"><span class="pz-badge">${icon('gem')}Pro-Zentrale</span><button class="btn btn-ghost btn-sm" data-nav="/pro">Alle<span class="pz-hl"> Pro-Werkzeuge</span>${icon('chevron-right')}</button></div>
      <div class="pz-grid">
        ${tile('/pro/zeit', 'timer', '#4f46e5', pzHM(week) + ' h', 'Arbeitszeit diese Woche', `${r ? '<em class="pz-live">läuft</em>' : ''}<i class="pz-bar"><i style="width:${Math.min(100, Math.round((100 * week) / target))}%"></i></i>`)}
        ${tile('/pro/arbeiten', 'calendar-check', '#dc2626', exams.length, 'Arbeiten in 14 Tagen', conf ? `<em class="pz-warn">${plural(conf, 'Konflikt', 'Konflikte')}</em>` : '')}
        ${tile('/pro/korrektur', 'pen-line', '#ea580c', corr.length, 'Korrekturen offen', late ? `<em class="pz-warn">${late} überfällig</em>` : '')}
        ${tile('/pro/auswertung', 'chart-line', '#0d9488', grades, 'Noten im Schuljahr')}
      </div>
      ${r ? `<button class="pz-strip" data-nav="/pro/zeit"><span class="pz-dot"></span><span class="sp">Zeiterfassung läuft: <b>${esc(pzCat(r.cat).l)}</b> seit ${pzClock(new Date(r.start))}</span><span class="pz-strip-b" data-act="pz-stop">${icon('square')}Stopp</span></button>`
    : `<div class="pz-quick"><span>${icon('play')}Zeit starten:</span>${['unterricht', 'vorbereitung', 'korrektur'].map((v) => `<button class="chip" data-act="pz-start" data-v="${v}">${esc(pzCat(v).l)}</button>`).join('')}</div>`}
    </div>`;
  },
  // Mehr-Seite: Pro-Werkzeuge als Kacheln
  moreSection(tile) {
    const corr = ProApp.corrections().filter((x) => !x.done).length;
    const conf = ProApp.conflicts().filter((x) => (x.kind === 'day' ? x.date : addDays(x.date, 6)) >= today()).length;
    return `<div class="section-title">${icon('gem')}Pro-Werkzeuge</div><div class="tiles">
      ${tile('/pro/zeit', 'timer', 'Arbeitszeit', '#4f46e5', ProApp.st().time.run ? { v: '●', cls: 'red' } : null)}
      ${tile('/pro/arbeiten', 'calendar-check', 'Klassen&shy;arbeiten-Planer', '#dc2626', conf ? { v: conf, cls: 'red' } : null)}
      ${tile('/pro/korrektur', 'pen-line', 'Korrekturen', '#ea580c', corr ? { v: corr, cls: 'acc' } : null)}
      ${tile('/pro/auswertung', 'chart-line', 'Auswertungen', '#0d9488')}
      ${tile('/pro/jahr', 'chart-column', 'Schuljahr in Zahlen', '#2563eb')}
      ${tile('/pro/vorlagen', 'book-open', 'Vorlagen', '#7c3aed')}
    </div>`;
  },

  // ---------------------------------------------------------------- Seite „Schulplan Pro“ in der Pro-App
  page() {
    const p = ProLicense.st();
    const tool = (ic, l, s, nav) => setItem(ic, l, s, `data-nav="${nav}"`);
    let h = `<div class="pro-hero"><div class="pro-hero-ic">${icon('gem')}</div><h2>Schulplan Pro</h2>
      <p>Deine Pro-App: alles aus Schulplan – plus Pro-Zentrale, Arbeitszeit, Klassenarbeiten-Planer, Korrekturen, Auswertungen und 12 Werkzeuge für Klassenleitung und Unterricht.</p></div>`;
    h += ProLicense.ok()
      ? `<div class="banner ok">${icon('badge-check')}<div><b>${esc(ProLicense.label())}</b><br><span class="text2">${p.no ? 'Lizenz-Nr. ' + esc(p.no) + ' · ' : ''}${p.at ? 'Freigeschaltet am ' + fmtD(String(p.at).slice(0, 10)) : 'Freigeschaltet'}</span></div></div>`
      : `<div class="banner warn">${icon('triangle-alert')}<div><b>${esc(ProLicense.label())}</b><br><span class="text2">Gib einen gültigen Lizenzschlüssel ein. Deine Daten bleiben erhalten.</span></div></div>`;
    h += `<div class="section-title">${icon('layout-grid')}Pro-Werkzeuge</div><div class="card pad0"><div class="list">
      ${tool('layout-dashboard', 'Pro-Zentrale', 'Alles Wichtige auf einen Blick – auf der Startseite', '/today')}
      ${tool('timer', 'Arbeitszeit', 'Zeiten erfassen, Wochen-Soll, Export als Tabelle', '/pro/zeit')}
      ${tool('calendar-check', 'Klassenarbeiten-Planer', 'Konflikte erkennen, freie Termine vorschlagen', '/pro/arbeiten')}
      ${tool('pen-line', 'Korrekturen', 'Fortschritt und Fristen aller Arbeiten', '/pro/korrektur')}
      ${tool('chart-line', 'Auswertungen', 'Notenverteilung, Verlauf, Förderbedarf je Klasse', '/pro/auswertung')}
      ${tool('chart-column', 'Mein Schuljahr in Zahlen', 'Auswertung über alle Klassen', '/pro/jahr')}
      ${tool('sparkles', 'Schulplan KI', 'Assistent ohne API', '/assistant')}
      ${tool('book-open', 'Vorlagen-Bibliothek', `${typeof PRO_TEMPLATES !== 'undefined' ? PRO_TEMPLATES.length : ''} Vorlagen`, '/pro/vorlagen')}
      ${tool('lightbulb', 'Methoden-Koffer', `${typeof PRO_METHODS !== 'undefined' ? PRO_METHODS.length : ''} Methoden`, '/pro/methoden')}
    </div></div>`;
    if (typeof PRO_TOOLS !== 'undefined') h += `<div class="section-title">${icon('gem')}Klassenleitung & Unterricht</div><div class="card pad0"><div class="list">${PRO_TOOLS.map((t) => tool(t.ic, t.l, t.s, '/pro/' + t.id)).join('')}</div></div>`;
    h += `<div class="section-title">${icon('palette')}Premium-Farbwelten</div><div class="card"><div class="themes">${PRO_THEMES.map((t) => `<label class="theme-o"><input type="radio" name="pth" ${S.settings.themeColor === t.v ? 'checked' : ''} data-act="pro-theme" data-v="${t.v}"><span style="--ta:${t.a};--tb:${t.b}">${icon('check')}</span><small>${esc(t.l)}</small></label>`).join('')}</div></div>`;
    h += `<div class="pro-actions"><button class="btn btn-block" data-act="acc-license">${icon('key')}Lizenzschlüssel ändern</button></div>`;
    h += `<div class="section-title">${icon('sparkles')}Schulplan, Pro und Max im Vergleich</div>${proCompareTable()}${MaxAbo.card()}`;
    h += `<div class="card"><p class="small text2" style="margin:0">Es gelten die <a class="lk" data-legal="agbpro">AGB für Schulplan Pro und Schulplan Max</a> und die <a class="lk" data-legal="privacy">Datenschutzerklärung</a>. Alle Daten bleiben auf diesem Gerät.</p></div>`;
    return { title: 'Schulplan Pro', tab: 'more', icon: 'gem', back: true, html: h };
  },
  // Pro-Werkzeuge gibt es nur in der Pro-App und mit dem Max-Abo
  only(title, ic, fn) {
    if (ProApp.on() || MaxAbo.active()) return fn();
    return { title, icon: ic, tab: 'more', back: true, html: `<div class="pro-lock"><div class="pro-lock-ic">${icon('gem')}</div><h2>${esc(title)} gibt es in der Schulplan Pro-App</h2><p class="text2">Die Pro-App ist eine eigene App mit Pro-Zentrale, Arbeitszeit, Klassenarbeiten-Planer, Korrekturen und Auswertungen.</p><div class="btn-row center"><button class="btn btn-primary" data-act="pro-app-dl">${icon('download')}Zur Pro-App</button><button class="btn" data-nav="/pro">Mehr erfahren</button></div></div>` };
  },
};

// ================================================================== Arbeitszeit
App.def('/pro/zeit', () => ProApp.only('Arbeitszeit', 'timer', () => {
  const t = ProApp.st().time;
  const ws = addDays(weekStart(today()), 7 * ProApp.wk);
  const we = addDays(ws, 6);
  const tot = ProApp.minutesIn(ws, we);
  const target = Math.max(1, (Number(t.target) || 41) * 60);
  const days = [0, 1, 2, 3, 4, 5, 6].map((i) => { const d = addDays(ws, i); return { d, m: ProApp.minutesIn(d, d) }; });
  const maxD = Math.max(60, ...days.map((x) => x.m));
  const byCat = PRO_TIME_CATS.map((c) => ({ c, m: ProApp.minutesIn(ws, we, c.v) })).filter((x) => x.m >= 1);
  const maxC = Math.max(1, ...byCat.map((x) => x.m));
  const list = t.entries.filter((e) => inRange(e.d, ws, we)).sort((a, b) => (a.d + a.s < b.d + b.s ? 1 : -1));
  const pct = Math.round((100 * tot) / target);
  let h = ProApp.timerCard();
  h += `<div class="pz-week"><button class="tb-btn" data-act="pz-wk" data-v="-1" aria-label="Vorige Woche">${icon('chevron-left')}</button>
    <div class="sp center"><b>KW ${isoWeek(ws)}${ProApp.wk === 0 ? ' · diese Woche' : ''}</b><small>${fmtDS(ws)} – ${fmtDS(we)}</small></div>
    <button class="tb-btn" data-act="pz-wk" data-v="1" ${ProApp.wk >= 0 ? 'disabled' : ''} aria-label="Nächste Woche">${icon('chevron-right')}</button></div>`;
  h += `<div class="card"><div class="pz-sum"><div><b>${pzHM(tot)} h</b><small>von ${pzHM(target)} h Soll</small></div><span class="badge ${pct >= 100 ? 'ok' : 'acc'}">${pct} %</span></div>
    <div class="progress"><i style="width:${Math.min(100, pct)}%"></i></div>
    <div class="pro-bars pz-bars">${days.map((x, i) => `<div><span style="height:${Math.round((100 * x.m) / maxD)}%"></span><b>${x.m >= 1 ? pzHM(x.m) : ''}</b><small>${WDS[i]}</small></div>`).join('')}</div></div>`;
  if (byCat.length) {
    h += `<div class="section-title">${icon('chart-pie')}Nach Bereichen</div><div class="card">${byCat.map((x) => `<div class="bar-row pz-row"><span>${esc(x.c.l)}</span><span class="bar"><i style="width:${Math.round((100 * x.m) / maxC)}%;background:${x.c.c}"></i></span><b>${pzHM(x.m)}</b></div>`).join('')}</div>`;
  }
  h += `<div class="section-title">${icon('history')}Einträge</div>`;
  h += list.length ? `<div class="card pad0"><div class="list">${list.map((e) => {
    const c = pzCat(e.cat);
    return `<div class="li" data-act="pz-edit" data-id="${e.id}"><div class="li-ic set-ic" style="--lc:${c.c}">${icon(c.i)}</div><div class="li-main"><div class="li-t">${esc(c.l)}${e.note ? ' · ' + esc(e.note) : ''}</div><div class="li-s">${fmtDW(e.d)} · ${esc(e.s)}–${esc(e.e)} Uhr</div></div><div class="li-end"><b>${pzHM(ProApp.entryMin(e))} h</b></div></div>`;
  }).join('')}</div></div>` : UI.empty('timer', 'In dieser Woche ist noch keine Zeit erfasst. Starte oben die Uhr oder trage Zeiten nachträglich ein.');
  h += `<div class="btn-row mt"><button class="btn" data-act="pz-add">${icon('plus')}Eintrag</button><button class="btn" data-act="pz-target">${icon('target')}Soll</button><button class="btn" data-act="pz-csv">${icon('file-spreadsheet')}Export</button></div>
    <p class="muted small" style="margin:10px 4px">Die Zeiterfassung ist für deine eigene Übersicht. Sie bleibt auf diesem Gerät.</p>`;
  return { title: 'Arbeitszeit', tab: 'more', icon: 'timer', back: true, html: h, mount: ProApp.mountClock, unmount: () => clearInterval(ProApp.tick) };
}));

A['pz-start'] = (el) => { ProApp.start(el.dataset.v); UI.toast(`Zeit läuft: ${pzCat(el.dataset.v).l}`); App.refresh(); };
A['pz-stop'] = (el, e) => { if (e && e.stopPropagation) e.stopPropagation(); ProApp.stop(); App.refresh(); };
A['pz-discard'] = async () => {
  if (!(await UI.confirm('Laufende Zeit verwerfen? Sie wird nicht gespeichert.', { ok: 'Verwerfen', danger: true }))) return;
  ProApp.st().time.run = null; save(); App.refresh();
};
A['pz-wk'] = (el) => { ProApp.wk = Math.min(0, ProApp.wk + Number(el.dataset.v)); App.refresh(); };
function pzEntryForm(e) {
  const t = ProApp.st().time;
  UI.form({
    title: e ? 'Eintrag bearbeiten' : 'Zeit nachtragen',
    fields: [
      { k: 'cat', label: 'Bereich', type: 'select', opts: PRO_TIME_CATS.map((c) => ({ v: c.v, l: c.l })) },
      { k: 'd', label: 'Datum', type: 'date', req: true },
      { k: 's', label: 'Beginn', type: 'time', half: true, req: true },
      { k: 'e', label: 'Ende', type: 'time', half: true, req: true },
      { k: 'note', label: 'Notiz (freiwillig)', ph: 'z. B. Klassenarbeit 7a', maxlength: 120 },
    ],
    values: e || { cat: 'vorbereitung', d: today(), s: '15:00', e: '16:00' },
    onSave: (v) => {
      if (tmin(v.e) <= tmin(v.s)) { UI.toast('Das Ende muss nach dem Beginn liegen', { type: 'err' }); return false; }
      if (e) Object.assign(e, v); else t.entries.push({ id: uid(), ...v });
      save(); App.refresh();
      return true;
    },
    onDelete: e ? () => { t.entries = t.entries.filter((x) => x.id !== e.id); save(); App.refresh(); UI.toast('Eintrag gelöscht'); } : null,
  });
}
A['pz-add'] = () => pzEntryForm(null);
A['pz-edit'] = (el) => { const e = ProApp.st().time.entries.find((x) => x.id === el.dataset.id); if (e) pzEntryForm(e); };
A['pz-target'] = async () => {
  const t = ProApp.st().time;
  const v = await UI.prompt('Wochen-Soll in Stunden', { value: String(t.target).replace('.', ','), type: 'text', label: 'Zum Vergleich mit deiner erfassten Zeit (z. B. 41 oder 25,5 bei Teilzeit).', ok: 'Speichern' });
  if (v === null) return;
  const n = parseNum(v);
  if (n == null || n <= 0 || n > 80) { UI.toast('Bitte eine Zahl zwischen 1 und 80 eingeben', { type: 'err' }); return; }
  t.target = n; save(); App.refresh();
};
A['pz-csv'] = () => {
  const t = ProApp.st().time;
  const rows = [['Datum', 'Wochentag', 'Beginn', 'Ende', 'Dauer (Std.)', 'Bereich', 'Notiz']];
  sortBy(t.entries, 'd', 's').forEach((e) => rows.push([fmtD(e.d), WD[dow(e.d)], e.s, e.e, (ProApp.entryMin(e) / 60).toFixed(2).replace('.', ','), pzCat(e.cat).l, e.note || '']));
  if (rows.length < 2) { UI.toast('Noch keine Einträge zum Exportieren'); return; }
  Files.save(`Schulplan-Arbeitszeit-${today()}.csv`, 'text/csv', pzCsv(rows));
};

// ================================================================== Klassenarbeiten-Planer
App.def('/pro/arbeiten', () => ProApp.only('Klassenarbeiten-Planer', 'calendar-check', () => {
  const td = today();
  const r = ProApp.st().rules;
  const conf = ProApp.conflicts().filter((x) => (x.kind === 'day' ? x.date : addDays(x.date, 6)) >= td);
  const confIds = new Set(conf.flatMap((x) => x.list.map((a) => a.id)));
  const ex = sortBy(S.assessments.filter((a) => pzExam(a) && a.date >= td), 'date');
  let h = UI.stats([{ v: ex.filter((a) => a.date <= addDays(td, 14)).length, l: 'in 14 Tagen' }, { v: ex.length, l: 'geplant' }, { v: conf.length, l: conf.length === 1 ? 'Konflikt' : 'Konflikte', c: conf.length ? 'var(--danger)' : '' }]);
  h += `<div class="banner">${icon('info')}<div>Regel je Klasse: höchstens <b>${r.day}</b> pro Tag und <b>${r.week}</b> pro Woche (Klassenarbeiten und Tests). <a class="lk" data-act="pz-rules">Ändern</a></div></div>`;
  if (conf.length) {
    h += `<div class="section-title">${icon('triangle-alert')}Konflikte</div><div class="card pad0"><div class="list">${conf.map((x) => `<div class="li" data-nav="/assessment/${x.list[0].id}"><div class="li-ic set-ic" style="--lc:#dc2626">${icon('triangle-alert')}</div><div class="li-main"><div class="li-t">${esc(cName(x.classId))}: ${x.list.length} Arbeiten ${x.kind === 'day' ? 'am ' + fmtDW(x.date) : `in KW ${isoWeek(x.date)} (höchstens ${r.week})`}</div><div class="li-s">${x.list.map((a) => esc(a.title) + (x.kind === 'week' ? ' (' + fmtDS(a.date) + ')' : '')).join(' · ')}</div></div>${icon('chevron-right', 'chev')}</div>`).join('')}</div></div>`;
  }
  h += `<button class="btn btn-primary btn-block mt" data-act="pz-plan">${icon('calendar-plus')}Klassenarbeit planen</button>`;
  const w0 = weekStart(td);
  for (let i = 0; i < 8; i++) {
    const ws = addDays(w0, 7 * i);
    const list = ex.filter((a) => weekStart(a.date) === ws);
    h += `<div class="section-title pz-wh"><span>KW ${isoWeek(ws)} · ${fmtDS(ws)} – ${fmtDS(addDays(ws, 4))}</span>${list.length ? `<span class="badge ${list.some((a) => confIds.has(a.id)) ? 'red' : 'acc'}">${list.length}</span>` : ''}</div>`;
    h += list.length ? `<div class="card pad0"><div class="list">${list.map((a) => ProApp.examLi(a, confIds.has(a.id))).join('')}</div></div>` : `<div class="pz-free">${icon('circle-check')}Keine Arbeiten geplant</div>`;
  }
  return { title: 'Klassenarbeiten-Planer', tab: 'more', icon: 'calendar-check', back: true, html: h };
}));
A['pz-rules'] = () => {
  const r = ProApp.st().rules;
  UI.form({
    title: 'Regeln für Klassenarbeiten',
    fields: [
      { k: 'day', label: 'Höchstens pro Tag', type: 'number', min: '1', max: '5', half: true },
      { k: 'week', label: 'Höchstens pro Woche', type: 'number', min: '1', max: '10', half: true },
      { k: 'corrDays', label: 'Korrekturfrist in Tagen', type: 'number', min: '1', max: '60', hint: 'Ab dem Tag der Arbeit – für die Übersicht „Korrekturen“' },
    ],
    values: r,
    onSave: (v) => {
      const ok = (n, a, b) => Number.isFinite(n) && n >= a && n <= b;
      if (!ok(v.day, 1, 5) || !ok(v.week, 1, 10) || !ok(v.corrDays, 1, 60)) { UI.toast('Bitte gültige Zahlen eingeben', { type: 'err' }); return false; }
      Object.assign(r, { day: Math.round(v.day), week: Math.round(v.week), corrDays: Math.round(v.corrDays) });
      save(); App.refresh();
      return true;
    },
  });
};
A['pz-plan'] = async () => {
  const cid = await UI.pickClass('Für welche Klasse?');
  if (!cid) return;
  const c = cls(cid);
  const sugg = ProApp.suggest(cid, addDays(today(), 7));
  const exCat = S.categories.find((k) => k.exam) || S.categories[0] || {};
  const open = (date) => editAssessment(null, { classId: cid, subjectId: (subjectsOf(cid)[0] || {}).id || '', catId: exCat.id, date, title: 'Klassenarbeit' }, (obj) => {
    const cf = ProApp.conflictOf(obj);
    if (cf.length) UI.toast(`Achtung: ${cName(cid)} hat dann ${cf[0].list.length} Arbeiten ${cf[0].kind === 'day' ? 'an diesem Tag' : 'in dieser Woche'}`, { type: 'err', ms: 5000 });
    else UI.toast('Klassenarbeit eingeplant ✓');
  });
  const m = UI.open({
    title: `Freie Termine für ${c.name}`,
    body: `<p class="text2 small" style="margin:0 0 10px">Schultage mit Unterricht in der Klasse – ohne Ferien und ohne Konflikt mit den Regeln.</p>
      ${sugg.length ? `<div class="pz-sugg">${sugg.map((d) => `<button class="chip" data-d="${d}">${icon('calendar-check')}${fmtDW(d)}</button>`).join('')}</div>` : '<p class="muted">In den nächsten Wochen ist kein Termin frei.</p>'}
      <button class="btn btn-block mt" data-d="">${icon('calendar')}Anderes Datum wählen</button>`,
    onMount: (el) => el.querySelectorAll('[data-d]').forEach((b) => b.addEventListener('click', () => { m.close(); open(b.dataset.d || addDays(today(), 7)); })),
  });
};

// ================================================================== Korrekturen
App.def('/pro/korrektur', () => ProApp.only('Korrekturen', 'pen-line', () => {
  const all = ProApp.corrections();
  const open = all.filter((x) => !x.done);
  const done = all.filter((x) => x.done).reverse().slice(0, 12);
  const late = open.filter((x) => x.late).length;
  const durs = all.filter((x) => x.done && x.doneAt).map((x) => daysBetween(x.a.date, x.doneAt.slice(0, 10)));
  let h = UI.stats([{ v: open.length, l: 'offen' }, { v: late, l: 'überfällig', c: late ? 'var(--danger)' : '' }, { v: durs.length ? Math.round(avg(durs)) + ' T.' : '–', l: 'Ø Korrekturdauer' }]);
  const card = (x) => {
    const pct = x.n ? Math.round((100 * x.g) / x.n) : 0;
    return `<div class="card pz-corr ${x.late ? 'late' : ''} ${x.done ? 'done' : ''}">
      <div class="pz-corr-h" data-nav="/assessment/${x.a.id}"><div class="sp"><b>${esc(cName(x.a.classId))} · ${esc(x.a.title)}</b><small>${esc(subName(x.a.subjectId) || (cat(x.a.catId) || {}).name || '')} · geschrieben ${fmtDW(x.a.date)}</small></div>${x.done ? `<span class="badge ok">Fertig</span>` : x.late ? '<span class="badge red">Überfällig</span>' : `<span class="badge acc">bis ${fmtDS(x.due)}</span>`}</div>
      <div class="progress"><i style="width:${pct}%"></i></div>
      <div class="pz-corr-f"><span>${x.g} von ${x.n} bewertet${x.done ? '' : ' · Frist ' + fmtDW(x.due)}</span><span class="sp"></span>
        ${x.done ? `<button class="btn btn-sm btn-ghost" data-act="pz-corr-done" data-id="${x.a.id}">${icon('rotate-ccw')}Wieder öffnen</button>` : `<button class="btn btn-sm btn-ghost" data-act="pz-corr-time" data-id="${x.a.id}" aria-label="Korrekturzeit erfassen">${icon('timer')}</button><button class="btn btn-sm btn-ghost" data-act="pz-corr-due" data-id="${x.a.id}" aria-label="Frist ändern">${icon('calendar-clock')}</button><button class="btn btn-sm" data-act="pz-corr-done" data-id="${x.a.id}">${icon('check')}Fertig</button>`}</div></div>`;
  };
  h += `<div class="section-title">${icon('pen-line')}Offen</div>`;
  h += open.length ? open.map(card).join('') : UI.empty('circle-check', 'Alles korrigiert – stark! Neue Klassenarbeiten erscheinen hier automatisch nach dem Schreiben.');
  if (done.length) h += `<div class="section-title">${icon('circle-check')}Zuletzt fertig</div>${done.map(card).join('')}`;
  h += `<p class="muted small" style="margin:10px 4px">Frist: ${ProApp.st().rules.corrDays} Tage nach der Arbeit (<a class="lk" data-act="pz-rules">ändern</a>). Fertig ist eine Arbeit, wenn alle bewertet sind oder du sie als fertig markierst.</p>`;
  return { title: 'Korrekturen', tab: 'more', icon: 'pen-line', back: true, html: h };
}));
A['pz-corr-done'] = (el) => {
  const p = ProApp.st();
  const c = p.corr[el.dataset.id] = p.corr[el.dataset.id] || {};
  const x = ProApp.corrections().find((y) => y.a.id === el.dataset.id);
  if (x && x.done && !c.done) { UI.toast('Alle sind bewertet – die Arbeit gilt automatisch als fertig'); return; }
  c.done = !c.done;
  c.doneAt = c.done ? new Date().toISOString() : null;
  if (c.done && p.time.run && p.time.run.cat === 'korrektur') ProApp.stop();
  save(); App.refresh();
  if (c.done) UI.toast('Korrektur fertig ✓');
};
A['pz-corr-due'] = async (el) => {
  const p = ProApp.st();
  const x = ProApp.corrections().find((y) => y.a.id === el.dataset.id);
  if (!x) return;
  const v = await UI.prompt('Korrekturfrist', { value: x.due, type: 'date', ok: 'Speichern' });
  if (!v) return;
  (p.corr[x.a.id] = p.corr[x.a.id] || {}).due = v;
  save(); App.refresh();
};
A['pz-corr-time'] = (el) => {
  const a = byId('assessments', el.dataset.id);
  if (!a) return;
  ProApp.start('korrektur', `${cName(a.classId)} ${a.title}`);
  UI.toast('Korrekturzeit läuft – stoppen in „Arbeitszeit“ oder auf der Startseite');
  App.refresh();
};

// ================================================================== Auswertungen
App.def('/pro/auswertung', () => ProApp.only('Auswertungen', 'chart-line', () => {
  const classes = activeClasses();
  if (!classes.length) return { title: 'Auswertungen', tab: 'more', icon: 'chart-line', back: true, html: UI.empty('chart-line', 'Lege zuerst eine Klasse mit Schüler:innen an – dann erscheinen hier Notenverteilung, Verlauf und Anwesenheit.') };
  // Standard: erste Klasse, für die es schon Noten gibt
  const graded = classes.find((k) => S.assessments.some((a) => a.classId === k.id && Object.keys(a.grades || {}).length));
  const c = cls(ProApp.cls) && !cls(ProApp.cls).archived ? cls(ProApp.cls) : graded || classes[0];
  ProApp.cls = c.id;
  const gs = gsOf(c.id);
  const studs = studentsOf(c.id);
  const as = sortBy(S.assessments.filter((a) => a.classId === c.id && a.date), 'date');
  const vals = [];
  as.forEach((a) => studs.forEach((s) => { const v = assessmentGrade(a, s.id); if (v != null) vals.push(v); }));
  const rows = studs.map((s) => ({ s, av: studentAverage(s.id, c.id).avg, at: attStats(s.id) }));
  const cav = avg(rows.map((x) => x.av).filter((v) => v != null));
  const recs = S.attendance.filter((r) => r.classId === c.id).length;
  const absent = sum(rows.map((x) => x.at.absent || 0));
  const quote = recs && studs.length ? Math.max(0, 100 - (100 * absent) / (recs * studs.length)) : null;
  let h = `<div class="chips pz-chips">${classes.map((k) => `<button class="chip ${k.id === c.id ? 'on' : ''}" data-act="pz-cls" data-id="${k.id}">${esc(k.name)}</button>`).join('')}</div>`;
  h += UI.stats([{ v: cav != null ? fmtNum(cav) : '–', l: 'Ø der Klasse' }, { v: vals.length, l: 'Noten' }, { v: quote != null ? fmtNum(quote, 0) + ' %' : '–', l: 'Anwesenheit' }, { v: studs.length, l: 'Schüler:innen' }]).replace('class="stats"', 'class="stats stats-4"');
  // Notenverteilung
  if (vals.length) {
    const dist = {};
    gs.buckets.forEach((b) => { dist[b] = 0; });
    vals.forEach((v) => { const w = gs.whole(v); dist[w] = (dist[w] || 0) + 1; });
    const maxN = Math.max(1, ...Object.values(dist));
    h += `<div class="section-title">${icon('chart-column')}Notenverteilung (alle Leistungen)</div><div class="card">${gs.buckets.map((b) => `<div class="bar-row pz-row"><span>${esc(String(b))}</span><span class="bar"><i class="gl-${gs.level(b)}" style="width:${Math.round((100 * dist[b]) / maxN)}%"></i></span><b>${dist[b]}</b></div>`).join('')}</div>`;
    // Verlauf der Klassenarbeiten und Tests
    const ex = as.filter((a) => (cat(a.catId) || {}).exam).map((a) => ({ a, v: assessmentStats(a).avg })).filter((x) => x.v != null).slice(-8);
    if (ex.length) {
      const span = Math.max(0.0001, gs.max - gs.min);
      const hgt = (v) => Math.max(6, Math.round(100 * (gs.low ? (gs.max - v) / span : (v - gs.min) / span)));
      h += `<div class="section-title">${icon('trending-up')}Verlauf der Arbeiten (Ø)</div><div class="card"><div class="pro-bars pz-bars">${ex.map((x) => `<div title="${esc(x.a.title)}"><span style="height:${hgt(x.v)}%"></span><b>${fmtNum(x.v, 1)}</b><small>${fmtDS(x.a.date)}</small></div>`).join('')}</div><p class="muted small" style="margin:8px 0 0">${gs.low ? 'Höherer Balken = bessere Note.' : 'Höherer Balken = mehr Punkte.'}</p></div>`;
    }
  } else {
    h += UI.empty('chart-column', 'Für diese Klasse gibt es noch keine Noten.');
  }
  // Förderbedarf
  const need = rows.filter((x) => (x.av != null && gs.failing(x.av)) || (x.at.f || 0) >= 3);
  h += `<div class="section-title">${icon('target')}Förderbedarf</div>`;
  h += need.length ? `<div class="card pad0"><div class="list">${need.map((x) => `<div class="li" data-nav="/student/${x.s.id}">${UI.avatar(x.s)}<div class="li-main"><div class="li-t">${esc(sName(x.s))}</div><div class="li-s">${[x.av != null && gs.failing(x.av) ? 'Ø ' + fmtNum(x.av) : '', x.at.f ? plural(x.at.f, 'Fehltag unentschuldigt', 'Fehltage unentschuldigt') : ''].filter(Boolean).join(' · ')}</div></div>${x.av != null ? avgBadge(gs, x.av) : ''}</div>`).join('')}</div></div>`
    : `<div class="pz-free">${icon('circle-check')}Niemand mit Förderbedarf – laut Noten und Fehlzeiten</div>`;
  h += `<div class="btn-row mt"><button class="btn" data-act="pz-cls-csv" data-id="${c.id}">${icon('file-spreadsheet')}Klassenübersicht exportieren</button></div>`;
  return { title: 'Auswertungen', sub: c.name, tab: 'more', icon: 'chart-line', back: true, html: h };
}));
A['pz-cls'] = (el) => { ProApp.cls = el.dataset.id; App.refresh(); };
A['pz-cls-csv'] = (el) => {
  const c = cls(el.dataset.id);
  if (!c) return;
  const gs = gsOf(c.id);
  const rows = [['Name', 'Vorname', 'Durchschnitt', 'Anzahl Noten', 'Fehlt unentschuldigt', 'Fehlt entschuldigt', 'Verspätet']];
  studentsOf(c.id).forEach((s) => {
    const r = studentAverage(s.id, c.id);
    const at = attStats(s.id);
    rows.push([s.lastName || '', s.firstName || '', r.avg != null ? fmtNum(r.avg) : '', r.n || 0, at.f || 0, at.e || 0, at.v || 0]);
  });
  Files.save(`Schulplan-Auswertung-${c.name.replace(/[^\wäöüÄÖÜß-]+/g, '_')}-${today()}.csv`, 'text/csv', pzCsv(rows));
  if (gs) UI.toast('Tabelle gespeichert');
};
A['pro-app-dl'] = () => proOpen('https://superali99-tech.github.io/Schul-Organisation-App/#pro-app');
