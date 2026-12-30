/* Schulplan Max – Startseite: große Fläche für die aktuelle Stunde, darunter Kacheln, die man selbst anordnet */
'use strict';

// Größen: k = kleines Feld, s = halbe Breite, m = ganze Breite, l = Liste, x = lange Liste (am PC doppelt breit)
const MX_SIZES = { k: 'Mini', s: 'Klein', m: 'Breit', l: 'Liste', x: 'Groß' };
// Farbe je Bereich (Symbole)
const MX_GC = { Unterricht: '#1f5fe0', Noten: '#c9410c', 'Noten und Zeugnis': '#c9410c', Klasse: '#8632dd', 'Eltern und Kinder': '#137338', Nachrichten: '#05728f', Kollegium: '#05728f', Werkzeuge: '#c91c68', Organisation: '#5046e0', App: '#52607a' };

// Kurzer Name für Marken und den Stundenplan: „Q1 Mathe LK“ → „Q1“, „Klasse 7a“ → „7a“
function mxShort(name) {
  const t = String(name || '').replace(/^(klasse|kurs)\s+/i, '').trim();
  if (t.length <= 4) return t || '–';
  const w = t.split(/[\s/-]+/)[0];
  return w.length <= 4 ? w : w.slice(0, 3);
}
const mxMark = (c) => `<i class="mk" style="background:${classColor(c)};color:${mxInk(classColor(c))}">${esc(mxShort(c ? c.name : ''))}</i>`;
const mxIc = (i, col) => `<i class="mk ic" style="background:${col};color:${mxInk(col)}">${icon(i)}</i>`;
// Was in einer Stunde ansteht: Klasse, sonst Aufsicht, Freistunde …
const mxLessonName = (l) => { const c = cls(l.classId); if (c) return c.name; const t = l.note || (l.change && l.change.note) || subName(l.subjectId) || 'Stunde'; return /aufsicht/i.test(t) ? 'Aufsicht' : t; };
const mxRow = (left, main, sub, attr = '', right = '') => `<span class="tr"${attr ? ' ' + attr : ''}>${left || ''}<span class="tr-m"><b>${main}</b>${sub ? `<small>${sub}</small>` : ''}</span>${right ? `<span class="tr-r">${right}</span>` : ''}</span>`;
const mxList = (list) => list.filter(Boolean).join(', ');

// Alle Kacheln, die es gibt. draw(o, size) liefert { n: Zahl, t: Titel, sub, rows, empty, c: Farbe }
const MX_TILES = {
  heute: { l: 'Stundenplan', i: 'clock', g: 'Unterricht', sz: ['l', 'x', 's'], nav: '/timetable', root: true, draw: () => {
    let d = today(), t = 'Heute';
    let ls = lessonsOn(d).filter((l) => !l.holiday);
    const over = ls.length && ls.every((l) => { const p = periodTime(l.period); return p && tmin(p.e) <= nowMin(); });
    if (!ls.length || over) for (let i = 1; i < 21; i++) { const x = addDays(d, i); const n = lessonsOn(x).filter((l) => !l.holiday); if (n.length) { d = x; ls = n; t = relDay(x); break; } }
    return { t, n: ls.length, sub: ls.length === 1 ? 'Stunde' : 'Stunden', rows: ls.map((l) => {
      const p = periodTime(l.period) || {}, c = cls(l.classId); const past = d === today() && tmin(p.e) <= nowMin(); const cur = d === today() && nowMin() >= tmin(p.s) && nowMin() < tmin(p.e);
      return mxRow(c ? mxMark(c) : mxIc('eye', '#52607a'), esc(mxLessonName(l)), esc(mxList([c ? subName(l.subjectId) : '', l.cancelled ? 'entfällt' : p.s ? p.s + ' Uhr' : ''])), `data-nav="/lesson/${d}/${l.period}" class="${past ? 'past' : ''} ${l.cancelled ? 'cut' : ''}"`, cur ? '<em class="hi">Jetzt</em>' : '');
    }), empty: 'Kein Unterricht' };
  } },
  naechste: { l: 'Nächste Stunde', i: 'arrow-right', g: 'Unterricht', sz: ['s', 'm'], draw: () => {
    const { cur, next } = nowNext(); const x = cur || next;
    if (!x) return { t: 'Fertig für heute', sub: 'Keine Stunde mehr' };
    const c = cls(x.l.classId);
    return { t: esc(mxLessonName(x.l)), hero: true, sub: esc(mxList([cur ? `bis ${mint(x.e)}` : mint(x.s), lessonRoom(x.l) ? 'Raum ' + lessonRoom(x.l) : ''])), nav: `/lesson/${today()}/${x.l.period}`, c: c ? classColor(c) : '' };
  } },
  aufgaben: { l: 'Aufgaben', i: 'list-todo', g: 'Organisation', sz: ['s', 'l', 'x', 'm'], nav: '/tasks', draw: () => {
    const open = sortBy(S.tasks.filter((t) => !t.done), (t) => t.due || '9999', (t) => -(t.prio || 0)); const due = open.filter((t) => t.due && t.due <= today()).length;
    return { n: open.length, warn: due > 0, sub: due ? `${due} heute fällig` : open.length ? 'offen' : 'alles erledigt', rows: open.map((t) => mxRow(`<button class="check" data-act="task-toggle" data-id="${t.id}" aria-label="Erledigt">${icon('check')}</button>`, esc(t.title), t.due ? `<span class="${t.due < today() ? 'late' : ''}">${relDay(t.due)}</span>` : '')), empty: 'Alles erledigt' };
  } },
  hausaufgaben: { l: 'Hausaufgaben', i: 'book-open', g: 'Unterricht', sz: ['s', 'l', 'x', 'm'], nav: '/homework', draw: () => {
    const h = sortBy(S.homework.filter((x) => !x.done && x.due && x.due >= today()), 'due');
    return { n: h.length, sub: h[0] ? `nächste ${relDay(h[0].due).toLowerCase()}` : 'keine offen', rows: h.map((x) => mxRow(mxMark(cls(x.classId)), esc(x.title), relDay(x.due))), empty: 'Keine offenen Hausaufgaben' };
  } },
  pruefungen: { l: 'Arbeiten und Tests', i: 'file-text', g: 'Noten', sz: ['l', 'x', 's', 'm'], nav: '/overview/exams', draw: () => {
    const e = sortBy(S.assessments.filter((a) => a.date && a.date >= today() && (cat(a.catId) || {}).exam), 'date');
    return { n: e.length, sub: e[0] ? `nächste ${relDay(e[0].date).toLowerCase()}` : 'nichts geplant', rows: e.map((a) => mxRow(mxMark(cls(a.classId)), esc(a.title), relDay(a.date), `data-nav="/assessment/${a.id}"`)), empty: 'Nichts geplant' };
  } },
  termine: { l: 'Termine', i: 'calendar', g: 'Organisation', sz: ['l', 'x', 's', 'm'], nav: '/calendar', root: true, draw: () => {
    const e = sortBy(S.events.filter((x) => x.type !== 'ferien' && (x.end || x.date) >= today()), 'date', 'time');
    const day = (x) => { const d = pd(x.date < today() ? today() : x.date); return `<i class="mk day"><b>${d.getDate()}</b>${MONTHS[d.getMonth()].slice(0, 3)}</i>`; };
    return { n: e.length, sub: e[0] ? `nächster ${relDay(e[0].date < today() ? today() : e[0].date).toLowerCase()}` : 'keine geplant', rows: e.map((x) => mxRow(day(x), esc(x.title), esc(mxList([relDay(x.date < today() ? today() : x.date), x.time ? x.time + ' Uhr' : ''])), `data-act="event-edit" data-id="${x.id}"`)), empty: 'Keine Termine' };
  } },
  geburtstage: { l: 'Geburtstage', i: 'cake', g: 'Klasse', sz: ['s', 'l', 'm'], nav: '/classes', root: true, draw: () => {
    const b = sortBy(S.students.filter((s) => s.birthday && cls(s.classId) && !cls(s.classId).archived).map((s) => ({ s, n: nextBirthday(s.birthday, today()) })), 'n').slice(0, 8);
    if (!b[0]) return { t: 'Geburtstage', sub: 'keine eingetragen', rows: [], empty: 'Keine eingetragen' };
    const one = b[0].n === today();
    return { t: esc(sShort(b[0].s)), lt: 'Geburtstage', sub: one ? 'hat heute Geburtstag' : `Geburtstag ${relDay(b[0].n).toLowerCase()}`, nav: `/student/${b[0].s.id}`, rows: b.map((x) => mxRow(UI.avatar(x.s, 'sm'), esc(sName(x.s)), `${relDay(x.n)}, wird ${age(x.s.birthday, x.n)}`, `data-nav="/student/${x.s.id}"`)) };
  } },
  klasse: { l: 'Klasse', i: 'users', g: 'Klasse', sz: ['s', 'm', 'k'], many: true, ask: 'class', draw: (o) => {
    const c = cls(o.id); if (!c) return { t: 'Klasse', sub: 'nicht mehr da' };
    const n = nextLessonDate(c.id, addDays(today(), -1)), ab = absentOn(c.id, today()), l = n && lessonsOn(n).find((x) => x.classId === c.id && !x.cancelled && (n > today() || tmin((periodTime(x.period) || {}).e || '0:0') > nowMin()));
    const when = l ? `${relDay(n)} ${(periodTime(l.period) || {}).s || ''}` : n && n > today() ? relDay(n) : '';
    return { t: esc(c.name), hero: true, sub: ab.size ? `${ab.size} ${ab.size === 1 ? 'fehlt' : 'fehlen'} heute` : esc(when || plural(studentsOf(c.id).length, 'Kind', 'Kinder')), c: classColor(c), nav: `/class/${c.id}` };
  } },
  post: { l: 'Post', i: 'mail', g: 'Nachrichten', sz: ['s', 'k', 'm'], nav: '/mail', draw: () => { const n = typeof Mail !== 'undefined' ? Mail.unread() : 0; return { n, dot: n > 0, sub: n ? 'ungelesen' : 'nichts Neues' }; } },
  kollegium: { l: 'Kollegium', i: 'users-round', g: 'Nachrichten', sz: ['s', 'k', 'm'], nav: '/team', draw: () => { const n = MxShell.teamNews(); return { n, dot: n > 0, sub: Team.on() ? (n ? 'neu' : 'nichts Neues') : 'noch nicht verbunden' }; } },
  chat: { l: 'Chat', i: 'message-circle', g: 'Nachrichten', sz: ['s', 'k', 'm'], nav: '/chat', draw: () => { const n = Team.on() ? chatUnreadTotal() : 0; return { n, dot: n > 0, sub: n ? 'ungelesen' : 'nichts Neues' }; } },
  ferien: { l: 'Ferien', i: 'umbrella', g: 'Organisation', sz: ['s', 'm'], nav: '/holidays', draw: () => {
    const h = holidayOn(today()); if (h) return { t: esc(h.title), sub: 'jetzt gerade' };
    const n = sortBy(S.events.filter((e) => e.type === 'ferien' && e.date > today()), 'date')[0];
    return n ? { n: daysBetween(today(), n.date), t: esc(n.title), sub: daysBetween(today(), n.date) === 1 ? 'Tag noch' : 'Tage noch' } : { t: 'Ferien', sub: 'nicht eingetragen' };
  } },
  notiz: { l: 'Merkzettel', i: 'sticky-note', g: 'Organisation', sz: ['m', 's', 'l'], many: true, note: true, act: 'mx-note', draw: (o) => ({ t: 'Merkzettel', text: esc(o.text || '').replace(/\n/g, '<br>') || '<em>Antippen und losschreiben</em>' }) },
  zufall: { l: 'Wer ist dran?', i: 'shuffle', g: 'Werkzeuge', sz: ['k', 's'], nav: '/tool/random' },
  timer: { l: 'Timer', i: 'timer', g: 'Werkzeuge', sz: ['k', 's'], nav: '/tool/timer' },
  gruppen: { l: 'Gruppen', i: 'users-round', g: 'Werkzeuge', sz: ['k', 's'], nav: '/tool/groups' },
  ampel: { l: 'Lautstärke', i: 'volume-2', g: 'Werkzeuge', sz: ['k', 's'], nav: '/tool/noise' },
  design: { l: 'Design&shy;studio', i: 'palette', g: 'Werkzeuge', sz: ['k', 's'], nav: '/studio' },
  assistent: { l: 'Assistent', i: 'sparkles', g: 'Werkzeuge', sz: ['k', 's'], nav: '/assistant' },
  kinder: { l: 'An Kinder', i: 'send', g: 'Nachrichten', sz: ['k', 's'], act: 'kids-msg-go' },
  neueaufgabe: { l: 'Neue Aufgabe', i: 'plus', g: 'Organisation', sz: ['k', 's'], act: 'task-add' },
  neuenotiz: { l: 'Neue Notiz', i: 'pencil', g: 'Organisation', sz: ['k', 's'], act: 'note-new' },
  arbeitszeit: { l: 'Arbeitszeit', i: 'hourglass', g: 'Organisation', sz: ['s', 'm'], nav: '/pro/zeit', draw: () => { const ws = weekStart(today()); return { n: pzHM(ProApp.minutesIn(ws, addDays(ws, 6))), sub: ProApp.st().time.run ? 'läuft gerade' : 'Stunden diese Woche' }; } },
  korrektur: { l: 'Korrekturen', i: 'pen-line', g: 'Noten', sz: ['s', 'l', 'm'], nav: '/pro/korrektur', draw: () => {
    const c = ProApp.corrections().filter((x) => !x.done), late = c.some((x) => x.late);
    return { n: c.length, warn: late, sub: late ? 'überfällig dabei' : c.length ? 'offen' : 'alles korrigiert', rows: c.map((x) => mxRow(mxMark(cls(x.a.classId)), esc(x.a.title), `${x.g} von ${x.n} korrigiert`, `data-nav="/assessment/${x.a.id}"`)), empty: 'Alles korrigiert' };
  } },
};

const MxHome = {
  edit: false, drag: null,
  st() {
    const h = Max.part('home', () => ({ v: 2, tiles: null }));
    if (!Array.isArray(h.tiles) || h.v !== 2) { h.v = 2; h.tiles = MxHome.first(); }
    return h;
  },
  // Erste Anordnung: passt sich an, was schon da ist
  first() {
    const t = (id, s, o) => ({ id: uid(), t: id, s, o: o || {} });
    const cl = activeClasses().slice(0, 6);
    return [t('aufgaben', 's'), t('post', 's'), ...cl.map((c) => t('klasse', 's', { id: c.id })), t('bereit', 'l'), t('pruefungen', 'l'),
      t('zufall', 'k'), t('timer', 'k'), t('tafel', 'k'), t('gruppen', 'k'), t('termine', 'l'), t('geburtstage', 's'), t('ferien', 's'), t('hausaufgaben', 's'), t('korrektur', 's')].filter((x) => MX_TILES[x.t]);
  },
  tile(x) {
    const T = MX_TILES[x.t];
    if (!T) return '';
    const sz = T.sz.includes(x.s) ? x.s : T.sz[0];
    let d = {};
    if (T.draw) { try { d = T.draw(x.o || {}, sz) || {}; } catch (e) { console.error(e); d = { sub: 'Konnte nicht geladen werden' }; } }
    const col = x.c || d.c || T.c || '';
    const list = sz === 'l' || sz === 'x';
    const nav = !list && d.nav ? d.nav : T.nav || d.nav, act = T.act;
    const attr = MxHome.edit ? `data-act="mx-tile-menu" data-id="${x.id}"` : act ? `data-act="${act}" data-id="${x.id}"` : nav ? `data-nav="${nav}"${T.root && nav === T.nav ? ' data-root' : ''}` : '';
    const style = col ? ` style="${Max.floodCss(col)}"` : '';
    const title = (list && d.lt) || d.t || T.l;
    const ic = `<i class="t-ic">${icon(T.i)}</i>`;
    let body = '';
    if (T.note) body = `<span class="t-note">${d.text}</span>`;
    else if (sz === 'k') body = `${d.hero ? '' : ic}<span class="t-l">${d.hero ? title : T.l}</span>${d.dot ? '<i class="t-dot"></i>' : ''}`;
    else if (list) body = `<span class="t-h">${ic}<b>${title}</b>${d.n != null ? `<em class="${d.warn ? 'hot' : ''}">${d.n}</em>` : ''}</span><span class="tr-list">${(d.rows || []).slice(0, sz === 'x' ? 10 : 4).join('') || `<span class="t-none">${d.empty || 'Nichts da'}</span>`}</span>`;
    else if (d.hero) body = `<b class="t-hero ${String(title).length > 6 ? 'long' : ''}">${title}</b><span class="t-s">${d.sub || ''}</span>`;
    else body = `<span class="t-top">${ic}${d.n != null ? `<b class="t-n${d.warn ? ' hot' : ''}">${d.n}</b>` : ''}</span><span class="t-l">${title}</span>${d.sub ? `<span class="t-s">${d.sub}</span>` : ''}`;
    return `<div class="tile2 z-${sz} ${col ? 'col' : ''} ${T.note ? 'zettel' : ''}" data-tid="${x.id}" ${attr} ${attr ? 'role="button" tabindex="0"' : ''}${style}>${body}${MxHome.edit ? `<span class="t-grip">${icon('grip')}</span>` : ''}</div>`;
  },
  // Kacheln lückenlos packen: Höhe messen und auf ein Raster von 28 Pixeln aufrunden
  pack(grid) {
    if (!grid || !grid.clientWidth) return;
    const w = grid.clientWidth, n = w < 600 ? 4 : w < 1080 ? 8 : 12, v = grid.closest('.view'), y = v ? v.scrollTop : 0;
    grid.style.setProperty('--cols', n);
    const els = [...grid.children];
    grid.classList.add('measure');
    const h = els.map((e) => e.offsetHeight);
    grid.classList.remove('measure');
    const gap = parseFloat(getComputedStyle(grid).rowGap) || 10;
    els.forEach((e, i) => { e.style.gridRowEnd = 'span ' + Math.max(4, Math.ceil((h[i] + gap - 1) / 28)); });
    if (v && v.scrollTop !== y) v.scrollTop = y; // beim Messen ist die Seite kurz niedriger
  },
  // Große Fläche oben: was jetzt dran ist
  hero(acts) {
    const d = today(), dd = pd(d), hol = holidayOn(d);
    const { cur, next, list } = nowNext();
    const wt = weekType(d);
    const x = cur || next;
    const nextDay = () => { for (let i = 1; i < 60; i++) { const y = addDays(d, i); const n = lessonsOn(y).filter((l) => !l.holiday && !l.cancelled); if (n.length) return { y, l: n[0] }; } return null; };
    let col = '', tag = '', title = '', sub = '', side = '', act = '', bar = '';
    if (!hol && x) {
      const l = x.l, c = cls(l.classId), left = cur ? x.e - nowMin() : x.s - nowMin();
      col = c ? classColor(c) : '#52607a';
      tag = cur ? `Jetzt, ${l.period + 1}. Stunde` : `${l.period + 1}. Stunde um ${mint(x.s)}`;
      title = mxLessonName(l);
      sub = mxList([c ? subName(l.subjectId) : '', lessonRoom(l) ? 'Raum ' + lessonRoom(l) : '']);
      if (cur || left < 100) side = `<div class="hr-left"><b>${left}</b><span>${left === 1 ? 'Minute' : 'Minuten'}<br>${cur ? 'übrig' : 'bis dahin'}</span></div>`;
      if (cur) bar = `<div class="hr-bar" aria-hidden="true"><i style="width:${Math.max(2, Math.round(100 * (nowMin() - x.s) / (x.e - x.s)))}%"></i></div>`;
      const cock = c && App.match('/mx/cockpit/' + d + '/' + l.period);
      act = `${cock ? `<button class="hr-go" data-nav="/mx/cockpit/${d}/${l.period}">${icon('play')}${cur ? 'Stunde führen' : 'Vorbereiten'}</button>` : ''}<button class="${cock ? 'hr-alt' : 'hr-go'}" data-nav="/lesson/${d}/${l.period}">${icon('notebook-pen')}${cur ? 'Eintragen' : cock ? 'Klassenbuch' : 'Vorbereiten'}</button>`;
    } else {
      const n = S.timetable.length ? nextDay() : null, c = n && cls(n.l.classId);
      col = hol ? Max.board().a : c ? classColor(c) : '#14181d';
      tag = `${greeting()}${teacherName() ? ', ' + teacherName() : ''}`;
      title = hol ? hol.title : list.length ? 'Schluss für heute' : S.timetable.length ? 'Heute frei' : 'Willkommen';
      sub = hol ? `bis ${fmtDL(hol.end || hol.date)}` : n ? `${relDay(n.y)} geht es um ${(periodTime(n.l.period) || {}).s || ''} Uhr weiter: ${mxLessonName(n.l)}` : '';
      if (!hol && n) act = `<button class="hr-go" data-nav="/lesson/${n.y}/${n.l.period}">${icon('notebook-pen')}Vorbereiten</button><button class="hr-alt" data-nav="/timetable" data-root>${icon('calendar-days')}Stundenplan</button>`;
    }
    // Der Tag auf einen Blick
    const day = lessonsOn(d).filter((l) => !l.holiday).map((l) => {
      const p = periodTime(l.period) || {}, c = cls(l.classId), st = nowMin() >= tmin(p.e) ? 'past' : nowMin() >= tmin(p.s) ? 'cur' : '';
      return `<button class="${st} ${l.cancelled ? 'cut' : ''}" data-nav="/lesson/${d}/${l.period}"><i>${l.period + 1}</i><b>${esc(mxLessonName(l))}</b><span>${esc(c ? subName(l.subjectId) : '')}</span><small>${esc(l.cancelled ? 'entfällt' : p.s || '')}</small></button>`;
    }).join('');
    const len = title.length;
    return `<div class="hero" style="${Max.floodCss(col)}">
      <div class="hr-top"><div class="hr-date"><b>${WD[dow(d)]}, ${dd.getDate()}. ${MONTHS[dd.getMonth()]}</b><span>Woche ${isoWeek(d)}${wt ? `, ${wt}-Woche` : ''}</span></div><div class="hr-btn">${acts}</div></div>
      <div class="hr-in"><div class="hr-main"><div class="hr-txt"><span class="hr-tag">${esc(tag)}</span><h2 class="hr-t ${len <= 4 ? 'xl' : len <= 12 ? 'l' : 'm'}">${esc(title)}</h2>${sub ? `<p class="hr-s">${esc(sub)}</p>` : ''}</div>${side}</div>
      ${bar}${act ? `<div class="hr-act">${act}</div>` : ''}</div>
      ${day ? `<div class="hr-day" aria-label="Stunden heute">${day}</div>` : ''}</div>`;
  },
  // Wichtige Hinweise über den Kacheln (nur wenn es etwas gibt)
  notes() {
    const out = [], st = S.settings, d = today();
    const b = (ic, t, s, attr, cls2 = '') => out.push(`<button class="hint ${cls2}" ${attr}>${icon(ic)}<span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span></button>`);
    if (typeof Update !== 'undefined' && Update.info) b('download', `Version ${esc(Update.info.versionName || '')} ist da`, 'Antippen und aktualisieren', 'data-act="upd-open"');
    unreadOfficial().slice(0, 1).forEach((p) => b('megaphone', 'Mitteilung der Schulleitung', esc(p.title || (p.text || '').slice(0, 80)), `data-act="post-open" data-id="${p.id}"`, 'hot'));
    const subN = Team.on() ? SubNotice.pending() : [];
    if (subN.length) b('replace', subN.length === 1 ? 'Neue Vertretung für dich' : `${subN.length} neue Vertretungen für dich`, 'Antippen zum Ansehen', 'data-act="sub-notice"', 'hot');
    const kx = S.kidsHub ? (S.kidsHub.inbox || []).filter((x) => !x.seen) : [];
    if (kx.length) b('mail', kx.length === 1 ? `Neues von ${esc(sName(stu(kx[0].sid)))}` : `${kx.length} neue Nachrichten von Kindern und Eltern`, '', kx.length === 1 ? `data-act="kx-open" data-id="${kx[0].id}"` : 'data-nav="/mail"', 'hot');
    if (Team.on()) openJobsForMe().slice(0, 1).forEach((j) => b('clipboard-check', `Auftrag: ${esc(j.title || '')}`, j.due ? 'bis ' + relDay(j.due) : '', `data-act="job-open" data-id="${j.id}"`));
    const lb = st.lastBackup;
    if ((S.students.length || S.assessments.length) && (lb ? daysBetween(lb.slice(0, 10), d) > 30 : daysBetween(String(S.created || '2000-01-01').slice(0, 10), d) > 2)) b('database', 'Zeit für eine Sicherung', lb ? `Die letzte ist ${daysBetween(lb.slice(0, 10), d)} Tage alt` : 'Du hast noch keine', 'data-nav="/settings/backup"');
    return out.length ? `<div class="hints">${out.join('')}</div>` : '';
  },
  welcome() {
    if (S.classes.length || S.timetable.length) return '';
    const web = MxImport.found();
    return `<div class="card start"><div class="card-h"><h3>Los geht’s</h3></div><ol class="steps">
      <li>${web ? `<b>Deine Daten aus ${esc(web.name)} holen</b><button class="btn btn-primary btn-sm" data-act="mx-import-web">${icon('download')}Jetzt übernehmen</button>` : `<b>Schon Schulplan benutzt?</b><button class="btn btn-primary btn-sm" data-act="backup-import">${icon('upload')}Sicherung laden</button>`}</li>
      <li><b>Klassen und Fächer anlegen</b><button class="btn btn-sm" data-act="class-add">${icon('plus')}Klasse</button></li>
      <li><b>Stundenplan eintragen</b><button class="btn btn-sm" data-nav="/timetable" data-root>${icon('calendar-days')}Öffnen</button></li>
    </ol></div>`;
  },
  save(tiles) { MxHome.st().tiles = tiles; save(); },
  find(id) { return MxHome.st().tiles.find((x) => x.id === id); },
};

// Daten aus der normalen Schulplan- oder Pro-Web-App im selben Browser übernehmen, am PC aus dem installierten Schulplan
const MxImport = {
  pc: undefined,
  found() {
    if (!edMax()) return null; // mit dem Max-Abo sind es schon dieselben Daten
    if (window.SCHULPLAN_DESKTOP === true) {
      if (MxImport.pc === undefined) { MxImport.pc = null; try { const d = JSON.parse(Native.call('mxOld') || 'null'); if (d && Array.isArray(d.classes) && d.classes.length) MxImport.pc = { name: 'Schulplan', d }; } catch (e) { /* egal */ } }
      return MxImport.pc;
    }
    if (Native.has) return null;
    for (const [k, name] of [['schulorga-data-pro', 'Schulplan Pro'], ['schulorga-data', 'Schulplan']]) {
      try { const d = JSON.parse(localStorage.getItem(k) || 'null'); if (d && Array.isArray(d.classes) && d.classes.length) return { k, name, d }; } catch (e) { /* egal */ }
    }
    return null;
  },
};
A['mx-import-web'] = async () => {
  const x = MxImport.found(); if (!x) return;
  if (!(await UI.confirm(`Alles aus ${esc(x.name)} nach Schulplan Max kopieren? In ${esc(x.name)} bleibt alles, wie es ist.`, { title: 'Daten übernehmen', ok: 'Übernehmen' }))) return;
  const keep = S.max; Store.replace(deepCopy(x.d)); if (keep) S.max = keep; if (S.max) delete S.max.home; save(); applyTheme(); App.navigate('/today', { root: true }); UI.toast('Alles übernommen ✓');
};

if (Max.on()) {
  Max.page('/today', () => {
    if (MxHome.drag) return null;
    const h = MxHome.st();
    const { cur, next } = nowNext(), x = cur || next, c = x && !holidayOn(today()) && cls(x.l.classId);
    const btn = (i, l, attr, badge) => `<button class="tb-btn" ${attr} aria-label="${l}" title="${l}">${icon(i)}${badge ? `<span class="tb-badge">${badge > 99 ? '99+' : badge}</span>` : ''}</button>`;
    const acts = MxHome.edit ? btn('check', 'Fertig', 'data-act="mx-home-edit"')
      : `${typeof Leader !== 'undefined' && Leader.active() ? btn('crown', 'Schulleitungs-Cockpit', 'data-nav="/leader"') : ''}${typeof Mail !== 'undefined' ? btn('mail', 'Post', 'data-nav="/mail"', Mail.unread()) : ''}${btn('settings', 'Einstellungen', 'data-nav="/settings"')}`;
    const tiles = S.classes.length || S.timetable.length || h.tiles.length;
    return {
      title: 'Schulplan Max', home: true, tab: 'today', cls: 'mx-home' + (MxHome.edit ? ' editing' : ''), hue: c ? classColor(c) : '',
      html: `${MxHome.hero(acts)}<div class="paper">${MxHome.notes()}${MxHome.welcome()}
        ${MxHome.edit ? '<p class="edit-tip">Halte eine Kachel fest und zieh sie an ihren Platz. Antippen ändert Größe und Farbe.</p>' : ''}
        ${tiles ? `<div class="tgrid" id="mx-grid">${h.tiles.map(MxHome.tile).join('')}${MxHome.edit ? `<button class="tile2 z-m add" data-act="mx-tile-add">${icon('plus')}<span class="t-l">Kachel hinzufügen</span></button>` : ''}</div>
        <div class="home-foot"><button class="btn ${MxHome.edit ? 'btn-primary' : ''}" data-act="mx-home-edit">${icon(MxHome.edit ? 'check' : 'layout-grid')}${MxHome.edit ? 'Fertig' : 'Kacheln ändern'}</button>${MxHome.edit ? `<button class="btn btn-ghost" data-act="mx-home-reset">${icon('rotate-ccw')}Zurücksetzen</button>` : ''}</div>` : ''}</div>`,
      mount: (el) => {
        const g = el.querySelector('#mx-grid');
        MxHome.pack(g);
        if (MxHome.edit) MxHome.bind(g); else MxHome.long(g);
        const now_ = el.querySelector('.hr-day .cur'); if (now_) now_.parentElement.scrollLeft = Math.max(0, now_.offsetLeft - 60);
      },
      unmount: () => { MxHome.drag = null; },
    };
  });
  const repack = debounce(() => { const g = document.getElementById('mx-grid'); if (g && !MxHome.drag) MxHome.pack(g); }, 60);
  window.addEventListener('resize', repack);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(repack);
  // Wer die Startseite verlässt, ist mit dem Ändern fertig. Die Zurück-Taste beendet nur das Ändern, nicht die App
  Max.onDraw.push(() => { if (MxHome.edit && App.path !== '/today') MxHome.edit = false; });
  const back = App.handleBack;
  App.handleBack = function () { if (MxHome.edit && App.path === '/today' && !UI.stack.length && !Lock.active) { MxHome.edit = false; App.refresh(); return true; } return back.apply(App, arguments); };
  App.def('/mx/start', () => { MxHome.edit = true; App.stack = ['/today']; setTimeout(() => App.render(), 0); return null; });
}

// Lange drücken startet das Ändern
MxHome.long = (grid) => {
  if (!grid) return;
  let t = 0, x = 0, y = 0;
  grid.addEventListener('pointerdown', (e) => { x = e.clientX; y = e.clientY; clearTimeout(t); t = setTimeout(() => { MxHome.edit = true; MxHome.skip = Date.now(); Native.call('vibrate', 20); App.refresh(); }, 550); });
  grid.addEventListener('pointermove', (e) => { if (Math.abs(e.clientX - x) + Math.abs(e.clientY - y) > 12) clearTimeout(t); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((n) => grid.addEventListener(n, () => clearTimeout(t)));
  grid.addEventListener('contextmenu', (e) => e.preventDefault());
};
// Kacheln ziehen: kurz halten (Touch) oder direkt ziehen (Maus)
MxHome.bind = (grid) => {
  if (!grid) return;
  const flip = (fn) => {
    const els = [...grid.querySelectorAll('.tile2')], a = els.map((e) => e.getBoundingClientRect());
    fn();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    els.forEach((e, i) => {
      if (MxHome.drag && e === MxHome.drag.el) return;
      const b = e.getBoundingClientRect(), dx = a[i].left - b.left, dy = a[i].top - b.top;
      if (!dx && !dy) return;
      e.style.transition = 'none'; e.style.transform = `translate(${dx}px,${dy}px)`;
      requestAnimationFrame(() => { e.style.transition = 'transform .18s'; e.style.transform = ''; });
    });
  };
  const tiles = () => [...grid.querySelectorAll('.tile2[data-tid]')];
  // Wohin gehört die gezogene Kachel? Rechnet für jede Stelle der Reihenfolge aus, wo das Raster (dense, Zeilen zu 28 Pixeln)
  // sie hinlegen würde, und nimmt die Stelle, die dem Finger am nächsten ist. So springt nichts hin und her.
  const slot = (g, e) => {
    const R = grid.getBoundingClientRect(), n = +grid.style.getPropertyValue('--cols') || 4, gap = parseFloat(getComputedStyle(grid).columnGap) || 10, cw = (R.width + gap) / n, occ = [];
    const span = (x) => [Math.min(n, Math.round((x.offsetWidth + gap) / cw)), parseInt(x.style.gridRowEnd.replace(/\D+/g, ''), 10) || 4];
    const fit = ([w, h]) => { for (let r = 0; ; r++) for (let c = 0; c + w <= n; c++) { const m = ((1 << w) - 1) << c; let ok = true; for (let i = r; ok && i < r + h; i++) ok = !(occ[i] & m); if (ok) return { c, r, m, h }; } };
    const x = e.clientX - g.ox - R.left, y = e.clientY - g.oy - R.top, me = span(g.el), all = tiles(), cur = all.indexOf(g.el), o = all.filter((q) => q !== g.el), d = [];
    for (let k = 0; k <= o.length; k++) {
      const f = fit(me); d.push(Math.hypot(f.c * cw - x, f.r * 28 - y));
      if (k < o.length) { const q = fit(span(o[k])); for (let i = q.r; i < q.r + q.h; i++) occ[i] = (occ[i] || 0) | q.m; }
    }
    let b = cur; d.forEach((v, k) => { if (v < d[b] - 1 || (v < d[b] + 1 && Math.abs(k - cur) < Math.abs(b - cur))) b = k; });
    return b !== cur && d[b] + 14 < d[cur] ? b : -1;
  };
  let hold = 0, start = null;
  const pick = (el, e) => {
    const r = el.getBoundingClientRect();
    MxHome.drag = { el, x: e.clientX, y: e.clientY, ox: e.clientX - r.left, oy: e.clientY - r.top, id: el.dataset.tid, moved: false };
    el.classList.add('drag'); Native.call('vibrate', 15);
  };
  const place = (e) => {
    const g = MxHome.drag; if (!g) return;
    g.el.style.transition = 'none'; g.el.style.transform = '';
    const r = g.el.getBoundingClientRect();
    g.el.style.transform = `translate(${e.clientX - g.ox - r.left}px,${e.clientY - g.oy - r.top}px) scale(1.03)`;
  };
  grid.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.tile2[data-tid]'); if (!el || e.button > 0) return;
    start = { el, x: e.clientX, y: e.clientY, e, mouse: e.pointerType === 'mouse' };
    clearTimeout(hold);
    if (!start.mouse) hold = setTimeout(() => { if (start) { try { el.setPointerCapture(e.pointerId); } catch (x) { /* egal */ } pick(el, e); } }, 170);
  });
  const move = (e) => {
    if (!MxHome.drag) {
      if (!start) return;
      const far = Math.abs(e.clientX - start.x) + Math.abs(e.clientY - start.y);
      if (start.mouse && far > 6) pick(start.el, start.e); else { if (far > 12) { clearTimeout(hold); start = null; } return; }
    }
    const g = MxHome.drag; e.preventDefault();
    // Ein ruhender Finger wackelt: Erst ab ein paar Pixeln wird gezogen, sonst bleibt es ein Antippen
    if (!g.moved && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 7) return;
    g.moved = true; place(e);
    const k = slot(g, e);
    if (k >= 0) { const o = tiles().filter((x) => x !== g.el); flip(() => grid.insertBefore(g.el, o[k] || (o.length ? o[o.length - 1].nextSibling : null))); place(e); }
    // Am Rand mitscrollen
    const v = $('#view'), b = v.getBoundingClientRect();
    if (e.clientY > b.bottom - 60) v.scrollTop += 10; else if (e.clientY < b.top + 60) v.scrollTop -= 10;
  };
  const end = () => {
    clearTimeout(hold); start = null;
    const g = MxHome.drag; if (!g) return;
    MxHome.drag = null; g.el.classList.remove('drag'); g.el.style.transform = ''; g.el.style.transition = '';
    if (!g.moved) return;
    MxHome.skip = Date.now();
    const ids = [...grid.querySelectorAll('.tile2[data-tid]')].map((x) => x.dataset.tid);
    const by = new Map(MxHome.st().tiles.map((x) => [x.id, x]));
    MxHome.save(ids.map((i) => by.get(i)).filter(Boolean));
  };
  window.addEventListener('pointermove', move, { passive: false });
  window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
  grid.addEventListener('touchmove', (e) => { if (MxHome.drag) e.preventDefault(); }, { passive: false });
  grid.addEventListener('contextmenu', (e) => e.preventDefault());
  App.views.main.unmount = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end); MxHome.drag = null; };
};
// Klick direkt nach dem Ziehen nicht als Antippen werten
document.addEventListener('click', (e) => { if (MxHome.skip && Date.now() - MxHome.skip < 350 && e.target.closest('.tgrid')) { e.stopPropagation(); e.preventDefault(); } }, true);

A['mx-home-edit'] = () => { MxHome.edit = !MxHome.edit; App.refresh(); };
A['mx-home-reset'] = async () => {
  if (!(await UI.confirm('Alle Kacheln wieder so anordnen wie am Anfang?', { ok: 'Zurücksetzen' }))) return;
  const old = MxHome.st().tiles; MxHome.save(MxHome.first()); App.refresh();
  UI.toast('Zurückgesetzt', { undo: () => { MxHome.save(old); App.refresh(); } });
};
A['mx-tile-menu'] = (el) => {
  const x = MxHome.find(el.dataset.id); if (!x) return;
  const T = MX_TILES[x.t];
  const cur = x.c || '';
  const m = UI.open({
    title: T.l.replace(/&shy;/g, ''), cls: 'modal-dialog tile-dlg',
    body: `<div class="field"><span>Größe</span><div class="seg">${Object.keys(MX_SIZES).filter((s) => T.sz.includes(s)).map((s) => `<button type="button" class="${s === x.s ? 'on' : ''}" data-sz="${s}">${MX_SIZES[s]}</button>`).join('')}</div></div>
      <div class="field"><span>Farbe</span><div class="covers">${['', ...MX_COVERS].map((c) => `<button type="button" class="${c === cur ? 'on' : ''}" data-col="${c}" style="background:${c || 'var(--sheet)'};color:${c ? mxInk(c) : 'var(--text)'}" aria-label="${c ? 'Farbe ' + c : 'Ohne Farbe'}">${c === cur ? icon('check') : c ? '' : 'A'}</button>`).join('')}</div></div>`,
    foot: `<button class="btn btn-danger" data-x="del">${icon('trash-2')}Entfernen</button><span class="sp"></span><button class="btn btn-primary" data-x="ok">Fertig</button>`,
    onMount: (sh, mm) => {
      const redraw = () => App.refresh();
      sh.querySelectorAll('[data-sz]').forEach((b) => b.addEventListener('click', () => { x.s = b.dataset.sz; save(); sh.querySelectorAll('[data-sz]').forEach((o) => o.classList.toggle('on', o === b)); redraw(); }));
      sh.querySelectorAll('[data-col]').forEach((b) => b.addEventListener('click', () => { x.c = b.dataset.col || undefined; save(); sh.querySelectorAll('[data-col]').forEach((o) => { o.classList.toggle('on', o === b); o.innerHTML = o === b ? icon('check') : o.dataset.col ? '' : 'A'; }); redraw(); }));
      sh.querySelector('[data-x="ok"]').addEventListener('click', () => mm.close());
      sh.querySelector('[data-x="del"]').addEventListener('click', () => { const old = [...MxHome.st().tiles]; MxHome.save(old.filter((y) => y !== x)); mm.close(); redraw(); UI.toast('Kachel entfernt', { undo: () => { MxHome.save(old); App.refresh(); } }); });
    },
  });
  return m;
};
A['mx-tile-add'] = async () => {
  const have = new Set(MxHome.st().tiles.map((x) => x.t));
  const groups = [...new Set(Object.values(MX_TILES).map((t) => t.g))];
  const m = UI.open({
    title: 'Kachel aussuchen', cls: 'tile-lib',
    body: groups.map((g) => { const l = Object.entries(MX_TILES).filter(([k, t]) => t.g === g && (t.many || !have.has(k)) && !(t.show && !t.show())); return l.length ? `<div class="section-title">${g}</div><div class="lib">${l.map(([k, t]) => `<button data-k="${k}">${mxIc(t.i, MX_GC[t.g] || '#52607a')}<span>${t.l}</span></button>`).join('')}</div>` : ''; }).join(''),
    onMount: (sh, mm) => sh.querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', async () => {
      const k = b.dataset.k, T = MX_TILES[k], o = {};
      mm.close();
      if (T.ask === 'class') { const c = await UI.pickClass('Welche Klasse?'); if (!c) return; o.id = c; }
      MxHome.save([...MxHome.st().tiles, { id: uid(), t: k, s: T.sz[0], o }]);
      App.refresh();
      const v = $('#view'); v.scrollTo({ top: v.scrollHeight, behavior: 'smooth' });
    })),
  });
  return m;
};
A['mx-note'] = async (el) => {
  const x = MxHome.find(el.dataset.id); if (!x) return;
  const v = await UI.prompt('Merkzettel', { value: (x.o || {}).text || '', multiline: true, ph: 'Was willst du nicht vergessen?', ok: 'Speichern' });
  if (v === null) return;
  x.o = { ...(x.o || {}), text: v.trim() }; save(); App.refresh();
};
// Kacheln mit der Tastatur öffnen
document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.tile2, .kc')) { e.preventDefault(); e.target.click(); } });
