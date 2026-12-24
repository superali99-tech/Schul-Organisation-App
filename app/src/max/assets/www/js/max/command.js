/* Schulplan Max – ein Feld für Suche und Befehle (Nr. 2)
   Versteht kurze Sätze wie „Ben fehlt“, „Mia 2+“, „Timer 5“ oder „Hausaufgabe 7a S. 45 bis Freitag“ und zeigt vorher, was passiert. */
'use strict';

const MxCmd = {
  open: false, sel: 0, items: [], q: '',
  // Eine kleine Rücknahme für alles, was ein Befehl anlegt
  added(coll, obj) { return () => { removeById(coll, obj.id); save(); App.refresh(); }; },
  done(msg, undo) { save(); App.refresh(); UI.toast(msg, undo ? { undo } : {}); },

  // ---------------------------------------------------------------- Zusammenhang: welche Klasse, welche Stunde?
  ctx() {
    const cid = MxShell.classOf(App._main || App.path) || MxShell.classOf(App.path), { cur, next } = nowNext();
    const x = [cur, next].find((y) => y && cls(y.l.classId));
    return { cid: cid || (x && x.l.classId) || '', cur: cur && cls(cur.l.classId) ? cur.l : null };
  },
  // Stunde, zu der eine schnelle Eintragung heute gehört
  period(cid) {
    const ls = lessonsOn(today()).filter((l) => l.classId === cid && !l.cancelled && !l.holiday), n = nowMin();
    const l = ls.find((y) => { const p = periodTime(y.period); return p && n >= tmin(p.s) - 10 && n < tmin(p.e) + 15; });
    return l || null;
  },
  words(t) { return t.toLowerCase().replace(/[„“"!?;,()]/g, ' ').split(/\s+/).filter(Boolean); },
  // Kinder im Text finden: Vor- und Nachname, Kinder der aktuellen Klasse zuerst
  kids(text, ctx) {
    const w = MxCmd.words(text), out = [];
    for (const s of S.students) {
      const c = cls(s.classId); if (!c || c.archived) continue;
      const f = (s.firstName || '').toLowerCase(), l = (s.lastName || '').toLowerCase();
      const hf = f && w.some((x) => x === f || x === f.split(/[\s-]/)[0] || x === f + 's'), hl = l && w.some((x) => x === l || x === l + 's' || (hf && x.length < 3 && l.startsWith(x.replace('.', ''))));
      if (!hf && !hl) continue;
      out.push({ s, n: (hf ? 2 : 0) + (hl ? 3 : 0) + (s.classId === ctx.cid ? 1.5 : 0), hf, hl });
    }
    out.sort((a, b) => b.n - a.n);
    const best = out[0];
    if (!best) return [];
    // Mit vollem Namen eindeutig; sonst die Treffer der aktuellen Klasse, sonst alle gleich guten
    const top = out.filter((x) => x.n === best.n);
    return top.slice(0, 5).map((x) => x.s);
  },
  // Name des Kindes aus dem Text entfernen, damit nur der Befehl übrig bleibt
  strip(text, s) {
    let t = ' ' + text + ' ';
    [s.firstName, s.lastName].filter(Boolean).sort((a, b) => b.length - a.length).forEach((n) => { t = t.replace(new RegExp('(^|[\\s,])' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + 's?(?=[\\s,:.!]|$)', 'i'), ' '); });
    return t.replace(/\s+/g, ' ').trim();
  },
  classIn(text) {
    const t = ' ' + text.toLowerCase().replace(/[.,;:!?]/g, ' ') + ' ';
    return activeClasses().map((c) => ({ c, n: c.name.toLowerCase(), k: mxShort(c.name).toLowerCase() })).filter((x) => t.includes(' ' + x.n + ' ') || t.includes(' ' + x.k + ' ')).sort((a, b) => b.n.length - a.n.length)[0]?.c || null;
  },
  cut(text, c) { let t = ' ' + text + ' '; [c.name, mxShort(c.name)].forEach((n) => { t = t.replace(new RegExp('(\\s)(?:für |in |der |die |klasse )*' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=[\\s.,:;!?])', 'i'), '$1'); }); return t.replace(/\s+/g, ' ').trim(); },

  // ---------------------------------------------------------------- Befehle erkennen
  parse(raw) {
    const text = raw.trim(), t = text.toLowerCase(), ctx = MxCmd.ctx(), out = [];
    if (!t) return out;
    const add = (o) => out.push({ kind: 'cmd', c: '#14181d', ...o });
    let m;
    const kids = MxCmd.kids(text, ctx);
    kids.forEach((s) => MxCmd.kid(s, MxCmd.strip(text, s).toLowerCase(), MxCmd.strip(text, s), add));

    // Timer
    if ((m = t.match(/^(?:timer|stoppe?|wecker|noch)?\s*(\d{1,3})(?:[:.](\d{2}))?\s*(min|minuten?|sek|sekunden?|std|stunden?)?$/)) && (/^(timer|stopp|wecker|noch)/.test(t) || m[3])) {
      const u = m[3] || 'min', sec = u.startsWith('sek') ? +m[1] : u.startsWith('st') ? +m[1] * 3600 : +m[1] * 60 + (+m[2] || 0);
      if (sec > 0 && sec <= 36000) add({ i: 'timer', l: `Timer auf ${Timer.fmt(sec)} starten`, s: 'Läuft weiter, auch wenn du die Seite wechselst', run: () => { Timer.set(sec); Timer.start(); App.navigate('/tool/timer'); } });
    }
    // Punkte in Note umrechnen: „17/30“ oder „17 von 30“
    if ((m = t.match(/^(\d+(?:[.,]\d+)?)\s*(?:\/|von|aus)\s*(\d+(?:[.,]\d+)?)\s*(?:punkten?|p)?$/)) && parseNum(m[2]) > 0) {
      const p = parseNum(m[1]), x = parseNum(m[2]), c = cls(ctx.cid), gs = gsOf(c ? c.id : ''), pct = 100 * p / x;
      add({ i: 'percent', l: `${fmtNumShort(p)} von ${fmtNumShort(x)} Punkten: Note ${gs.format(gradeFromPercent(gs, pct))}`, s: `${fmtNum(pct, 1)} Prozent, nach deinem Notenschlüssel`, run: () => App.navigate('/tool/key') });
    }
    // Rechnen
    if (/^[\d\s.,+\-*x:/()]+$/.test(t) && /\d\s*[+\-*x:/]\s*\(?\d/.test(t)) {
      const v = MxCmd.calc(t);
      if (v != null) add({ i: 'calculator', l: `${text.replace(/\s+/g, ' ')} = ${fmtNumShort(v)}`, s: 'Antippen kopiert das Ergebnis', run: () => { Files.copy(fmtNumShort(v)); UI.toast('Kopiert'); } });
    }
    // Hell und dunkel
    if (/^(dunkel|nachtmodus|dark|hell|tagmodus|light)( modus|modus)?$/.test(t)) { const d = /^(dunkel|nacht|dark)/.test(t); add({ i: d ? 'moon' : 'sun', l: d ? 'Dunkel stellen' : 'Hell stellen', s: 'Aussehen der App', run: () => { S.settings.theme = d ? 'dark' : 'light'; save(); applyTheme(); App.render(false); } }); }

    const c = MxCmd.classIn(text), rest = c ? MxCmd.cut(text, c) : text, rl = rest.toLowerCase();
    // Wer ist dran?
    if (/\b(wer ist dran|zufall|zufällig|auslosen|ziehen|losen?)\b/.test(t) || (c && /^(dran|wer)$/.test(rl))) MxCmd.pick(c || cls(ctx.cid), add);
    // Gruppen
    if ((m = t.match(/\b(?:(\d+)(er)?\s*)?gruppen?\b(?:\s*(?:zu|mit|à|von)\s*(\d+))?/)) && (c || ctx.cid)) {
      const k = c || cls(ctx.cid), size = m[3] || (m[2] ? m[1] : ''), n = Number(size || m[1] || 4);
      if (k && n > 1) add({ i: 'users-round', l: size ? `${k.name} in Gruppen zu ${n} einteilen` : `${k.name} in ${n} Gruppen einteilen`, s: 'Fehlende Kinder werden ausgelassen', run: () => { Object.assign(Grouper, { cid: k.id, mode: size ? 'size' : 'count', n, noAbsent: true, groups: null }); App.navigate('/tool/groups/' + k.id); setTimeout(() => { const b = document.querySelector('[data-act="gr-go"]'); if (b) b.click(); }, 60); } });
    }
    // Entfall
    if (/\b(entfällt|fällt aus|ausfall|entfall)\b/.test(t)) {
      const w = parseWhen(text), d = w.date || today(), pm = t.match(/(\d{1,2})\.?\s*(?:stunde|std)/);
      const ls = lessonsOn(d).filter((l) => !l.cancelled && !l.holiday && (pm ? l.period === +pm[1] - 1 : c ? l.classId === c.id : true));
      ls.slice(0, 4).forEach((l) => add({ i: 'ban', l: `${mxLessonName(l)}, ${l.period + 1}. Stunde entfällt`, s: fmtDL(d), run: () => { const x = upsert('changes', { type: 'ausfall', date: d, period: l.period, classId: l.classId || '', note: '' }); MxCmd.done('Als Ausfall eingetragen', MxCmd.added('changes', x)); } }));
    }
    // Einträge anlegen
    MxCmd.create(text, c, add);
    // Tag ansehen: „morgen“, „Freitag“, „12.1.“
    const w = parseWhen(text);
    if (w.date && !w.time && /^(was (ist|steht|kommt)|tag|plan|an|am|los)?[\s?]*$/.test(w.rest.toLowerCase())) {
      const ls = lessonsOn(w.date).filter((l) => !l.holiday), ev = S.events.filter((e) => e.type !== 'ferien' && e.date <= w.date && (e.end || e.date) >= w.date), ta = S.tasks.filter((x) => !x.done && x.due === w.date);
      add({ i: 'calendar-days', l: `${relDay(w.date)}, ${fmtDL(w.date)}`, s: mxList([ls.length ? plural(ls.length, 'Stunde', 'Stunden') + ' (' + ls.map(mxLessonName).join(', ') + ')' : 'kein Unterricht', ...ev.map((e) => e.title), ta.length ? plural(ta.length, 'Aufgabe', 'Aufgaben') : '']), run: () => { App.calSel = w.date; App.navigate('/calendar'); } });
    }
    // Klasse mit Bereich: „7a Noten“, „9b Sitzplan“
    if (c) {
      const tabs = [['anwesen', 'Anwesenheit', 'user-check', `/attendance/${c.id}/${today()}/tag`], ['fehl', 'Fehlzeiten', 'user-check', `/class/${c.id}/attendance`], ['note', 'Noten', 'award', `/class/${c.id}/grades`], ['schnitt', 'Noten', 'award', `/class/${c.id}/grades`], ['mitarbeit', 'Mitarbeit', 'thumbs-up', `/class/${c.id}/behavior`], ['hausauf', 'Hausaufgaben', 'book-open', `/class/${c.id}/homework`], ['buch', 'Klassenbuch', 'notebook-pen', `/class/${c.id}/book`], ['sitz', 'Sitzplan', 'armchair', `/class/${c.id}/seating`], ['liste', 'Klassenliste', 'users', `/class/${c.id}/students`]];
      tabs.filter((x) => rl && rl.split(' ').some((y) => y.length > 2 && (y.startsWith(x[0]) || x[0].startsWith(y)))).slice(0, 2).forEach((x) => out.push({ kind: 'go', i: x[2], c: classColor(c), l: `${x[1]} ${c.name}`, s: subjectsOf(c.id).map((s) => s.name).join(', '), nav: x[3] }));
      if (/schnitt|durchschnitt/.test(t)) { const a = classAvg(c); if (a != null) add({ i: 'chart-line', l: `Schnitt ${c.name}: ${fmtNum(a, 2)}`, s: 'Alle Fächer, dieses Schuljahr', run: () => App.navigate(`/class/${c.id}/grades`) }); }
    }
    // Nachricht
    if ((m = text.match(/^(?:nachricht|mail|schreibe?|sende)\s+(?:an\s+)?(.+)$/i)) && c) {
      const eltern = /eltern/i.test(m[1]), body = MxCmd.cut(m[1], c).replace(/^(?:die |alle )?(?:eltern|kinder|klasse)\s*(?:der)?\s*[:,]?\s*/i, '').replace(/^[:,]\s*/, '');
      add({ i: 'send', l: `Nachricht an ${eltern ? 'die Eltern der ' : ''}${c.name}`, s: body ? `„${body}“` : 'Text schreibst du gleich', run: () => (typeof Mail !== 'undefined' ? Mail.compose({ to: [`c:${c.id}:${eltern ? 'e' : 'k'}`], x: capFirst(body) }) : App.navigate('/kids')) });
    }
    return out;
  },

  // Befehle zu einem Kind
  kid(s, r, orig, add) {
    const name = sName(s), c = cls(s.classId), col = classColor(c), L = MxCmd.period(s.classId), P = L ? L.period : null, when = L ? `${L.period + 1}. Stunde` : 'heute, ganzer Tag';
    let m;
    const att = (st, mins) => () => {
      const had = attRecord(s.classId, today(), P), r0 = attEnsure(s.classId, today(), P), old = r0.e[s.id] ? { ...r0.e[s.id] } : null;
      if (st) r0.e[s.id] = { ...(old || {}), s: st, ...(mins ? { m: mins } : {}) }; else delete r0.e[s.id];
      MxCmd.done(st ? `${sShort(s)}: ${ATT_STATES[st].l}` : `${sShort(s)} ist da`, () => { if (old) r0.e[s.id] = old; else delete r0.e[s.id]; if (!had) removeById('attendance', r0.id); save(); App.refresh(); });
    };
    const base = { c: col, sub: s };
    const obs = (k, txt = '') => () => { const o = upsert('observations', { studentId: s.id, classId: s.classId, date: today(), kind: k, text: txt }); MxCmd.done(`${OBS_KINDS[k].l}: ${sShort(s)}`, MxCmd.added('observations', o)); };
    if (/^(ist )?(heute )?(fehlt|krank|abwesend|nicht da|weg)( heute)?$/.test(r)) {
      const sick = /krank/.test(r);
      add({ ...base, i: 'user-round-x', l: `${name} fehlt${sick ? ' (krank)' : ''}`, s: `${c.name}, ${when}`, run: att(sick ? 'e' : 'f') });
      if (!sick) add({ ...base, i: 'user-round-check', l: `${name} fehlt entschuldigt`, s: `${c.name}, ${when}`, run: att('e') });
    }
    if (/^(ist )?(entschuldigt|beurlaubt)$/.test(r)) add({ ...base, i: 'user-round-check', l: `${name} ${/beur/.test(r) ? 'ist beurlaubt' : 'fehlt entschuldigt'}`, s: `${c.name}, ${when}`, run: att(/beur/.test(r) ? 'b' : 'e') });
    if (/^(ist )?(wieder )?(da|anwesend|zurück)$/.test(r)) add({ ...base, i: 'user-round-check', l: `${name} ist da`, s: `${c.name}, ${when}`, run: att('') });
    if ((m = r.match(/^(?:kommt |kam |ist )?(?:zu spät|verspätet|spät|verspätung)(?:\s*(?:um )?(\d{1,2})\s*(?:min|minuten?)?)?$/)) || (m = r.match(/^(\d{1,2})\s*(?:min|minuten?)\s*(?:zu spät|spät|verspätet)$/))) add({ ...base, i: 'clock', l: `${name} zu spät${m[1] ? `, ${m[1]} Minuten` : ''}`, s: `${c.name}, ${when}`, run: att('v', m[1] ? +m[1] : 0) });
    const K = [[/^(\+|plus|gut|super|toll|gemeldet)$/, 'plus'], [/^(-|–|minus|schlecht)$/, 'minus'], [/^(hat )?(die |keine )?(ha|hausaufgaben?)( vergessen| fehlen| fehlt| nicht)?$/, 'ha'], [/^(hat )?(das |kein )?(material|buch|heft|sportzeug)( vergessen| fehlt)?$/, 'mat'], [/^(stört|störung|gestört|laut|quatscht)$/, 'stoer'], [/^(lob|gelobt|loben)$/, 'lob']];
    K.filter((k) => k[0].test(r)).forEach((k) => add({ ...base, i: OBS_KINDS[k[1]].i, l: `${name}: ${OBS_KINDS[k[1]].l}`, s: `${c.name}, heute eintragen`, run: obs(k[1]) }));
    if ((m = orig.match(/^(?:notiz|vermerk|beobachtung)\s*:?\s+(.{3,})$/i))) add({ ...base, i: 'sticky-note', l: `Beobachtung zu ${name}`, s: `„${m[1]}“`, run: obs('note', capFirst(m[1])) });
    // Note: „Mia 2+“, „Mia mündlich 2“
    if ((m = r.match(/^(?:bekommt |hat )?(?:eine? |die )?(?:note )?(mündlich|test|arbeit|sonstige[sr]?)?\s*(?:note )?(\d{1,2}(?:[.,]\d)?\s*[+\-–]?|\d[+\-–]?)\s*(mündlich|test|arbeit|sonstige[sr]?)?$/)) ) {
      const gs = gsOf(c.id), v = gs.parse(m[2].replace(/\s/g, '').replace('–', '-')), kind = m[1] || m[3] || 'mündlich';
      const ca = S.categories.find((x) => (kind.startsWith('test') ? /test/i : kind.startsWith('arbeit') ? /arbeit|klausur/i : kind.startsWith('sonst') ? /sonst/i : /münd|mitarbeit/i).test(x.name)) || S.categories[0];
      const L2 = L || {}, sid = L2.subjectId || (subjectsOf(s.classId)[0] || {}).id || '';
      if (v != null && ca) add({ ...base, i: 'award', l: `${name}: Note ${gs.format(v)}`, s: `${ca.name}, ${subName(sid)}, ${c.name}`, run: () => {
        const title = `${/münd|mitarbeit/i.test(ca.name) ? 'Mündlich' : ca.name} ${fmtDS(today())}`;
        let a = S.assessments.find((x) => x.classId === s.classId && x.subjectId === sid && x.catId === ca.id && x.date === today() && x.title === title), fresh = false;
        if (!a) { a = upsert('assessments', { classId: s.classId, subjectId: sid, catId: ca.id, date: today(), title, weight: 1, maxPoints: null, grades: {} }); fresh = true; }
        const old = a.grades[s.id]; a.grades[s.id] = { ...(old || {}), v };
        MxCmd.done(`Note ${gs.format(v)} für ${sShort(s)} gespeichert`, () => { if (fresh) removeById('assessments', a.id); else if (old) a.grades[s.id] = old; else delete a.grades[s.id]; save(); App.refresh(); });
      } });
    }
    if (/^(eltern|anrufen|telefon|nummer)( anrufen)?$/.test(r) && (s.parentPhone || s.phone)) add({ ...base, i: 'phone', l: `${name}: ${s.parentPhone || s.phone}`, s: 'Antippen zum Anrufen', run: () => { location.href = 'tel:' + (s.parentPhone || s.phone).replace(/[^\d+]/g, ''); } });
    if (/^(noten|schnitt|akte|zeugnis)$/.test(r)) { const a = studentAverage(s.id, s.classId, {}); add({ ...base, i: 'folder-open', l: `${name}${a.avg != null ? `: Schnitt ${fmtNum(a.avg, 2)}` : ''}`, s: 'Akte öffnen', run: () => App.navigate(App.match('/mx/akte/' + s.id) ? '/mx/akte/' + s.id : '/student/' + s.id) }); }
  },

  // Zufällig jemanden ziehen: Fehlende bleiben draußen, niemand kommt doppelt, bis alle dran waren
  draw1(cid) {
    const ab = absentOn(cid, today()), all = studentsOf(cid).filter((s) => !ab.has(s.id)), used = new Set(Picker.used[cid] || []); let pool = all.filter((s) => !used.has(s.id));
    if (!pool.length) { Picker.used[cid] = []; pool = all; }
    const s = pool[Math.floor(Math.random() * pool.length)]; if (!s) return null;
    (Picker.used[cid] = Picker.used[cid] || []).push(s.id); return s;
  },
  pick(c, add) {
    if (!c || !studentsOf(c.id).length) return;
    add({ i: 'shuffle', c: classColor(c), l: `Jemanden aus der ${c.name} ziehen`, s: 'Fehlende bleiben draußen, niemand kommt doppelt dran', run: () => { const s = MxCmd.draw1(c.id); if (!s) { UI.toast('Heute ist niemand da'); return; } UI.toast(`${sName(s)} ist dran`, { ms: 5000 }); Native.call('vibrate', 30); } });
  },

  // Aufgabe, Termin, Hausaufgabe, Notiz, Erinnerung
  create(text, c, add) {
    let m; const w0 = (x) => { const w = parseWhen(x); return { ...w, title: capFirst(cleanTitle(w.rest.replace(/\b(bis|am|um)\b\s*$/i, ''))) }; };
    const day = (d, tm) => mxList([d ? relDay(d) + (Math.abs(daysBetween(today(), d)) > 1 ? ', ' + fmtDS(d) : '') : '', tm ? tm + ' Uhr' : '']);
    if ((m = text.match(/^(?:erinnere mich|erinner mich|erinnerung|denk dran|denke dran)\s*(?:daran|an)?\s*:?\s*(.+)$/i))) {
      const w = w0(m[1]); if (w.title) add({ i: 'bell-ring', l: `Erinnern: ${w.title}`, s: day(w.date || today(), w.time || '') || 'ohne Datum', run: () => { const o = upsert('tasks', { title: w.title, due: w.date || today(), time: w.time || '', prio: 1, cat: '', remind: true, done: false, created: today() }); MxCmd.done('Erinnerung gespeichert', MxCmd.added('tasks', o)); } });
      return;
    }
    if ((m = text.match(/^(?:neue )?(?:aufgabe|todo|to-do|merken?)\s*:?\s+(.+)$/i))) {
      const w = w0(m[1]); if (w.title) add({ i: 'list-todo', l: `Aufgabe: ${w.title}`, s: day(w.date, w.time) || 'ohne Datum', run: () => { const o = upsert('tasks', { title: w.title, due: w.date || '', time: w.time || '', prio: 0, cat: '', classId: c ? c.id : '', remind: !!w.time, done: false, created: today() }); MxCmd.done('Aufgabe gespeichert', MxCmd.added('tasks', o)); } });
      return;
    }
    if ((m = text.match(/^(?:neuer )?termin\s*:?\s+(.+)$/i)) || (/konferenz|elternabend|sprechtag|ausflug|wandertag/i.test(text) && parseWhen(text).date && (m = [0, text]))) {
      const w = w0(m[1]); if (w.title) add({ i: 'calendar-plus', l: `Termin: ${w.title}`, s: day(w.date || today(), w.time), run: () => { const o = upsert('events', { title: w.title, type: 'termin', date: w.date || today(), time: w.time || '', remind: w.time ? '60' : '1440' }); MxCmd.done('Termin gespeichert', MxCmd.added('events', o)); } });
      return;
    }
    if ((m = text.match(/^(?:neue )?(?:hausaufgabe|ha)\s*:?\s+(.+)$/i))) {
      const k = c || cls(MxCmd.ctx().cid); if (!k) return;
      const w = w0(c ? MxCmd.cut(m[1], c) : m[1]), due = w.date || nextLessonDate(k.id, today()) || addDays(today(), 7);
      if (w.title) add({ i: 'book-open', c: classColor(k), l: `Hausaufgabe ${k.name}: ${w.title}`, s: 'fällig ' + day(due), run: () => { const o = upsert('homework', { title: w.title, classId: k.id, subjectId: (MxCmd.period(k.id) || {}).subjectId || (subjectsOf(k.id)[0] || {}).id || '', given: today(), due, desc: '', done: false }); MxCmd.done('Hausaufgabe gespeichert', MxCmd.added('homework', o)); } });
      return;
    }
    if ((m = text.match(/^(?:neue )?notiz\s*:?\s+(.+)$/i))) {
      add({ i: 'sticky-note', l: 'Notiz speichern', s: `„${m[1]}“`, run: () => { const b = capFirst(m[1]), o = { id: uid(), title: b.slice(0, 40), body: b, color: '', pinned: false, classId: c ? c.id : '', updated: new Date().toISOString() }; S.notes.push(o); MxCmd.done('Notiz gespeichert', MxCmd.added('notes', o)); } });
      return;
    }
    // Freier Text ohne Schlüsselwort: als Aufgabe oder Notiz anbieten
    if (text.length > 7 && /\s/.test(text) && !/\?$/.test(text)) {
      const w = w0(text);
      if (w.title.length > 3) out2(w);
    }
    function out2(w) { add({ low: true, i: 'list-todo', c: '#56657a', l: `Als Aufgabe speichern`, s: mxList([`„${w.title}“`, day(w.date, w.time)]), run: () => { const o = upsert('tasks', { title: w.title, due: w.date || '', time: w.time || '', prio: 0, cat: '', remind: !!w.time, done: false, created: today() }); MxCmd.done('Aufgabe gespeichert', MxCmd.added('tasks', o)); } }); }
  },
  // Kleiner Rechner ohne eval: + − * / und Klammern
  calc(src) {
    const s = src.replace(/\s/g, '').replace(/,/g, '.').replace(/x/g, '*').replace(/:/g, '/'); let i = 0;
    const num = () => { if (s[i] === '(') { i++; const v = sum_(); if (s[i] !== ')') throw 0; i++; return v; } if (s[i] === '-') { i++; return -num(); } const m = /^\d+(\.\d+)?/.exec(s.slice(i)); if (!m) throw 0; i += m[0].length; return parseFloat(m[0]); };
    const mul = () => { let v = num(); while (s[i] === '*' || s[i] === '/') { const o = s[i++], b = num(); if (o === '/' && !b) throw 0; v = o === '*' ? v * b : v / b; } return v; };
    const sum_ = () => { let v = mul(); while (s[i] === '+' || s[i] === '-') { const o = s[i++], b = mul(); v = o === '+' ? v + b : v - b; } return v; };
    try { const v = sum_(); return i === s.length && isFinite(v) ? Math.round(v * 1e6) / 1e6 : null; } catch (e) { return null; }
  },

  // ---------------------------------------------------------------- Suche
  find(raw) {
    const q = raw.trim().toLowerCase(); if (!q) return [];
    const ws = q.split(/\s+/), hit = (t) => { const x = (t || '').toLowerCase(); return ws.every((w) => x.includes(w)); }, score = (t) => { const x = (t || '').toLowerCase(); return x === q ? 0 : x.startsWith(q) ? 1 : new RegExp('(^|[\\s-])' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(x) ? 2 : 3; };
    const g = [], sec = (t, arr, max = 5) => { const a = arr.sort((x, y) => x.o - y.o).slice(0, max); if (a.length) g.push({ t, l: a, o: a[0].o }); };
    const ok = (s) => cls(s.classId) && !cls(s.classId).archived;
    sec('Klassen', activeClasses().filter((c) => hit(c.name + ' ' + subjectsOf(c.id).map((s) => s.name).join(' '))).map((c) => ({ mark: mxMark(c), l: c.name, s: subjectsOf(c.id).map((s) => s.name).join(', '), nav: '/class/' + c.id, o: score(c.name) })));
    sec('Kinder', S.students.filter((s) => ok(s) && hit(`${s.firstName} ${s.lastName} ${s.firstName} ${s.tags || ''} ${s.parentName || ''}`)).map((s) => ({ av: s, l: sName(s), s: cName(s.classId), nav: '/student/' + s.id, o: Math.min(score(s.firstName), score(s.lastName), score(sName(s))) })), 6);
    const seen = new Set();
    if (q.length > 1) {
      sec('Funktionen', MxToc.groups().flatMap((x) => x.l.map((e) => ({ e, g: x.t }))).filter((x) => hit(x.e.l + ' ' + (x.e.k || '')) && !seen.has(x.e.l) && seen.add(x.e.l)).map((x) => ({ i: x.e.i, c: MX_GC[x.g] || '#56657a', l: x.e.l, s: x.g, nav: x.e.nav, act: x.e.act, root: x.e.root, o: score(x.e.l) })), 6);
      const it = (coll, title, sub, i, act) => S[coll].filter((x) => hit(title(x) + ' ' + (x.notes || x.body || x.desc || x.content || ''))).slice(-60).reverse().map((x) => ({ i, c: x.classId && cls(x.classId) ? classColor(x.classId) : '#56657a', l: title(x) || 'Ohne Titel', s: sub(x), ...act(x), o: score(title(x)) + 1 }));
      sec('Arbeiten und Tests', it('assessments', (a) => a.title, (a) => mxList([cName(a.classId), a.date ? relDay(a.date) : '']), 'file-text', (a) => ({ nav: '/assessment/' + a.id })), 4);
      sec('Aufgaben', it('tasks', (x) => x.title, (x) => (x.done ? 'erledigt' : x.due ? relDay(x.due) : 'offen'), 'list-todo', (x) => ({ act: 'task-edit', id: x.id })), 4);
      sec('Termine', it('events', (x) => x.title, (x) => mxList([relDay(x.date), x.time ? x.time + ' Uhr' : '', x.place]), 'calendar', (x) => ({ act: 'event-edit', id: x.id })), 4);
      sec('Hausaufgaben', it('homework', (x) => x.title, (x) => mxList([cName(x.classId), x.due ? 'fällig ' + relDay(x.due).toLowerCase() : '']), 'book-open', (x) => ({ act: 'hw-edit', id: x.id })), 4);
      sec('Notizen', it('notes', (x) => x.title || (x.body || '').slice(0, 60), (x) => (x.title ? (x.body || '').slice(0, 70) : ''), 'sticky-note', (x) => ({ act: 'note-open', id: x.id })), 4);
      sec('Klassenbuch', it('lessons', (x) => x.topic || '', (x) => mxList([cName(x.classId), relDay(x.date)]), 'notebook-pen', (x) => ({ nav: `/lesson/${x.date}/${x.period}` })), 4);
    }
    return g.sort((a, b) => a.o - b.o);
  },

  // Vorschläge, solange nichts getippt ist
  start() {
    const ctx = MxCmd.ctx(), c = cls(ctx.cid), g = [], ex = (l, s, i) => ({ i, c: '#14181d', l, s, fill: l });
    const kid = c && studentsOf(c.id)[0];
    if (ctx.cur) { const l = ctx.cur, d = today(); g.push({ t: `Jetzt: ${mxLessonName(l)}`, l: [App.match(`/mx/cockpit/${d}/${l.period}`) && { i: 'play', c: classColor(c), l: 'Stunde führen', s: 'Sitzplan, Anwesenheit und Timer', nav: `/mx/cockpit/${d}/${l.period}` }, { i: 'user-check', c: classColor(c), l: 'Anwesenheit', s: `${l.period + 1}. Stunde`, nav: `/attendance/${l.classId}/${d}/${l.period}` }, { i: 'shuffle', c: classColor(c), l: 'Wer ist dran?', s: 'Zieht sofort jemanden', run: () => { const o = []; MxCmd.pick(cls(l.classId), (x) => o.push(x)); if (o[0]) o[0].run(); } }].filter(Boolean) }); }
    const rec = (Max.part('cmd', { r: [] }).r || []).filter((r) => App.match(r.n.split('?')[0])).slice(0, 4);
    if (rec.length) g.push({ t: 'Zuletzt', l: rec.map((r) => ({ i: r.i || 'history', c: r.c || '#56657a', l: r.l, s: r.s || '', nav: r.n })) });
    g.push({ t: 'Das verstehe ich', l: [kid && ex(`${kid.firstName} fehlt`, 'Trägt die Fehlzeit ein', 'user-round-x'), kid && ex(`${kid.firstName} 2+`, 'Speichert eine mündliche Note', 'award'), ex('Timer 5', 'Startet sofort', 'timer'), c && ex(`Hausaufgabe ${mxShort(c.name)} Seite 45 Nr. 3`, 'Fällig zur nächsten Stunde', 'book-open'), ex('Aufgabe Kopien machen morgen um 7', 'Mit Datum und Erinnerung', 'list-todo'), ex('17 von 30', 'Rechnet Punkte in eine Note um', 'percent'), ex('Freitag', 'Zeigt den ganzen Tag', 'calendar-days')].filter(Boolean) });
    return g;
  },
  remember(x) {
    if (!x.nav || x.fill) return;
    const p = Max.part('cmd', { r: [] }); if (!Array.isArray(p.r)) p.r = [];
    p.r = [{ n: x.nav, l: x.l, s: x.s || '', i: x.i || (x.av ? 'user-round' : 'users'), c: x.c || (x.av ? classColor(x.av.classId) : '') }, ...p.r.filter((r) => r.n !== x.nav)].slice(0, 8); save();
  },

  // ---------------------------------------------------------------- Oberfläche
  show(q = '') {
    const box = $('#mx-layer'); if (!box || (typeof Lock !== 'undefined' && Lock.active) || Auth.active) return;
    UI.closeAll(); MxCmd.open = true; MxCmd.sel = 0;
    box.innerHTML = `<div class="cmd-bg" data-act="mx-cmd-close"></div><div class="cmd" role="dialog" aria-modal="true" aria-label="Suchen oder Befehl"><div class="cmd-in">${icon('search')}<input id="cmd-q" type="text" enterkeyhint="go" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Suchen oder Befehl" aria-label="Suchen oder Befehl" aria-controls="cmd-l" value="${esc(q)}"><button class="cmd-b" data-act="mx-cmd-close" aria-label="Schließen">${icon('x')}</button></div><div class="cmd-l" id="cmd-l" role="listbox"></div></div>`;
    box.classList.add('on');
    const i = $('#cmd-q'); i.focus(); i.setSelectionRange(q.length, q.length);
    i.addEventListener('input', () => { MxCmd.sel = 0; MxCmd.draw(); });
    i.addEventListener('keydown', (e) => {
      const n = MxCmd.items.length;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (n) { MxCmd.sel = (MxCmd.sel + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; MxCmd.mark(); } }
      else if (e.key === 'Enter') { e.preventDefault(); MxCmd.run(MxCmd.sel); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (i.value) { i.value = ''; MxCmd.sel = 0; MxCmd.draw(); } else MxCmd.hide(); }
    });
    MxCmd.draw();
  },
  hide() { const box = $('#mx-layer'); MxCmd.open = false; if (box) { box.classList.remove('on'); box.innerHTML = ''; } },
  draw() {
    const i = $('#cmd-q'), l = $('#cmd-l'); if (!i || !l) return;
    const q = MxCmd.q = i.value; let g;
    if (!q.trim()) g = MxCmd.start();
    else {
      const p = MxCmd.parse(q), f = MxCmd.find(q), low = p.filter((x) => x.low), hi = p.filter((x) => !x.low);
      g = [...(hi.length ? [{ t: 'Befehl', l: hi.slice(0, 6) }] : []), ...f.map((x) => ({ t: x.t, l: x.l })), ...(low.length ? [{ t: 'Neu anlegen', l: low }] : [])];
    }
    MxCmd.items = g.flatMap((x) => x.l); let n = 0;
    l.innerHTML = g.map((x) => `<div class="cmd-h">${esc(x.t)}</div>${x.l.map((e) => { const k = n++; return `<button class="cmd-i ${e.kind === 'cmd' ? 'do' : ''}" role="option" id="cmd-i${k}" data-act="mx-cmd-run" data-id="${k}">${e.mark || (e.av ? UI.avatar(e.av, 'sm') : mxIc(ICONS[e.i] ? e.i : 'circle', e.c || '#56657a'))}<span><b>${esc(e.l)}</b>${e.s ? `<small>${esc(e.s)}</small>` : ''}</span>${e.fill ? icon('corner-down-left', 'cmd-f') : ''}</button>`; }).join('')}`).join('')
      || `<p class="cmd-0">Dazu finde ich nichts. Probiere einen Namen, eine Klasse oder zum Beispiel „Timer 5“.</p>`;
    l.scrollTop = 0; MxCmd.mark();
  },
  mark() { const l = $('#cmd-l'); if (!l) return; l.querySelectorAll('.cmd-i').forEach((b, k) => { const on = k === MxCmd.sel; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); if (on && MxCmd.sel) b.scrollIntoView({ block: 'nearest' }); }); const i = $('#cmd-q'); if (i) i.setAttribute('aria-activedescendant', 'cmd-i' + MxCmd.sel); },
  run(k) {
    const x = MxCmd.items[k]; if (!x) return;
    if (x.fill) { const i = $('#cmd-q'); i.value = x.fill; i.focus(); MxCmd.sel = 0; MxCmd.draw(); return; }
    MxCmd.remember(x); MxCmd.hide();
    if (x.run) x.run();
    else if (x.nav) App.navigate(x.nav, { root: !!x.root });
    else if (x.act && A[x.act]) { const b = document.createElement('button'); b.dataset.act = x.act; if (x.id) b.dataset.id = x.id; A[x.act](b, new Event('click')); }
  },
};

if (Max.on()) {
  A['mx-cmd'] = (el) => MxCmd.show((el && el.dataset && el.dataset.q) || '');
  A['mx-cmd-close'] = () => MxCmd.hide();
  A['mx-cmd-run'] = (el) => MxCmd.run(Number(el.dataset.id));
  // Strg/Cmd+K und „/“ öffnen das Feld (vor dem Tastenkürzel der normalen App)
  window.addEventListener('keydown', (e) => {
    const f = e.target && e.target.matches && e.target.matches('input, textarea, select, [contenteditable]');
    if (((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'k') || (e.key === '/' && !f && !e.ctrlKey && !e.metaKey && !e.altKey)) {
      if ((typeof Studio !== 'undefined' && Studio.active) || document.body.classList.contains('beam')) return;
      e.preventDefault(); e.stopImmediatePropagation(); if (MxCmd.open) MxCmd.hide(); else MxCmd.show();
    }
  }, true);
  // Zurück-Taste schließt zuerst das Feld
  const back0 = App.handleBack;
  App.handleBack = function () { if (MxCmd.open) { MxCmd.hide(); return true; } return back0.apply(this, arguments); };
  // Die alte Suchseite führt ins neue Feld
  Max.page('/search', () => { setTimeout(() => { App.back(); MxCmd.show(App.searchQ || ''); }, 0); return { title: 'Suche', html: '' }; });
}
