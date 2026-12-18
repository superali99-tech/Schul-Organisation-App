/* Schulplan Pro – Pro-Werkzeuge (ab Version 4.2)
   Zwölf weitere Pro-Funktionen – im Abo „Schulplan Pro" und in der Schulplan Pro-App:
   Rücklauf-Listen, Förderpläne, Bewertungsbögen, Aufgabenanalyse, Konferenz-Liste, Elternsprechtag-Planer,
   Vertretungsmappe, Wochenbericht, Fehlzeiten-Wächter, Strichliste, Stundenentwurf, verschlüsselte Sicherung.
   Alle Daten liegen in S.proPlus auf dem Gerät und sind in der normalen Sicherung enthalten. */
'use strict';

const PRO_TOOLS = [
  { id: 'ruecklauf', ic: 'inbox', l: 'Rücklauf-Listen', t: 'Rücklauf', s: 'Zettel, Geld und Einverständnisse abhaken', c: '#0891b2' },
  { id: 'foerder', ic: 'target', l: 'Förderpläne', t: 'Förder&shy;pläne', s: 'Ziele, Maßnahmen und Überprüfung je Kind', c: '#16a34a' },
  { id: 'raster', ic: 'grid-3x3', l: 'Bewertungsbögen', t: 'Bewertungs&shy;bögen', s: 'Kriterien antippen – die Note rechnet die App', c: '#7c3aed' },
  { id: 'aufgaben', ic: 'list-checks', l: 'Aufgabenanalyse', t: 'Aufgaben&shy;analyse', s: 'Punkte je Aufgabe, Lösungsquote und Note', c: '#dc2626' },
  { id: 'konferenz', ic: 'scroll-text', l: 'Konferenz-Liste', t: 'Konferenz-Liste', s: 'Noten, Fehlzeiten und Hinweise je Klasse', c: '#9333ea' },
  { id: 'sprechtag', ic: 'messages-square', l: 'Elternsprechtag-Planer', t: 'Eltern&shy;sprechtag', s: 'Zeitfenster, Einladung und Terminzettel', c: '#e11d48' },
  { id: 'mappe', ic: 'briefcase', l: 'Vertretungsmappe', t: 'Vertretungs&shy;mappe', s: 'Alles für die Vertretung auf einem Blatt', c: '#ca8a04' },
  { id: 'woche', ic: 'calendar-range', l: 'Wochenbericht', t: 'Wochen&shy;bericht', s: 'Deine Woche als Text und zum Drucken', c: '#2563eb' },
  { id: 'fehlzeiten', ic: 'shield-alert', l: 'Fehlzeiten-Wächter', t: 'Fehlzeiten-Wächter', s: 'Auffällige Fehlzeiten früh erkennen', c: '#ea580c' },
  { id: 'strichliste', ic: 'hash', l: 'Strichliste mit Ampel', t: 'Strichliste', s: 'Hausaufgaben, Material, Mitarbeit – ein Tipp', c: '#be123c' },
  { id: 'entwurf', ic: 'presentation', l: 'Stundenentwurf', t: 'Stunden&shy;entwurf', s: 'Phasen, Zeiten, Sozialformen und Medien', c: '#0d9488' },
  { id: 'tresor', ic: 'shield-check', l: 'Verschlüsselte Sicherung', t: 'Sicherung mit Passwort', s: 'Backup mit Passwort (AES-256)', c: '#475569' },
];

const PP = {
  st() {
    if (!S.proPlus || typeof S.proPlus !== 'object' || Array.isArray(S.proPlus)) S.proPlus = {};
    const p = S.proPlus;
    ['rl', 'fp', 'rb', 'ent'].forEach((k) => { if (!Array.isArray(p[k])) p[k] = []; });
    ['ta', 'mappe', 'konf', 'ui'].forEach((k) => { if (!p[k] || typeof p[k] !== 'object' || Array.isArray(p[k])) p[k] = {}; });
    if (!p.fz || typeof p.fz !== 'object') p.fz = { u: 3, t: 8, v: 5, r: 'term' };
    if (!p.stl || typeof p.stl !== 'object') p.stl = { kind: 'ha', g: 2, r: 3, range: 'term' };
    return p;
  },
  tool(id) { return PRO_TOOLS.find((t) => t.id === id); },
  // Pro-Seite: in der Demo nicht verfügbar, ohne Pro die Sperrseite mit Gratis-Test
  page(id, fn) {
    const t = PP.tool(id);
    const base = { title: t.l, icon: t.ic, tab: 'more', back: true };
    if (!Pro.avail()) return { ...base, html: UI.empty('gem', `${esc(t.l)} gibt es mit ${esc(PRO_SHOP.name)} in der Vollversion von Schulplan.`) };
    if (!Pro.active()) return { ...Pro.gate(t.l, t.ic, ''), back: true };
    return { ...base, ...fn(t) };
  },
  cls() {
    const list = activeClasses();
    if (!list.length) return null;
    const ui = PP.st().ui;
    return list.find((c) => c.id === ui.c) || list.find((c) => studentsOf(c.id).length) || list[0];
  },
  clsBar(c, extra = '') { return `<div class="pp-bar">${classSelect('pp-cls', c.id, 'pp-cls')}${extra}</div>`; },
  money(n) { return `${(Number(n) || 0).toFixed(2).replace('.', ',')} €`; },
  stats(items) { const h = UI.stats(items); return items.length === 4 ? h.replace('class="stats"', 'class="stats stats-4"') : h; },
  nl(t) { return esc(t || '').replace(/\n/g, '<br>'); },
  term() { return today() >= S.settings.hj2 ? '2' : '1'; },
  termLabel(t) { return t === '1' ? '1. Halbjahr' : t === '2' ? '2. Halbjahr' : 'Schuljahr'; },
  me() { const st = S.settings; return [st.title, st.teacher].filter(Boolean).join(' ') || 'Ihre Lehrkraft'; },
  studentOpts() {
    return activeClasses().flatMap((c) => studentsOf(c.id).map((s) => ({ v: s.id, l: `${c.name} · ${sNameRev(s)}` })));
  },
  catFor(pref) { return (S.categories.find((c) => c.id === pref) || S.categories.find((c) => !c.exam) || S.categories[0] || {}).id || ''; },
  textModal(title, text, hint = '') {
    UI.open({
      title,
      body: `${hint ? `<p class="text2 small" style="margin-top:0">${hint}</p>` : ''}<pre class="up-mail">${esc(text)}</pre>`,
      foot: `<button class="btn btn-ghost" data-x="share">${icon('share-2')}Teilen</button><span class="sp"></span><button class="btn btn-primary" data-x="copy">${icon('copy')}Kopieren</button>`,
      onMount: (m) => {
        m.querySelector('[data-x="copy"]').addEventListener('click', () => Files.copy(text));
        m.querySelector('[data-x="share"]').addEventListener('click', () => Files.share(title, text));
      },
    });
  },
  noClass() { return UI.empty('users', 'Lege zuerst eine Klasse mit Schüler:innen an.', '<button class="btn btn-primary" data-nav="/classes">Zu den Klassen</button>'); },
  dateTxt(ts) { return ts ? new Date(ts).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }) : ''; },
};
A['pp-cls'] = (el) => { PP.st().ui.c = el.value; save(); App.refresh(); };

// ================================================================== 1. Rücklauf-Listen
const RL_KINDS = {
  zettel: { l: 'Zettel / Abgabe', i: 'file-text', done: 'abgegeben' },
  geld: { l: 'Geld einsammeln', i: 'coins', done: 'bezahlt' },
  ok: { l: 'Einverständnis', i: 'circle-check', done: 'zugestimmt' },
};
function rlStats(l) {
  const studs = studentsOf(l.classId);
  const it = l.items || {};
  const yes = studs.filter((s) => it[s.id] && it[s.id].s === 'y').length;
  const no = studs.filter((s) => it[s.id] && it[s.id].s === 'n').length;
  return { studs, yes, no, done: yes + no, open: studs.length - yes - no, total: studs.length };
}
const rlGet = (id) => PP.st().rl.find((x) => x.id === id);

App.def('/pro/ruecklauf', () => PP.page('ruecklauf', () => {
  const td = today();
  const lists = PP.st().rl.filter((l) => cls(l.classId));
  let h = `<div class="pp-intro">${icon('inbox')}<div><b>Was ist schon zurück?</b><span>Zettel, Klassenkasse und Einverständnisse je Kind abhaken – mit Erinnerungstext und Liste zum Drucken.</span></div></div>
    <button class="btn btn-primary btn-block" data-act="pp-rl-edit">${icon('plus')}Neue Rücklauf-Liste</button>`;
  if (!lists.length) return { html: h + UI.empty('inbox', 'Noch keine Listen – zum Beispiel „Einverständnis Wandertag“ oder „Kopiergeld 5 €“.') };
  const info = new Map(lists.map((l) => [l.id, rlStats(l)]));
  const sorted = [...lists].sort((a, b) => (info.get(a.id).open === 0) - (info.get(b.id).open === 0) || String(a.due || '9999').localeCompare(String(b.due || '9999')) || (b.created || 0) - (a.created || 0));
  h += `<div class="card pad0 mt"><div class="list">${sorted.map((l) => {
    const st = info.get(l.id);
    const k = RL_KINDS[l.kind] || RL_KINDS.zettel;
    const late = l.due && l.due < td && st.open;
    const pct = st.total ? Math.round((100 * st.done) / st.total) : 0;
    return `<div class="li" data-nav="/pro/ruecklauf/${l.id}"><div class="li-ic set-ic" style="--lc:${classColor(cls(l.classId))}">${icon(k.i)}</div>
      <div class="li-main"><div class="li-t">${esc(l.title)}</div><div class="li-s">${esc(cName(l.classId))} · ${st.done}/${st.total} zurück${l.due ? ' · bis ' + esc(fmtDW(l.due)) : ''}</div>
      <div class="progress pp-prog"><i style="width:${pct}%"></i></div></div>
      <div class="li-end">${st.open ? `<span class="badge ${late ? 'red' : 'acc'}">${st.open} offen</span>` : `<span class="badge green">${icon('check')}fertig</span>`}${icon('chevron-right', 'chev')}</div></div>`;
  }).join('')}</div></div>`;
  return { html: h };
}));

App.def('/pro/ruecklauf/:id', ({ id }) => PP.page('ruecklauf', () => {
  const l = rlGet(id);
  if (!l || !cls(l.classId)) return { html: UI.empty('inbox', 'Diese Liste gibt es nicht mehr.') };
  const st = rlStats(l);
  const k = RL_KINDS[l.kind] || RL_KINDS.zettel;
  const f = App.ppRlF || 'all';
  const it = l.items || {};
  const stats = [{ v: `${st.done}/${st.total}`, l: k.done }, { v: st.open, l: 'offen', c: st.open ? '#dc2626' : '#16a34a' }];
  if (l.kind === 'geld' && l.amount) stats.push({ v: `<span class="pp-nw">${PP.money(st.yes * l.amount)}</span>`, l: 'eingesammelt' }, { v: `<span class="pp-nw">${PP.money(st.open * l.amount)}</span>`, l: 'fehlt noch' });
  if (l.kind === 'ok') stats.push({ v: st.no, l: 'nicht einverstanden' });
  let h = PP.stats(stats);
  h += `<div class="card"><dl class="kv"><dt>Klasse</dt><dd>${esc(cName(l.classId))}</dd><dt>Art</dt><dd>${esc(k.l)}${l.kind === 'geld' && l.amount ? ' · ' + PP.money(l.amount) + ' je Kind' : ''}</dd>${l.due ? `<dt>Bis</dt><dd>${esc(fmtDL(l.due))}${l.due < today() && st.open ? ' <span class="badge red">überfällig</span>' : ''}</dd>` : ''}${l.note ? `<dt>Hinweis</dt><dd>${PP.nl(l.note)}</dd>` : ''}</dl>
    <div class="btn-row pp-2 mt"><button class="btn btn-sm" data-act="pp-rl-missing" data-id="${l.id}">${icon('copy')}Fehlende</button><button class="btn btn-sm" data-act="pp-rl-remind" data-id="${l.id}">${icon('send')}Erinnerung</button><button class="btn btn-sm" data-act="pp-rl-print" data-id="${l.id}">${icon('printer')}Drucken</button><button class="btn btn-sm" data-act="pp-rl-edit" data-id="${l.id}">${icon('pencil')}Ändern</button></div></div>`;
  h += UI.seg([{ v: 'all', l: 'Alle' }, { v: 'open', l: `Offen (${st.open})` }, { v: 'done', l: `Zurück (${st.done})` }], f, 'pp-rl-f');
  const rows = st.studs.filter((s) => f === 'all' || (f === 'open' ? !it[s.id] : !!it[s.id]));
  h += `<div class="card pad0"><div class="list">${rows.map((s) => {
    const e = it[s.id];
    const sub = e ? `${e.s === 'n' ? 'nicht einverstanden' : k.done} · ${PP.dateTxt(e.at)}` : 'offen';
    if (l.kind === 'ok') {
      return `<div class="li">${UI.avatar(s)}<div class="li-main"><div class="li-t">${esc(sName(s))}</div><div class="li-s">${esc(sub)}</div></div>
        <div class="li-end pp-yn"><button class="pp-yn-b ${e && e.s === 'y' ? 'on y' : ''}" data-act="pp-rl-set" data-id="${l.id}" data-s="${s.id}" data-v="y" aria-label="Einverstanden">${icon('check')}</button><button class="pp-yn-b ${e && e.s === 'n' ? 'on n' : ''}" data-act="pp-rl-set" data-id="${l.id}" data-s="${s.id}" data-v="n" aria-label="Nicht einverstanden">${icon('x')}</button></div></div>`;
    }
    return `<div class="li tap" data-act="pp-rl-set" data-id="${l.id}" data-s="${s.id}" data-v="y">${UI.avatar(s)}<div class="li-main"><div class="li-t">${esc(sName(s))}</div><div class="li-s">${esc(sub)}</div></div><span class="pp-check ${e ? 'on' : ''}">${icon('check')}</span></div>`;
  }).join('') || '<div class="li"><div class="li-main muted">Niemand in diesem Filter.</div></div>'}</div></div>`;
  return { title: l.title, sub: `${cName(l.classId)} · ${k.l}`, html: h };
}));

A['pp-rl-f'] = (el) => { App.ppRlF = el.dataset.v; App.refresh(); };
A['pp-rl-set'] = (el) => {
  const l = rlGet(el.dataset.id);
  if (!l) return;
  l.items = l.items || {};
  const cur = l.items[el.dataset.s];
  if (cur && cur.s === el.dataset.v) delete l.items[el.dataset.s];
  else l.items[el.dataset.s] = { s: el.dataset.v, at: Date.now() };
  save(); Native.call('vibrate', 15); App.refresh();
  const st = rlStats(l);
  if (!st.open && st.total) UI.toast('Alles zurück 🎉');
};
A['pp-rl-missing'] = (el) => {
  const l = rlGet(el.dataset.id);
  if (!l) return;
  const miss = rlStats(l).studs.filter((s) => !(l.items || {})[s.id]);
  if (!miss.length) { UI.toast('Alles zurück 🎉'); return; }
  Files.copy(`${l.title} (${cName(l.classId)}) – noch offen (${miss.length}):\n${miss.map((s) => '• ' + sName(s)).join('\n')}`);
};
A['pp-rl-remind'] = (el) => {
  const l = rlGet(el.dataset.id);
  if (!l) return;
  const what = l.kind === 'geld' ? `${l.amount ? PP.money(l.amount) + ' ' : 'das Geld '}für „${l.title}“` : l.kind === 'ok' ? `die unterschriebene Einverständniserklärung „${l.title}“` : `„${l.title}“`;
  const text = `Liebe Eltern der Klasse ${cName(l.classId)},\n\nbitte denken Sie daran, ${what} ${l.due ? 'bis ' + fmtDL(l.due) + ' ' : ''}mitzugeben – falls noch nicht geschehen.${l.note ? '\n\n' + l.note : ''}\n\nVielen Dank!\n${PP.me()}`;
  PP.textModal('Erinnerung an die Eltern', text, 'Ohne Namen – passt für die ganze Klasse, zum Beispiel für den Elternbrief oder die Eltern-Gruppe.');
};
A['pp-rl-print'] = (el) => {
  const l = rlGet(el.dataset.id);
  if (!l) return;
  const k = RL_KINDS[l.kind] || RL_KINDS.zettel;
  const st = rlStats(l);
  const it = l.items || {};
  Print.show(`${l.title} – ${cName(l.classId)}`, `<p>${esc(k.l)}${l.kind === 'geld' && l.amount ? ' · ' + PP.money(l.amount) + ' je Kind' : ''}${l.due ? ' · bis ' + esc(fmtDL(l.due)) : ''}</p>
    <table><tr><th>Nr.</th><th>Name</th><th>${esc(k.done)}</th><th>Datum</th><th>Bemerkung</th></tr>${st.studs.map((s, i) => `<tr><td>${i + 1}</td><td>${esc(sNameRev(s))}</td><td>${it[s.id] ? (it[s.id].s === 'n' ? 'nein' : '✓') : ''}</td><td>${it[s.id] ? esc(new Date(it[s.id].at).toLocaleDateString('de-DE')) : ''}</td><td></td></tr>`).join('')}</table>
    <p>${st.done} von ${st.total} zurück${l.kind === 'geld' && l.amount ? ' · eingesammelt: ' + PP.money(st.yes * l.amount) + ' · offen: ' + PP.money(st.open * l.amount) : ''}</p>`);
};
A['pp-rl-edit'] = (el) => {
  const p = PP.st();
  const l = el && el.dataset && el.dataset.id ? rlGet(el.dataset.id) : null;
  const c = PP.cls();
  if (!c) { UI.toast('Lege zuerst eine Klasse an', { type: 'err' }); return; }
  UI.form({
    title: l ? 'Liste ändern' : 'Neue Rücklauf-Liste',
    fields: [
      { k: 'title', label: 'Wofür?', req: true, ph: 'z. B. Einverständnis Wandertag' },
      { k: 'classId', label: 'Klasse', type: 'select', opts: activeClasses().map((x) => ({ v: x.id, l: x.name })) },
      { k: 'kind', label: 'Art', type: 'seg', opts: Object.entries(RL_KINDS).map(([v, x]) => ({ v, l: v === 'zettel' ? 'Zettel' : v === 'geld' ? 'Geld' : 'Einverständnis' })) },
      { k: 'amount', label: 'Betrag je Kind in €', inputmode: 'decimal', ph: 'z. B. 5,50', if: 'kind=geld' },
      { k: 'due', label: 'Bis wann?', type: 'date' },
      { k: 'note', label: 'Hinweis (optional)', type: 'textarea', rows: 2 },
    ],
    values: l ? { ...l, amount: l.amount ? String(l.amount).replace('.', ',') : '' } : { classId: c.id, kind: 'zettel', due: addDays(today(), 7) },
    submit: l ? 'Speichern' : 'Anlegen',
    onDelete: l ? async () => {
      if (!(await UI.confirm(`Liste „${esc(l.title)}“ löschen?`, { danger: true, ok: 'Löschen' }))) return false;
      p.rl = p.rl.filter((x) => x !== l); save();
      App.navigate('/pro/ruecklauf', { replace: true }); UI.toast('Liste gelöscht');
      return true;
    } : null,
    onSave: (v) => {
      const amount = v.kind === 'geld' ? parseNum(v.amount) : null;
      if (v.kind === 'geld' && v.amount && (amount == null || amount < 0)) { UI.toast('Bitte einen gültigen Betrag eingeben', { type: 'err' }); return false; }
      const data = { title: v.title, classId: v.classId, kind: v.kind || 'zettel', amount: amount || null, due: v.due || '', note: v.note || '' };
      if (l) Object.assign(l, data);
      else { const n = { id: uid(), created: Date.now(), items: {}, ...data }; p.rl.push(n); setTimeout(() => App.navigate('/pro/ruecklauf/' + n.id), 50); }
      PP.st().ui.c = v.classId;
      save(); App.refresh();
      return true;
    },
  });
};

// ================================================================== 2. Förderpläne
const FP_AREAS = ['Lesen', 'Rechtschreibung', 'Schreiben', 'Mathematik', 'Deutsch als Zweitsprache', 'Arbeitsverhalten', 'Konzentration', 'Sozialverhalten', 'Sprache und Kommunikation', 'Motorik', 'Emotionale Entwicklung', 'Lernstrategien'];
const FP_STATUS = { aktiv: { l: 'Läuft', c: 'acc' }, teilweise: { l: 'Teilweise erreicht', c: 'orange' }, erreicht: { l: 'Ziele erreicht', c: 'green' }, beendet: { l: 'Beendet', c: '' } };
const FP_GOAL = [{ l: 'offen', i: 'circle', c: '' }, { l: 'teilweise', i: 'circle-dot', c: 'orange' }, { l: 'erreicht', i: 'circle-check', c: 'green' }];
const fpGet = (id) => PP.st().fp.find((x) => x.id === id);
const fpDue = (f) => f.status === 'aktiv' && f.review && f.review <= addDays(today(), 7);

App.def('/pro/foerder', () => PP.page('foerder', () => {
  const p = PP.st();
  const fc = App.ppFpC || '';
  const all = p.fp.filter((f) => stu(f.studentId));
  const classes = activeClasses().filter((c) => all.some((f) => stu(f.studentId).classId === c.id));
  let h = `<div class="pp-intro">${icon('target')}<div><b>Förderpläne mit Überprüfung</b><span>Ausgangslage, Ziele und Maßnahmen je Kind – mit Erinnerung an die Überprüfung und Druck mit Unterschriftenfeldern.</span></div></div>
    <button class="btn btn-primary btn-block" data-act="pp-fp-edit">${icon('plus')}Neuer Förderplan</button>`;
  if (!all.length) return { html: h + UI.empty('target', 'Noch keine Förderpläne.') };
  const due = all.filter(fpDue);
  if (due.length) h += `<div class="banner warn mt">${icon('alarm-clock')}<div><b>${plural(due.length, 'Überprüfung', 'Überprüfungen')} fällig</b><br><span class="text2">${due.map((f) => esc(sShort(stu(f.studentId)))).join(', ')}</span></div></div>`;
  if (classes.length > 1) h += `<div class="mt">${UI.chips(classes.map((c) => ({ v: c.id, l: c.name, c: classColor(c) })), fc, 'pp-fp-c', { all: 'Alle' })}</div>`;
  const list = all.filter((f) => !fc || stu(f.studentId).classId === fc)
    .sort((a, b) => (a.status !== 'aktiv') - (b.status !== 'aktiv') || String(a.review || '9999').localeCompare(String(b.review || '9999')));
  h += `<div class="card pad0 ${classes.length > 1 ? '' : 'mt'}"><div class="list">${list.map((f) => {
    const s = stu(f.studentId);
    const st = FP_STATUS[f.status] || FP_STATUS.aktiv;
    const goals = f.goals || [];
    const ok = goals.filter((g) => g.s === 2).length;
    return `<div class="li" data-nav="/pro/foerder/${f.id}">${UI.avatar(s)}<div class="li-main"><div class="li-t">${esc(sName(s))}</div><div class="li-s">${esc(f.area || 'Förderplan')} · ${esc(cName(s.classId))}${goals.length ? ` · ${ok}/${goals.length} Ziele` : ''}${f.review ? ' · Überprüfung ' + esc(fmtDS(f.review)) : ''}</div></div>
      <div class="li-end">${fpDue(f) ? `<span class="badge red">${icon('alarm-clock')}fällig</span>` : `<span class="badge ${st.c}">${esc(st.l)}</span>`}${icon('chevron-right', 'chev')}</div></div>`;
  }).join('')}</div></div>`;
  return { html: h };
}));

App.def('/pro/foerder/:id', ({ id }) => PP.page('foerder', () => {
  const f = fpGet(id);
  const s = f && stu(f.studentId);
  if (!f || !s) return { html: UI.empty('target', 'Diesen Förderplan gibt es nicht mehr.') };
  const st = FP_STATUS[f.status] || FP_STATUS.aktiv;
  const sec = (t, v) => (v ? `<div class="pp-sec"><h4>${esc(t)}</h4><p>${PP.nl(v)}</p></div>` : '');
  let h = `<div class="card"><div class="pp-head">${UI.avatar(s)}<div><b>${esc(sName(s))}</b><span>${esc(cName(s.classId))} · ${esc(f.area || 'Förderplan')}</span></div><span class="badge ${st.c}">${esc(st.l)}</span></div>
    <dl class="kv mt"><dt>Zeitraum</dt><dd>${f.from ? esc(fmtD(f.from)) : '…'} bis ${f.to ? esc(fmtD(f.to)) : '…'}</dd><dt>Überprüfung</dt><dd>${f.review ? esc(fmtDL(f.review)) : '–'}${fpDue(f) ? ' <span class="badge red">fällig</span>' : ''}</dd>${f.who ? `<dt>Beteiligt</dt><dd>${esc(f.who)}</dd>` : ''}</dl>
    <div class="btn-row mt"><button class="btn btn-sm" data-act="pp-fp-edit" data-id="${f.id}">${icon('pencil')}Bearbeiten</button><button class="btn btn-sm" data-act="pp-fp-print" data-id="${f.id}">${icon('printer')}Drucken</button><button class="btn btn-sm" data-act="pp-fp-more" data-id="${f.id}">${icon('ellipsis')}Mehr</button></div></div>`;
  h += `<div class="card">${sec('Stärken', f.strengths)}${sec('Ausgangslage', f.situation)}
    <div class="pp-sec"><h4>Förderziele</h4>${(f.goals || []).length ? `<div class="pp-goals">${f.goals.map((g, i) => { const G = FP_GOAL[g.s] || FP_GOAL[0]; return `<button class="pp-goal ${G.c}" data-act="pp-fp-goal" data-id="${f.id}" data-i="${i}">${icon(G.i)}<span>${esc(g.t)}</span><small>${esc(G.l)}</small></button>`; }).join('')}</div><p class="muted small">Tippe auf ein Ziel, um den Stand zu ändern.</p>` : '<p class="muted">Noch keine Ziele – über „Bearbeiten“ eintragen.</p>'}</div>
    ${sec('Maßnahmen und Hilfen', f.measures)}${sec('Absprachen mit den Eltern', f.parents)}${sec('Auswertung', f.eval)}</div>`;
  return { title: `Förderplan ${sShort(s)}`, sub: f.area || '', html: h };
}));

A['pp-fp-c'] = (el) => { App.ppFpC = el.dataset.v; App.refresh(); };
A['pp-fp-goal'] = (el) => {
  const f = fpGet(el.dataset.id);
  const g = f && f.goals && f.goals[Number(el.dataset.i)];
  if (!g) return;
  g.s = ((g.s || 0) + 1) % 3;
  f.updated = Date.now();
  if (f.goals.every((x) => x.s === 2) && f.status === 'aktiv') UI.toast('Alle Ziele erreicht 🎉 – Status über „Bearbeiten“ ändern');
  save(); App.refresh();
};
A['pp-fp-edit'] = (el) => {
  const p = PP.st();
  const f = el && el.dataset && el.dataset.id ? fpGet(el.dataset.id) : null;
  const opts = PP.studentOpts();
  if (!opts.length) { UI.toast('Lege zuerst Schüler:innen an', { type: 'err' }); return; }
  const td = today();
  const base = f ? { ...f, goals: (f.goals || []).map((g) => g.t).join('\n') } : { studentId: App.ppFpS || opts[0].v, status: 'aktiv', from: td, to: addDays(td, 84), review: addDays(td, 42) };
  App.ppFpS = null;
  UI.form({
    title: f ? 'Förderplan bearbeiten' : 'Neuer Förderplan',
    fields: [
      { k: 'studentId', label: 'Schüler:in', type: 'select', opts },
      { k: 'area', label: 'Förderbereich', req: true, ph: 'z. B. Lesen', list: 'pp-fp-areas' },
      { type: 'html', html: `<datalist id="pp-fp-areas">${FP_AREAS.map((a) => `<option value="${esc(a)}">`).join('')}</datalist>` },
      { k: 'from', label: 'Von', type: 'date', half: true },
      { k: 'to', label: 'Bis', type: 'date', half: true },
      { k: 'review', label: 'Überprüfung am', type: 'date', half: true },
      { k: 'status', label: 'Stand', type: 'select', half: true, opts: Object.entries(FP_STATUS).map(([v, x]) => ({ v, l: x.l })) },
      { k: 'strengths', label: 'Stärken – worauf kann man aufbauen?', type: 'textarea', rows: 2 },
      { k: 'situation', label: 'Ausgangslage und Beobachtungen', type: 'textarea', rows: 3 },
      { k: 'goals', label: 'Förderziele – eins pro Zeile', type: 'textarea', rows: 4, hint: 'Konkret und überprüfbar, z. B. „liest einen kurzen Text in 2 Minuten vor“.' },
      { k: 'measures', label: 'Maßnahmen und Hilfen', type: 'textarea', rows: 3 },
      { k: 'who', label: 'Beteiligte / verantwortlich', ph: 'z. B. Klassenleitung, Förderlehrkraft, Eltern' },
      { k: 'parents', label: 'Absprachen mit den Eltern', type: 'textarea', rows: 2 },
      { k: 'eval', label: 'Auswertung (bei der Überprüfung)', type: 'textarea', rows: 2 },
    ],
    values: base,
    submit: f ? 'Speichern' : 'Anlegen',
    onDelete: f ? async () => {
      if (!(await UI.confirm('Diesen Förderplan löschen?', { danger: true, ok: 'Löschen' }))) return false;
      p.fp = p.fp.filter((x) => x !== f); save();
      App.navigate('/pro/foerder', { replace: true }); UI.toast('Förderplan gelöscht');
      return true;
    } : null,
    onSave: (v) => {
      if (v.from && v.to && v.to < v.from) { UI.toast('„Bis“ liegt vor „Von“', { type: 'err' }); return false; }
      const old = new Map(((f && f.goals) || []).map((g) => [g.t.trim().toLowerCase(), g.s]));
      const goals = String(v.goals || '').split('\n').map((t) => t.replace(/^\s*[-•*\d.)]+\s*/, '').trim()).filter(Boolean).map((t) => ({ t, s: old.get(t.toLowerCase()) || 0 }));
      const data = { studentId: v.studentId, area: v.area, from: v.from || '', to: v.to || '', review: v.review || '', status: v.status || 'aktiv', strengths: v.strengths || '', situation: v.situation || '', goals, measures: v.measures || '', who: v.who || '', parents: v.parents || '', eval: v.eval || '', updated: Date.now() };
      if (f) Object.assign(f, data);
      else { const n = { id: uid(), created: Date.now(), ...data }; p.fp.push(n); setTimeout(() => App.navigate('/pro/foerder/' + n.id), 50); }
      save(); App.refresh();
      return true;
    },
  });
};
A['pp-fp-more'] = (el) => {
  const f = fpGet(el.dataset.id);
  if (!f) return;
  UI.menu('Förderplan', [
    { l: 'Fortschreiben', s: 'Neuer Zeitraum, offene Ziele werden übernommen', i: 'copy', fn: () => {
      const td = today();
      const n = { ...JSON.parse(JSON.stringify(f)), id: uid(), created: Date.now(), updated: Date.now(), status: 'aktiv', from: td, to: addDays(td, 84), review: addDays(td, 42), eval: '',
        situation: [f.situation, f.eval ? `Auswertung vom ${fmtD(td)}: ${f.eval}` : ''].filter(Boolean).join('\n\n'),
        goals: (f.goals || []).filter((g) => g.s !== 2).map((g) => ({ t: g.t, s: 0 })) };
      if (f.status === 'aktiv') f.status = (f.goals || []).length && f.goals.every((g) => g.s === 2) ? 'erreicht' : 'teilweise';
      PP.st().fp.push(n); save(); App.navigate('/pro/foerder/' + n.id, { replace: true }); UI.toast('Förderplan fortgeschrieben');
    } },
    { l: 'Zur Schülerseite', i: 'user', fn: () => App.navigate('/student/' + f.studentId) },
    { l: 'Als Text teilen', i: 'share-2', fn: () => Files.share('Förderplan', fpText(f)) },
  ]);
};
function fpText(f) {
  const s = stu(f.studentId);
  const st = FP_STATUS[f.status] || FP_STATUS.aktiv;
  return [`Förderplan: ${sName(s)} (${cName(s && s.classId)})`, `Förderbereich: ${f.area || ''}`, `Zeitraum: ${f.from ? fmtD(f.from) : '…'} bis ${f.to ? fmtD(f.to) : '…'} · Überprüfung: ${f.review ? fmtD(f.review) : '–'} · Stand: ${st.l}`,
    f.strengths ? `\nStärken:\n${f.strengths}` : '', f.situation ? `\nAusgangslage:\n${f.situation}` : '',
    (f.goals || []).length ? `\nFörderziele:\n${f.goals.map((g) => `• ${g.t} (${FP_GOAL[g.s || 0].l})`).join('\n')}` : '',
    f.measures ? `\nMaßnahmen und Hilfen:\n${f.measures}` : '', f.who ? `\nBeteiligte: ${f.who}` : '', f.parents ? `\nAbsprachen mit den Eltern:\n${f.parents}` : '', f.eval ? `\nAuswertung:\n${f.eval}` : ''].filter(Boolean).join('\n');
}
A['pp-fp-print'] = (el) => {
  const f = fpGet(el.dataset.id);
  const s = f && stu(f.studentId);
  if (!s) return;
  const st = FP_STATUS[f.status] || FP_STATUS.aktiv;
  const row = (t, v) => (v ? `<tr><th style="width:28%">${esc(t)}</th><td>${PP.nl(v)}</td></tr>` : '');
  Print.show(`Förderplan – ${sName(s)}`, `<table><tr><th>Schüler:in</th><td>${esc(sName(s))}</td><th>Klasse</th><td>${esc(cName(s.classId))}</td></tr>
    <tr><th>Förderbereich</th><td>${esc(f.area || '')}</td><th>Stand</th><td>${esc(st.l)}</td></tr>
    <tr><th>Zeitraum</th><td>${f.from ? esc(fmtD(f.from)) : ''} – ${f.to ? esc(fmtD(f.to)) : ''}</td><th>Überprüfung</th><td>${f.review ? esc(fmtD(f.review)) : ''}</td></tr></table>
    <table>${row('Stärken', f.strengths)}${row('Ausgangslage', f.situation)}</table>
    <h3>Förderziele</h3><table><tr><th>Ziel</th><th style="width:22%">Stand</th></tr>${(f.goals || []).map((g) => `<tr><td>${esc(g.t)}</td><td>${esc(FP_GOAL[g.s || 0].l)}</td></tr>`).join('') || '<tr><td colspan="2">–</td></tr>'}</table>
    <table>${row('Maßnahmen und Hilfen', f.measures)}${row('Beteiligte', f.who)}${row('Absprachen mit den Eltern', f.parents)}${row('Auswertung', f.eval)}</table>
    <div class="pp-sign"><div>Datum, Lehrkraft</div><div>Erziehungsberechtigte</div><div>Schüler:in</div></div>`);
};

// ================================================================== 3. Bewertungsbögen (Kompetenzraster)
const RB_LEVELS = [
  { l: 'nicht erfüllt', c: '#dc2626' },
  { l: 'teilweise', c: '#ea580c' },
  { l: 'überwiegend', c: '#ca8a04' },
  { l: 'vollständig', c: '#16a34a' },
];
const RB_TEMPLATES = [
  ['Referat / Präsentation', [['Inhalt und Fachwissen', 2], ['Aufbau und roter Faden', 1], ['Freier Vortrag, Sprache, Blickkontakt', 1], ['Medien und Folien', 1], ['Zeit eingehalten', 1], ['Fragen beantwortet', 1]]],
  ['Plakat', [['Inhalt richtig und vollständig', 2], ['Gestaltung und Übersicht', 1], ['Lesbarkeit und Schrift', 1], ['Bilder und Grafiken passend', 1], ['Quellen angegeben', 1]]],
  ['Gruppenarbeit', [['Eigener Beitrag zum Ergebnis', 2], ['Zusammenarbeit und Absprachen', 1], ['Arbeitszeit genutzt', 1], ['Qualität des Ergebnisses', 2], ['Präsentation des Ergebnisses', 1]]],
  ['Lesevortrag', [['Lesefluss', 1], ['Betonung', 1], ['Lautstärke und Deutlichkeit', 1], ['Tempo und Pausen', 1], ['Textverständnis', 1]]],
  ['Experiment / Protokoll', [['Fragestellung und Vermutung', 1], ['Durchführung und Sicherheit', 1], ['Beobachtung', 1], ['Auswertung und Deutung', 2], ['Form des Protokolls', 1]]],
  ['Heftführung / Mappe', [['Vollständigkeit', 2], ['Ordnung und Übersicht', 1], ['Sauberkeit und Schrift', 1], ['Überschriften und Datum', 1], ['Verbesserungen erledigt', 1]]],
];
const rbGet = (id) => PP.st().rb.find((x) => x.id === id);
function rbScore(b, sid) {
  const m = (b.marks || {})[sid] || {};
  let got = 0, max = 0, n = 0;
  for (const c of b.crit || []) {
    const lv = m[c.id];
    if (lv == null) continue;
    n++; got += (Number(c.w) || 1) * lv; max += (Number(c.w) || 1) * 3;
  }
  const gs = gsOf(b.classId);
  const all = n > 0 && n === (b.crit || []).length;
  const pct = max ? (100 * got) / max : null;
  return { n, all, pct, gs, v: all ? gradeFromPercent(gs, pct) : null };
}

App.def('/pro/raster', () => PP.page('raster', () => {
  const list = PP.st().rb.filter((b) => cls(b.classId)).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || (b.created || 0) - (a.created || 0));
  let h = `<div class="pp-intro">${icon('grid-3x3')}<div><b>Bewerten mit Kriterien</b><span>Referate, Plakate, Gruppenarbeiten: Stufe je Kriterium antippen – Prozent und Note rechnet die App. Auf Wunsch direkt als Leistungsnachweis.</span></div></div>
    <button class="btn btn-primary btn-block" data-act="pp-rb-new">${icon('plus')}Neuer Bewertungsbogen</button>`;
  if (!list.length) return { html: h + UI.empty('grid-3x3', `Noch keine Bewertungsbögen. ${RB_TEMPLATES.length} Vorlagen helfen beim Start.`) };
  h += `<div class="card pad0 mt"><div class="list">${list.map((b) => {
    const studs = studentsOf(b.classId);
    const done = studs.filter((s) => rbScore(b, s.id).all).length;
    return `<div class="li" data-nav="/pro/raster/${b.id}"><div class="li-ic set-ic" style="--lc:${classColor(cls(b.classId))}">${icon('grid-3x3')}</div><div class="li-main"><div class="li-t">${esc(b.title)}</div><div class="li-s">${esc(cName(b.classId))}${b.subjectId ? ' · ' + esc(subName(b.subjectId)) : ''}${b.date ? ' · ' + esc(fmtD(b.date)) : ''} · ${plural((b.crit || []).length, 'Kriterium', 'Kriterien')}</div></div>
      <div class="li-end"><span class="badge ${done === studs.length && studs.length ? 'green' : 'acc'}">${done}/${studs.length}</span>${icon('chevron-right', 'chev')}</div></div>`;
  }).join('')}</div></div>`;
  return { html: h };
}));

App.def('/pro/raster/:id', ({ id }) => PP.page('raster', () => {
  const b = rbGet(id);
  if (!b || !cls(b.classId)) return { html: UI.empty('grid-3x3', 'Diesen Bewertungsbogen gibt es nicht mehr.') };
  const studs = studentsOf(b.classId);
  const gs = gsOf(b.classId);
  const res = studs.map((s) => [s, rbScore(b, s.id)]);
  const done = res.filter(([, r]) => r.all);
  const a = b.assessId ? byId('assessments', b.assessId) : null;
  let h = UI.stats([{ v: `${done.length}/${studs.length}`, l: 'bewertet' }, { v: done.length ? fmtNum(avg(done.map(([, r]) => r.v)), 1) : '–', l: 'Ø Note' }, { v: done.length ? Math.round(avg(done.map(([, r]) => r.pct))) + ' %' : '–', l: 'Ø erreicht' }]);
  h += `<div class="card"><div class="card-h"><h3>${icon('list-checks')}Kriterien</h3><button class="link" data-act="pp-rb-crit" data-id="${b.id}">Ändern</button></div>
    <div class="pp-crits">${(b.crit || []).map((c) => `<span class="badge">${esc(c.t)}${Number(c.w) > 1 ? ` <b>×${esc(c.w)}</b>` : ''}</span>`).join('') || '<span class="muted">Noch keine Kriterien.</span>'}</div>
    <div class="btn-row mt"><button class="btn btn-sm" data-act="pp-rb-assess" data-id="${b.id}">${icon('award')}${a ? 'Noten aktualisieren' : 'Als Note übernehmen'}</button><button class="btn btn-sm" data-act="pp-rb-print" data-id="${b.id}">${icon('printer')}Drucken</button><button class="btn btn-sm" data-act="pp-rb-edit" data-id="${b.id}">${icon('pencil')}Ändern</button></div>
    ${a ? `<p class="small muted" style="margin:8px 2px 0">Verknüpft mit dem Leistungsnachweis <a class="lk" data-nav="/assessment/${a.id}">${esc(a.title)}</a>.</p>` : ''}</div>`;
  h += `<div class="section-title">${icon('users')}Schüler:innen – zum Bewerten antippen</div><div class="card pad0"><div class="list">${res.map(([s, r]) => `<div class="li tap" data-act="pp-rb-rate" data-id="${b.id}" data-s="${s.id}">${UI.avatar(s)}<div class="li-main"><div class="li-t">${esc(sName(s))}</div><div class="li-s">${r.n ? `${r.n}/${(b.crit || []).length} Kriterien · ${Math.round(r.pct)} %` : 'noch nicht bewertet'}</div></div>
    <div class="li-end">${r.all ? gradeBadge(gs, r.v) : `<span class="badge">${icon('pencil')}bewerten</span>`}</div></div>`).join('')}</div></div>`;
  return { title: b.title, sub: [cName(b.classId), b.subjectId ? subName(b.subjectId) : ''].filter(Boolean).join(' · '), html: h };
}));

A['pp-rb-new'] = async () => {
  const c = PP.cls();
  if (!c) { UI.toast('Lege zuerst eine Klasse an', { type: 'err' }); return; }
  const v = await UI.menu('Vorlage wählen', [...RB_TEMPLATES.map((t, i) => ({ l: t[0], s: t[1].map((x) => x[0]).slice(0, 3).join(', ') + ' …', i: 'grid-3x3', v: String(i) })), { l: 'Leerer Bogen', s: 'Eigene Kriterien', i: 'plus', v: 'empty' }]);
  if (v == null) return;
  const tpl = v === 'empty' ? null : RB_TEMPLATES[Number(v)];
  rbForm(null, { title: tpl ? tpl[0] : '', classId: c.id, subjectId: (subjectsOf(c.id)[0] || {}).id || '', date: today() }, tpl ? tpl[1] : [['Kriterium 1', 1], ['Kriterium 2', 1], ['Kriterium 3', 1]]);
};
A['pp-rb-edit'] = (el) => { const b = rbGet(el.dataset.id); if (b) rbForm(b, b); };
function rbForm(b, values, crit) {
  const p = PP.st();
  const subOpts = [{ v: '', l: '–' }, ...S.subjects.map((x) => ({ v: x.id, l: x.name }))];
  UI.form({
    title: b ? 'Bewertungsbogen ändern' : 'Neuer Bewertungsbogen',
    fields: [
      { k: 'title', label: 'Titel', req: true, ph: 'z. B. Referat Vulkane' },
      { k: 'classId', label: 'Klasse', type: 'select', half: true, opts: activeClasses().map((x) => ({ v: x.id, l: x.name })) },
      { k: 'subjectId', label: 'Fach', type: 'select', half: true, opts: subOpts },
      { k: 'date', label: 'Datum', type: 'date' },
    ],
    values,
    submit: b ? 'Speichern' : 'Anlegen',
    onDelete: b ? async () => {
      if (!(await UI.confirm(`„${esc(b.title)}“ löschen? Ein schon übernommener Leistungsnachweis bleibt erhalten.`, { danger: true, ok: 'Löschen' }))) return false;
      p.rb = p.rb.filter((x) => x !== b); save();
      App.navigate('/pro/raster', { replace: true }); UI.toast('Bewertungsbogen gelöscht');
      return true;
    } : null,
    onSave: (v) => {
      const data = { title: v.title, classId: v.classId, subjectId: v.subjectId || '', date: v.date || '' };
      if (b) { if (b.classId !== v.classId) b.marks = {}; Object.assign(b, data); } else {
        const n = { id: uid(), created: Date.now(), crit: (crit || []).map(([t, w]) => ({ id: uid(), t, w })), marks: {}, notes: {}, assessId: '', ...data };
        p.rb.push(n); setTimeout(() => App.navigate('/pro/raster/' + n.id), 50);
      }
      PP.st().ui.c = v.classId;
      save(); App.refresh();
      return true;
    },
  });
}
A['pp-rb-crit'] = (el) => {
  const b = rbGet(el.dataset.id);
  if (!b) return;
  UI.form({
    title: 'Kriterien',
    fields: [{ k: 'crit', label: 'Ein Kriterium pro Zeile – Gewicht mit „; 2“', type: 'textarea', rows: 8, hint: 'Beispiel: „Inhalt und Fachwissen; 2“ zählt doppelt. Ohne Angabe zählt ein Kriterium einfach.' }],
    values: { crit: (b.crit || []).map((c) => `${c.t}${Number(c.w) > 1 ? '; ' + c.w : ''}`).join('\n') },
    onSave: (v) => {
      const old = new Map((b.crit || []).map((c) => [c.t.trim().toLowerCase(), c.id]));
      const list = String(v.crit || '').split('\n').map((line) => {
        const m = /^(.*?)(?:[;|]\s*(\d+(?:[.,]\d+)?)\s*)?$/.exec(line.trim());
        const t = (m ? m[1] : line).trim();
        const w = m && m[2] ? Math.min(5, Math.max(0.5, parseNum(m[2]) || 1)) : 1;
        return t ? { id: old.get(t.toLowerCase()) || uid(), t, w } : null;
      }).filter(Boolean);
      if (!list.length) { UI.toast('Mindestens ein Kriterium eintragen', { type: 'err' }); return false; }
      b.crit = list; save(); App.refresh();
      return true;
    },
  });
};
A['pp-rb-rate'] = (el) => {
  const b = rbGet(el.dataset.id);
  if (!b) return;
  if (!(b.crit || []).length) { UI.toast('Lege zuerst Kriterien an', { type: 'err' }); return; }
  const studs = studentsOf(b.classId);
  let idx = Math.max(0, studs.findIndex((s) => s.id === el.dataset.s));
  b.marks = b.marks || {}; b.notes = b.notes || {};
  UI.open({
    title: b.title,
    body: '<div class="pp-rate"></div>',
    foot: `<button class="btn btn-ghost btn-icon" data-x="prev" aria-label="Vorherige:r">${icon('chevron-left')}</button><button class="btn btn-ghost btn-icon" data-x="next" aria-label="Nächste:r">${icon('chevron-right')}</button><span class="sp"></span><button class="btn btn-primary" data-x="done">Fertig</button>`,
    onClose: () => App.refresh(),
    onMount: (m, modal) => {
      const box = m.querySelector('.pp-rate');
      const draw = () => {
        const s = studs[idx];
        const mk = b.marks[s.id] || {};
        const r = rbScore(b, s.id);
        box.innerHTML = `<div class="pp-head">${UI.avatar(s)}<div><b>${esc(sName(s))}</b><span>${idx + 1} von ${studs.length}${r.n ? ` · ${Math.round(r.pct)} %` : ''}</span></div>${r.all ? gradeBadge(r.gs, r.v) : ''}</div>
          ${b.crit.map((c) => `<div class="pp-crit"><div class="pp-crit-t">${esc(c.t)}${Number(c.w) > 1 ? ` <small>×${esc(c.w)}</small>` : ''}</div><div class="pp-lv">${RB_LEVELS.map((L, i) => `<button type="button" class="${mk[c.id] === i ? 'on' : ''}" style="--lv:${L.c}" data-x="lv" data-c="${c.id}" data-v="${i}">${esc(L.l)}</button>`).join('')}</div></div>`).join('')}
          <label class="field"><span>Rückmeldung (optional)</span><textarea data-x="note" rows="2" placeholder="Was war gut, was geht noch besser?">${esc(b.notes[s.id] || '')}</textarea></label>`;
      };
      box.addEventListener('click', (e) => {
        const t = e.target.closest('[data-x="lv"]');
        if (!t) return;
        const s = studs[idx];
        const mk = (b.marks[s.id] = b.marks[s.id] || {});
        const v = Number(t.dataset.v);
        if (mk[t.dataset.c] === v) delete mk[t.dataset.c]; else mk[t.dataset.c] = v;
        save(); draw();
      });
      box.addEventListener('input', (e) => {
        if (e.target.dataset.x !== 'note') return;
        const s = studs[idx];
        if (e.target.value.trim()) b.notes[s.id] = e.target.value; else delete b.notes[s.id];
        save();
      });
      const go = (d) => { idx = (idx + d + studs.length) % studs.length; draw(); box.scrollTop = 0; const body = box.closest('.modal-body'); if (body) body.scrollTop = 0; };
      m.querySelector('[data-x="prev"]').addEventListener('click', () => go(-1));
      m.querySelector('[data-x="next"]').addEventListener('click', () => go(1));
      m.querySelector('[data-x="done"]').addEventListener('click', () => modal.close());
      draw();
    },
  });
};
A['pp-rb-assess'] = async (el) => {
  const b = rbGet(el.dataset.id);
  if (!b) return;
  const done = studentsOf(b.classId).map((s) => [s, rbScore(b, s.id)]).filter(([, r]) => r.all);
  if (!done.length) { UI.toast('Noch niemand vollständig bewertet', { type: 'err' }); return; }
  let a = b.assessId ? byId('assessments', b.assessId) : null;
  if (!(await UI.confirm(a ? `${plural(done.length, 'Note', 'Noten')} im Leistungsnachweis „${esc(a.title)}“ aktualisieren?` : `${plural(done.length, 'Note', 'Noten')} als neuen Leistungsnachweis „${esc(b.title)}“ anlegen?`, { ok: 'Übernehmen' }))) return;
  if (!a) {
    a = { id: uid(), classId: b.classId, subjectId: b.subjectId || (subjectsOf(b.classId)[0] || {}).id || '', title: b.title, date: b.date || today(), catId: PP.catFor('cat-sonst'), weight: 1, maxPoints: null, grades: {}, notes: 'Aus dem Bewertungsbogen (Schulplan Pro)' };
    S.assessments.push(a); b.assessId = a.id;
  }
  a.grades = a.grades || {};
  done.forEach(([s, r]) => { a.grades[s.id] = { ...(a.grades[s.id] || {}), v: r.v }; });
  save(); App.refresh();
  UI.toast(`${plural(done.length, 'Note', 'Noten')} übernommen ✓`);
};
A['pp-rb-print'] = async (el) => {
  const b = rbGet(el.dataset.id);
  if (!b) return;
  const what = await UI.menu('Drucken', [{ l: 'Übersicht der Klasse', s: 'Alle Kriterien und Noten in einer Tabelle', i: 'table', v: 'all' }, { l: 'Rückmeldebögen', s: 'Ein Bogen je Schüler:in zum Austeilen', i: 'file-text', v: 'each' }]);
  if (!what) return;
  const studs = studentsOf(b.classId);
  const gs = gsOf(b.classId);
  const head = `${b.title} – ${cName(b.classId)}`;
  if (what === 'all') {
    Print.show(head, `<table><tr><th>Name</th>${b.crit.map((c) => `<th>${esc(c.t)}${Number(c.w) > 1 ? ' (×' + esc(c.w) + ')' : ''}</th>`).join('')}<th>%</th><th>Note</th></tr>
      ${studs.map((s) => { const m = (b.marks || {})[s.id] || {}; const r = rbScore(b, s.id); return `<tr><td>${esc(sNameRev(s))}</td>${b.crit.map((c) => `<td>${m[c.id] != null ? esc(RB_LEVELS[m[c.id]].l) : ''}</td>`).join('')}<td>${r.n ? Math.round(r.pct) : ''}</td><td><b>${r.all ? esc(gs.format(r.v)) : ''}</b></td></tr>`; }).join('')}</table>`, { landscape: b.crit.length > 4 });
    return;
  }
  Print.show(head, studs.map((s, i) => {
    const m = (b.marks || {})[s.id] || {};
    const r = rbScore(b, s.id);
    return `<div class="${i ? 'pp-pb' : ''}"><h3>${esc(b.title)} – Rückmeldung für ${esc(sName(s))}</h3>
      <table><tr><th>Kriterium</th>${RB_LEVELS.map((L) => `<th style="width:13%">${esc(L.l)}</th>`).join('')}</tr>${b.crit.map((c) => `<tr><td>${esc(c.t)}${Number(c.w) > 1 ? ' (zählt ×' + esc(c.w) + ')' : ''}</td>${RB_LEVELS.map((L, k) => `<td style="text-align:center">${m[c.id] === k ? '✕' : ''}</td>`).join('')}</tr>`).join('')}</table>
      <p>${r.n ? `Erreicht: <b>${Math.round(r.pct)} %</b>` : ''}${r.all ? ` · Note: <b>${esc(gs.format(r.v))}</b>` : ''}</p>${(b.notes || {})[s.id] ? `<p><b>Rückmeldung:</b> ${PP.nl(b.notes[s.id])}</p>` : ''}</div>`;
  }).join(''));
};

// ================================================================== 4. Aufgabenanalyse
function taData(aid) { const p = PP.st(); return p.ta[aid] || null; }
function taRow(a, d, sid) {
  const pts = (d.pts || {})[sid] || {};
  const vals = d.tasks.map((t) => pts[t.id]);
  const filled = vals.filter((v) => v != null).length;
  const total = sum(vals.filter((v) => v != null));
  const max = sum(d.tasks.map((t) => Number(t.max) || 0));
  const all = filled === d.tasks.length && filled > 0 && max > 0;
  return { filled, total, max, all, v: all ? gradeFromPercent(gsOf(a.classId), (100 * total) / max, a.key) : null };
}
function taQuote(d, studs) {
  return d.tasks.map((t) => {
    const vals = studs.map((s) => ((d.pts || {})[s.id] || {})[t.id]).filter((v) => v != null);
    const av = vals.length ? avg(vals) : null;
    return { t, n: vals.length, av, q: av != null && Number(t.max) ? (100 * av) / Number(t.max) : null };
  });
}
const taCol = (q) => (q == null ? 'var(--muted)' : q < 50 ? '#dc2626' : q < 70 ? '#ea580c' : '#16a34a');
function taFoot(a, d) {
  const qs = taQuote(d, studentsOf(a.classId));
  return `<tr><th>Ø Punkte</th>${qs.map((x) => `<td>${x.av != null ? fmtNum(x.av, 1) : '–'}</td>`).join('')}<td colspan="2"></td></tr>
    <tr><th>Lösungsquote</th>${qs.map((x) => `<td><b style="color:${taCol(x.q)}">${x.q != null ? Math.round(x.q) + ' %' : '–'}</b></td>`).join('')}<td colspan="2"></td></tr>`;
}
function taBars(a, d) {
  const qs = taQuote(d, studentsOf(a.classId));
  return qs.map((x) => `<div class="pp-hbar"><span>${esc(x.t.t)}</span><div class="pp-hbar-b"><i style="width:${Math.max(2, Math.round(x.q || 0))}%;background:${taCol(x.q)}"></i></div><b>${x.q != null ? Math.round(x.q) + ' %' : '–'}</b></div>`).join('');
}

App.def('/pro/aufgaben', () => PP.page('aufgaben', () => {
  const p = PP.st();
  const fc = App.ppTaC || '';
  const list = S.assessments.filter((a) => cls(a.classId) && !cls(a.classId).archived);
  let h = `<div class="pp-intro">${icon('list-checks')}<div><b>Punkte je Aufgabe</b><span>Trage die Punkte je Aufgabe ein: Summe und Note rechnet die App. Die Lösungsquote zeigt, welche Aufgaben die Klasse noch einmal üben sollte.</span></div></div>`;
  if (!list.length) return { html: h + UI.empty('award', 'Lege zuerst einen Leistungsnachweis an, z. B. eine Klassenarbeit.', '<button class="btn btn-primary" data-nav="/classes">Zu den Klassen</button>') };
  const classes = activeClasses().filter((c) => list.some((a) => a.classId === c.id));
  if (classes.length > 1) h += UI.chips(classes.map((c) => ({ v: c.id, l: c.name, c: classColor(c) })), fc, 'pp-ta-c', { all: 'Alle' });
  const sorted = list.filter((a) => !fc || a.classId === fc).sort((a, b) => (p.ta[b.id] ? 1 : 0) - (p.ta[a.id] ? 1 : 0) || String(b.date || '').localeCompare(String(a.date || '')));
  h += `<div class="card pad0"><div class="list">${sorted.slice(0, 80).map((a) => {
    const d = p.ta[a.id];
    const c = cat(a.catId) || {};
    return `<div class="li" data-nav="/pro/aufgaben/${a.id}"><div class="li-ic set-ic" style="--lc:${c.color || classColor(cls(a.classId))}">${icon(c.exam ? 'file-text' : 'award')}</div><div class="li-main"><div class="li-t">${esc(a.title)}</div><div class="li-s">${esc(cName(a.classId))}${a.subjectId ? ' · ' + esc(subName(a.subjectId)) : ''}${a.date ? ' · ' + esc(fmtD(a.date)) : ''}</div></div>
      <div class="li-end">${d && d.tasks.length ? `<span class="badge acc">${plural(d.tasks.length, 'Aufgabe', 'Aufgaben')}</span>` : ''}${icon('chevron-right', 'chev')}</div></div>`;
  }).join('')}</div></div>`;
  return { html: h };
}));
A['pp-ta-c'] = (el) => { App.ppTaC = el.dataset.v; App.refresh(); };

App.def('/pro/aufgaben/:id', ({ id }) => PP.page('aufgaben', () => {
  const a = byId('assessments', id);
  if (!a || !cls(a.classId)) return { html: UI.empty('list-checks', 'Diesen Leistungsnachweis gibt es nicht mehr.') };
  const d = taData(a.id);
  const studs = studentsOf(a.classId);
  const gs = gsOf(a.classId);
  const title = a.title;
  const sub = [cName(a.classId), a.date ? fmtD(a.date) : ''].filter(Boolean).join(' · ');
  if (!d || !d.tasks.length) {
    return { title, sub, html: `<div class="pp-intro">${icon('list-checks')}<div><b>Aufgaben festlegen</b><span>Lege die Aufgaben mit ihren Punkten an, z. B. „1a; 4“, „1b; 6“, „2; 10“.${a.maxPoints ? ` Der Leistungsnachweis hat ${esc(fmtNumShort(a.maxPoints, 2))} Punkte.` : ''}</span></div></div>
      <button class="btn btn-primary btn-block" data-act="pp-ta-tasks" data-id="${a.id}">${icon('plus')}Aufgaben anlegen</button>
      <button class="btn btn-ghost btn-block" data-nav="/assessment/${a.id}">${icon('award')}Zum Leistungsnachweis</button>` };
  }
  const max = sum(d.tasks.map((t) => Number(t.max) || 0));
  const rows = studs.map((s) => [s, taRow(a, d, s.id)]);
  const complete = rows.filter(([, r]) => r.all);
  let h = PP.stats([{ v: `${complete.length}/${studs.length}`, l: 'vollständig' }, { v: fmtNumShort(max, 2), l: 'Punkte gesamt' }, { v: complete.length ? fmtNum(avg(complete.map(([, r]) => r.total)), 1) : '–', l: 'Ø Punkte' }, { v: complete.length ? fmtNum(avg(complete.map(([, r]) => r.v)), 1) : '–', l: 'Ø Note' }]);
  if (a.maxPoints && Math.abs(Number(a.maxPoints) - max) > 0.001) h += `<div class="banner warn">${icon('triangle-alert')}<div>Die Aufgaben ergeben <b>${esc(fmtNumShort(max, 2))} Punkte</b>, der Leistungsnachweis hat ${esc(fmtNumShort(a.maxPoints, 2))}. Beim Übernehmen gilt die Summe der Aufgaben.</div></div>`;
  h += `<div class="btn-row pp-2"><button class="btn btn-sm" data-act="pp-ta-apply" data-id="${a.id}">${icon('award')}Noten übernehmen</button><button class="btn btn-sm" data-act="pp-ta-tasks" data-id="${a.id}">${icon('pencil')}Aufgaben</button><button class="btn btn-sm" data-act="pp-ta-print" data-id="${a.id}">${icon('printer')}Drucken</button><button class="btn btn-sm" data-act="pp-ta-csv" data-id="${a.id}">${icon('file-down')}CSV</button></div>`;
  h += `<div class="tbl-wrap mt"><table class="tbl pp-ta"><thead><tr><th>Name</th>${d.tasks.map((t) => `<th>${esc(t.t)}<small>${esc(fmtNumShort(t.max, 2))}</small></th>`).join('')}<th>Σ<small>${esc(fmtNumShort(max, 2))}</small></th><th>Note</th></tr></thead>
    <tbody>${rows.map(([s, r]) => `<tr><td>${esc(sShort(s))}</td>${d.tasks.map((t) => { const v = ((d.pts || {})[s.id] || {})[t.id]; return `<td><input class="pp-pt" inputmode="decimal" enterkeyhint="next" value="${v != null ? esc(fmtNumShort(v, 2)) : ''}" data-change="pp-ta-pt" data-a="${a.id}" data-s="${s.id}" data-t="${t.id}" aria-label="${esc(sShort(s))}, ${esc(t.t)}"></td>`; }).join('')}
      <td id="pp-ta-sum-${s.id}">${r.filled ? esc(fmtNumShort(r.total, 2)) : ''}</td><td id="pp-ta-g-${s.id}">${r.all ? gradeBadge(gs, r.v) : ''}</td></tr>`).join('')}</tbody>
    <tfoot id="pp-ta-foot">${taFoot(a, d)}</tfoot></table></div>`;
  h += `<div class="section-title">${icon('chart-column')}Lösungsquote je Aufgabe</div><div class="card"><div class="pp-bars" id="pp-ta-bars">${taBars(a, d)}</div>
    <p class="muted small" style="margin:10px 0 0">Unter 50 % (rot): Diese Aufgabe sollte die Klasse noch einmal üben.</p></div>`;
  return { title, sub, html: h };
}));

A['pp-ta-tasks'] = (el) => {
  const a = byId('assessments', el.dataset.id);
  if (!a) return;
  const p = PP.st();
  const d = p.ta[a.id];
  UI.form({
    title: 'Aufgaben und Punkte',
    fields: [{ k: 'tasks', label: 'Eine Aufgabe pro Zeile: Name; Punkte', type: 'textarea', rows: 8, hint: 'Beispiel: „1a; 4“. Nur eine Zahl pro Zeile geht auch – dann heißen die Aufgaben A1, A2, …' }],
    values: { tasks: d && d.tasks.length ? d.tasks.map((t) => `${t.t}; ${fmtNumShort(t.max, 2)}`).join('\n') : '' },
    onSave: (v) => {
      const lines = String(v.tasks || '').split('\n').map((x) => x.trim()).filter(Boolean);
      const tasks = [];
      for (const [i, line] of lines.entries()) {
        const m = /^(.*?)[;:\t]\s*(\d+(?:[.,]\d+)?)\s*(?:P\.?|Punkte)?$/i.exec(line) || /^()(\d+(?:[.,]\d+)?)$/.exec(line);
        if (!m) { UI.toast(`Zeile ${i + 1}: Punkte fehlen (z. B. „1a; 4“)`, { type: 'err' }); return false; }
        const max = parseNum(m[2]);
        if (!(max > 0)) { UI.toast(`Zeile ${i + 1}: Punkte müssen größer als 0 sein`, { type: 'err' }); return false; }
        const old = d && d.tasks[i];
        tasks.push({ id: old ? old.id : uid(), t: m[1].trim() || `A${i + 1}`, max });
      }
      if (!tasks.length) { UI.toast('Mindestens eine Aufgabe eintragen', { type: 'err' }); return false; }
      p.ta[a.id] = { tasks, pts: (d && d.pts) || {} };
      save(); App.refresh();
      return true;
    },
  });
};
A['pp-ta-pt'] = (el) => {
  const a = byId('assessments', el.dataset.a);
  const d = a && taData(a.id);
  const t = d && d.tasks.find((x) => x.id === el.dataset.t);
  if (!t) return;
  const raw = String(el.value).trim();
  const v = raw === '' ? null : parseNum(raw);
  if (raw !== '' && (v == null || v < 0 || v > Number(t.max))) { el.classList.add('invalid'); UI.toast(`${t.t}: 0 bis ${fmtNumShort(t.max, 2)} Punkte`, { type: 'err' }); return; }
  el.classList.remove('invalid');
  d.pts = d.pts || {};
  const row = (d.pts[el.dataset.s] = d.pts[el.dataset.s] || {});
  if (v == null) delete row[t.id]; else row[t.id] = v;
  save();
  const r = taRow(a, d, el.dataset.s);
  const sumEl = document.getElementById('pp-ta-sum-' + el.dataset.s);
  const gEl = document.getElementById('pp-ta-g-' + el.dataset.s);
  if (sumEl) sumEl.textContent = r.filled ? fmtNumShort(r.total, 2) : '';
  if (gEl) gEl.innerHTML = r.all ? gradeBadge(gsOf(a.classId), r.v) : '';
  const foot = document.getElementById('pp-ta-foot');
  if (foot) foot.innerHTML = taFoot(a, d);
  const bars = document.getElementById('pp-ta-bars');
  if (bars) bars.innerHTML = taBars(a, d);
};
A['pp-ta-apply'] = async (el) => {
  const a = byId('assessments', el.dataset.id);
  const d = a && taData(a.id);
  if (!d) return;
  const rows = studentsOf(a.classId).map((s) => [s, taRow(a, d, s.id)]).filter(([, r]) => r.all);
  if (!rows.length) { UI.toast('Noch niemand hat alle Aufgaben eingetragen', { type: 'err' }); return; }
  const max = sum(d.tasks.map((t) => Number(t.max) || 0));
  const had = rows.filter(([s]) => a.grades && a.grades[s.id] && a.grades[s.id].v != null).length;
  if (!(await UI.confirm(`${plural(rows.length, 'Ergebnis', 'Ergebnisse')} mit ${fmtNumShort(max, 2)} Punkten in „${esc(a.title)}“ übernehmen?${had ? ` <b>${plural(had, 'Note wird', 'Noten werden')} ersetzt.</b>` : ''}`, { ok: 'Übernehmen' }))) return;
  a.maxPoints = max;
  a.grades = a.grades || {};
  rows.forEach(([s, r]) => { a.grades[s.id] = { ...(a.grades[s.id] || {}), p: r.total, v: r.v }; });
  save(); App.refresh();
  UI.toast('Punkte und Noten übernommen ✓');
};
function taTable(a, d) {
  const gs = gsOf(a.classId);
  const studs = studentsOf(a.classId);
  const qs = taQuote(d, studs);
  const max = sum(d.tasks.map((t) => Number(t.max) || 0));
  return [['Name', ...d.tasks.map((t) => `${t.t} (${fmtNumShort(t.max, 2)})`), `Summe (${fmtNumShort(max, 2)})`, 'Note'],
    ...studs.map((s) => { const r = taRow(a, d, s.id); const pts = (d.pts || {})[s.id] || {}; return [sNameRev(s), ...d.tasks.map((t) => (pts[t.id] != null ? fmtNumShort(pts[t.id], 2) : '')), r.filled ? fmtNumShort(r.total, 2) : '', r.all ? gs.format(r.v) : '']; }),
    ['Lösungsquote', ...qs.map((x) => (x.q != null ? Math.round(x.q) + ' %' : '')), '', '']];
}
A['pp-ta-print'] = (el) => {
  const a = byId('assessments', el.dataset.id);
  const d = a && taData(a.id);
  if (!d) return;
  const rows = taTable(a, d);
  Print.show(`Aufgabenanalyse – ${a.title} (${cName(a.classId)})`, `<table>${rows.map((r, i) => `<tr>${r.map((c) => (i === 0 || i === rows.length - 1 ? `<th>${esc(c)}</th>` : `<td>${esc(c)}</td>`)).join('')}</tr>`).join('')}</table>`, { landscape: d.tasks.length > 6 });
};
A['pp-ta-csv'] = (el) => {
  const a = byId('assessments', el.dataset.id);
  const d = a && taData(a.id);
  if (d) Files.csv(`Aufgabenanalyse-${cName(a.classId)}-${a.title}.csv`.replace(/[\\/:*?"<>|]+/g, '-'), taTable(a, d));
};

// ================================================================== 5. Konferenz-Liste
function konfData(c, term) {
  const [from, to] = termRange(term === 'year' ? null : term);
  const gs = gsOf(c.id);
  const subs = subjectsOf(c.id).length ? subjectsOf(c.id) : [null];
  const notes = PP.st().konf[`${c.id}|${term}`] || {};
  const rows = studentsOf(c.id).map((s) => {
    const cells = subs.map((sub) => {
      const av = studentAverage(s.id, c.id, { subjectId: sub ? sub.id : undefined, from, to }).avg;
      const fin = ((S.finals || {})[`${c.id}|${sub ? sub.id : ''}|${term}`] || {})[s.id];
      return { av, fin, v: fin != null ? fin : av };
    });
    const at = attStats(s.id, { from, to });
    const fail = cells.filter((x) => x.v != null && gs.failing(x.v)).length;
    return { s, cells, at, fail, note: notes[s.id] || '' };
  });
  return { gs, subs, rows, from, to };
}
App.def('/pro/konferenz', () => PP.page('konferenz', () => {
  const c = PP.cls();
  if (!c) return { html: PP.noClass() };
  const term = App.ppKoT || (PP.term());
  const k = konfData(c, term);
  let h = PP.clsBar(c) + UI.seg([{ v: '1', l: '1. Halbjahr' }, { v: '2', l: '2. Halbjahr' }, { v: 'year', l: 'Schuljahr' }], term, 'pp-ko-t');
  if (!k.rows.length) return { html: h + PP.noClass() };
  const risk = k.rows.filter((r) => r.fail).length;
  const classAvg = avg(k.rows.flatMap((r) => r.cells.map((x) => x.v)).filter((v) => v != null));
  h += PP.stats([{ v: k.rows.length, l: 'Schüler:innen' }, { v: classAvg != null ? fmtNum(classAvg, 1) : '–', l: 'Ø Klasse' }, { v: risk, l: 'mit Defizit', c: risk ? '#dc2626' : '#16a34a' }, { v: sum(k.rows.map((r) => r.at.absent)), l: 'Fehlstunden' }]);
  h += `<div class="btn-row"><button class="btn btn-sm" data-act="pp-ko-print">${icon('printer')}Drucken</button><button class="btn btn-sm" data-act="pp-ko-csv">${icon('file-down')}CSV</button></div>`;
  h += `<div class="tbl-wrap mt"><table class="tbl pp-ko"><thead><tr><th>Name</th>${k.subs.map((sub) => `<th>${esc(sub ? (sub.short || sub.name) : 'Ø')}</th>`).join('')}<th>Fehlst.<small>unent.</small></th><th>Versp.</th><th>Hinweis</th></tr></thead><tbody>
    ${k.rows.map((r) => `<tr class="${r.fail ? 'pp-risk' : ''}"><td data-nav="/student/${r.s.id}">${esc(sShort(r.s))}</td>${r.cells.map((x) => `<td>${x.fin != null ? `<b>${esc(k.gs.format(x.fin))}</b>` : x.av != null ? `<span class="${k.gs.failing(x.av) ? 'pp-bad' : 'muted'}">${esc(fmtNum(x.av, 1))}</span>` : '·'}</td>`).join('')}
      <td>${r.at.absent}${r.at.f ? ` <small class="pp-bad">(${r.at.f})</small>` : ''}</td><td>${r.at.v || ''}</td>
      <td class="tap pp-note" data-act="pp-ko-note" data-s="${r.s.id}">${r.fail ? `<span class="badge red">${plural(r.fail, 'Defizit', 'Defizite')}</span> ` : ''}${r.note ? esc(r.note) : '<span class="muted">+</span>'}</td></tr>`).join('')}</tbody></table></div>
    <p class="muted small" style="margin:8px 4px">Fett: festgelegte Zeugnisnote · sonst Durchschnitt. Rot: nicht ausreichend. Fehlstunden mit unentschuldigten in Klammern. Tippe auf „Hinweis“ für eine Notiz zur Konferenz.</p>`;
  return { sub: `${c.name} · ${PP.termLabel(term)}`, html: h };
}));
A['pp-ko-t'] = (el) => { App.ppKoT = el.dataset.v; App.refresh(); };
A['pp-ko-note'] = async (el) => {
  const c = PP.cls();
  const s = stu(el.dataset.s);
  if (!c || !s) return;
  const term = App.ppKoT || PP.term();
  const key = `${c.id}|${term}`;
  const p = PP.st();
  const cur = (p.konf[key] || {})[s.id] || '';
  const v = await UI.prompt(`Hinweis: ${sShort(s)}`, { value: cur, ph: 'z. B. Versetzung gefährdet, Förderung Mathe, Lob', multiline: true, ok: 'Speichern' });
  if (v == null) return;
  p.konf[key] = p.konf[key] || {};
  if (v.trim()) p.konf[key][s.id] = v.trim(); else delete p.konf[key][s.id];
  save(); App.refresh();
};
function konfTable(c, term) {
  const k = konfData(c, term);
  return [['Name', ...k.subs.map((sub) => (sub ? sub.name : 'Durchschnitt')), 'Fehlstunden', 'davon unentschuldigt', 'Verspätungen', 'Defizite', 'Hinweis'],
    ...k.rows.map((r) => [sNameRev(r.s), ...r.cells.map((x) => (x.fin != null ? k.gs.format(x.fin) : x.av != null ? fmtNum(x.av, 1) : '')), r.at.absent, r.at.f, r.at.v, r.fail || '', r.note])];
}
A['pp-ko-print'] = () => {
  const c = PP.cls();
  if (!c) return;
  const term = App.ppKoT || PP.term();
  const rows = konfTable(c, term);
  Print.show(`Konferenz-Liste ${c.name} – ${PP.termLabel(term)}`, `<table>${rows.map((r, i) => `<tr>${r.map((x) => (i ? `<td>${esc(x)}</td>` : `<th>${esc(x)}</th>`)).join('')}</tr>`).join('')}</table>
    <p>Zeugnisnoten, sofern festgelegt – sonst Durchschnitt mit einer Nachkommastelle.</p>`, { landscape: true });
};
A['pp-ko-csv'] = () => {
  const c = PP.cls();
  if (!c) return;
  const term = App.ppKoT || PP.term();
  Files.csv(`Konferenz-${c.name}-${PP.termLabel(term)}.csv`.replace(/[\\/:*?"<>|\s]+/g, '-'), konfTable(c, term));
};

// ================================================================== 6. Elternsprechtag-Planer
function spSlots(sp) {
  const out = [];
  const len = Math.max(5, Number(sp.len) || 10);
  const a = tmin(sp.from), b = tmin(sp.to);
  if (a == null || b == null || b <= a) return out;
  const pa = tmin(sp.pFrom), pb = tmin(sp.pTo);
  for (let t = a; t + len <= b; t += len) {
    const pause = pa != null && pb != null && pb > pa && t < pb && t + len > pa;
    out.push({ k: mint(t), from: mint(t), to: mint(t + len), pause });
  }
  return out;
}
const spName = (x) => (x ? (x.sid && stu(x.sid) ? sName(stu(x.sid)) : x.name || '') : '');
App.def('/pro/sprechtag', () => PP.page('sprechtag', () => {
  const sp = PP.st().sp;
  let h = `<div class="pp-intro">${icon('messages-square')}<div><b>Elternsprechtag in Ruhe planen</b><span>Zeitfenster festlegen, Familien eintragen, Einladung kopieren und Terminzettel drucken – mit Ablaufplan für den Tag.</span></div></div>`;
  if (!sp || !sp.date) return { html: h + `<button class="btn btn-primary btn-block" data-act="pp-sp-setup">${icon('calendar-plus')}Sprechtag planen</button>` };
  const slots = spSlots(sp);
  const used = slots.filter((x) => !x.pause && sp.slots && sp.slots[x.k] && spName(sp.slots[x.k]));
  const free = slots.filter((x) => !x.pause).length - used.length;
  h = UI.stats([{ v: used.length, l: 'Gespräche' }, { v: free, l: 'frei', c: free ? '#16a34a' : '#dc2626' }, { v: `${sp.len} Min.`, l: 'je Gespräch' }]);
  h += `<div class="card"><dl class="kv"><dt>Datum</dt><dd>${esc(fmtDL(sp.date))}${sp.date < today() ? ' <span class="badge">vorbei</span>' : ''}</dd><dt>Zeit</dt><dd>${esc(sp.from)}–${esc(sp.to)} Uhr${sp.pFrom && sp.pTo ? ` · Pause ${esc(sp.pFrom)}–${esc(sp.pTo)}` : ''}</dd>${sp.room ? `<dt>Raum</dt><dd>${esc(sp.room)}</dd>` : ''}${sp.classId && cls(sp.classId) ? `<dt>Klasse</dt><dd>${esc(cName(sp.classId))}</dd>` : ''}</dl>
    <div class="btn-row mt"><button class="btn btn-sm" data-act="pp-sp-invite">${icon('send')}Einladung</button><button class="btn btn-sm" data-act="pp-sp-print">${icon('printer')}Drucken</button><button class="btn btn-sm" data-act="pp-sp-cal">${icon('calendar-plus')}Kalender</button><button class="btn btn-sm" data-act="pp-sp-setup">${icon('pencil')}Ändern</button></div></div>`;
  h += `<div class="card pad0"><div class="list">${slots.map((x) => {
    if (x.pause) return `<div class="li pp-slot pause"><b class="pp-time">${x.from}</b><div class="li-main"><div class="li-t muted">Pause</div></div></div>`;
    const e = (sp.slots || {})[x.k];
    const n = spName(e);
    const s = e && e.sid ? stu(e.sid) : null;
    return `<div class="li pp-slot tap" data-act="pp-sp-slot" data-k="${x.k}"><b class="pp-time">${x.from}</b>${n ? (s ? UI.avatar(s) : `<span class="av">${icon('users')}</span>`) : ''}<div class="li-main"><div class="li-t ${n ? '' : 'muted'}">${n ? esc(n) : 'frei'}</div><div class="li-s">${x.from}–${x.to}${e && e.note ? ' · ' + esc(e.note) : ''}</div></div>${n ? '' : `<span class="badge green">${icon('plus')}eintragen</span>`}</div>`;
  }).join('')}</div></div>
  <button class="btn btn-ghost btn-block danger mt" data-act="pp-sp-reset">${icon('trash-2')}Neuen Sprechtag planen</button>`;
  return { sub: fmtDW(sp.date), html: h };
}));
A['pp-sp-setup'] = () => {
  const p = PP.st();
  const sp = p.sp || null;
  const c = PP.cls();
  UI.form({
    title: sp ? 'Sprechtag ändern' : 'Sprechtag planen',
    fields: [
      { k: 'date', label: 'Datum', type: 'date', req: true },
      { k: 'from', label: 'Von', type: 'time', half: true, req: true },
      { k: 'to', label: 'Bis', type: 'time', half: true, req: true },
      { k: 'len', label: 'Minuten je Gespräch', type: 'seg', opts: [5, 10, 15, 20, 30].map((n) => ({ v: String(n), l: String(n) })) },
      { k: 'pFrom', label: 'Pause von (optional)', type: 'time', half: true },
      { k: 'pTo', label: 'Pause bis', type: 'time', half: true },
      { k: 'room', label: 'Raum', ph: 'z. B. Raum 204', half: true },
      { k: 'classId', label: 'Klasse', type: 'select', half: true, opts: [{ v: '', l: 'Alle Klassen' }, ...activeClasses().map((x) => ({ v: x.id, l: x.name }))] },
    ],
    values: sp ? { ...sp, len: String(sp.len) } : { date: addDays(today(), 14), from: '15:00', to: '18:00', len: '10', classId: c ? c.id : '' },
    submit: sp ? 'Speichern' : 'Planen',
    onSave: (v) => {
      if (tmin(v.to) <= tmin(v.from)) { UI.toast('„Bis“ muss nach „Von“ liegen', { type: 'err' }); return false; }
      if ((v.pFrom && !v.pTo) || (!v.pFrom && v.pTo) || (v.pFrom && tmin(v.pTo) <= tmin(v.pFrom))) { UI.toast('Bitte Pause mit Anfang und Ende eintragen', { type: 'err' }); return false; }
      const next = { ...(sp || {}), date: v.date, from: v.from, to: v.to, len: Number(v.len) || 10, pFrom: v.pFrom || '', pTo: v.pTo || '', room: v.room || '', classId: v.classId || '', slots: (sp && sp.slots) || {} };
      const keys = new Set(spSlots(next).filter((x) => !x.pause).map((x) => x.k));
      const lost = Object.keys(next.slots).filter((k) => !keys.has(k) && spName(next.slots[k]));
      if (lost.length) UI.toast(`${plural(lost.length, 'Termin passt', 'Termine passen')} nicht mehr in die neuen Zeiten – bitte neu eintragen`, { type: 'err', ms: 5000 });
      lost.forEach((k) => { delete next.slots[k]; });
      p.sp = next; save(); App.refresh();
      return true;
    },
  });
};
A['pp-sp-slot'] = async (el) => {
  const sp = PP.st().sp;
  if (!sp) return;
  const k = el.dataset.k;
  sp.slots = sp.slots || {};
  const e = sp.slots[k];
  if (e && spName(e)) {
    const s = e.sid ? stu(e.sid) : null;
    UI.menu(`${k} Uhr · ${spName(e)}`, [
      { l: e.note ? 'Notiz ändern' : 'Notiz hinzufügen', i: 'pencil', fn: async () => { const n = await UI.prompt('Notiz zum Gespräch', { value: e.note || '', ph: 'z. B. Thema Mathe, mit Dolmetscher', ok: 'Speichern' }); if (n != null) { e.note = n.trim(); save(); App.refresh(); } } },
      ...(s ? [{ l: 'Schülerbericht drucken', s: 'Noten, Fehlzeiten, Beobachtungen', i: 'printer', fn: () => printStudentReport(s) }, { l: 'Zur Schülerseite', i: 'user', fn: () => App.navigate('/student/' + s.id) }] : []),
      { l: 'Termin freigeben', i: 'x', danger: true, fn: () => { delete sp.slots[k]; save(); App.refresh(); UI.toast('Termin freigegeben'); } },
    ]);
    return;
  }
  const taken = new Set(Object.values(sp.slots).map((x) => x && x.sid).filter(Boolean));
  const classes = sp.classId && cls(sp.classId) ? [cls(sp.classId)] : activeClasses();
  const studs = classes.flatMap((c) => studentsOf(c.id)).filter((s) => !taken.has(s.id));
  const v = await UI.menu(`${k} Uhr – wer kommt?`, [{ l: 'Name eingeben', s: 'z. B. Familie aus einer anderen Klasse', i: 'pencil', v: '__name' }, ...studs.map((s) => ({ l: sName(s), s: classes.length > 1 ? cName(s.classId) : '', i: 'user', v: s.id }))]);
  if (v == null) return;
  if (v === '__name') {
    const n = await UI.prompt('Wer kommt?', { ph: 'z. B. Familie Yilmaz', ok: 'Eintragen' });
    if (!n || !n.trim()) return;
    sp.slots[k] = { name: n.trim(), note: '' };
  } else sp.slots[k] = { sid: v, note: '' };
  save(); Native.call('vibrate', 15); App.refresh();
};
A['pp-sp-invite'] = () => {
  const sp = PP.st().sp;
  if (!sp) return;
  const free = spSlots(sp).filter((x) => !x.pause && !spName((sp.slots || {})[x.k])).map((x) => x.from);
  const text = `Liebe Eltern${sp.classId && cls(sp.classId) ? ' der Klasse ' + cName(sp.classId) : ''},\n\nam ${fmtDL(sp.date)} ist Elternsprechtag. Ich biete Gespräche von ${sp.from} bis ${sp.to} Uhr an${sp.room ? ' (' + sp.room + ')' : ''}, jeweils ${sp.len} Minuten.\n\n${free.length ? `Noch freie Zeiten: ${free.join(', ')} Uhr.\n\nBitte teilen Sie mir Ihren Wunschtermin mit – ich bestätige ihn dann.` : 'Alle Zeiten sind vergeben. Melden Sie sich gern für einen anderen Termin.'}\n\nViele Grüße\n${PP.me()}`;
  PP.textModal('Einladung zum Elternsprechtag', text, 'Mit den freien Zeiten – zum Kopieren in den Elternbrief, die Eltern-Gruppe oder Schulplan Kids.');
};
A['pp-sp-print'] = async () => {
  const sp = PP.st().sp;
  if (!sp) return;
  const what = await UI.menu('Drucken', [{ l: 'Ablaufplan', s: 'Alle Zeiten mit Platz für Notizen', i: 'list', v: 'plan' }, { l: 'Terminzettel', s: 'Ein Zettel je Familie zum Ausschneiden', i: 'file-text', v: 'slips' }]);
  if (!what) return;
  const slots = spSlots(sp);
  if (what === 'plan') {
    Print.show(`Elternsprechtag ${fmtDL(sp.date)}`, `<p>${esc(sp.from)}–${esc(sp.to)} Uhr${sp.room ? ' · ' + esc(sp.room) : ''}</p><table><tr><th style="width:12%">Zeit</th><th style="width:28%">Familie</th><th style="width:20%">Notiz</th><th>Gesprächsnotizen</th></tr>
      ${slots.map((x) => (x.pause ? `<tr><td>${x.from}</td><td colspan="3"><i>Pause</i></td></tr>` : `<tr><td>${x.from}–${x.to}</td><td>${esc(spName((sp.slots || {})[x.k]))}</td><td>${esc(((sp.slots || {})[x.k] || {}).note || '')}</td><td style="height:34px"></td></tr>`)).join('')}</table>`);
    return;
  }
  const list = slots.filter((x) => !x.pause && spName((sp.slots || {})[x.k]));
  if (!list.length) { UI.toast('Noch keine Termine vergeben', { type: 'err' }); return; }
  Print.show(`Terminzettel Elternsprechtag ${fmtD(sp.date)}`, list.map((x) => {
    const e = sp.slots[x.k];
    const s = e.sid ? stu(e.sid) : null;
    return `<div class="pp-slip"><b>Einladung zum Elternsprechtag</b><br>${s ? `Für die Eltern von <b>${esc(sName(s))}</b> (${esc(cName(s.classId))})` : `Für <b>${esc(e.name)}</b>`}<br>
      <b>${esc(fmtDL(sp.date))} · ${x.from}–${x.to} Uhr</b>${sp.room ? ' · ' + esc(sp.room) : ''} · bei ${esc(PP.me())}<br><small>Bitte kommen Sie pünktlich. Falls Sie den Termin nicht wahrnehmen können, geben Sie bitte kurz Bescheid.</small></div>`;
  }).join(''));
};
A['pp-sp-cal'] = () => {
  const sp = PP.st().sp;
  if (!sp) return;
  const n = spSlots(sp).filter((x) => !x.pause && spName((sp.slots || {})[x.k])).length;
  let ev = sp.eventId ? S.events.find((e) => e.id === sp.eventId) : null;
  const data = { title: 'Elternsprechtag', type: 'sprechtag', date: sp.date, time: sp.from, place: sp.room || '', notes: `${sp.from}–${sp.to} Uhr · ${plural(n, 'Gespräch', 'Gespräche')} geplant (Schulplan Pro)` };
  if (sp.classId && cls(sp.classId)) data.classId = sp.classId;
  const had = !!ev;
  if (ev) Object.assign(ev, data);
  else { ev = { id: uid(), remind: '60', ...data }; S.events.push(ev); sp.eventId = ev.id; }
  save();
  UI.toast(had ? 'Kalender-Eintrag aktualisiert ✓' : 'Im Kalender eingetragen ✓');
};
A['pp-sp-reset'] = async () => {
  if (!(await UI.confirm('Alle Termine dieses Sprechtags löschen und neu planen? Ein Kalender-Eintrag bleibt erhalten.', { danger: true, ok: 'Neu planen' }))) return;
  PP.st().sp = null; save(); App.refresh();
};
