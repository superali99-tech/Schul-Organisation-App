/* Schulplan Max – Klassen in ihrer Farbe, Seite „Mehr“ mit allen Funktionen, Stundenplan */
'use strict';

// Alle Funktionen an einer Stelle: die Seite „Mehr“ und das Befehlsfeld greifen darauf zu.
// Einträge, deren Seite es (noch) nicht gibt, werden ausgeblendet.
const MxToc = {
  pt(id) { return (typeof PRO_TOOLS !== 'undefined' && PRO_TOOLS.find((t) => t.id === id)) || null; },
  groups() {
    const td = today();
    const T = (id) => { const t = TOOLS.find((x) => x.id === id); return { l: t.l, i: t.i, nav: '/tool/' + id, s: t.d, k: 'werkzeug' }; };
    const P = (id, k) => { const t = MxToc.pt(id); return t ? { l: t.l, i: t.ic, nav: '/pro/' + id, d: t.s, k: k || '' } : null; };
    const c = (n, hot) => ({ n: n || '', hot: !!(n && hot) });
    const open = S.tasks.filter((t) => !t.done);
    const g = [
      { t: 'Unterricht', l: [
        { l: 'Stunden-Cockpit', i: 'gauge', nav: '/mx/cockpit', k: 'sitzplan anwesenheit timer vollbild stunde führen' },
        { l: 'Stundenplan', i: 'calendar-days', nav: '/timetable', root: true, k: 'woche plan' },
        { l: 'Klassenbuch und Planung', i: 'notebook-pen', nav: '/planning', k: 'reihen thema stoff' },
        { l: 'Jahresplaner', i: 'calendar-range', nav: '/mx/jahr', k: 'stoffverteilung ferien themen verteilen' },
        { l: 'Hausaufgaben', i: 'book-open', nav: '/homework', k: 'ha', ...c(S.homework.filter((h) => !h.done).length) },
        { l: 'Digitale Tafel', i: 'pen-tool', nav: '/mx/tafel', k: 'whiteboard schreiben zeichnen kreide' },
        { l: 'Beamer-Ansicht', i: 'projector', act: 'mx-beamer', show: typeof MxBeamer !== 'undefined', k: 'klasse zeigen vollbild präsentation' },
        { l: 'Dateien zu den Stunden', i: 'paperclip', nav: '/mx/ablage', k: 'ablage fotos arbeitsblatt anhang' },
        { l: 'Lernkarten und Quiz', i: 'layers', nav: '/mx/karten', k: 'vokabeln abzeichen kinder üben' },
        { l: 'Vertretungen', i: 'replace', nav: '/changes', k: 'ausfall raumänderung' },
        P('entwurf'), P('aufgaben'),
      ] },
      { t: 'Noten und Zeugnis', l: [
        { l: 'Arbeiten und Tests', i: 'file-text', nav: '/overview/exams', k: 'prüfung klassenarbeit klausur' },
        { l: 'Zeugnis-Assistent', i: 'scroll-text', nav: '/mx/zeugnis', k: 'zeugnisnoten endnoten bemerkungen' },
        { l: 'Was wäre, wenn …', i: 'scale-3d', nav: '/mx/was', k: 'notenvorschau note berechnen simulieren' },
        { l: 'Notenverlauf und Warnungen', i: 'trending-down', nav: '/mx/verlauf', k: 'schlechter verschlechtert trend', ...(typeof MxTrend !== 'undefined' ? c(MxTrend.warnings().length, true) : {}) },
        { l: 'Ankreuztests scannen', i: 'scan-line', nav: '/mx/test', k: 'multiple choice kamera auswerten' },
        { l: 'Klassenarbeiten-Planer', i: 'calendar-check', nav: '/pro/arbeiten', k: 'termine konflikte' },
        { l: 'Korrekturen', i: 'pen-line', nav: '/pro/korrektur', k: 'korrigieren stapel', ...c(ProApp.corrections().filter((x) => !x.done).length) },
        { l: 'Auswertungen', i: 'chart-line', nav: '/pro/auswertung', k: 'notenspiegel verteilung' },
        { l: 'Statistik', i: 'chart-column', nav: '/overview/stats', k: 'zahlen' },
        P('raster'), T('key'), T('average'),
      ] },
      { t: 'Klasse', l: [
        { l: 'Klassen und Kurse', i: 'users', nav: '/classes', root: true, n: activeClasses().length || '', k: 'schüler kinder' },
        { l: 'Sitzplan und Gruppen mit Regeln', i: 'armchair', nav: '/mx/sitz', k: 'nicht nebeneinander sitzordnung gruppen bilden' },
        { l: 'Ausflugs-Planer', i: 'bus', nav: '/mx/ausflug', k: 'klassenfahrt wandertag kosten zimmer packliste' },
        P('ruecklauf', 'zettel einsammeln'), P('foerder'), P('konferenz'), P('mappe'), P('fehlzeiten', 'entschuldigung'), P('strichliste'),
      ] },
      { t: 'Eltern und Kinder', l: [
        { l: 'Nachricht an Kinder', i: 'send', act: 'kids-msg-go', k: 'schulplan kids senden schüler' },
        { l: 'Zustimmung und Unterschrift', i: 'signature', nav: '/mx/fragen/ja', k: 'eltern erlauben unterschreiben' },
        { l: 'Umfragen an Eltern', i: 'vote', nav: '/mx/fragen/wahl', k: 'abstimmung abfrage' },
        { l: 'Elternsprechtag mit Terminwahl', i: 'calendar-clock', nav: '/mx/sprechtag', k: 'eltern termine wählen' },
        { l: 'Monatsbericht', i: 'mail-check', nav: '/mx/bericht', k: 'eltern lernstand bericht' },
        { l: 'Serienbriefe', i: 'mails', nav: '/mx/briefe', k: 'elternbrief brief noten fehlzeiten' },
        { l: 'Elterngespräche', i: 'handshake', nav: '/talks', k: 'gespräch protokoll', ...c(S.talks.filter((t) => t.followUp && !t.followUpDone && t.followUp <= td).length, true) },
        { l: 'Schulplan Kids verbinden', i: 'smartphone', nav: '/kids', k: 'kinder app code qr' },
        P('sprechtag', 'liste'),
      ] },
      { t: 'Kollegium', l: [
        { l: 'Kollegium', i: 'users-round', nav: '/team', k: 'lehrer team', ...c(MxShell.teamNews(), true) },
        { l: 'Post', i: 'mail', nav: '/mail', k: 'schul-mail e-mail nachricht', ...c(typeof Mail !== 'undefined' ? Mail.unread() : 0, true) },
        { l: 'Chat', i: 'message-circle', nav: '/chat', k: 'nachricht gruppe' },
        { l: 'Vertretung vorschlagen', i: 'user-round-search', nav: '/mx/vertretung', k: 'wer hat frei freistunde krank' },
        Leader.active() ? { l: 'Schulleitungs-Cockpit', i: 'crown', nav: '/leader', k: 'schulleiter' } : null,
      ] },
      { t: 'Werkzeuge', l: [T('random'), T('timer'), T('groups'), T('noise'), T('ampel'), T('clock'), T('dice'),
        { l: 'Designstudio', i: 'palette', nav: '/studio', k: 'arbeitsblatt urkunde drucken vorlage' },
        { l: 'Assistent', i: 'sparkles', nav: '/assistant', k: 'ki hilfe' },
        { l: 'Vorlagen', i: 'files', nav: '/pro/vorlagen', k: 'text brief' },
        { l: 'Methoden-Koffer', i: 'lightbulb', nav: '/pro/methoden', k: 'unterrichtsmethode' }] },
      { t: 'Organisation', l: [
        { l: 'Aufgaben', i: 'list-todo', nav: '/tasks', k: 'todo erledigen', ...c(open.length, open.some((t) => t.due && t.due <= td)) },
        { l: 'Kalender', i: 'calendar', nav: '/calendar', k: 'termine monat' },
        { l: 'Notizen', i: 'sticky-note', nav: '/notes', k: 'merken', n: S.notes.length || '' },
        { l: 'Ferien', i: 'umbrella', nav: '/holidays', k: 'feiertag' },
        { l: 'Automatik', i: 'zap', nav: '/mx/auto', k: 'regeln automatisch elternbrief', ...(typeof MxAuto !== 'undefined' ? c(MxAuto.count(), true) : {}) },
        { l: 'Arbeitszeit', i: 'timer', nav: '/pro/zeit', k: 'stunden erfassen', n: ProApp.st().time.run ? 'läuft' : '' },
        P('woche'), { l: 'Schuljahr in Zahlen', i: 'chart-pie', nav: '/pro/jahr', k: 'statistik' }, P('tresor', 'passwort geheim'),
      ] },
      { t: 'App', l: [
        { l: 'Einstellungen', i: 'settings', nav: '/settings', k: 'optionen farbe dunkel' },
        { l: 'Handy und PC abgleichen', i: 'monitor-smartphone', nav: '/mx/sync', k: 'synchronisieren cloud geräte', ...(typeof MxSync !== 'undefined' ? { n: MxSync.short() } : {}) },
        { l: 'Datensicherung', i: 'database', nav: '/settings/backup', k: 'backup export' },
        { l: 'Schulplan Max', i: 'badge-check', nav: '/pro', k: 'lizenz schlüssel funktionen' },
        { l: 'App-Updates', i: 'refresh-cw', nav: '/update', k: 'aktualisieren version', ...(Update.info ? { n: 'Neu', hot: true } : {}) },
        { l: 'Datenschutz und Recht', i: 'shield-check', nav: '/legal', k: 'agb impressum' },
        { l: 'Über die App', i: 'info', nav: '/about', k: 'version' },
      ] },
    ];
    g.forEach((x) => { x.l = x.l.filter((e) => e && e.show !== false && (e.act || App.match(e.nav.split('?')[0]))); });
    return g.filter((x) => x.l.length);
  },
  row(e, col) { return `<button ${e.act ? `data-act="${e.act}"` : `data-nav="${e.nav}"${e.root ? ' data-root' : ''}`} data-find="${esc((e.l + ' ' + (e.k || '')).toLowerCase())}">${mxIc(ICONS[e.i] ? e.i : 'circle', col)}<span>${esc(e.l)}</span>${e.n ? `<em class="${e.hot ? 'hot' : ''}">${e.n}</em>` : ''}</button>`; },
};

// Die 24 Funktionen von Max: für die Seite „Schulplan Max“ (Texte wie im Funktionsplan)
const MX_FEATURES = [
  { t: 'Neues Aussehen', c: MX_GC.App, l: [
    { l: 'Startseite aus Kacheln', s: 'Verschieben, vergrößern, färben', i: 'layout-dashboard', nav: '/today' },
    { l: 'Ein Feld für alles', s: 'Suchen und Befehle auf jeder Seite', i: 'search', act: 'mx-cmd' },
    { l: 'Liste und Details nebeneinander', s: 'Am PC und auf dem Tablet quer', i: 'columns-2', nav: '/classes' },
    { l: 'Stunden-Cockpit', s: 'Sitzplan, Anwesenheit und Timer im Vollbild', i: 'gauge', nav: '/mx/cockpit' },
    { l: 'Beamer-Modus', s: 'Eigene Ansicht für die Klasse', i: 'presentation', nav: '/mx/beamer' }] },
  { t: 'Zeit sparen', c: MX_GC.Organisation, l: [
    { l: 'Handy und PC gleich', s: 'Verschlüsselt über deine eigene Cloud', i: 'monitor-smartphone', nav: '/mx/sync' },
    { l: 'Automatik', s: 'Legt fertige Briefe und Aufgaben bereit', i: 'zap', nav: '/mx/auto' },
    { l: 'Serienbriefe', s: 'Mit Noten und Fehlzeiten je Kind', i: 'mails', nav: '/mx/briefe' },
    { l: 'Vertretungs-Vorschlag', s: 'Wer in der Stunde frei hat', i: 'user-round-search', nav: '/mx/vertretung' },
    { l: 'Dateien zur Stunde', s: 'Fotos und Dokumente ablegen', i: 'paperclip', nav: '/mx/ablage' }] },
  { t: 'Noten und Zeugnis', c: MX_GC.Noten, l: [
    { l: 'Zeugnis-Assistent', s: 'Die ganze Klasse in einem Rutsch', i: 'scroll-text', nav: '/mx/zeugnis' },
    { l: 'Was wäre, wenn …', s: 'Noten vorausberechnen', i: 'calculator', nav: '/mx/was' },
    { l: 'Noten-Warnung', s: 'Zeigt, bei wem es schlechter wird', i: 'trending-down', nav: '/mx/verlauf' },
    { l: 'Schülerakte', s: 'Zeitleiste für das Elterngespräch', i: 'folder-open', nav: '/mx/akte' },
    { l: 'Ankreuztests', s: 'Mit der Kamera auswerten', i: 'scan-line', nav: '/mx/test' }] },
  { t: 'Unterricht', c: MX_GC.Unterricht, l: [
    { l: 'Jahresplaner', s: 'Verteilt den Stoff und rechnet Ferien ein', i: 'calendar-range', nav: '/mx/jahr' },
    { l: 'Sitzplan mit Regeln', s: 'Zum Beispiel: Ben nicht neben Tim', i: 'armchair', nav: '/mx/sitz' },
    { l: 'Digitale Tafel', s: 'Schreiben, zeichnen, speichern', i: 'pen-tool', nav: '/mx/tafel' },
    { l: 'Ausflugs-Planer', s: 'Kosten, Zimmer und Packliste', i: 'bus', nav: '/mx/ausflug' }] },
  { t: 'Eltern und Kinder', c: MX_GC['Eltern und Kinder'], l: [
    { l: 'Eltern stimmen zu', s: 'Mit Unterschrift in Schulplan Kids', i: 'signature', nav: '/mx/fragen/ja' },
    { l: 'Sprechtag', s: 'Eltern wählen ihren Termin selbst', i: 'calendar-clock', nav: '/mx/sprechtag' },
    { l: 'Umfragen', s: 'Antworten zählen sich von selbst', i: 'vote', nav: '/mx/fragen/wahl' },
    { l: 'Monatsbericht', s: 'Für jedes Kind, fertig zum Senden', i: 'file-heart', nav: '/mx/bericht' },
    { l: 'Lernkarten und Quiz', s: 'Mit Abzeichen in Schulplan Kids', i: 'layers', nav: '/mx/karten' }] },
];

const MxPages = {
  // Nächste Stunde einer Klasse: { d, l, t } oder null
  next(c) {
    const d = nextLessonDate(c.id, addDays(today(), -1));
    for (const x of [d, nextLessonDate(c.id, d)]) {
      const l = lessonsOn(x).find((y) => y.classId === c.id && !y.cancelled && !y.holiday && (x > today() || tmin((periodTime(y.period) || {}).e || '00:00') > nowMin()));
      if (l) return { d: x, l, t: mxList([relDay(x), '']).trim() + ' ' + ((periodTime(l.period) || {}).s || '') };
    }
    return null;
  },
  avg(c) { const a = classAvg(c); return a == null ? '' : fmtNum(a, 1); },
  card(c) {
    const st = studentsOf(c.id), n = c.archived ? null : MxPages.next(c), a = MxPages.avg(c), ab = absentOn(c.id, today()).size;
    const subs = subjectsOf(c.id).map((s) => s.name).join(', ');
    return `<div class="kc ${c.archived ? 'arch' : ''}" role="button" tabindex="0" data-nav="/class/${c.id}" style="${Max.floodCss(classColor(c))}">
      <div class="kc-top"><div><b class="kc-n ${c.name.length > 5 ? 'long' : ''}">${esc(c.name)}</b><span class="kc-s">${esc(subs || 'Noch kein Fach')}</span></div>${a ? `<div class="kc-a"><b>${a}</b><span>Schnitt</span></div>` : ''}</div>
      <div class="kc-f"><span>${icon('users')}${plural(st.length, 'Kind', 'Kinder')}</span>${n ? `<span>${icon('clock')}${esc(n.t)}</span>` : ''}${ab ? `<span class="hot">${ab} ${ab === 1 ? 'fehlt' : 'fehlen'}</span>` : ''}${c.isOwn ? `<span>${icon('star')}Meine Klasse</span>` : ''}</div></div>`;
  },
  hero(c, tab) {
    if (tab && tab !== 'students' && !Max.wide()) return `<div class="hero ch mini" style="${Max.floodCss(classColor(c))}"><h2 class="hr-t l">${esc(c.name)}</h2><p class="hr-s">${esc(subjectsOf(c.id).map((s) => s.name).join(', '))}</p></div>`;
    const n = c.archived ? null : MxPages.next(c), ab = absentOn(c.id, today()).size, l = lessonsOn(today()).find((x) => x.classId === c.id && !x.cancelled);
    const facts = [plural(studentsOf(c.id).length, 'Kind', 'Kinder'), ab ? `${ab} ${ab === 1 ? 'fehlt' : 'fehlen'} heute` : '', c.room ? 'Raum ' + c.room : '', c.isOwn ? 'Meine Klasse' : ''].filter(Boolean);
    return `<div class="hero ch" style="${Max.floodCss(classColor(c))}"><div class="hr-main"><div class="hr-txt"><h2 class="hr-t ${c.name.length <= 4 ? 'xl' : c.name.length <= 12 ? 'l' : 'm'}">${esc(c.name)}</h2><p class="hr-s">${esc(subjectsOf(c.id).map((s) => s.name).join(', ') || 'Noch kein Fach')}</p></div>
      ${n ? `<button class="ch-next" data-nav="/lesson/${n.d}/${n.l.period}"><span>Nächste Stunde</span><b>${esc(n.t)}</b></button>` : ''}</div>
      <div class="ch-facts">${facts.map((f) => `<span>${esc(f)}</span>`).join('')}</div>
      <div class="hr-act"><button class="hr-go" data-nav="/attendance/${c.id}/${today()}/${l ? l.period : 'tag'}">${icon('user-check')}Anwesenheit</button><button class="hr-alt" data-nav="/tool/random/${c.id}">${icon('shuffle')}Wer ist dran?</button></div></div>`;
  },
};

if (Max.on()) {
  Max.page('/classes', () => {
    const act = activeClasses(), arch = S.classes.filter((c) => c.archived).sort((a, b) => cmpStr(a.name, b.name));
    const add = `<button class="kc new" data-act="class-add">${icon('plus')}<span>Neue Klasse</span></button>`;
    return { title: 'Klassen', sub: act.length ? `${plural(act.length, 'Klasse', 'Klassen')}, ${plural(act.reduce((n, c) => n + studentsOf(c.id).length, 0), 'Kind', 'Kinder')}` : '', tab: 'classes', icon: 'users',
      html: `<div class="kcs">${act.map(MxPages.card).join('')}${add}</div>${arch.length ? `<div class="section-title">Archiv</div><div class="kcs">${arch.map(MxPages.card).join('')}</div>` : ''}`,
      actions: [{ icon: 'search', act: 'mx-cmd', label: 'Suchen' }, { icon: 'book', nav: '/settings/subjects', label: 'Fächer' }] };
  });
  Max.page('/class/:id/:tab?', (p, old) => {
    const v = old(p), c = cls(p.id);
    if (!c) return v;
    v.html = MxPages.hero(c, p.tab) + v.html;
    v.hero = true; v.title = /^(klasse|kurs)/i.test(c.name) || c.name.length > 5 ? c.name : 'Klasse ' + c.name; v.sub = '';
    return v;
  });
  Max.page('/more', () => {
    const g = MxToc.groups();
    return {
      title: 'Alle Funktionen', tab: 'more', icon: 'layout-grid',
      html: `<label class="search toc-find">${icon('search')}<input id="toc-q" type="search" placeholder="Funktion suchen" autocomplete="off" spellcheck="false" data-input="mx-toc"></label>
        <div class="chips toc-jump">${g.map((x, i) => `<button class="chip" data-act="mx-toc-go" data-i="${i}">${x.t}</button>`).join('')}</div>
        <div class="toc">${g.map((x) => `<section><h2>${x.t}</h2><div class="card toc-l">${x.l.map((e) => MxToc.row(e, MX_GC[x.t] || '#52607a')).join('')}</div></section>`).join('')}</div><p class="toc-none" hidden>Nichts gefunden. Versuch es mit einem anderen Wort.</p>`,
      actions: [{ icon: 'settings', nav: '/settings', label: 'Einstellungen' }],
    };
  });
  A['mx-toc-go'] = (el) => { const v = el.closest('.view'), x = v.querySelectorAll('.toc section')[Number(el.dataset.i)]; if (x) v.scrollTo({ top: x.offsetTop - 12, behavior: 'smooth' }); };
  A['mx-toc'] = (el) => {
    const q = el.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const root = el.closest('.view');
    let all = 0;
    root.querySelector('.toc-jump').hidden = !!q.length;
    root.querySelectorAll('.toc section').forEach((s) => {
      let n = 0;
      s.querySelectorAll('button').forEach((b) => { const ok = q.every((w) => b.dataset.find.includes(w)); b.hidden = !ok; if (ok) n++; });
      s.hidden = !n; all += n;
    });
    root.querySelector('.toc-none').hidden = !!all;
  };
  Max.page('/timetable/:week?', (p, old) => {
    const v = old(p), st = S.settings;
    const ws = weekStart(p.week && /^\d{4}-\d\d-\d\d$/.test(p.week) ? p.week : today()), we = addDays(ws, st.days - 1), a = pd(ws), b = pd(we), wt = weekType(ws);
    const span = a.getMonth() === b.getMonth() ? `${a.getDate()}. bis ${b.getDate()}. ${MONTHS[b.getMonth()]}` : `${a.getDate()}. ${MONTHS[a.getMonth()].slice(0, 3)} bis ${b.getDate()}. ${MONTHS[b.getMonth()].slice(0, 3)}`;
    let i = 0;
    v.html = v.html.replace(/<div class="tt-week">[\s\S]*?<\/div>/, `<div class="tt-week">${span}<small>Woche ${isoWeek(ws)}${wt ? `, ${wt}-Woche` : ''}</small></div>`)
      .replace(/(<div class="tt-h [^>]*>[^<]*<b>)[^<]*/g, (m, x) => x + pd(addDays(ws, i++)).getDate())
      .replace(/(<span class="tt-room">[^<]*?) · /g, '$1 ')
      .replace(/<b>([^<]*aufsicht[^<]*)<\/b>/gi, '<b>Aufsicht</b>')
      .replace(/(<div class="tt-c has[\s\S]*?)<b>([^<]{6,})<\/b>/g, (m, x, n) => { const k = n.match(/^(\S{1,4})\s+(.+)$/); return k ? `${x}<b>${k[1]} <small>${k[2]}</small></b>` : `${x}<b class="sm">${n}</b>`; });
    v.title = 'Stundenplan'; v.sub = '';
    v.actions = [...(v.actions || []).slice(0, 2), { icon: 'calendar', nav: '/calendar', label: 'Kalender' }];
    return v;
  });
  Max.page('/pro', () => {
    const p = ProLicense.st(), ok = ProLicense.ok(), have = MX_FEATURES.reduce((n, g) => n + g.l.length, 0);
    const row = (f) => { const go = f.act || App.match(f.nav.split('?')[0]); return `<button ${go ? (f.act ? `data-act="${f.act}"` : `data-nav="${f.nav}"`) : 'disabled'}>${mxIc(ICONS[f.i] ? f.i : 'circle', f.c)}<span>${esc(f.l)}<small>${esc(f.s)}</small></span></button>`; };
    return { title: 'Schulplan Max', tab: 'more', back: true, html: `
      <div class="hero mxp" style="--tc:var(--nav);--ti:var(--on-nav);--ts:var(--nav2);--tm:var(--nav-dim)">${mxLogo('var(--nav2)')}<div><h2>Schulplan Max</h2><p>Alles aus Schulplan und Pro, dazu ${have} Funktionen, die es nur hier gibt.</p>
        <p class="mxp-l">${icon(ok ? 'badge-check' : 'triangle-alert')}${esc(ProLicense.label())}${ok && p.at ? `, seit ${fmtD(String(p.at).slice(0, 10))}` : ''}</p></div></div>
      <div class="toc mxp-f">${MX_FEATURES.map((g) => `<section><h2>${esc(g.t)}</h2><div class="card toc-l">${g.l.map((f) => row({ c: g.c, ...f })).join('')}</div></section>`).join('')}</div>
      <div class="section-title">Lizenz</div><div class="card pad0"><div class="list">
        ${setItem('key', 'Lizenzschlüssel ändern', 'Mit Schlüssel und Zugangspasswort', 'data-act="acc-license"')}
        ${setItem('scale', 'Bedingungen', 'AGB, Datenschutz und Impressum', 'data-nav="/legal"')}
      </div></div>` };
  });
  Max.page('/about', () => {
    return { title: 'Über die App', tab: 'more', back: true, html: `
      <div class="hero mxp" style="--tc:var(--nav);--ti:var(--on-nav);--ts:var(--nav2);--tm:var(--nav-dim)">${mxLogo('var(--nav2)')}<div><h2>Schulplan Max</h2><p>Version ${esc(Update.versionName())}</p></div></div>
      <div class="card"><h3>Deine Daten bleiben bei dir</h3><p class="text2">Schulplan Max speichert alles auf diesem Gerät. Es gibt keinen Server von Schulplan, keine Werbung und keine Auswertung. Ins Internet geht die App nur, um nach Updates zu suchen, und wenn du selbst etwas verschickst oder verbindest: Nachrichten, Kollegium, den Abgleich über deine eigene Cloud oder den KI-Modus.</p></div>
      <div class="section-title">Mehr</div><div class="card pad0"><div class="list">
        ${setItem('sparkles', 'Was Max kann', 'Alle Funktionen auf einen Blick', 'data-nav="/pro"')}
        ${setItem('refresh-cw', 'App-Updates', 'Nach einer neuen Version suchen', 'data-nav="/update"')}
        ${setItem('shield-check', 'Datenschutz und Recht', 'Rechtstexte, Zustimmungen und Kontakt', 'data-nav="/legal"')}
        ${setItem('package', 'Lizenzen', 'Verwendete Software und Schriften', 'data-legal="licenses"')}
      </div></div>` };
  });
}
