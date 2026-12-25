/* Schulplan Max – Fragen an Eltern und Kinder (Nr. 20–22): Zustimmung mit Unterschrift, Elternsprechtag mit Terminwahl, Umfragen.
   Die Frage geht mit einer Nachricht an Schulplan Kids, die Antwort kommt verschlüsselt zurück und trägt sich selbst ein.
   Wer Schulplan Kids nicht hat, bekommt einen Zettel; diese Antworten tippt die Lehrkraft an.
   Gegenstück in Schulplan Kids: js/kids-ask.js. Gemeinsam: askSlots, askSignSVG, KidsHub.ask und onAnswer in js/kids-link.js. */
'use strict';

const ASK_KINDS = {
  ja: { l: 'Zustimmung', t: 'Zustimmung und Unterschrift', i: 'signature', nav: '/mx/fragen/ja', s: 'Eltern tippen auf Ja oder Nein und unterschreiben mit dem Finger' },
  wahl: { l: 'Umfrage', t: 'Umfragen', i: 'vote', nav: '/mx/fragen/wahl', s: 'Fragen stellen, das Ergebnis zählt sich selbst' },
  termin: { l: 'Sprechtag', t: 'Elternsprechtag', i: 'calendar-clock', nav: '/mx/sprechtag', s: 'Eltern suchen sich ihre Zeit selbst aus' },
};
// Vorlagen: n Überschrift, x Text, y/no Antworten, o Umfrage-Antworten
const ASK_TPL = {
  ja: [
    { l: 'Ausflug', i: 'bus', trip: 1 },
    { l: 'Fotos', i: 'camera', n: 'Dürfen wir Fotos machen?', x: 'Im Unterricht und auf Ausflügen machen wir manchmal Fotos und zeigen sie in der Klasse. Darf Ihr Kind darauf zu sehen sein? Sie können Ihre Zustimmung jederzeit zurücknehmen.', y: 'Ja, das ist in Ordnung', no: 'Nein, bitte nicht', sign: 1 },
    { l: 'Allein nach Hause', i: 'footprints', n: 'Darf Ihr Kind allein nach Hause gehen?', x: 'Wenn der Unterricht früher endet, darf Ihr Kind dann allein nach Hause gehen?', y: 'Ja, das darf es', no: 'Nein, es wird abgeholt', sign: 1, free: 1 },
    { l: 'Schwimmen', i: 'waves', n: 'Schwimmunterricht', x: 'Bald beginnt der Schwimmunterricht. Darf Ihr Kind mitmachen? Schreiben Sie bitte dazu, ob es schon schwimmen kann und ob wir etwas wissen müssen.', y: 'Ja, es darf mitmachen', no: 'Nein', sign: 1, free: 1 },
    { l: 'Nur gelesen', i: 'eye', n: 'Bitte lesen', x: '', y: 'Ich habe es gelesen', no: '' },
    { l: 'Eigene Frage', i: 'pencil', n: '', x: '', y: 'Ja, ich stimme zu', no: 'Nein', sign: 1 },
  ],
  wahl: [
    { l: 'Elternabend', i: 'calendar', n: 'Wann passt Ihnen der Elternabend?', x: 'Tippen Sie bitte alle Tage an, an denen Sie können.', days: 1, multi: 1 },
    { l: 'Wer hilft mit?', i: 'heart-handshake', n: 'Wer kann beim Klassenfest helfen?', x: '', o: ['Aufbauen', 'Kuchen backen', 'Verkaufen', 'Aufräumen', 'Diesmal leider nicht'], multi: 1, free: 1 },
    { l: 'Wohin fahren wir?', i: 'bus', n: 'Wohin soll unser Ausflug gehen?', x: '', o: ['Zoo', 'Schwimmbad', 'Museum', 'Wandern'], kid: 1 },
    { l: 'Wie war es?', i: 'message-square-text', n: 'Wie zufrieden sind Sie?', x: 'Ihre Antwort wird ohne Namen ausgewertet.', o: ['Sehr zufrieden', 'Zufrieden', 'Es geht so', 'Nicht zufrieden'], anon: 1, free: 1 },
    { l: 'Eigene Umfrage', i: 'pencil', n: '', x: '', o: ['Ja', 'Nein'] },
  ],
};

const MxAsk = {
  f: '', sel: '', got: [],
  st: () => Max.part('asks', { list: [] }),
  get: (id) => MxAsk.st().list.find((a) => a.id === id),
  kids: (a) => (a.only && a.only.length ? a.only.map(stu).filter(Boolean) : a.cids.flatMap((c) => studentsOf(c))),
  conn: (l) => l.filter((s) => MxLetter.on(s)),
  miss: (a) => MxAsk.kids(a).filter((s) => !a.ans[s.id]),
  last: (a) => (a.k === 'termin' ? a.z[a.z.length - 1][0] : ''),
  over: (a) => !!a.done || (a.k === 'termin' && MxAsk.last(a) < today()),
  late: (a) => !MxAsk.over(a) && !!a.due && a.due < today(),
  names: (a) => a.cids.map((c) => cName(c)).join(', '),
  color: (a) => (a.cids.length === 1 && cls(a.cids[0]) ? classColor(cls(a.cids[0])) : '#52607a'),
  // ------------------------------------------------ Was Schulplan Kids bekommt
  payload(a) {
    const q = { i: a.id, k: a.k }, off = a.done ? addDays(a.done, -1) : a.due; if (off) q.d = off; if (a.free) q.f = 1;
    if (a.k === 'ja') { q.o = a.no ? [a.yes, a.no] : [a.yes]; if (a.sign) q.s = 1; }
    if (a.k === 'wahl') { q.o = a.opts; if (a.multi) q.m = 1; if (a.anon) q.n = 1; }
    if (a.k === 'termin') { q.z = a.z; q.l = a.len; q.x = [...new Set([...Object.keys(a.off).map(Number), ...Object.values(a.plan)])].sort((x, y) => x - y); if (a.room) q.r = a.room; }
    return q;
  },
  // ------------------------------------------------ Sprechtag: Zeiten
  slots: (a) => askSlots(a.z, a.len),
  slot: (a, i) => MxAsk.slots(a).find((s) => s.i === i),
  when: (s) => (s ? `${fmtDW(s.d)}, ${askMin(s.m)} Uhr` : ''),
  at: (a, i) => Object.keys(a.plan).find((sid) => a.plan[sid] === i) || '',
  wish: (a, sid) => { const r = a.ans[sid]; return r && Array.isArray(r.v) ? r.v : []; },
  // Wunsch erfüllen. Ist er vergeben, rückt jemand mit zweitem Wunsch weiter, solange dessen Termin noch nicht bestätigt ist.
  place(a, sid, seen = new Set()) {
    for (const i of MxAsk.wish(a, sid)) { if (a.off[i] || seen.has(i)) continue; seen.add(i); const h = MxAsk.at(a, i); if (!h || h === sid) { a.plan[sid] = i; return true; } if (a.sure[h] == null && MxAsk.wish(a, h).includes(i) && MxAsk.place(a, h, seen)) { a.plan[sid] = i; return true; } }
    return false;
  },
  near(a, sid) { const w = MxAsk.slot(a, MxAsk.wish(a, sid)[0]), f = MxAsk.slots(a).filter((s) => !a.off[s.i] && !MxAsk.at(a, s.i)); return w ? sortBy(f, (s) => (s.d === w.d ? 0 : 5000) + Math.abs(s.m - w.m))[0] : f[0]; },
  // ------------------------------------------------ Antworten eintragen
  clean(a, v) {
    if (a.k === 'ja') return v ? 1 : 0; const l = [...new Set((Array.isArray(v) ? v : []).map(Number))];
    if (a.k === 'wahl') { const o = l.filter((i) => a.opts[i] != null); return a.multi ? o : o.slice(0, 1); }
    const n = MxAsk.slots(a).length; return l.filter((i) => i >= 0 && i < n).slice(0, 2);
  },
  take(a, sid, r) {
    const old = a.ans[sid]; r.v = MxAsk.clean(a, r.v);
    if (a.anon) { if (old) return false; r.v.forEach((i) => { a.cnt[i] = (a.cnt[i] || 0) + 1; }); if (r.c) a.say.splice(Math.floor(Math.random() * (a.say.length + 1)), 0, r.c); a.ans[sid] = { id: r.id, at: r.at, h: r.h }; return true; }
    a.ans[sid] = r;
    if (a.k === 'termin') { const had = a.plan[sid]; if (!r.v.includes(had)) { delete a.plan[sid]; MxAsk.place(a, sid); } }
    const t = a.trip && typeof MxTrip !== 'undefined' && MxTrip.get(a.trip);
    if (t) { if (r.v) { t.ok[sid] = today(); delete t.no[sid]; } else { t.no[sid] = 1; delete t.ok[sid]; t.rooms.forEach((x) => { x.l = x.l.filter((y) => y !== sid); }); } if (r.c && !t.hint[sid]) t.hint[sid] = r.c; }
    return true;
  },
  clear(a, sid) { if (a.anon) return; delete a.ans[sid]; delete a.plan[sid]; delete a.sure[sid]; const t = a.trip && MxTrip.get(a.trip); if (t) { delete t.ok[sid]; delete t.no[sid]; } },
  words(a, r) { if (!r || a.anon) return r ? 'hat geantwortet' : ''; if (a.k === 'ja') return r.v ? a.yes : a.no || 'Nein'; if (a.k === 'wahl') return r.v.map((i) => a.opts[i]).join(', ') || 'Nichts davon'; return r.v.length ? r.v.map((i) => MxAsk.when(MxAsk.slot(a, i))).join(', sonst ') : 'Kann leider nicht'; },
  arrived() {
    const g = MxAsk.got.splice(0), a = g.length && MxAsk.get(g[g.length - 1][0]); if (!a) return; const n = new Set(g.map((x) => x[1])).size, s = stu(g[g.length - 1][1]), r = a.ans[s && s.id];
    MxAsk.sel = n === 1 && s ? s.id : ''; MxAsk.f = ''; save(); Native.call('vibrate', 60);
    if (App.path === '/mx/umfrage/' + a.id) App.render(false); else if (!UI.stack.length) App.navigate('/mx/umfrage/' + a.id);
    UI.toast(n > 1 ? `${n} Antworten eingetragen` : a.anon ? 'Eine Antwort eingetragen' : `${s ? sName(s) : 'Antwort'}: ${MxAsk.words(a, r)}`, { ms: 4200 });
  },
  // ------------------------------------------------ Senden
  text(a) { return a.k === 'termin' ? [a.x, a.z.map(([d, s, e]) => `${fmtDL(d)}, ${askMin(s)} bis ${askMin(e)} Uhr`).join('\n'), a.room ? `Ort: ${a.room}` : '', `Ein Gespräch dauert ${a.len} Minuten. Bitte suchen Sie sich eine Zeit aus.`].filter(Boolean).join('\n\n') : a.x; },
  // Eine Nachricht pro Klasse; danach zeigt Schulplan nacheinander, wie sie verschickt wird
  async send(a, who, how) {
    // Frist vorbei: Schulplan Kids nimmt dann keine Antwort mehr an, also zuerst eine neue wählen
    if (MxAsk.late(a)) { const end = MxAsk.last(a), l = [1, 3, 7].map((n) => addDays(today(), n)).filter((d) => !end || d <= end), d = l.length ? await UI.menu('Bis wann sollen sie antworten?', l.map((x) => ({ l: fmtDL(x).replace(/ \d{4}$/, ''), i: 'calendar', v: x }))) : end; if (!d) return false; a.due = d; save(); await new Promise((r) => setTimeout(r, 250)); }
    const q = [];
    a.cids.forEach((c) => {
      const all = MxAsk.conn(MxAsk.kids(a).filter((s) => s.classId === c)), l = who ? all.filter((s) => who.includes(s.id)) : all; if (!l.length) return;
      const k = KidsHub.cls(c, true), m = { id: uid(), ty: a.k === 'termin' ? 'termin' : 'info', t: (how === 'neu' ? 'Erinnerung: ' : '') + a.n, x: MxAsk.text(a), at: Date.now(), ud: a.due || MxAsk.last(a) || '', ut: '', to: who || (a.only && a.only.length) ? l.map((s) => s.id) : [], a: a.to === 'kind' ? '' : 'eltern', created: Date.now(), reply: '', ask: a.id }; k.msgs = k.msgs || []; k.msgs.unshift(m); q.push([c, [m.id]]);
    });
    if (!q.length) return false; a.sent = a.sent || today(); a.told = today(); save(); MxAsk.run(q); return true;
  },
  run(q) { const n = q.shift(); if (n) KidsHub.sendMsg(n[0], n[1], { onClose: () => setTimeout(() => MxAsk.run(q), 300) }); else App.render(false); },
  // Feste Termine bestätigen: jedes Kind bekommt nur den eigenen
  sure(a) {
    const l = Object.keys(a.plan).filter((sid) => a.sure[sid] !== a.plan[sid] && stu(sid)), by = {}, paper = [];
    l.forEach((sid) => { const s = stu(sid), i = a.plan[sid], z = MxAsk.slot(a, i); a.sure[sid] = i; if (!MxLetter.on(s)) { paper.push(s); return; } const k = KidsHub.cls(s.classId, true); k.msgs = (k.msgs || []).filter((m) => !(m.ask === a.id && m.fix != null && (m.to || []).includes(sid))); const m = { id: uid(), ty: 'termin', t: a.n, x: `Ihr Termin: ${fmtDL(z.d)}, ${askMin(z.m)} Uhr${a.room ? `, ${a.room}` : ''}.`, at: Date.now(), ud: z.d, ut: '', to: [sid], a: 'eltern', created: Date.now(), reply: '', ask: a.id, fix: i }; k.msgs.unshift(m); (by[s.classId] = by[s.classId] || []).push(m.id); });
    save(); App.render(false); const q = Object.entries(by); if (q.length) MxAsk.run(q); if (paper.length) UI.toast(`${paper.map((s) => s.firstName || sName(s)).slice(0, 3).join(', ')}${paper.length > 3 ? ` und ${paper.length - 3} weitere` : ''}: bitte selbst Bescheid geben`, { ms: 5500 }); else if (!q.length) UI.toast('Alle Termine sind bestätigt');
  },
  // Zettel für alle, die Schulplan Kids nicht haben
  paper(a, l) {
    const L = MxLetter.make('leer', [...a.cids]), ids = new Set(l.map((s) => s.id)), kid = a.to === 'kind';
    Object.assign(L, { t: `Zettel: ${a.n}`, subj: a.n, slip: true, off: Object.fromEntries(a.cids.flatMap((c) => studentsOf(c)).filter((s) => !ids.has(s.id)).map((s) => [s.id, true])), x: `${kid ? 'Hallo {Vorname}' : '{Anrede}'},\n\n${MxAsk.text(a) || a.n}${a.due ? `\n\nBitte geben Sie den Abschnitt bis ${fmtDL(a.due).replace(/ \d{4}$/, '')} zurück.` : ''}` + LT_END,
      sx: a.k === 'ja' ? { q: a.n, o: [a.yes, a.no].filter(Boolean), f: !!a.free } : a.k === 'wahl' ? { q: a.n, o: a.opts, f: !!a.free } : { q: a.n, w: ['Am liebsten um', 'Sonst um'], o: ['Ich kann leider nicht'], f: false } });
    save(); MxLetter.i = 0; App.navigate('/mx/brief/' + L.id);
  },
  // ------------------------------------------------ Anlegen und Ändern
  make(v) { const a = { id: uid(), k: 'ja', n: '', x: '', cids: [], to: 'eltern', only: [], due: '', yes: 'Ja, ich stimme zu', no: 'Nein', sign: false, free: false, opts: [], multi: false, anon: false, z: [], len: 10, room: '', off: {}, plan: {}, sure: {}, ans: {}, cnt: {}, say: [], ev: [], at: new Date().toISOString(), ...v }; MxAsk.st().list.unshift(a); MxAsk.cal(a); save(); return a; },
  cal(a) { if (a.k !== 'termin') return; (a.ev || []).forEach((id) => { if (byId('events', id)) removeById('events', id); }); a.ev = a.z.map(([d, s, e]) => { const v = { id: uid(), title: a.n, type: 'sprechtag', date: d, end: '', time: askMin(s), endTime: askMin(e), classId: a.cids.length === 1 ? a.cids[0] : '', notes: a.room || '', remind: '', ask: a.id }; upsert('events', v); return v.id; }); },
  cidF: () => ({ k: 'cids', label: 'Für welche Klasse?', type: 'multi', opts: activeClasses().map((x) => ({ v: x.id, l: x.name })) }),
  form(k, a, p = {}) {
    if (!activeClasses().length) { UI.toast('Lege zuerst eine Klasse an', { type: 'err' }); return; }
    const c = MxCmd.ctx().cid, neu = !a, sent = a && a.sent, due = addDays(today(), 7), v = a ? { ...a, o: a.opts.join('\n') } : { n: p.n || '', x: p.x || '', yes: p.y || 'Ja, ich stimme zu', no: p.no != null ? p.no : 'Nein', sign: !!p.sign, free: !!p.free, multi: !!p.multi, anon: !!p.anon, to: p.kid ? 'kind' : 'eltern', o: (p.days ? MxAsk.nights() : p.o || []).join('\n'), cids: p.cids || (c ? [c] : activeClasses().slice(0, 1).map((x) => x.id)), due: p.due || due };
    const head = [{ k: 'n', label: k === 'wahl' ? 'Frage' : 'Überschrift', req: true, ph: k === 'wahl' ? 'z. B. Wann passt Ihnen der Elternabend?' : 'z. B. Ausflug in den Zoo' }, { k: 'x', label: k === 'wahl' ? 'Erklärung' : 'Text', type: 'textarea', rows: k === 'wahl' ? 2 : 5, ph: k === 'wahl' ? 'Freiwillig' : 'Worum geht es?' }], fix = sent ? [{ type: 'html', html: `<p class="sy-hint">${icon('info')}Die Frage ist schon verschickt. Die Antworten zum Antippen bleiben deshalb, wie sie sind.</p>` }] : null;
    const fields = k === 'ja' ? [...head, ...(fix || [{ k: 'yes', label: 'Knopf zum Zustimmen', req: true }, { k: 'no', label: 'Knopf zum Ablehnen', ph: 'Leer lassen, wenn es nur einen Knopf gibt' }, { k: 'sign', label: 'Mit Unterschrift', type: 'switch', hint: 'Eltern unterschreiben mit dem Finger' }]), { k: 'free', label: 'Eltern dürfen etwas dazu schreiben', type: 'switch' }] : [...head, ...(fix || [{ k: 'o', label: 'Antworten, eine pro Zeile', type: 'textarea', rows: 5, req: true }, { k: 'multi', label: 'Mehrere Antworten erlauben', type: 'switch' }, { k: 'anon', label: 'Ohne Namen auswerten', type: 'switch', hint: 'Du siehst, wer geantwortet hat, aber nicht was' }, { k: 'to', label: 'Wer antwortet?', type: 'seg', opts: [{ v: 'eltern', l: 'Eltern' }, { v: 'kind', l: 'Kinder' }] }]), { k: 'free', label: 'Platz für eigene Worte', type: 'switch' }];
    UI.form({ title: neu ? ASK_KINDS[k].l : 'Ändern', submit: neu ? 'Weiter' : 'Speichern', values: v, fields: [...fields, ...(sent ? [] : [MxAsk.cidF()]), { k: 'due', label: 'Antwort bis', type: 'date', half: true }],
      onSave: (x) => {
        const cids = x.cids || (a && a.cids) || []; if (!cids.length) { UI.toast('Wähle mindestens eine Klasse', { type: 'err' }); return false; }
        const o = { n: x.n.trim(), x: (x.x || '').trim(), cids, due: x.due || '', free: !!x.free };
        if (!sent) { if (k === 'ja') Object.assign(o, { yes: x.yes.trim(), no: (x.no || '').trim(), sign: !!x.sign }); else { const l = [...new Set(String(x.o || '').split('\n').map((y) => y.trim()).filter(Boolean))].slice(0, 14); if (l.length < 2) { UI.toast('Eine Umfrage braucht mindestens zwei Antworten', { type: 'err' }); return false; } Object.assign(o, { opts: l, multi: !!x.multi, anon: !!x.anon, to: x.to === 'kind' ? 'kind' : 'eltern' }); } }
        if (neu) App.navigate('/mx/umfrage/' + MxAsk.make({ k, ...o, trip: p.trip || '' }).id); else { Object.assign(a, o); save(); App.render(false); } return true;
      } });
  },
  nights() { const o = []; for (let d = addDays(today(), 14); o.length < 4; d = addDays(d, 1)) if (dow(d) >= 1 && dow(d) <= 3 && !holidayOn(d)) o.push(`${fmtDW(d)}, 19 Uhr`); return o; },
  day(a) {
    const neu = !a, sent = a && a.sent, z = (a && a.z) || [], c = MxCmd.ctx().cid, n = (v) => { const L = Number(v.len) || 10, f = (s, e) => Math.max(0, Math.floor(((tmin(e) || 0) - (tmin(s) || 0)) / L)); return f(v.a1, v.b1) + (v.two === '2' ? f(v.a2, v.b2) : 0); };
    UI.form({ title: neu ? 'Elternsprechtag' : 'Ändern', submit: neu ? 'Weiter' : 'Speichern', values: { n: a ? a.n : 'Elternsprechtag', x: a ? a.x : '', cids: a ? a.cids : c ? [c] : activeClasses().slice(0, 1).map((x) => x.id), d1: z[0] ? z[0][0] : '', a1: z[0] ? askMin(z[0][1]) : '15:00', b1: z[0] ? askMin(z[0][2]) : '18:00', d2: z[1] ? z[1][0] : '', a2: z[1] ? askMin(z[1][1]) : '15:00', b2: z[1] ? askMin(z[1][2]) : '18:00', len: String(a ? a.len : 10), room: a ? a.room : '', due: a ? a.due : '', two: z[1] ? '2' : '1' },
      fields: [{ k: 'n', label: 'Überschrift', req: true }, { k: 'x', label: 'Text', type: 'textarea', rows: 2, ph: 'Freiwillig. Zeiten und Raum stehen schon drin.' }, ...(sent ? [{ type: 'html', html: `<p class="sy-hint">${icon('info')}Die Zeiten sind schon verschickt und bleiben deshalb gleich. Einzelne Zeiten kannst du auf der Seite sperren.</p>` }] : [MxAsk.cidF(), { k: 'two', label: 'Wie lange?', type: 'seg', opts: [{ v: '1', l: 'Ein Tag' }, { v: '2', l: 'Zwei Tage' }] }, { k: 'd1', label: 'Tag', type: 'date', req: true }, { k: 'a1', label: 'Von', type: 'time', half: true, req: true }, { k: 'b1', label: 'Bis', type: 'time', half: true, req: true }, { k: 'd2', label: 'Zweiter Tag', type: 'date', if: 'two=2' }, { k: 'a2', label: 'Von', type: 'time', half: true, if: 'two=2' }, { k: 'b2', label: 'Bis', type: 'time', half: true, if: 'two=2' }, { k: 'len', label: 'Minuten pro Gespräch', type: 'seg', opts: ['5', '10', '15', '20', '30'].map((x) => ({ v: x, l: x })) }, { type: 'html', html: '<p class="sy-hint" id="qa-n"></p>' }]), { k: 'room', label: 'Raum', half: true, ph: 'z. B. Raum 104' }, { k: 'due', label: 'Antwort bis', type: 'date', half: true }],
      onMount: (el) => { const h = el.querySelector('#qa-n'); if (!h) return; const go = () => { const g = (k) => { const i = el.querySelector(`[name="${k}"]:checked`) || el.querySelector(`[name="${k}"]`); return i ? i.value : ''; }, t = n(Object.fromEntries(['a1', 'b1', 'two', 'a2', 'b2', 'len'].map((k) => [k, g(k)]))), k = [...el.querySelectorAll('[name="cids"]:checked')].reduce((s, x) => s + studentsOf(x.value).length, 0); h.innerHTML = `${icon('clock')}${plural(t, 'Termin', 'Termine')} für ${plural(k, 'Kind', 'Kinder')}`; }; el.addEventListener('input', go); el.addEventListener('change', go); go(); },
      onSave: (v) => {
        const o = { n: v.n.trim(), x: (v.x || '').trim(), room: (v.room || '').trim(), due: v.due || '' };
        if (!sent) { const len = Number(v.len) || 10, l = [[v.d1, tmin(v.a1), tmin(v.b1)]]; if (v.two === '2') { if (!v.d2) { UI.toast('Trag bitte den zweiten Tag ein', { type: 'err' }); return false; } l.push([v.d2, tmin(v.a2), tmin(v.b2)]); } if (!v.cids || !v.cids.length) { UI.toast('Wähle mindestens eine Klasse', { type: 'err' }); return false; } if (l.some((x) => x[2] - x[1] < len)) { UI.toast('Das Ende muss nach dem Anfang liegen', { type: 'err' }); return false; } const nz = sortBy(l, (x) => x[0], (x) => x[1]); if (a && JSON.stringify([a.z, a.len]) !== JSON.stringify([nz, len])) Object.assign(o, { off: {}, plan: {}, sure: {}, ans: {} }); Object.assign(o, { cids: v.cids, z: nz, len }); if (!o.due && neu) { const d = addDays(nz[0][0], -3); if (d > today()) o.due = d; } }
        if (neu) App.navigate('/mx/umfrage/' + MxAsk.make({ k: 'termin', ...o }).id); else { Object.assign(a, o); MxAsk.cal(a); save(); App.render(false); } return true;
      } });
  },
  // ------------------------------------------------ Übersicht
  home(k) {
    const K = ASK_KINDS[k], l = MxAsk.st().list.filter((a) => a.k === k), on = l.filter((a) => !MxAsk.over(a)), z = l.filter(MxAsk.over), n = (a) => MxAsk.kids(a).filter((s) => a.ans[s.id]).length;
    const card = (a) => { const t = MxAsk.kids(a).length, m = n(a); return `<button class="tp-c" style="${Max.floodCss(MxAsk.color(a))}" data-nav="/mx/umfrage/${a.id}"><span class="tp-w">${a.k === 'termin' ? fmtDW(a.z[0][0]) : !a.sent ? 'Noch nicht gesendet' : a.due ? (MxAsk.late(a) ? 'Zeit ist um' : `bis ${fmtDW(a.due)}`) : 'Läuft'}</span><b>${esc(a.n)}</b><span>${esc(MxAsk.names(a))}</span><span class="tp-m">${m} von ${t} ${a.k === 'termin' ? 'haben gewählt' : 'haben geantwortet'}</span><span class="rp-bar"><u style="width:${t ? Math.round((100 * m) / t) : 0}%"></u></span></button>`; };
    const tpl = k === 'termin' ? [] : ASK_TPL[k];
    return { title: K.t, tab: 'more', cls: 'tpp', actions: [{ icon: 'clipboard-paste', act: 'kx-paste', label: 'Antworten einfügen' }], fab: on.length ? { act: 'qa-new', id: k, icon: 'plus', label: k === 'termin' ? 'Neuer Sprechtag' : k === 'wahl' ? 'Neue Umfrage' : 'Neue Frage' } : null, html: `
      ${on.length ? `<div class="tp-g">${on.map(card).join('')}</div>` : k === 'termin' ? `<div class="card qa-start"><b>Eltern suchen sich ihre Zeit selbst aus</b><p>Du legst fest, wann du Zeit hast. Die Eltern tippen in Schulplan Kids auf ihre Wunschzeit. Schulplan verteilt die Termine und schickt jedem den eigenen zurück.</p><button class="btn btn-primary" data-act="qa-new" data-id="termin">${icon('plus')}Sprechtag anlegen</button></div>` : `<div class="section-title">Was möchtest du fragen?</div><div class="tp-ks">${tpl.map((x, i) => `<button data-act="qa-tpl" data-k="${k}" data-v="${i}">${icon(x.i)}<b>${x.l}</b></button>`).join('')}</div>`}
      ${z.length ? `<div class="section-title">Fertig</div><div class="card pad0"><div class="list">${z.map((a) => `<div class="li tap" data-nav="/mx/umfrage/${a.id}"><div class="li-ic">${icon(K.i)}</div><div class="li-main"><div class="li-t wrap">${esc(a.n)}</div><div class="li-s">${esc(MxAsk.names(a))}, ${n(a)} von ${MxAsk.kids(a).length}</div></div>${icon('chevron-right', 'chev')}</div>`).join('')}</div></div>` : ''}` };
  },
  // ------------------------------------------------ Eine Frage
  page(p) {
    const a = MxAsk.get(p.id); if (!a) return { title: 'Frage', tab: 'more', html: UI.empty('message-circle-question-mark', 'Diese Frage gibt es nicht mehr.', '<button class="btn btn-primary" data-nav="/more" data-root>Zu allen Funktionen</button>') };
    const K = MxAsk.kids(a), n = K.filter((s) => a.ans[s.id]).length, miss = MxAsk.miss(a), over = MxAsk.over(a), on = MxAsk.conn(K).length, open = a.k === 'termin' ? Object.keys(a.plan).filter((s) => a.sure[s] !== a.plan[s]).length : 0;
    const b = !a.sent ? ['qa-send', 'send', 'Senden'] : open && !over ? ['qa-sure', 'check-check', open === 1 ? 'Termin bestätigen' : `${open} Termine bestätigen`] : miss.length && !over && a.told !== today() ? ['qa-remind', 'bell', 'Erinnern'] : null;
    const yes = a.k === 'ja' && a.no ? K.filter((s) => a.ans[s.id] && a.ans[s.id].v).length : 0, sub = !a.sent && !n ? 'Noch nicht gesendet' : a.k === 'ja' && a.no && n ? `haben geantwortet: ${yes} Ja, ${n - yes} Nein` : a.k === 'termin' ? 'haben eine Zeit gewählt' : 'haben geantwortet';
    return { title: a.n, sub: `${MxAsk.names(a)}${a.due && !over ? `, ${MxAsk.late(a) ? 'Antwort war bis' : 'Antwort bis'} ${fmtDW(a.due)}` : ''}`, tab: 'more', cls: 'tpp', actions: [{ icon: 'printer', act: 'qa-print', id: a.id, label: 'Drucken' }, { icon: 'ellipsis', act: 'qa-menu', id: a.id, label: 'Mehr' }], html: `
      <div class="rp-top tp-top" style="${Max.floodCss(MxAsk.color(a))}"><div><b>${n} von ${K.length}</b><span>${sub}</span><div class="rp-bar"><u style="width:${K.length ? Math.round((100 * n) / K.length) : 0}%"></u></div></div>${b ? `<button data-act="${b[0]}" data-id="${a.id}">${icon(b[1])}${b[2]}</button>` : ''}</div>
      ${!over && on < K.length ? `<div class="qa-off">${icon('smartphone')}<span>${on ? `${plural(K.length - on, 'Kind hat', 'Kinder haben')} Schulplan Kids noch nicht.` : 'Hier hat noch kein Kind Schulplan Kids.'}</span><button class="btn btn-sm" data-act="qa-paper" data-id="${a.id}">${icon('printer')}Zettel</button></div>` : ''}
      ${MxAsk[a.k](a, K, miss)}
      ${a.x && a.k !== 'termin' ? `<div class="section-title">Das lesen die ${a.to === 'kind' ? 'Kinder' : 'Eltern'}</div><div class="card qa-x"><p>${nl2br(a.x)}</p></div>` : ''}${a.k === 'ja' && a.sign ? `<p class="sy-hint">${icon('info')}Manche Schulen brauchen die Unterschrift auf Papier. Frag im Zweifel deine Schulleitung.</p>` : ''}` };
  },
  who: (r) => mxList([r.by, r.h ? 'von dir eingetragen' : '', r.at ? fmtDS(iso(new Date(r.at))) : '']),
  row(a, s, r) {
    const quick = a.k === 'ja' && !r, sub = r ? [a.k === 'wahl' && !a.anon ? MxAsk.words(a, r) : '', r.c || '', MxAsk.who(r)].filter(Boolean) : a.cids.length > 1 ? [cName(s.classId)] : [];
    return `<div class="tp-r${MxAsk.sel === s.id ? ' qa-new' : ''}"><button class="tp-n" data-act="qa-kid" data-id="${a.id}" data-sid="${s.id}">${UI.avatar(s, 'sm')}<span><b>${esc(sName(s))}</b>${sub.map((x) => `<small>${esc(x)}</small>`).join('')}</span></button>${r && r.g ? `<button class="qa-g" data-act="qa-sig" data-id="${a.id}" data-sid="${s.id}" aria-label="Unterschrift ansehen">${askSignSVG(r.g)}</button>` : ''}${quick ? `<button class="tp-tg" data-act="qa-set" data-id="${a.id}" data-sid="${s.id}" data-v="1" aria-label="${esc(sName(s))}: ${esc(a.yes)}">${icon('check')}</button>${a.no ? `<button class="tp-tg" data-act="qa-set" data-id="${a.id}" data-sid="${s.id}" data-v="0" aria-label="${esc(sName(s))}: ${esc(a.no)}">${icon('x')}</button>` : ''}` : ''}</div>`;
  },
  list(a, F) {
    const f = F[MxAsk.f] && F[MxAsk.f][1].length ? MxAsk.f : MxAsk.sel && Object.keys(F).find((k) => F[k][1].some((s) => s.id === MxAsk.sel)) ? Object.keys(F).find((k) => F[k][1].some((s) => s.id === MxAsk.sel)) : Object.keys(F).find((k) => F[k][1].length) || Object.keys(F)[0];
    return `<div class="chips mx-kc">${Object.entries(F).filter(([, x]) => x[1].length).map(([k, x]) => `<button class="chip${k === f ? ' on' : ''}" data-act="qa-f" data-v="${k}">${x[0]} ${x[1].length}</button>`).join('')}</div><div class="card pad0 tp-l">${F[f][1].map((s) => MxAsk.row(a, s, a.ans[s.id])).join('') || '<p class="muted">Niemand.</p>'}</div>`;
  },
  ja(a, K, miss) { const h = K.filter((s) => a.ans[s.id]); return MxAsk.list(a, { fehlt: ['Fehlt noch', miss], ja: [a.no ? 'Ja' : 'Gelesen', h.filter((s) => a.ans[s.id].v)], nein: ['Nein', h.filter((s) => !a.ans[s.id].v)] }); },
  tally(a, K) { return a.opts.map((o, i) => ({ o, i, l: a.anon ? [] : K.filter((s) => a.ans[s.id] && a.ans[s.id].v.includes(i)), n: a.anon ? a.cnt[i] || 0 : K.filter((s) => a.ans[s.id] && a.ans[s.id].v.includes(i)).length })); },
  // Ohne Namen: Das Ergebnis erscheint erst ab 5 Antworten, sonst ließe sich ablesen, wer was gewählt hat
  few(a, K) { const n = K.filter((s) => a.ans[s.id]).length, min = Math.min(5, K.length); return a.anon && n < min ? `Das Ergebnis erscheint ab ${min} Antworten. So sieht niemand, wer was gewählt hat.` : ''; },
  wahl(a, K, miss) {
    const few = MxAsk.few(a, K); if (few) return `<div class="banner">${icon('lock')}<div>${few}</div></div><div class="section-title">Wer hat geantwortet?</div>${MxAsk.list(a, { fehlt: ['Fehlt noch', miss], da: ['Hat geantwortet', K.filter((s) => a.ans[s.id])] })}`;
    const T = MxAsk.tally(a, K), n = K.filter((s) => a.ans[s.id]).length, top = Math.max(0, ...T.map((x) => x.n)), say = a.anon ? a.say.map((c) => ['', c]) : K.filter((s) => a.ans[s.id] && a.ans[s.id].c).map((s) => [sName(s), a.ans[s.id].c]);
    return `<div class="card qa-bs">${T.map((x) => `<button class="qa-b${x.n && x.n === top ? ' top' : ''}" data-act="qa-opt" data-id="${a.id}" data-v="${x.i}"><span>${esc(x.o)}</span><b>${x.n}</b><i><u style="width:${n ? Math.round((100 * x.n) / n) : 0}%"></u></i></button>`).join('')}</div>
      ${say.length ? `<div class="section-title">Dazu geschrieben</div><div class="card qa-say">${say.map(([w, c]) => `<p>${nl2br(c)}${w ? `<small>${esc(w)}</small>` : ''}</p>`).join('')}</div>` : ''}
      <div class="section-title">Wer hat geantwortet?</div>${MxAsk.list(a, { fehlt: ['Fehlt noch', miss], da: ['Hat geantwortet', K.filter((s) => a.ans[s.id])] })}`;
  },
  termin(a, K, miss) {
    const S1 = MxAsk.slots(a), lost = K.filter((s) => MxAsk.wish(a, s.id).length && a.plan[s.id] == null), no = K.filter((s) => a.ans[s.id] && !MxAsk.wish(a, s.id).length && a.plan[s.id] == null), nm = nowMin(), td = today(), pick = MxAsk.pick && stu(MxAsk.pick);
    const line = (z) => { const sid = MxAsk.at(a, z.i), s = sid && stu(sid), off = a.off[z.i], cur = z.d === td && nm >= z.m && nm < z.m + a.len, sure = s && a.sure[sid] === z.i; return `<button class="qa-z${s ? '' : off ? ' off' : ' fr'}${cur ? ' cur' : ''}${MxAsk.sel && MxAsk.sel === sid ? ' qa-new' : ''}" data-act="qa-slot" data-id="${a.id}" data-v="${z.i}"><time>${askMin(z.m)}</time><span>${s ? `<b>${esc(sName(s))}</b><small>${esc(mxList([(a.ans[sid] || {}).by, a.cids.length > 1 ? cName(s.classId) : '', sure ? '' : 'noch nicht bestätigt']))}</small>` : off ? 'Pause' : pick ? 'Hier eintragen' : 'frei'}</span>${sure ? icon('check') : ''}</button>`; };
    return `${pick ? `<div class="tp-sl qa-pk"><span>Welche Zeit für <b>${esc(sName(pick))}</b>?</span><button class="btn btn-sm" data-act="qa-pick" data-id="${a.id}" data-sid="">Abbrechen</button></div>` : ''}
      ${lost.map((s) => { const z = MxAsk.near(a, s.id); return `<div class="qa-off warn">${icon('triangle-alert')}<span><b>${esc(sName(s))}</b>: Die Wunschzeiten sind schon vergeben.</span>${z ? `<button class="btn btn-sm" data-act="qa-put" data-id="${a.id}" data-sid="${s.id}" data-v="${z.i}">${askMin(z.m)} eintragen</button>` : ''}</div>`; }).join('')}
      <div class="qa-d">${a.z.map(([d]) => d).filter((d, i, l) => l.indexOf(d) === i).map((d) => `<div><div class="section-title">${fmtDL(d)}</div><div class="card pad0 qa-t">${S1.filter((z) => z.d === d).map(line).join('')}</div></div>`).join('')}</div>
      ${miss.length || no.length ? `<div class="section-title">Noch ohne Termin</div><div class="tp-pk">${miss.map((s) => `<button data-act="qa-pick" data-id="${a.id}" data-sid="${s.id}">${esc(sName(s))}</button>`).join('')}${no.map((s) => `<button data-act="qa-pick" data-id="${a.id}" data-sid="${s.id}">${esc(sName(s))}, kann nicht</button>`).join('')}</div>` : ''}`;
  },
  // ------------------------------------------------ Antippen
  hand(a, s) {
    const r = a.ans[s.id], re = () => { MxAsk.sel = ''; save(); App.render(false); }, set = (v) => { MxAsk.take(a, s.id, { id: uid(), v, by: '', at: Date.now(), h: 1 }); re(); };
    const base = [r && r.g ? { l: 'Unterschrift ansehen', i: 'signature', fn: () => MxAsk.sig(a, s) } : null, !r && MxLetter.on(s) && a.sent ? { l: 'Erinnern', i: 'bell', fn: () => MxAsk.send(a, [s.id], 'neu') } : null, s.parentPhone ? { l: 'Eltern anrufen', s: s.parentPhone, i: 'phone', fn: () => { const x = document.createElement('a'); x.href = 'tel:' + s.parentPhone.replace(/[^\d+]/g, ''); x.click(); } } : null, { l: 'Schülerakte', i: 'user', fn: () => App.navigate('/mx/akte/' + s.id) }, r && !a.anon ? { l: 'Antwort löschen', i: 'trash-2', danger: true, fn: () => { const o = r, pl = a.plan[s.id], su = a.sure[s.id]; MxAsk.clear(a, s.id); re(); UI.toast('Antwort gelöscht', { undo: () => { a.ans[s.id] = o; if (pl != null) a.plan[s.id] = pl; if (su != null) a.sure[s.id] = su; re(); } }); } } : null];
    if (a.k === 'ja') UI.menu(sName(s), [{ l: a.yes, i: 'check', on: !!r && !!r.v, fn: () => set(1) }, a.no ? { l: a.no, i: 'x', on: !!r && !r.v, fn: () => set(0) } : null, { sep: true }, ...base]);
    else if (a.k === 'wahl') UI.menu(sName(s), [a.anon && r ? null : { l: 'Antwort eintragen', s: a.anon ? 'Danach nicht mehr zu ändern' : '', i: 'pencil', fn: () => UI.form({ title: a.n, submit: 'Eintragen', fields: [{ k: 'v', label: sName(s), type: 'multi', opts: a.opts.map((o, i) => ({ v: String(i), l: o })) }], values: { v: r && r.v ? r.v.map(String) : [] }, onSave: (v) => { set((v.v || []).map(Number)); } }) }, ...base]);
    else UI.menu(sName(s), [{ l: a.plan[s.id] != null ? 'Andere Zeit wählen' : 'Zeit wählen', i: 'clock', fn: () => { MxAsk.pick = s.id; App.render(false); MxAsk.show(); } }, ...base]);
  },
  sig(a, s) { const r = a.ans[s.id]; if (r && r.g) UI.open({ title: sName(s), body: `<div class="qa-sg">${askSignSVG(r.g)}</div><p class="qa-sn"><b>${esc(r.by)}</b><br>${esc(a.n)}: ${esc(MxAsk.words(a, r))}<br>${esc(new Date(r.at).toLocaleString('de-DE', { dateStyle: 'long', timeStyle: 'short' }))} Uhr</p>${r.c ? `<p class="qa-sn">${nl2br(r.c)}</p>` : ''}`, foot: '<button class="btn btn-primary" data-close>Fertig</button>' }); },
  show() { const b = document.querySelector('.qa-pk ~ .qa-d .qa-z.fr'); if (b) b.scrollIntoView({ block: 'center', behavior: 'smooth' }); },
  put(a, sid, i) { const h = MxAsk.at(a, i), was = a.plan[sid]; if (h && h !== sid) { if (was != null) a.plan[h] = was; else delete a.plan[h]; } delete a.off[i]; a.plan[sid] = i; if (!a.ans[sid]) a.ans[sid] = { id: uid(), v: [i], by: '', at: Date.now(), h: 1 }; MxAsk.pick = ''; MxAsk.sel = ''; save(); App.render(false); },
  // ------------------------------------------------ Drucken
  print(a, w) {
    const K = sortBy(MxAsk.kids(a), (s) => s.lastName || '', (s) => s.firstName || ''), two = a.cids.length > 1, tb = (h, r, c = []) => `<table><thead><tr>${h.map((x, i) => `<th${c[i] ? ` style="width:${c[i]}"` : ''}>${x}</th>`).join('')}</tr></thead><tbody>${r.map((x) => `<tr>${x.map((y) => `<td>${y}</td>`).join('')}</tr>`).join('')}</tbody></table>`, head = `<p style="margin:0 0 10px">${esc(MxAsk.names(a))}${a.room ? `, ${esc(a.room)}` : ''}</p>`, nm = (s) => esc(sNameRev(s)) + (two ? ` (${esc(cName(s.classId))})` : '');
    if (a.k === 'termin') { const door = w === 'tuer' || w === 'namen', fam = (s) => (w === 'namen' ? esc(`Familie ${s.lastName || sName(s)}`) : 'belegt'), hi = (x) => `<div style="min-height:8mm">${x}</div>`; Print.show(a.n, head + a.z.map(([d]) => d).filter((d, i, l) => l.indexOf(d) === i).map((d) => `<h3>${fmtDL(d)}</h3>${tb(door ? ['Uhrzeit', 'Name'] : ['Uhrzeit', 'Kind', 'Kommt', 'Notizen'], MxAsk.slots(a).filter((z) => z.d === d).map((z) => { const s = stu(MxAsk.at(a, z.i)); return door ? [hi(askMin(z.m)), a.off[z.i] ? 'Pause' : s ? fam(s) : ''] : [hi(askMin(z.m)), s ? nm(s) : a.off[z.i] ? 'Pause' : '', s ? esc((a.ans[s.id] || {}).by || '') : '', '']; }), door ? ['22%'] : ['12%', '26%', '24%'])}`).join('')); return; }
    if (MxAsk.few(a, K)) { UI.toast(MxAsk.few(a, K), { ms: 5000 }); return; }
    if (a.k === 'wahl') { const T = MxAsk.tally(a, K), n = K.filter((s) => a.ans[s.id]).length; Print.show(a.n, `${head}<p>${n} von ${K.length} haben geantwortet.</p>${tb(['Antwort', 'Anzahl', 'Anteil'], T.map((x) => [esc(x.o), x.n, n ? `${Math.round((100 * x.n) / n)} %` : '']))}${a.anon ? (a.say.length ? `<h3>Dazu geschrieben</h3>${a.say.map((c) => `<p>${nl2br(c)}</p>`).join('')}` : '') : `<h3>Antworten</h3>${tb(['Name', 'Antwort', 'Dazu geschrieben'], K.filter((s) => a.ans[s.id]).map((s) => [nm(s), esc(MxAsk.words(a, a.ans[s.id])), esc(a.ans[s.id].c || '')]))}`}`); return; }
    Print.show(a.n, `${head}${a.x ? `<p style="margin:0 0 12px">${nl2br(a.x)}</p>` : ''}${tb(['Name', 'Antwort', 'Von', 'Datum', a.sign ? 'Unterschrift' : 'Bemerkung'], K.map((s) => { const r = a.ans[s.id]; return [nm(s), r ? esc(MxAsk.words(a, r)) + (a.sign && r.c ? `<br><small>${esc(r.c)}</small>` : '') : '', r ? esc(r.by || (r.h ? 'auf Papier' : '')) : '', r ? fmtD(iso(new Date(r.at))) : '', r ? (a.sign ? `<div class="qa-ps">${askSignSVG(r.g)}</div>` : esc(r.c || '')) : '']; }), ['24%', '22%', '20%', '13%'])}`);
  },
};

if (Max.on()) {
  // ------------------------------------------------ Verbindung zu Schulplan Kids
  KidsHub.ask = (m) => { const a = m.ask && MxAsk.get(m.ask); if (!a) return null; if (m.fix != null) { const s = MxAsk.slot(a, m.fix); return s ? { i: a.id, k: 'fix', z: [[s.d, s.m, s.m + a.len]], l: a.len, ...(a.room ? { r: a.room } : {}) } : null; } return MxAsk.payload(a); };
  KidsHub.onAnswer = (cid, sid, x) => {
    const a = MxAsk.get(x.q.i), old = a && a.ans[sid]; if (!a) return false; if (old && old.id !== x.id && !old.h && (old.at || 0) > (x.at || 0)) return true;
    if (!old || old.id !== x.id) MxAsk.take(a, sid, { id: x.id, v: x.q.a, by: String(x.by || '').slice(0, 80), at: Number(x.at) || Date.now(), ...(x.q.c ? { c: String(x.q.c).slice(0, 600) } : {}), ...(askSign(x.q.g) ? { g: askSign(x.q.g) } : {}) });
    MxAsk.got.push([a.id, sid]); clearTimeout(MxAsk.gt); MxAsk.gt = setTimeout(MxAsk.arrived, 80); return true;
  };
  App.def('/mx/fragen/:k', (p) => MxAsk.home(p.k === 'wahl' ? 'wahl' : 'ja')); App.def('/mx/sprechtag', () => MxAsk.home('termin')); App.def('/mx/umfrage/:id', (p) => MxAsk.page(p));
  const T = (el) => MxAsk.get(el.dataset.id), re = () => { save(); App.render(false); };
  A['qa-tpl'] = (el) => { const k = el.dataset.k, x = ASK_TPL[k][+el.dataset.v]; if (x.trip) MxAsk.trips(); else MxAsk.form(k, null, x); };
  // Ausflug: aus dem Planer übernehmen, damit die Antworten dort gleich mitzählen
  MxAsk.trips = () => { const l = sortBy(MxTrip.st().list.filter((t) => !MxTrip.past(t)), 'date'); if (!l.length) { MxAsk.form('ja', null, { n: 'Ausflug', x: '', y: 'Ja, mein Kind fährt mit', no: 'Nein, es fährt nicht mit', sign: 1, free: 1 }); return; } UI.menu('Welcher Ausflug?', [...l.map((t) => ({ l: t.n, s: `${MxTrip.names(t)}, ${MxTrip.when(t)}`, i: (TRIP_KINDS[t.k] || TRIP_KINDS.frei).i, fn: () => MxAsk.trip(t) })), { l: 'Ein anderer', i: 'plus', fn: () => MxAsk.form('ja', null, { n: 'Ausflug', x: '', y: 'Ja, mein Kind fährt mit', no: 'Nein, es fährt nicht mit', sign: 1, free: 1 }) }]); };
  MxAsk.trip = (t) => {
    const a0 = t.ask && MxAsk.get(t.ask); if (a0) { App.navigate('/mx/umfrage/' + a0.id); return a0; } const k = MxTrip.calc(t), m = MxTrip.multi(t);
    const x = [m ? `Vom ${fmtDL(t.date)} bis ${fmtDL(MxTrip.last(t))} fahren wir weg.` : `Am ${fmtDL(t.date)} machen wir einen Ausflug.`, [t.t1 && `Treffen: ${t.t1} Uhr${t.meet ? `, ${t.meet}` : ''}`, t.t2 && `Zurück: etwa ${t.t2} Uhr`, k.price > 0 && `Kosten: ${MxTrip.eur(k.price)}${t.due ? `, bitte bis ${fmtD(t.due)} mitgeben` : ''}`].filter(Boolean).join('\n'), t.pack.length ? `Bitte mitgeben: ${t.pack.join(', ')}.` : '', 'Darf Ihr Kind mitfahren? Schreiben Sie bitte dazu, wenn wir etwas wissen müssen, zum Beispiel Allergien oder Medikamente.'].filter(Boolean).join('\n\n');
    const a = MxAsk.make({ k: 'ja', n: t.n, x, cids: [...t.cids], yes: 'Ja, mein Kind fährt mit', no: 'Nein, es fährt nicht mit', sign: true, free: true, due: t.due && t.due >= today() ? t.due : '', trip: t.id }); t.ask = a.id; save(); App.navigate('/mx/umfrage/' + a.id); return a;
  };
  A['qa-new'] = async (el) => { const k = el.dataset.id; if (k === 'termin') { if (!activeClasses().length) { UI.toast('Lege zuerst eine Klasse an', { type: 'err' }); return; } MxAsk.day(); return; } UI.menu('Was möchtest du fragen?', ASK_TPL[k].map((x, i) => ({ l: x.l, i: x.i, fn: () => A['qa-tpl']({ dataset: { k, v: i } }) }))); };
  A['qa-f'] = (el) => { MxAsk.f = el.dataset.v; MxAsk.sel = ''; App.render(false); };
  A['qa-send'] = async (el) => { const a = T(el), on = MxAsk.conn(MxAsk.kids(a)); if (on.length) { MxAsk.send(a); return; } UI.menu('Hier hat noch kein Kind Schulplan Kids', [{ l: 'Zettel drucken', s: 'Antworten tippst du dann selbst an', i: 'printer', fn: () => { a.sent = a.sent || today(); MxAsk.paper(a, MxAsk.miss(a)); } }, { l: 'Kinder verbinden', s: 'Mit einem QR-Code für jedes Kind', i: 'smartphone', fn: () => App.navigate('/kids') }]); };
  A['qa-remind'] = (el) => { const a = T(el), m = MxAsk.miss(a), on = MxAsk.conn(m), off = m.filter((s) => !on.includes(s)); if (on.length && !off.length) { MxAsk.send(a, on.map((s) => s.id), 'neu'); return; } UI.menu(`${plural(m.length, 'Antwort fehlt', 'Antworten fehlen')} noch`, [on.length ? { l: 'In Schulplan Kids erinnern', s: plural(on.length, 'Kind', 'Kinder'), i: 'bell', fn: () => MxAsk.send(a, on.map((s) => s.id), 'neu') } : null, off.length ? { l: 'Zettel drucken', s: `${plural(off.length, 'Kind', 'Kinder')} ohne Schulplan Kids`, i: 'printer', fn: () => MxAsk.paper(a, off) } : null, { l: 'Selbst eintragen', s: 'Tippe dafür auf den Namen', i: 'pencil', fn: () => { MxAsk.f = 'fehlt'; App.render(false); } }]); };
  A['qa-paper'] = (el) => { const a = T(el), m = MxAsk.miss(a).filter((s) => !MxLetter.on(s)); if (m.length) { a.sent = a.sent || today(); MxAsk.paper(a, m); } else UI.toast('Alle anderen haben schon geantwortet'); };
  A['qa-sure'] = (el) => MxAsk.sure(T(el)); A['qa-kid'] = (el) => MxAsk.hand(T(el), stu(el.dataset.sid)); A['qa-sig'] = (el) => MxAsk.sig(T(el), stu(el.dataset.sid));
  A['qa-set'] = (el) => { const a = T(el), s = stu(el.dataset.sid); MxAsk.sel = ''; MxAsk.take(a, s.id, { id: uid(), v: +el.dataset.v, by: '', at: Date.now(), h: 1 }); re(); UI.toast(`${s.firstName || sName(s)}: ${MxAsk.words(a, a.ans[s.id])}`, { undo: () => { MxAsk.clear(a, s.id); re(); } }); };
  A['qa-opt'] = (el) => { const a = T(el), x = MxAsk.tally(a, MxAsk.kids(a))[+el.dataset.v]; if (a.anon || !x.l.length) return; UI.open({ title: x.o, body: `<div class="tp-pk">${x.l.map((s) => `<span class="chip">${esc(sName(s))}</span>`).join('')}</div>`, foot: '<button class="btn btn-primary" data-close>Fertig</button>' }); };
  A['qa-pick'] = (el) => { MxAsk.pick = el.dataset.sid; App.render(false); MxAsk.show(); };
  A['qa-put'] = (el) => MxAsk.put(T(el), el.dataset.sid, +el.dataset.v);
  A['qa-slot'] = (el) => {
    const a = T(el), i = +el.dataset.v, sid = MxAsk.at(a, i), s = stu(sid), z = MxAsk.slot(a, i); if (MxAsk.pick) { MxAsk.put(a, MxAsk.pick, i); return; }
    if (!s) { const l = MxAsk.kids(a).filter((x) => a.plan[x.id] == null); UI.menu(MxAsk.when(z), [a.off[i] ? { l: 'Wieder freigeben', i: 'check', fn: () => { delete a.off[i]; re(); } } : { l: 'Als Pause sperren', i: 'coffee', fn: () => { a.off[i] = 1; re(); } }, ...(l.length ? [{ sep: true }, ...l.slice(0, 40).map((x) => ({ l: sName(x), i: 'user', fn: () => MxAsk.put(a, x.id, i) }))] : [])]); return; }
    UI.menu(`${askMin(z.m)} Uhr, ${sName(s)}`, [{ l: 'Schülerakte öffnen', s: 'Zum Vorbereiten', i: 'user', fn: () => App.navigate('/mx/akte/' + s.id) }, { l: 'Gespräch festhalten', i: 'pencil', fn: () => editTalk(null, s.id) }, { l: 'Andere Zeit wählen', i: 'clock', fn: () => { MxAsk.pick = s.id; App.render(false); MxAsk.show(); } }, s.parentPhone ? { l: 'Eltern anrufen', s: s.parentPhone, i: 'phone', fn: () => { const x = document.createElement('a'); x.href = 'tel:' + s.parentPhone.replace(/[^\d+]/g, ''); x.click(); } } : null, { l: 'Termin löschen', i: 'trash-2', danger: true, fn: () => { delete a.plan[s.id]; delete a.sure[s.id]; re(); UI.toast('Termin gelöscht', { undo: () => { a.plan[s.id] = i; re(); } }); } }]);
  };
  A['qa-print'] = (el) => { const a = T(el); if (a.k !== 'termin') { MxAsk.print(a); return; } UI.menu('Was möchtest du drucken?', [{ l: 'Mein Plan', s: 'Mit Platz für Notizen', i: 'list-checks', fn: () => setTimeout(() => MxAsk.print(a), 200) }, { l: 'Plan für die Tür', s: 'Nur „belegt“, ohne Namen', i: 'door-open', fn: () => setTimeout(() => MxAsk.print(a, 'tuer'), 200) }, { l: 'Plan für die Tür mit Namen', s: 'Für alle im Flur zu lesen', i: 'users', fn: () => setTimeout(() => MxAsk.print(a, 'namen'), 200) }]); };
  A['qa-menu'] = (el) => {
    const a = T(el), all = a.cids.flatMap((c) => studentsOf(c));
    UI.menu(a.n, [a.sent && !MxAsk.over(a) && MxAsk.miss(a).length ? { l: 'Erinnern', s: plural(MxAsk.miss(a).length, 'Antwort fehlt', 'Antworten fehlen'), i: 'bell', fn: () => A['qa-remind'](el) } : null, a.sent ? { l: 'Nochmal an alle senden', i: 'send', fn: () => A['qa-send'](el) } : null, { l: 'Antworten einfügen', s: 'Aus dem Chat, auch mehrere auf einmal', i: 'clipboard-paste', fn: () => A['kx-paste']() }, { l: 'Ändern', i: 'pencil', fn: () => (a.k === 'termin' ? MxAsk.day(a) : MxAsk.form(a.k, a)) }, { l: a.only.length ? `Nur ${plural(a.only.length, 'Kind', 'Kinder')}` : 'Nur bestimmte Kinder', i: 'user-check', fn: () => UI.form({ title: 'Wen fragst du?', fields: [{ k: 'l', label: 'Niemand angetippt heißt: alle', type: 'multi', opts: all.map((s) => ({ v: s.id, l: sName(s) })) }], values: { l: a.only }, onSave: (v) => { a.only = v.l && v.l.length < all.length ? v.l : []; re(); } }) }, a.trip && MxTrip.get(a.trip) ? { l: 'Zum Ausflug', i: 'bus', fn: () => App.navigate('/mx/ausflug/' + a.trip) } : null,
      { l: a.done ? 'Wieder öffnen' : 'Beenden', s: a.done ? '' : 'Danach kann niemand mehr antworten', i: a.done ? 'rotate-ccw' : 'check', fn: () => { a.done = a.done ? '' : today(); re(); } }, { sep: true },
      { l: 'Löschen', i: 'trash-2', danger: true, fn: async () => { const n = Object.keys(a.ans).length; if (n && !(await UI.confirm(`${plural(n, 'Antwort geht', 'Antworten gehen')} dabei verloren.`, { title: `„${esc(a.n)}“ löschen?`, ok: 'Löschen', danger: true }))) return; const L = MxAsk.st(), nav = ASK_KINDS[a.k].nav; L.list = L.list.filter((x) => x !== a); a.cids.forEach((c) => { const k = KidsHub.cls(c); if (k && k.msgs) k.msgs = k.msgs.filter((m) => m.ask !== a.id); }); (a.ev || []).forEach((id) => { if (byId('events', id)) removeById('events', id); }); save(); App.navigate(nav, { replace: true }); UI.toast('Gelöscht'); } }]);
  };
  // Ein Sprechtag im Kalender öffnet den Plan
  { const o = A['event-edit']; A['event-edit'] = (el, ev) => { const e = byId('events', el.dataset.id); if (e && e.ask && MxAsk.get(e.ask)) App.navigate('/mx/umfrage/' + e.ask); else o(el, ev); }; }
  MX_TILES.fragen = { l: 'Antworten der Eltern', i: 'signature', g: 'Nachrichten', sz: ['m', 's', 'l'], nav: '/mx/fragen/ja', draw: () => {
    const l = MxAsk.st().list.filter((a) => a.sent && !MxAsk.over(a)), miss = l.reduce((s, a) => s + MxAsk.miss(a).length, 0); if (!l.length) return { sub: 'Zustimmung, Sprechtag, Umfragen', empty: 'Gerade keine offene Frage' };
    return { n: miss || '', sub: miss ? (miss === 1 ? 'Antwort fehlt noch' : 'Antworten fehlen noch') : 'Alle haben geantwortet', warn: l.some((a) => MxAsk.late(a) && MxAsk.miss(a).length), nav: l.length === 1 ? '/mx/umfrage/' + l[0].id : ASK_KINDS[l[0].k].nav, rows: l.slice(0, 4).map((a) => { const n = MxAsk.kids(a).length; return mxRow(mxIc(ASK_KINDS[a.k].i, MxAsk.color(a)), esc(a.n), esc(MxAsk.names(a)), `data-nav="/mx/umfrage/${a.id}"`, `${n - MxAsk.miss(a).length}/${n}`); }) };
  } };
}
