/* Schulplan Max – Monatsbericht für Eltern (Nr. 23): ein Blatt pro Kind mit kurzem Text, Noten, Fehltagen, Themen und Terminen.
   Der Text entsteht nur aus dem, was im Monat eingetragen wurde, und lässt sich für jedes Kind ändern. */
'use strict';

const MB_PARTS = [['noten', 'Noten'], ['fehl', 'Fehltage'], ['ha', 'Hausaufgaben'], ['mit', 'Mitarbeit'], ['thema', 'Themen'], ['plan', 'Termine']];
// {M} Monat, {V} Vorname, {er} {Er} {ihm} {ihn} passen sich an. Stufe 0 = beste Note
const MB_ONE = [
  ['{V} hat im {M} eine sehr gute Note bekommen.', 'Eine sehr gute Note im {M}: Das hat {V} toll gemacht.'], ['{V} hat im {M} eine gute Note bekommen.', 'Im {M} gab es für {V} eine gute Note.'],
  ['{V} hat im {M} eine ordentliche Note bekommen.', 'Im {M} gab es für {V} eine ordentliche Note.'], ['Die Note von {V} war im {M} ausreichend.', 'Im {M} hat {V} eine ausreichende Note bekommen.'],
  ['Die Note von {V} war im {M} leider schwach.', 'Im {M} hat {V} leider eine schwache Note bekommen.'],
];
const MB_MANY = [
  ['{V} hat im {M} sehr gute Noten bekommen.', 'Im {M} waren die Noten von {V} sehr gut.'], ['{V} hat im {M} gute Noten bekommen.', 'Im {M} waren die Noten von {V} gut.'],
  ['{V} hat im {M} ordentliche Noten bekommen.', 'Im {M} waren die Noten von {V} in Ordnung.'], ['Die Noten von {V} waren im {M} ausreichend.', 'Im {M} hat {V} ausreichende Noten bekommen.'],
  ['Die Noten von {V} waren im {M} leider schwach.', 'Im {M} ist {V} vieles schwergefallen.'],
];

const MxMonth = {
  cur: '',
  st() { const r = Max.part('month', {}); r.parts = r.parts || Object.fromEntries(MB_PARTS.map((x) => [x[0], 1])); ['txt', 'v', 'all', 'sent'].forEach((k) => { r[k] = r[k] || {}; }); return r; },
  // Bis zum 12. geht es meist noch um den Monat davor
  m: () => MxMonth.cur || (Number(today().slice(8)) <= 12 ? addDays(today().slice(0, 8) + '01', -1) : today()).slice(0, 7),
  span(m) { const a = m + '-01', b = addDays(addMonths(a, 1), -1); return { from: a, to: b }; },
  name: (m, y) => MONTHS[Number(m.slice(5)) - 1] + (y ? ' ' + m.slice(0, 4) : ''),
  key: (cid, m) => `${cid}|${m}`,
  val(k, s, m, v) { const o = MxMonth.st()[k], q = MxMonth.key(s.classId, m); if (v === undefined) return (o[q] || {})[s.id]; o[q] = o[q] || {}; if (v === null) delete o[q][s.id]; else o[q][s.id] = v; return v; },
  data(s, m) { const c = cls(s.classId), o = MxMonth.span(m); return { c, o, gs: gsOf(c.id), n: obsCounts(s.id, o), d: MxLetter.days(s, o), late: attStats(s.id, o).v, hw: MxMonth.homework(c, o), notes: MxMark.subs(c.id).flatMap((b) => MxMark.points(s.id, c.id, b.id, o.from, o.to).map((p) => ({ ...p, b }))) }; },
  // Gab es in dem Monat überhaupt Hausaufgaben?
  homework: (c, o) => S.homework.some((h) => h.classId === c.id && inRange(h.due || h.given || '', o.from, o.to < today() ? o.to : today())) || S.observations.some((x) => x.classId === c.id && x.kind === 'ha' && inRange(x.date, o.from, o.to)),
  // ------------------------------------------------ Text aus den Einträgen
  compose(s, m) {
    const D = MxMonth.data(s, m), { c, o, gs, n, d } = D, P = MxMonth.st().parts, M = MxMonth.name(m), sd = Math.abs(hashInt(s.id + m)) + (MxMonth.val('v', s, m) || 0), out = [], w = (x) => x.split(' ')[0];
    const add = (l, i = 0) => { const r = l.map((_, j) => MxReport.say(s, l[(sd + i + j) % l.length].replace(/\{M\}/g, M), !out.length)); out.push(r.find((x) => !out.length || w(x) !== w(out[out.length - 1])) || r[0]); };
    let L = 0;
    if (P.noten && D.notes.length) {
      const lv = D.notes.map((x) => clamp(gs.level(x.v), 1, 5)), mean = (l) => avg(l.map((x) => x.v)); L = clamp(Math.round(avg(lv)), 1, 5);
      if (lv.length > 1 && Math.max(...lv) - Math.min(...lv) >= 3) add(['Die Noten von {V} waren im {M} sehr unterschiedlich.', 'Im {M} gab es für {V} gute und weniger gute Noten.']); else add((lv.length > 1 ? MB_MANY : MB_ONE)[L - 1]);
      // Vergleich mit den Wochen davor, nur im selben Fach und im selben Halbjahr
      const t0 = [termRange('2')[0], termRange('1')[0]].find((x) => x && x <= o.from) || addDays(o.from, -120), df = [...groupBy(D.notes, (x) => x.b.id)].map(([b, l]) => { const p = MxMark.points(s.id, c.id, b, t0, addDays(o.from, -1)); return p.length ? mean(p) - mean(l) : null; }).filter((x) => x != null), g = df.length ? avg(df) * (gs.low ? 1 : -0.35) : 0;
      if (g >= 0.7) add(['Das ist besser als in den Wochen davor.', 'Damit geht es deutlich nach oben.'], 1); else if (g <= -0.7) add(['In den Wochen davor lief es besser.', 'Davor waren die Noten besser.'], 1);
      if (L >= 4 || g <= -0.7) add(['Regelmäßiges Üben in kleinen Schritten hilft jetzt am meisten.', 'Schon zehn Minuten Üben am Tag helfen {ihm} weiter.'], 2);
    }
    const g = n.plus + n.lob;
    if (P.mit) {
      if (g >= 4) add(['{Er} meldet sich oft und arbeitet sehr gut mit.', 'Im Unterricht arbeitet {er} sehr gut mit.']); else if (g && g > n.minus) add(['{Er} hat im Unterricht gut mitgearbeitet.', 'Im Unterricht hat {er} gut mitgemacht.']); else if (n.minus >= 2) add(['Im Unterricht kann {er} sich gern öfter melden.', '{Er} sollte sich im Unterricht öfter melden.']);
      if (n.stoer >= 2) add(['Im Unterricht war {er} manchmal unruhig.', 'Ruhig mitzuarbeiten fiel {ihm} manchmal schwer.'], 1);
    }
    if (P.ha) {
      if (n.ha >= 3) add([`Die Hausaufgaben fehlten ${n.ha} Mal. Bitte schauen Sie abends kurz mit darauf.`, `${n.ha} Mal fehlten die Hausaufgaben. Fragen Sie bitte zu Hause öfter einmal nach.`]); else if (n.ha) add(n.ha === 1 ? ['Einmal fehlte die Hausaufgabe.', 'Eine Hausaufgabe hat gefehlt.'] : ['Zweimal fehlten die Hausaufgaben.', 'Die Hausaufgaben fehlten zweimal.']); else if (D.hw) add(['Die Hausaufgaben waren immer da.', 'Auf die Hausaufgaben ist Verlass.']);
      if (n.mat >= 2) add(n.ha ? ['Auch das Material war nicht immer dabei.'] : ['Das Material war nicht immer dabei.', 'Beim Material fehlte manchmal etwas.']);
    }
    if (P.fehl) { if (d.all >= 5) add(['Durch die Fehltage hat {er} einiges nachzuholen.', '{Er} hat oft gefehlt und muss einiges nachholen.']); if (d.f) add([`Für ${d.f === 1 ? 'einen Fehltag' : `${d.f} Fehltage`} fehlt noch die Entschuldigung.`, `Bitte reichen Sie für ${d.f === 1 ? 'einen Fehltag' : `${d.f} Fehltage`} noch die Entschuldigung nach.`]); }
    if (!out.length) add(P.noten ? ['Im {M} gab es für {V} keine neuen Noten.', '{V} hat im {M} keine neuen Noten bekommen.'] : ['Im {M} gibt es zu {V} nichts Besonderes zu berichten.']);
    else if ((L ? L <= 2 : g >= 1) && n.ha <= 1 && !d.f && n.stoer < 2 && n.minus <= g) add(['Weiter so!', 'Das war ein guter Monat.', 'Darauf kann {V} stolz sein.'], 1);
    return out.join(' ');
  },
  text(s, m) { const v = MxMonth.val('txt', s, m); return v == null ? MxMonth.compose(s, m) : v; },
  // ------------------------------------------------ Inhalt
  facts(D) {
    const P = MxMonth.st().parts, g = D.n.plus + D.n.lob;
    return [P.fehl && [D.d.all, D.d.all === 1 ? 'Fehltag' : 'Fehltage', D.d.f ? `${D.d.f} ohne Entschuldigung` : ''], P.fehl && D.late && [D.late, 'Mal zu spät', ''], P.ha && D.hw && [D.n.ha, D.n.ha === 1 ? 'Hausaufgabe fehlte' : 'Hausaufgaben fehlten', ''], P.mit && g && [g, 'Plus und Lob', '']].filter(Boolean);
  },
  // Themen aus dem Klassenbuch, nach Fach und ohne Doppelte
  topics(c, o) {
    const g = new Map(), end = o.to < today() ? o.to : today();
    sortBy(S.lessons.filter((l) => l.classId === c.id && l.topic && l.status !== 'ausgefallen' && inRange(l.date, o.from, end)), 'date').forEach((l) => { const k = l.subjectId || '', a = g.get(k) || [], t = l.topic.trim(); if (!a.some((x) => x.toLowerCase() === t.toLowerCase())) a.push(t); g.set(k, a); });
    return [...g].map(([k, l]) => ({ n: subName(k), l: l.slice(-8) }));
  },
  // Was in den nächsten sechs Wochen kommt. Konferenzen, Aufsichten und Fortbildungen gehen Eltern nichts an.
  ahead(c, o) {
    const a = addDays(o.to < addDays(today(), -31) ? o.to : today(), 1), b = addDays(a, 41), out = [], many = subjectsOf(c.id).length > 1;
    S.assessments.forEach((x) => { if (x.classId === c.id && x.date >= a && x.date <= b && (cat(x.catId) || {}).exam) out.push({ d: x.date, t: x.title, s: many ? subName(x.subjectId) : '' }); });
    S.events.forEach((e) => { const free = e.type === 'ferien' || e.type === 'feiertag'; if (e.date < a || e.date > b || !(free || (e.classId === c.id && !['konferenz', 'fortbildung', 'aufsicht'].includes(e.type)))) return; out.push({ d: e.date, b: e.end && e.end !== e.date ? e.end : '', t: e.title, s: e.time ? `${e.time} Uhr` : '' }); });
    return sortBy(out.filter((x, i) => out.findIndex((y) => y.d === x.d && y.t === x.t) === i), 'd').slice(0, 8);
  },
  hello: (s) => MxLetter.val('Anrede', s) + ',',
  who: () => teacherName() || S.settings.teacher || '',
  sheet(s, m) {
    const D = MxMonth.data(s, m), { c, gs, o } = D, P = MxMonth.st().parts, f = MxMonth.facts(D), tp = P.thema ? MxMonth.topics(c, o) : [], ah = P.plan ? MxMonth.ahead(c, o) : [], many = MxMark.subs(c.id).length > 1, all = MxMonth.st().all[MxMonth.key(c.id, m)];
    return `<div class="mxl mbl" style="--k:${classColor(c)}"><div class="mxl-h"><b>${esc(S.settings.school || '')}</b><span>${esc(MxMonth.who())}</span></div>
      <div class="mbl-t"><h1>${esc(sName(s))}</h1><p>Monatsbericht ${MxMonth.name(m, true)}, Klasse ${esc(c.name.replace(/^klasse\s+/i, ''))}</p></div>
      <div class="mxl-t">${MxLetter.body(`${MxMonth.hello(s)}\n\n${MxMonth.text(s, m)}`)}</div>
      ${f.length ? `<div class="mbl-f">${f.map((x) => `<div><b>${x[0]}</b><span>${x[1]}${x[2] ? `<br>${x[2]}` : ''}</span></div>`).join('')}</div>` : ''}
      ${P.noten && D.notes.length ? `<h2>Noten</h2><table>${sortBy(D.notes, 'd').map((p) => `<tr><td>${fmtDS(p.d)}</td><td>${many ? `${esc(p.b.name)}: ` : ''}${esc(p.a.title)}</td><td><b>${esc(gs.format(p.v))}</b>${gs.id === 'punkte' ? ' Punkte' : ''}</td></tr>`).join('')}</table>` : ''}
      ${tp.length ? `<h2>Das haben wir gemacht</h2>${tp.map((x) => `<p class="mbl-p">${tp.length > 1 ? `<b>${esc(x.n)}:</b> ` : ''}${esc(x.l.join(', '))}</p>`).join('')}` : ''}
      ${ah.length ? `<h2>Das kommt als Nächstes</h2><table>${ah.map((x) => `<tr><td>${x.b ? `${fmtDS(x.d)} bis ${fmtDS(x.b)}` : fmtDW(x.d)}</td><td>${esc(x.t)}${x.s ? `, ${esc(x.s)}` : ''}</td><td></td></tr>`).join('')}</table>` : ''}
      ${all ? `<div class="mxl-t mbl-m">${MxLetter.body(all)}</div>` : ''}<p class="mbl-g">Freundliche Grüße<br>${esc(MxMonth.who())}</p></div>`;
  },
  // Derselbe Bericht als Nachricht oder E-Mail
  plain(s, m) {
    const D = MxMonth.data(s, m), { c, gs, o } = D, P = MxMonth.st().parts, many = MxMark.subs(c.id).length > 1, all = MxMonth.st().all[MxMonth.key(c.id, m)], out = [MxMonth.text(s, m)], tp = P.thema ? MxMonth.topics(c, o) : [], ah = P.plan ? MxMonth.ahead(c, o) : [], f = MxMonth.facts(D);
    if (P.noten && D.notes.length) out.push('Noten\n' + sortBy(D.notes, 'd').map((p) => `${fmtDS(p.d)} ${many ? p.b.name + ': ' : ''}${p.a.title}: ${gs.format(p.v)}${gs.id === 'punkte' ? ' Punkte' : ''}`).join('\n'));
    if (f.length) out.push(f.map((x) => `${x[1]}: ${x[0]}${x[2] ? `, ${x[2]}` : ''}`).join('\n'));
    if (tp.length) out.push('Das haben wir gemacht\n' + tp.map((x) => `${tp.length > 1 ? x.n + ': ' : ''}${x.l.join(', ')}`).join('\n'));
    if (ah.length) out.push('Das kommt als Nächstes\n' + ah.map((x) => `${x.b ? `${fmtDS(x.d)} bis ${fmtDS(x.b)}` : fmtDW(x.d)}: ${x.t}${x.s ? `, ${x.s}` : ''}`).join('\n'));
    if (all) out.push(all.trim());
    return `${MxMonth.hello(s)}\n\n${out.join('\n\n')}\n\nFreundliche Grüße\n${MxMonth.who()}`;
  },
  letter: (s, m) => ({ s, subj: `Monatsbericht ${MxMonth.name(m, true)}: ${s.firstName || sName(s)}`, text: MxMonth.plain(s, m) }),
  print(l, m) { Print.show(`Monatsbericht ${MxMonth.name(m, true)}`, MxLetter.fit(l.map((x) => MxMonth.sheet(x.s, m)).join('')), { raw: true, page: 'A4' }); },
  mark(l, m, how) { l.forEach((x) => MxMonth.val('sent', x.s, m, `${today()}|${how}`)); save(); App.render(false); },
  go(l, m) { MxLetter.go(l.map((s) => MxMonth.letter(s, m)), `Monatsbericht ${MxMonth.name(m, true)}`, { print: (x) => MxMonth.print(x, m), done: (how, x) => MxMonth.mark(x, m, how) }); },
  // ------------------------------------------------ Seiten
  home() {
    const cl = activeClasses(), c = cls(MxMark.cid()); if (!c) return { title: 'Monatsbericht', tab: 'more', html: UI.empty('users', 'Lege zuerst eine Klasse an.', '<button class="btn btn-primary" data-act="class-add">Klasse anlegen</button>') };
    const m = MxMonth.m(), R = MxMonth.st(), l = studentsOf(c.id), sent = l.filter((s) => MxMonth.val('sent', s, m)), k = MxMonth.key(c.id, m), left = l.length - sent.length;
    return { title: 'Monatsbericht', sub: '', tab: 'more', cls: 'mbp', hue: classColor(c), actions: l.length ? [{ icon: 'printer', act: 'mb-print', id: c.id, label: 'Alle drucken' }] : [], html: `
      ${cl.length > 1 ? `<div class="chips mx-kc">${cl.map((x) => `<button class="chip${x.id === c.id ? ' on' : ''}" data-act="mb-class" data-v="${x.id}">${esc(x.name)}</button>`).join('')}</div>` : ''}
      <div class="rp-top" style="${Max.floodCss(classColor(c))}"><div><div class="mb-h"><b>${MxMonth.name(m, true)}</b><button data-act="mb-m" data-v="-1" aria-label="Monat davor">${icon('chevron-left')}</button><button data-act="mb-m" data-v="1" aria-label="Nächster Monat" ${m >= today().slice(0, 7) ? 'disabled' : ''}>${icon('chevron-right')}</button></div><span>${!l.length ? 'Noch keine Kinder in der Klasse' : !sent.length ? `${plural(l.length, 'Bericht liegt', 'Berichte liegen')} bereit` : left ? `${sent.length} von ${l.length} verschickt` : 'Alle verschickt'}</span></div><i class="rp-bar"><u style="width:${l.length ? Math.round((100 * sent.length) / l.length) : 0}%"></u></i>${left ? `<button data-act="mb-send" data-id="${c.id}">${icon('send')}${sent.length ? `Die übrigen ${left} senden` : 'Alle senden'}</button>` : ''}</div>
      <div class="card mb-o"><h3>Was steht drin?</h3><div class="chips mx-kc">${MB_PARTS.map(([v, t]) => `<button class="chip${R.parts[v] ? ' on' : ''}" data-act="mb-part" data-v="${v}" aria-pressed="${!!R.parts[v]}">${icon(R.parts[v] ? 'check' : 'plus')}${t}</button>`).join('')}</div><label class="field"><span>Nachricht an alle Eltern</span><textarea class="inline-input" rows="2" data-input="mb-all" data-k="${k}" placeholder="Freiwillig, steht unten in jedem Bericht">${esc(R.all[k] || '')}</textarea></label></div>
      ${l.length ? `<div class="section-title">Berichte</div><div class="card pad0"><div class="list">${l.map((s) => { const x = MxMonth.val('sent', s, m), own = MxMonth.val('txt', s, m) != null; return `<div class="li tap mb-r" data-nav="/mx/monat/${s.id}/${m}">${UI.avatar(s, 'sm')}<div class="li-main"><div class="li-t wrap">${esc(sName(s))}${own ? '<i>von dir geändert</i>' : ''}</div><div class="li-s wrap">${esc(MxMonth.text(s, m))}</div></div>${x ? icon('check', 'mb-ok') : icon('chevron-right', 'chev')}</div>`; }).join('')}</div></div>` : ''}` };
  },
  one(p) {
    const s = stu(p.sid), c = s && cls(s.classId), m = /^\d{4}-\d\d$/.test(p.m) ? p.m : MxMonth.m(); if (!c) return { title: 'Monatsbericht', tab: 'more', html: UI.empty('user', 'Dieses Kind gibt es nicht mehr.') };
    const l = studentsOf(c.id), i = l.findIndex((x) => x.id === s.id), x = MxMonth.val('sent', s, m), own = MxMonth.val('txt', s, m) != null, go = (n) => `data-act="mb-go" data-id="${l[(i + n + l.length) % l.length].id}" data-m="${m}"`;
    return { title: sName(s), sub: `Bericht für ${MxMonth.name(m, true)}${x ? `, verschickt am ${fmtDS(x.slice(0, 10))}` : ''}`, tab: 'more', cls: 'mbp', hue: classColor(c), actions: [{ icon: 'folder-open', act: 'mb-akte', id: s.id, label: 'Schülerakte' }], html: `
      <div class="card"><label class="field"><span>Kurz gesagt</span><textarea class="inline-input" id="mb-x" rows="6" data-input="mb-x" data-id="${s.id}" data-m="${m}">${esc(MxMonth.text(s, m))}</textarea></label><div class="rp-tb"><button class="btn btn-sm" data-act="mb-new" data-id="${s.id}" data-m="${m}">${icon('refresh-cw')}${own ? 'Neu schreiben lassen' : 'Anders formulieren'}</button></div></div>
      <div class="lt-pv" id="mb-pv" data-id="${s.id}" data-m="${m}"></div>
      <div class="lt-go"><button class="btn" data-act="mb-print1" data-id="${s.id}" data-m="${m}">${icon('printer')}Drucken</button><button class="btn btn-primary" data-act="mb-send1" data-id="${s.id}" data-m="${m}">${icon('send')}Senden</button></div>
      <div class="lt-nav"><button class="btn btn-icon" ${go(-1)} aria-label="Vorheriges Kind">${icon('chevron-left')}</button><b>${i + 1} von ${l.length}</b><button class="btn btn-icon" ${go(1)} aria-label="Nächstes Kind">${icon('chevron-right')}</button></div>`,
      mount: () => MxMonth.prev() };
  },
  prev() {
    const box = $('#mb-pv'), s = box && stu(box.dataset.id); if (!s) return; box.innerHTML = MxLetter.fit(MxMonth.sheet(s, box.dataset.m));
    const pg = box.querySelector('.mxl'), z = box.clientWidth / pg.offsetWidth; pg.style.transform = `scale(${z})`; box.style.height = pg.offsetHeight * z + 'px';
  },
  // Berichte eines Monats, die noch nicht verschickt sind (nur für Klassen, die schon einmal welche bekommen haben)
  waiting() {
    const t = today(), dd = Number(t.slice(8)), m = dd <= 10 ? addDays(t.slice(0, 8) + '01', -1).slice(0, 7) : t.slice(0, 7), end = MxMonth.span(m).to; if (dd > 10 && daysBetween(t, end) > 2) return [];
    const S0 = MxMonth.st().sent; return activeClasses().filter((c) => Object.keys(S0).some((k) => k.startsWith(c.id + '|') && k.slice(-7) < m && Object.keys(S0[k]).length)).map((c) => ({ c, m, n: studentsOf(c.id).filter((s) => !MxMonth.val('sent', s, m)).length })).filter((x) => x.n);
  },
};

// Die Automatik erinnert am Monatsende, wenn eine Klasse schon einmal Berichte bekommen hat
AU_RULES.push({ k: 'monat', i: 'file-heart', c: '#137338', l: 'Monatsberichte sind fertig', u: '', does: 'Direkt zu den Berichten' });
MxAuto.find.monat = () => MxMonth.waiting().map((x) => ({ key: `monat|${x.c.id}|${x.m}`, c: x.c, d: today(), sub: `${plural(x.n, 'Bericht', 'Berichte')} für ${MxMonth.name(x.m)}`, nav: '/mx/bericht' }));

MX_TILES.monat = { l: 'Monatsbericht', i: 'file-heart', g: 'Nachrichten', sz: ['m', 's'], nav: '/mx/bericht', draw: () => {
  const m = MxMonth.m(), l = activeClasses().map((c) => { const k = studentsOf(c.id); return { c, n: k.length, s: k.filter((s) => MxMonth.val('sent', s, m)).length }; }).filter((x) => x.n);
  return { sub: MxMonth.name(m, true), rows: l.map((x) => mxRow(mxMark(x.c), esc(x.c.name), x.s ? (x.s === x.n ? 'Alle verschickt' : `${x.s} von ${x.n} verschickt`) : `${plural(x.n, 'Bericht liegt', 'Berichte liegen')} bereit`, `data-act="mb-open" data-v="${x.c.id}"`)), empty: 'Lege zuerst eine Klasse an' };
} };

if (Max.on()) {
  App.def('/mx/bericht', () => MxMonth.home()); App.def('/mx/monat/:sid/:m', (p) => MxMonth.one(p));
  A['mb-class'] = (el) => { MxMark.cid(el.dataset.v); App.render(false); };
  A['mb-open'] = (el) => { MxMark.cid(el.dataset.v); App.navigate('/mx/bericht'); };
  A['mb-m'] = (el) => { const n = addMonths(MxMonth.m() + '-01', Number(el.dataset.v)).slice(0, 7); if (n <= today().slice(0, 7)) MxMonth.cur = n; App.render(false); };
  A['mb-part'] = (el) => { const p = MxMonth.st().parts; p[el.dataset.v] = p[el.dataset.v] ? 0 : 1; save(); App.render(false); };
  A['mb-all'] = (el) => { const v = el.value.trim(), o = MxMonth.st().all; if (v) o[el.dataset.k] = el.value; else delete o[el.dataset.k]; save(); };
  const draw = debounce(() => MxMonth.prev(), 250);
  A['mb-x'] = (el) => { const s = stu(el.dataset.id), v = el.value; MxMonth.val('txt', s, el.dataset.m, v.trim() ? v : null); save(); draw(); };
  A['mb-new'] = (el) => { const s = stu(el.dataset.id), m = el.dataset.m, own = MxMonth.val('txt', s, m), old = MxMonth.val('v', s, m) || 0; MxMonth.val('txt', s, m, null); if (own == null) MxMonth.val('v', s, m, old + 1); save(); App.render(false); if (own != null) UI.toast('Dein Text ist ersetzt', { undo: () => { MxMonth.val('txt', s, m, own); save(); App.render(false); } }); };
  A['mb-go'] = (el) => App.navigate(`/mx/monat/${el.dataset.id}/${el.dataset.m}`, { replace: true });
  A['mb-akte'] = (el) => App.navigate('/mx/akte/' + el.dataset.id);
  A['mb-send'] = (el) => { const m = MxMonth.m(); MxMonth.go(studentsOf(el.dataset.id).filter((s) => !MxMonth.val('sent', s, m)), m); };
  A['mb-print'] = (el) => { const m = MxMonth.m(), l = studentsOf(el.dataset.id).map((s) => ({ s })); MxMonth.print(l, m); MxMonth.mark(l.filter((x) => !MxMonth.val('sent', x.s, m)), m, 'print'); };
  A['mb-print1'] = (el) => { const s = stu(el.dataset.id), m = el.dataset.m, x = MxMonth.letter(s, m); MxLetter.log(s, x.subj, 'print', x.text); MxMonth.print([{ s }], m); MxMonth.mark([{ s }], m, 'print'); };
  A['mb-send1'] = (el) => {
    const s = stu(el.dataset.id), m = el.dataset.m, x = MxMonth.letter(s, m); if (MxLetter.on(s)) { MxMonth.mark([x], m, 'kids'); MxLetter.kids([x], x.subj); return; }
    const out = (how, fn) => () => { fn(); MxLetter.log(s, x.subj, how, x.text); MxMonth.mark([x], m, how); };
    UI.menu(`Bericht für ${s.firstName || sName(s)}`, [s.parentEmail ? { l: 'Als E-Mail', s: s.parentEmail, i: 'at-sign', fn: out('mail', () => Mail.openMail(Mail.mailto([s.parentEmail], x.subj, x.text))) } : null, { l: 'Teilen', s: 'WhatsApp, Signal oder andere Apps', i: 'share-2', fn: out('share', () => Files.share(x.subj, x.text)) }, { l: 'Drucken', i: 'printer', fn: () => A['mb-print1'](el) }]);
  };
}
