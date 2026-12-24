/* Schulplan Max – Zeugnis-Assistent (Nr. 11): die ganze Klasse Kind für Kind, mit Notenvorschlag, Verhalten und Bemerkung */
'use strict';

// Verhalten: vier Stufen mit fertigen Sätzen. {V} Vorname, {er} {Er} {ihm} {ihn} {seine} passen sich an
const RP_SOC = [
  { k: 'mit', l: 'Mitarbeit', i: 'hand', x: [
    ['{Er} beteiligt sich sehr aktiv und bringt eigene Ideen ein.', 'Mit klugen Beiträgen bringt {er} den Unterricht voran.'],
    ['{Er} arbeitet gut mit und meldet sich regelmäßig.', 'Am Unterricht beteiligt {er} sich verlässlich.'],
    ['An Gesprächen im Unterricht sollte {er} sich häufiger beteiligen.', '{Er} arbeitet mit, wenn {er} angesprochen wird.'],
    ['Am Unterricht beteiligt {er} sich noch zu selten.', '{Er} sollte sich deutlich öfter melden.']] },
  { k: 'zuv', l: 'Zuverlässigkeit', i: 'clipboard-check', x: [
    ['Hausaufgaben und Material hat {er} immer dabei.', 'Auf {ihn} ist jederzeit Verlass.'],
    ['{Er} erledigt {seine} Aufgaben zuverlässig.', 'Aufgaben und Material hat {er} fast immer dabei.'],
    ['Hausaufgaben oder Material fehlten mehrmals, hier ist mehr Zuverlässigkeit nötig.', '{Er} sollte {seine} Hausaufgaben regelmäßiger erledigen.'],
    ['Hausaufgaben und Material fehlten häufig, das muss sich ändern.', 'Im nächsten Halbjahr muss {er} {seine} Aufgaben verlässlich erledigen.']] },
  { k: 'selb', l: 'Selbstständigkeit', i: 'footprints', x: [
    ['{Er} arbeitet selbstständig, zügig und sorgfältig.', 'Aufgaben plant und löst {er} ganz allein.'],
    ['{Er} arbeitet meist selbstständig und sorgfältig.', 'Die meisten Aufgaben löst {er} ohne Hilfe.'],
    ['{Er} arbeitet konzentriert, wenn die Aufgabe klar ist.', 'Bei neuen Aufgaben braucht {er} noch einen Anstoß.'],
    ['Beim Arbeiten braucht {er} noch häufig Anleitung.', '{Er} braucht noch viel Hilfe, um eine Aufgabe zu beenden.']] },
  { k: 'team', l: 'Zusammenarbeit', i: 'users', x: [
    ['{Er} hilft anderen gern und tut jeder Gruppe gut.', 'In Gruppen übernimmt {er} Verantwortung und bezieht alle ein.'],
    ['{Er} arbeitet gut mit anderen zusammen.', 'In der Gruppe ist {er} ein guter Partner für die anderen.'],
    ['Die Arbeit in der Gruppe gelingt {ihm} meistens.', 'In Gruppen findet {er} nicht immer gleich {seine} Aufgabe.'],
    ['Die Zusammenarbeit mit anderen fällt {ihm} noch schwer.', 'In Gruppen braucht {er} noch Unterstützung.']] },
  { k: 'regel', l: 'Regeln', i: 'shield-check', x: [
    ['Vereinbarte Regeln hält {er} immer ein und ist darin ein Vorbild.', 'Im Umgang ist {er} freundlich und rücksichtsvoll.'],
    ['{Er} hält sich an vereinbarte Regeln.', 'Mit anderen geht {er} freundlich um.'],
    ['An vereinbarte Regeln muss {er} manchmal erinnert werden.', 'Regeln hält {er} nicht immer ein.'],
    ['Vereinbarte Regeln hält {er} noch zu selten ein.', 'Es fällt {ihm} noch schwer, sich an Regeln zu halten.']] },
];
const RP_LV = ['Sehr gut', 'Gut', 'Teils', 'Noch nicht'];
const RP_PERF = [
  ['{V} erbringt durchgehend sehr gute Leistungen.', '{V} arbeitet auf sehr hohem Niveau und versteht neue Inhalte schnell.', '{V} erzielt sehr gute Ergebnisse und wendet Gelerntes sicher an.'],
  ['{V} erzielt gute Ergebnisse und arbeitet sicher mit dem Gelernten.', '{V} versteht neue Inhalte gut und zeigt verlässlich gute Leistungen.', 'Die Leistungen von {V} sind insgesamt gut.'],
  ['{V} erfüllt die Anforderungen im Allgemeinen sicher.', 'Die Leistungen von {V} sind insgesamt befriedigend.', '{V} hat die wichtigen Inhalte verstanden und wendet sie meist richtig an.'],
  ['{V} erfüllt die Anforderungen, braucht aber an einigen Stellen mehr Sicherheit.', 'Die Leistungen von {V} sind ausreichend. Mit regelmäßigem Üben ist mehr möglich.', '{V} kennt die Grundlagen, beim Anwenden braucht {er} noch Hilfe.'],
  ['{V} konnte die Anforderungen in diesem Zeitraum noch nicht erfüllen.', '{V} braucht beim Lernen zurzeit viel Unterstützung.', 'Beim Stoff sind Lücken entstanden, die {V} jetzt Schritt für Schritt schließen sollte.'],
];
const RP_END = [['Weiter so!'], ['Weiter so!', 'Auf diesem guten Weg soll {er} bleiben.'], ['Mit etwas mehr Übung ist im nächsten Halbjahr noch mehr möglich.', '{V} kann mehr, als {er} sich manchmal zutraut.'], ['Wenn {er} regelmäßig übt, kann {V} sich im nächsten Halbjahr verbessern.'], ['Wir helfen {ihm} dabei, die Lücken zu schließen.']];

const MxReport = {
  st() { const r = Max.part('report', {}); ['rem', 'extra', 'fin'].forEach((k) => { r[k] = r[k] || {}; }); r.own = r.own || []; r.parts = r.parts || { perf: 1, soc: 1, abs: 0, end: 1 }; return r; },
  t: () => MxReport.st().t || (currentTerm() === '2' ? 'year' : '1'),
  zt: (t) => (t === 'year' ? 'Jahreszeugnis' : t === '2' ? 'Zeugnis 2. Halbjahr' : 'Halbjahreszeugnis'),
  // Eintrag eines Kindes: { x Text, own selbst geschrieben, ok fertig, v Variante, soc, abs }
  rem(c, t, sid, make) { const r = MxReport.st().rem, k = `${c.id}|${t}`; if (make) { r[k] = r[k] || {}; return (r[k][sid] = r[k][sid] || {}); } return (r[k] || {})[sid] || {}; },
  // Eigene Fächer mit Schnitt, dazu Fächer von Kolleginnen und Kollegen (nur Zeugnisnote)
  subs: (c) => [...MxMark.subs(c.id).map((x) => ({ id: x.id, name: x.name })), ...(MxReport.st().extra[c.id] || []).map((x) => ({ ...x, x: true }))],
  val(c, b, t, sid) { if (!b.x) return MxMark.final(c.id, b.id, t, sid); const v = (MxReport.st().fin[`${c.id}|${b.id}|${t}`] || {})[sid]; return v == null ? null : v; },
  put(c, b, t, sid, v) { if (!b.x) { MxMark.set(c.id, b.id, t, sid, v); return; } const f = MxReport.st().fin, k = `${c.id}|${b.id}|${t}`; f[k] = f[k] || {}; if (v == null) delete f[k][sid]; else f[k][sid] = v; },
  avg: (c, b, t, sid) => (b.x ? null : MxMark.avg(sid, c.id, b.id, MxMark.span(t))),
  tip(c, b, t, sid) { const a = MxReport.avg(c, b, t, sid); return a == null ? null : gsOf(c.id).whole(a); },
  days(s, t) { const d = MxLetter.days(s, MxMark.span(t)), o = MxReport.rem(cls(s.classId), t, s.id).abs || {}; return { all: o.all != null ? o.all : d.all, f: o.f != null ? o.f : d.f }; },
  // Vorschlag fürs Verhalten aus mündlichen Noten und Beobachtungen; ohne Daten kein Vorschlag
  guess(s, t) {
    const o = MxMark.span(t), c = cls(s.classId), gs = gsOf(c.id), n = obsCounts(s.id, o), out = {}, any = (ks) => S.observations.some((x) => x.classId === c.id && ks.includes(x.kind) && inRange(x.date, o.from, o.to)), st = (x) => (x === 0 ? 1 : x <= 2 ? 2 : x <= 5 ? 3 : 4);
    const m = Object.entries(studentAverage(s.id, c.id, { from: o.from, to: o.to }).cats).find(([k]) => /münd|mitarb/i.test((cat(k) || {}).name || '')), df = n.plus + n.lob - n.minus;
    if (m || n.plus || n.minus || n.lob) { let l = m ? [1, 1, 2, 2, 3, 4, 4][gs.level(m[1].avg)] : 2; if (df >= 4) l = Math.min(l, 1); else if (df <= -3) l = Math.max(l, 3); out.mit = l; }
    if (any(['ha', 'mat'])) out.zuv = st(n.ha + n.mat); if (any(['stoer'])) out.regel = st(n.stoer);
    return out;
  },
  soc(s, t) { const g = MxReport.guess(s, t), r = MxReport.rem(cls(s.classId), t, s.id).soc || {}, o = {}; RP_SOC.forEach((x) => { const v = r[x.k] != null ? r[x.k] : g[x.k]; if (v) o[x.k] = v; }); return o; },
  say(s, x, first) { const V = s.firstName || sName(s), m = s.gender === 'm', w = s.gender === 'w', T = first && !x.includes('{V}') ? { er: V, Er: V, ihm: V, ihn: V, seine: m ? 'seine' : w ? 'ihre' : 'die' } : { V, er: m ? 'er' : w ? 'sie' : V, Er: m ? 'Er' : w ? 'Sie' : V, ihm: m ? 'ihm' : w ? 'ihr' : V, ihn: m ? 'ihn' : w ? 'sie' : V, seine: m ? 'seine' : w ? 'ihre' : 'die' }; return x.replace(/\{(\w+)\}/g, (q, k) => (T[k] != null ? T[k] : q)).replace(/ein guter Partner/, w ? 'eine gute Partnerin' : 'ein guter Partner'); },
  compose(s, t) {
    const c = cls(s.classId), gs = gsOf(c.id), R = MxReport.rem(c, t, s.id), P = MxReport.st().parts, sd = Math.abs(hashInt(s.id)) + (R.v || 0), out = [];
    // Jeder Satz hat mehrere Fassungen; genommen wird die erste, die nicht wie der Satz davor beginnt
    const add = (l, i = 0) => { const r = l.map((_, j) => MxReport.say(s, l[(sd + i + j) % l.length], !out.length)), w = (x) => x.split(' ')[0]; out.push(r.find((x) => !out.length || w(x) !== w(out[out.length - 1])) || r[0]); };
    const v = MxReport.subs(c).map((b) => ({ b, v: MxReport.val(c, b, t, s.id) != null ? MxReport.val(c, b, t, s.id) : MxReport.avg(c, b, t, s.id) })).filter((x) => x.v != null).map((x) => ({ ...x, l: gs.level(x.v) })), L = v.length ? clamp(Math.round(avg(v.map((x) => x.l))), 1, 5) : 0;
    if (P.perf && L) {
      add(RP_PERF[L - 1]);
      if (v.length > 1) { const a = sortBy(v, 'l'), hi = a[0], lo = a[a.length - 1]; if (hi.l <= 2 && lo.l > hi.l) add([`Besonders gut gelingt {ihm} ${hi.b.name}.`, `Besonders stark ist {er} in ${hi.b.name}.`], 1); if (lo.l >= 4 && lo.l > hi.l) add([`In ${lo.b.name} sollte {er} regelmäßig üben.`, `In ${lo.b.name} braucht {er} noch mehr Übung.`], 2); }
    }
    if (P.soc) { const q = MxReport.soc(s, t); RP_SOC.forEach((x, i) => { if (q[x.k]) add(x.x[q[x.k] - 1], i); }); }
    if (P.abs) { const d = MxReport.days(s, t); if (d.f) add(['Fehlzeiten müssen in Zukunft immer entschuldigt werden.']); else if (d.all >= 12) add(['Durch die vielen Fehltage fehlt {ihm} ein Teil des Stoffs, den {er} nachholen sollte.']); }
    if (P.end && L) add(RP_END[L - 1], 3);
    return out.join(' ');
  },
  text(s, t) { const R = MxReport.rem(cls(s.classId), t, s.id); return R.own ? R.x || '' : MxReport.compose(s, t); },
  // Was vor dem Druck noch fehlt oder auffällt
  check(c, t) {
    const st = studentsOf(c.id), gs = gsOf(c.id), out = [];
    MxReport.subs(c).forEach((b) => { const m = st.filter((s) => MxReport.val(c, b, t, s.id) == null); if (m.length && m.length < st.length) out.push({ i: 'circle-help', t: `${b.name}: ${m.length === 1 ? 'Bei einem Kind' : `Bei ${m.length} Kindern`} fehlt die Zeugnisnote`, s: m }); });
    const f = st.filter((s) => MxReport.subs(c).filter((b) => { const v = MxReport.val(c, b, t, s.id); return v != null && gs.failing(v); }).length >= 2); if (f.length) out.push({ i: 'triangle-alert', t: `${f.length === 1 ? 'Ein Kind hat' : `${f.length} Kinder haben`} zwei oder mehr schlechte Noten`, s: f });
    const d = st.filter((s) => MxReport.subs(c).some((b) => { const v = MxReport.val(c, b, t, s.id), a = MxReport.avg(c, b, t, s.id); return v != null && a != null && Math.abs(v - a) > (gs.low ? 0.75 : 1.5); })); if (d.length) out.push({ i: 'arrow-up-down', t: `${d.length === 1 ? 'Eine Note weicht' : `Noten von ${d.length} Kindern weichen`} deutlich vom Schnitt ab`, s: d });
    return out;
  },
  ok: (c, t) => studentsOf(c.id).filter((s) => MxReport.rem(c, t, s.id).ok).length,
  next(c, t, after) { const l = studentsOf(c.id), i = after ? l.findIndex((s) => s.id === after) : -1, r = [...l.slice(i + 1), ...l.slice(0, i + 1)]; return r.find((s) => !MxReport.rem(c, t, s.id).ok && s.id !== after) || null; },
  // ------------------------------------------------------------- Seiten
  home() {
    const t = MxReport.t(), l = activeClasses().filter((c) => studentsOf(c.id).length);
    return { title: 'Zeugnis-Assistent', sub: 'Kind für Kind durch die ganze Klasse', tab: 'more', cls: 'rpp', html: `${UI.seg(MxMark.TERMS, t, 'rp-term')}
      ${l.length ? `<div class="rp-k">${l.map((c) => { const n = studentsOf(c.id).length, k = MxReport.ok(c, t); return `<button data-nav="/mx/zeugnis/${c.id}" style="${Max.floodCss(classColor(c))}"><b>${esc(c.name)}</b><span>${k === n ? 'Alle fertig' : k ? `${k} von ${n} fertig` : plural(n, 'Kind', 'Kinder')}</span><i class="rp-bar"><u style="width:${Math.round((100 * k) / n)}%"></u></i></button>`; }).join('')}</div>` : UI.empty('users', 'Lege zuerst eine Klasse mit Kindern an.', '<button class="btn btn-primary" data-nav="/classes">Zu den Klassen</button>')}` };
  },
  cell(c, b, t, s) { const gs = gsOf(c.id), v = MxReport.val(c, b, t, s.id), g = v == null ? MxReport.tip(c, b, t, s.id) : null; return v != null ? `<span class="gb gb-l${gs.level(v)}">${v}</span>` : g != null ? `<span class="rp-g">${g}</span>` : '<span class="rp-g no">–</span>'; },
  page(p) {
    const c = cls(p.cid); if (!c) return { title: 'Zeugnis-Assistent', tab: 'more', html: UI.empty('users', 'Diese Klasse gibt es nicht mehr.') };
    if (p.sid) return MxReport.step(c, p.sid);
    const t = MxReport.t(), st = studentsOf(c.id), subs = MxReport.subs(c), k = MxReport.ok(c, t), nx = MxReport.next(c, t), ck = MxReport.check(c, t), open = st.some((s) => subs.some((b) => MxReport.val(c, b, t, s.id) == null && MxReport.tip(c, b, t, s.id) != null));
    return { title: MxReport.zt(t), sub: c.name, tab: 'more', cls: 'rpp', hue: classColor(c), actions: [{ icon: 'printer', act: 'rp-print', id: c.id, label: 'Drucken' }, { icon: 'ellipsis', act: 'rp-menu', id: c.id, label: 'Mehr' }], html: `
      <div class="rp-top" style="${Max.floodCss(classColor(c))}"><div><b>${k} von ${st.length}</b><span>fertig</span></div><i class="rp-bar"><u style="width:${st.length ? Math.round((100 * k) / st.length) : 0}%"></u></i>${nx ? `<button data-nav="/mx/zeugnis/${c.id}/${nx.id}">${icon('play')}${k ? 'Weiter mit' : 'Anfangen mit'} ${esc(nx.firstName || sName(nx))}</button>` : `<button data-act="rp-print" data-id="${c.id}">${icon('printer')}Alles drucken</button>`}</div>
      ${UI.seg(MxMark.TERMS, t, 'rp-term')}
      ${ck.length ? `<div class="card pad0"><div class="list">${ck.map((x) => `<div class="li tap" data-nav="/mx/zeugnis/${c.id}/${x.s[0].id}"><div class="li-ic">${icon(x.i)}</div><div class="li-main"><div class="li-t wrap">${esc(x.t)}</div><div class="li-s wrap">${esc(x.s.slice(0, 4).map(sShort).join(', ') + (x.s.length > 4 ? ` und ${x.s.length - 4} weitere` : ''))}</div></div>${icon('chevron-right', 'chev')}</div>`).join('')}</div></div>` : ''}
      <div class="card pad0 rp-w"><table class="rp-t"><thead><tr><th>Name</th>${subs.map((b) => `<th>${b.x ? `<button data-act="rp-extra" data-id="${c.id}" data-k="${b.id}">${esc(b.name)}</button>` : esc(b.name)}</th>`).join('')}<th>Fehltage</th><th>Fertig</th></tr></thead><tbody>
        ${st.map((s) => { const d = MxReport.days(s, t), r = MxReport.rem(c, t, s.id); return `<tr><td data-nav="/mx/zeugnis/${c.id}/${s.id}">${esc(sShort(s))}</td>${subs.map((b) => `<td><button data-act="rp-cell" data-c="${c.id}" data-s="${s.id}" data-k="${b.id}" aria-label="${esc(b.name)}, ${esc(sName(s))}">${MxReport.cell(c, b, t, s)}</button></td>`).join('')}<td>${d.all}${d.f ? `<small> / ${d.f} u.</small>` : ''}</td><td>${r.ok ? icon('check', 'rp-ok') : ''}</td></tr>`; }).join('')}</tbody></table></div>
      <div class="rp-b">${open ? `<button class="btn btn-primary" data-act="rp-all" data-id="${c.id}">${icon('wand-sparkles')}Alle Vorschläge übernehmen</button>` : ''}<button class="btn" data-act="rp-add" data-id="${c.id}">${icon('plus')}Fach dazu</button></div>
      <p class="sy-hint">${icon('info')}Umrandet ist ein Vorschlag aus dem Schnitt. Erst wenn du ihn übernimmst, steht er als Zeugnisnote fest.</p>` };
  },
  step(c, sid) {
    const t = MxReport.t(), st = studentsOf(c.id), i = st.findIndex((x) => x.id === sid), s = st[i]; if (!s) return { title: 'Zeugnis-Assistent', tab: 'more', html: UI.empty('user', 'Dieses Kind ist nicht mehr in der Klasse.') };
    const gs = gsOf(c.id), subs = MxReport.subs(c), R = MxReport.rem(c, t, s.id), d = MxReport.days(s, t), g = MxReport.guess(s, t), so = R.soc || {}, o = MxMark.span(t), nx = MxReport.next(c, t, s.id);
    return { title: sName(s), sub: `${i + 1} von ${st.length}, ${c.name}`, tab: 'more', cls: 'rpp rp-one', hue: classColor(c), actions: [{ icon: 'chevron-left', act: 'rp-go', id: (st[i - 1] || st[st.length - 1]).id, label: 'Vorheriges Kind' }, { icon: 'chevron-right', act: 'rp-go', id: (st[i + 1] || st[0]).id, label: 'Nächstes Kind' }], html: `<div class="rp-cols">
      <aside class="rp-l">${st.map((x) => `<button class="${x.id === s.id ? 'on' : ''}" data-act="rp-go" data-id="${x.id}"><span>${esc(sShort(x))}</span>${MxReport.rem(c, t, x.id).ok ? icon('check') : ''}</button>`).join('')}</aside>
      <div class="rp-m"><div class="rp-dots" aria-hidden="true">${st.map((x) => `<i class="${x.id === s.id ? 'on' : MxReport.rem(c, t, x.id).ok ? 'ok' : ''}"></i>`).join('')}</div>
        <div class="card"><div class="card-h"><h3>Zeugnisnoten</h3></div>${subs.map((b) => { const v = MxReport.val(c, b, t, s.id), a = MxReport.avg(c, b, t, s.id), w = a == null ? null : gs.whole(a), near = a != null && gs.low && Math.abs(a - Math.floor(a) - 0.5) <= 0.1; return `<div class="rp-s"><div class="rp-sh"><b>${esc(b.name)}</b><span>${b.x ? 'Zeugnisnote eintragen' : a == null ? 'Noch keine Noten' : `Schnitt ${MxMark.num(gs, a)}${near ? ', auf der Kippe' : ''}`}</span>${b.x ? '' : MxMark.spark(MxMark.points(s.id, c.id, b.id, o.from, o.to), gs, 80, 32)}</div><div class="rp-n${gs.low ? '' : ' p'}">${(gs.low ? gs.buckets : [...gs.buckets].reverse()).map((n) => `<button class="${v === n ? 'on' : v == null && w === n ? 'tip' : ''}" data-act="rp-set" data-c="${c.id}" data-s="${s.id}" data-k="${b.id}" data-v="${n}" aria-label="${esc(b.name)}: ${n}">${n}</button>`).join('')}</div></div>`; }).join('')}</div>
        <div class="card"><div class="card-h"><h3>Fehlzeiten</h3></div><div class="rp-f"><button data-act="rp-abs" data-c="${c.id}" data-s="${s.id}" data-k="all"><b>${d.all}</b>${d.all === 1 ? 'Fehltag' : 'Fehltage'}</button><button data-act="rp-abs" data-c="${c.id}" data-s="${s.id}" data-k="f"><b>${d.f}</b>davon unentschuldigt</button></div></div>
        <div class="card"><div class="card-h"><h3>Verhalten</h3></div>${RP_SOC.map((x) => { const v = so[x.k] != null ? so[x.k] : g[x.k] || 0; return `<div class="rp-v"><span>${icon(x.i)}${x.l}</span><div>${RP_LV.map((l, j) => `<button class="${v === j + 1 ? (so[x.k] != null ? 'on' : 'tip') : ''}" data-act="rp-soc" data-c="${c.id}" data-s="${s.id}" data-k="${x.k}" data-v="${j + 1}">${l}</button>`).join('')}</div></div>`; }).join('')}</div>
        <div class="card"><div class="card-h"><h3>Bemerkung</h3></div><textarea class="inline-input" id="rp-x" rows="6" data-input="rp-text" data-c="${c.id}" data-s="${s.id}" aria-label="Bemerkung">${esc(MxReport.text(s, t))}</textarea>
          <div class="rp-tb"><button class="btn btn-sm" data-act="rp-new" data-c="${c.id}" data-s="${s.id}">${icon('refresh-cw')}Anders formulieren</button><button class="btn btn-sm" data-act="rp-block" data-c="${c.id}" data-s="${s.id}">${icon('text-quote')}Eigener Satz</button><button class="btn btn-sm" data-act="rp-parts">${icon('sliders-horizontal')}Inhalt</button></div></div>
        <button class="btn btn-primary rp-done" data-act="rp-ok" data-c="${c.id}" data-s="${s.id}">${icon('check')}Fertig${nx ? `, weiter mit ${esc(nx.firstName || sName(nx))}` : ', zur Übersicht'}</button></div></div>` };
  },
  // ------------------------------------------------------------- Druck
  printList(c) {
    const t = MxReport.t(), gs = gsOf(c.id), subs = MxReport.subs(c), st = studentsOf(c.id), N = 28, pages = [], mean = (b) => { const v = st.map((s) => MxReport.val(c, b, t, s.id)).filter((x) => x != null); return v.length ? fmtNum(avg(v), 1) : ''; };
    for (let i = 0; i < st.length; i += N) pages.push(st.slice(i, i + N));
    Print.show(`Zeugnisnoten ${c.name}`, pages.map((l, q) => `<div class="rpl"><div class="rpl-h"><b>Zeugnisnoten ${esc(c.name)}</b><span>${esc(mxList([MxReport.zt(t), S.settings.school, 'Stand ' + fmtD(today())]))}</span></div>
      <table><tr><th class="n">Name</th>${subs.map((b) => `<th><i>${esc(b.name)}</i></th>`).join('')}<th><i>Fehltage</i></th><th><i>unentschuldigt</i></th>${RP_SOC.map((x) => `<th><i>${x.l}</i></th>`).join('')}</tr>
      ${l.map((s) => { const d = MxReport.days(s, t), so = MxReport.soc(s, t); return `<tr><td class="n">${esc(sNameRev(s))}</td>${subs.map((b) => { const v = MxReport.val(c, b, t, s.id); return `<td class="${v != null && gs.failing(v) ? 'f' : ''}">${v == null ? '' : v}</td>`; }).join('')}<td>${d.all}</td><td>${d.f || ''}</td>${RP_SOC.map((x) => `<td>${so[x.k] ? ['++', '+', 'o', '–'][so[x.k] - 1] : ''}</td>`).join('')}</tr>`; }).join('')}
      ${q === pages.length - 1 ? `<tr class="s"><td class="n">Schnitt der Klasse</td>${subs.map((b) => `<td>${mean(b)}</td>`).join('')}<td></td><td></td>${RP_SOC.map(() => '<td></td>').join('')}</tr>` : ''}</table>
      <div class="rpl-f"><span>Verhalten: ++ sehr gut, + gut, o teils, – noch nicht</span><span>Klassenleitung</span><span>Schulleitung</span></div></div>`).join(''), { raw: true, page: 'A4 landscape' });
  },
  sheet(c, s) {
    const t = MxReport.t(), gs = gsOf(c.id), d = MxReport.days(s, t), so = MxReport.soc(s, t);
    return `<div class="mxl"><div class="mxl-h"><b>${esc(S.settings.school || '')}</b><span>${esc(teacherName() || S.settings.teacher || '')}</span></div><div class="rps-a"><h1>${esc(sName(s))}</h1><p>${esc(mxList([`Klasse ${c.name.replace(/^klasse\s+/i, '')}`, MxReport.zt(t), s.birthday ? `geboren am ${fmtD(s.birthday)}` : '']))}</p></div>
      <table class="rps">${MxReport.subs(c).map((b) => { const v = MxReport.val(c, b, t, s.id); return `<tr><td>${esc(b.name)}</td><td><b>${v == null ? '–' : gs.id === 'punkte' ? v : MxMark.word(gs, v)}</b></td><td>${v == null ? '' : gs.id === 'punkte' ? 'Punkte' : v}</td></tr>`; }).join('')}</table>
      ${Object.keys(so).length ? `<h2>Arbeits- und Sozialverhalten</h2><table class="rps">${RP_SOC.filter((x) => so[x.k]).map((x) => `<tr><td>${x.l}</td><td colspan="2">${RP_LV[so[x.k] - 1]}</td></tr>`).join('')}</table>` : ''}
      <h2>Bemerkung</h2><div class="mxl-t">${MxLetter.body(MxReport.text(s, t) || '–')}</div><h2>Fehlzeiten</h2><p>${plural(d.all, 'Fehltag', 'Fehltage')}, davon ${d.f} unentschuldigt</p>
      <div class="rps-f">Entwurf aus Schulplan Max vom ${fmtD(today())}. Das ist kein amtliches Zeugnis.</div></div>`;
  },
  // Noten aus einer Liste übernehmen: „Bauer, Finn: 3“ oder „Finn Bauer 3“, eine Zeile je Kind
  parse(c, text) {
    const gs = gsOf(c.id), nz = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss'), st = studentsOf(c.id), hit = {}, miss = [];
    String(text).split(/\r?\n/).forEach((line) => {
      const m = /^(.*?)[\s:;,\t|=-]*\(?(\d{1,2})\s*[+-]?\)?(?:\s*(?:p\.?|punkte?))?\s*$/i.exec(line.trim()); if (!m || !m[1].trim()) return;
      const w = nz(m[1]).split(/[^a-z0-9]+/).filter(Boolean), has = (n) => nz(n).split(/[^a-z0-9]+/).filter(Boolean).every((x) => w.includes(x)), v = Number(m[2]);
      let l = st.filter((s) => s.firstName && s.lastName && has(s.firstName) && has(s.lastName)); if (l.length !== 1) l = st.filter((s) => (s.lastName && has(s.lastName)) || (s.firstName && has(s.firstName)));
      if (l.length === 1 && gs.buckets.includes(v)) hit[l[0].id] = v; else miss.push(line.trim());
    });
    return { hit, miss };
  },
  async paste(c, b) {
    const x = await UI.prompt(`Noten für ${b.name}`, { multiline: true, label: 'Eine Zeile je Kind, zum Beispiel aus einer E-Mail oder Tabelle', ph: 'Finn Bauer 3\nMia Koch 2', ok: 'Übernehmen' }); if (!x || !x.trim()) return;
    const r = MxReport.parse(c, x), n = Object.keys(r.hit).length, t = MxReport.t(); Object.entries(r.hit).forEach(([sid, v]) => MxReport.put(c, b, t, sid, v)); save(); App.refresh();
    UI.toast(n ? `${plural(n, 'Note', 'Noten')} übernommen${r.miss.length ? `. Nicht erkannt: ${r.miss.slice(0, 3).join(', ')}` : ''}` : 'Keine Note erkannt. Schreib in jede Zeile den Namen und die Note.', { type: n ? '' : 'err', ms: 5000 });
  },
};

if (Max.on()) {
  App.def('/mx/zeugnis', () => MxReport.home()); App.def('/mx/zeugnis/:cid', (p) => MxReport.page(p)); App.def('/mx/zeugnis/:cid/:sid', (p) => MxReport.page(p));
  const C_ = (el) => cls(el.dataset.c || el.dataset.id), B_ = (c, k) => MxReport.subs(c).find((x) => x.id === k), re = () => { save(); App.render(false); };
  A['rp-term'] = (el) => { MxReport.st().t = el.dataset.v; re(); };
  A['rp-go'] = (el) => { const c = App.path.split('/')[3]; App.navigate(`/mx/zeugnis/${c}/${el.dataset.id}`, { replace: true }); };
  A['rp-set'] = (el) => { const c = C_(el), b = B_(c, el.dataset.k), t = MxReport.t(), v = Number(el.dataset.v); MxReport.put(c, b, t, el.dataset.s, MxReport.val(c, b, t, el.dataset.s) === v ? null : v); re(); };
  A['rp-soc'] = (el) => { const c = C_(el), t = MxReport.t(), s = stu(el.dataset.s), R = MxReport.rem(c, t, s.id, true), k = el.dataset.k, v = Number(el.dataset.v), now = MxReport.soc(s, t)[k]; R.soc = R.soc || {}; R.soc[k] = now === v && R.soc[k] != null ? 0 : v; re(); };
  A['rp-abs'] = async (el) => { const c = C_(el), t = MxReport.t(), s = stu(el.dataset.s), k = el.dataset.k, x = await UI.prompt(k === 'all' ? 'Fehltage' : 'Davon unentschuldigt', { value: String(MxReport.days(s, t)[k]), type: 'number' }); if (x == null) return; const n = parseNum(x), R = MxReport.rem(c, t, s.id, true); R.abs = R.abs || {}; if (n == null || Number.isNaN(n) || x === '') delete R.abs[k]; else R.abs[k] = Math.max(0, Math.round(n)); re(); };
  A['rp-text'] = (el) => { const R = MxReport.rem(C_(el), MxReport.t(), el.dataset.s, true); R.x = el.value; R.own = true; save(); };
  A['rp-new'] = (el) => { const c = C_(el), R = MxReport.rem(c, MxReport.t(), el.dataset.s, true), old = { x: R.x, own: R.own, v: R.v }; R.v = (R.v || 0) + 1; R.own = false; re(); if (old.own) UI.toast('Text neu geschrieben', { undo: () => { Object.assign(R, old); save(); App.refresh(); } }); };
  A['rp-block'] = async (el) => {
    const st = MxReport.st(), box = $('#rp-x'), v = await UI.menu('Eigene Sätze', [...st.own.map((x, i) => ({ v: 'o' + i, l: x.length > 70 ? x.slice(0, 68) + ' …' : x, i: 'text-quote' })), { v: 'new', l: 'Neuen Satz speichern', s: '{V} wird zum Vornamen, {er} zu er oder sie', i: 'plus' }, st.own.length ? { v: 'del', l: 'Satz löschen', i: 'trash-2' } : null]); if (!v) return;
    if (v === 'new') { const x = await UI.prompt('Eigener Satz', { multiline: true, ph: '{V} hilft im Klassenrat zuverlässig mit.' }); if (x && x.trim()) { st.own.push(x.trim()); save(); UI.toast('Gespeichert. Du findest den Satz jetzt unter „Eigener Satz“.'); } return; }
    if (v === 'del') { const k = await UI.menu('Welchen Satz löschen?', st.own.map((x, i) => ({ v: 'd' + i, l: x, i: 'trash-2' }))); if (k) { const i = Number(k.slice(1)), [x] = st.own.splice(i, 1); save(); UI.toast('Satz gelöscht', { undo: () => { st.own.splice(i, 0, x); save(); } }); } return; }
    box.value = (box.value.trim() + ' ' + MxReport.say(stu(el.dataset.s), st.own[Number(v.slice(1))])).trim(); A['rp-text'](box);
  };
  A['rp-parts'] = () => { const P = MxReport.st().parts, l = [['perf', 'Leistung', 'Wie das Kind insgesamt steht'], ['soc', 'Verhalten', 'Mitarbeit, Zuverlässigkeit und mehr'], ['abs', 'Fehlzeiten', 'Nur wenn etwas auffällt'], ['end', 'Schlusssatz', 'Zum Beispiel „Weiter so!“']]; UI.open({ title: 'Was soll im Text stehen?', body: l.map(([k, a, b]) => `<div class="ax-r">${mxIc({ perf: 'award', soc: 'users', abs: 'user-x', end: 'star' }[k], '#56657a')}<div><b>${a}</b><small>${b}</small></div><input type="checkbox" class="switch" data-k="${k}" ${P[k] ? 'checked' : ''} aria-label="${a}"></div>`).join(''), foot: '<button class="btn btn-primary btn-block" data-close>Fertig</button>', onClose: () => re(), onMount: (m) => m.querySelectorAll('input').forEach((i) => { i.onchange = () => { P[i.dataset.k] = i.checked ? 1 : 0; }; }) }); };
  A['rp-ok'] = (el) => { const c = C_(el), t = MxReport.t(), s = stu(el.dataset.s), R = MxReport.rem(c, t, s.id, true); MxReport.subs(c).forEach((b) => { if (MxReport.val(c, b, t, s.id) == null) { const v = MxReport.tip(c, b, t, s.id); if (v != null) MxReport.put(c, b, t, s.id, v); } }); R.x = $('#rp-x') ? $('#rp-x').value : MxReport.text(s, t); R.own = true; R.ok = today(); save(); const n = MxReport.next(c, t, s.id); if (n) App.navigate(`/mx/zeugnis/${c.id}/${n.id}`, { replace: true }); else { App.back(); UI.toast('Geschafft. Die ganze Klasse ist fertig.'); } };
  A['rp-cell'] = async (el) => { const c = C_(el), gs = gsOf(c.id), t = MxReport.t(), s = stu(el.dataset.s), b = B_(c, el.dataset.k), a = MxReport.avg(c, b, t, s.id), v = await UI.menu(`${b.name}, ${sShort(s)}`, [a != null ? { v: String(gs.whole(a)), l: `Vorschlag: ${gs.whole(a)}`, s: `Schnitt ${MxMark.num(gs, a)}`, i: 'wand-sparkles' } : null, ...gs.buckets.map((n) => ({ v: String(n), l: gs.id === 'punkte' ? plural(n, 'Punkt', 'Punkte') : `${n}, ${MxMark.word(gs, n)}` })), MxReport.val(c, b, t, s.id) != null ? { v: 'x', l: 'Note entfernen', i: 'x', danger: true } : null]); if (v == null) return; MxReport.put(c, b, t, s.id, v === 'x' ? null : Number(v)); re(); };
  A['rp-all'] = (el) => { const c = C_(el), t = MxReport.t(), done = []; studentsOf(c.id).forEach((s) => MxReport.subs(c).forEach((b) => { if (MxReport.val(c, b, t, s.id) == null) { const v = MxReport.tip(c, b, t, s.id); if (v != null) { MxReport.put(c, b, t, s.id, v); done.push([b, s.id]); } } })); re(); UI.toast(`${plural(done.length, 'Note', 'Noten')} übernommen`, { undo: () => { done.forEach(([b, sid]) => MxReport.put(c, b, t, sid, null)); save(); App.refresh(); } }); };
  A['rp-add'] = async (el) => { const c = C_(el), n = await UI.prompt('Fach dazu', { ph: 'zum Beispiel Englisch', label: 'Für Noten, die dir Kolleginnen und Kollegen geben' }); if (!n || !n.trim()) return; const x = MxReport.st().extra, b = { id: 'x' + uid(), name: n.trim().slice(0, 40) }; (x[c.id] = x[c.id] || []).push(b); re(); MxReport.paste(c, { ...b, x: true }); };
  A['rp-extra'] = (el) => { const c = C_(el), b = B_(c, el.dataset.k), l = MxReport.st().extra[c.id]; UI.menu(b.name, [{ l: 'Noten aus einer Liste einfügen', i: 'clipboard-paste', fn: () => MxReport.paste(c, b) }, { l: 'Umbenennen', i: 'pencil', fn: async () => { const n = await UI.prompt('Name des Fachs', { value: b.name }); if (n && n.trim()) { l.find((x) => x.id === b.id).name = n.trim(); re(); } } }, { l: 'Fach entfernen', i: 'trash-2', danger: true, fn: () => { const i = l.findIndex((x) => x.id === b.id), [x] = l.splice(i, 1); re(); UI.toast('Fach entfernt', { undo: () => { l.splice(i, 0, x); save(); App.refresh(); } }); } }]); };
  A['rp-print'] = (el) => { const c = C_(el), t = MxReport.t(), st = studentsOf(c.id); UI.menu('Was möchtest du drucken?', [{ l: 'Notenliste für die Konferenz', s: 'Alle Kinder auf einer Seite', i: 'table', fn: () => MxReport.printList(c) }, { l: 'Ein Blatt je Kind', s: 'Noten, Verhalten und Bemerkung', i: 'file-text', fn: () => Print.show(`Zeugnisse ${c.name}`, MxLetter.fit(st.map((s) => MxReport.sheet(c, s)).join('')), { raw: true, page: 'A4' }) }, { l: 'Nur die Bemerkungen', s: 'Zum Übertragen ins Zeugnisprogramm', i: 'text-quote', fn: () => Print.show(`Bemerkungen ${c.name}, ${MxReport.zt(t)}`, `<table>${st.map((s) => `<tr><td style="width:26%"><b>${esc(sNameRev(s))}</b></td><td>${nl2br(MxReport.text(s, t))}</td></tr>`).join('')}</table>`) }]); };
  A['rp-menu'] = (el) => {
    const c = C_(el), t = MxReport.t(), gs = gsOf(c.id), st = studentsOf(c.id), subs = MxReport.subs(c), own = subs.filter((b) => !b.x);
    UI.menu(MxReport.zt(t), [
      { l: 'Alle Bemerkungen kopieren', i: 'copy', fn: () => { Files.copy(st.map((s) => `${sName(s)}\n${MxReport.text(s, t)}`).join('\n\n')); UI.toast('Kopiert'); } },
      { l: 'Als Tabelle speichern (CSV)', i: 'file-spreadsheet', fn: () => Files.csv(`Zeugnis_${c.name.replace(/\W+/g, '_')}_${today()}.csv`, [['Nachname', 'Vorname', ...subs.map((b) => b.name), 'Fehltage', 'unentschuldigt', ...RP_SOC.map((x) => x.l), 'Bemerkung'], ...st.map((s) => { const d = MxReport.days(s, t), so = MxReport.soc(s, t); return [s.lastName, s.firstName, ...subs.map((b) => { const v = MxReport.val(c, b, t, s.id); return v == null ? '' : v; }), d.all, d.f, ...RP_SOC.map((x) => (so[x.k] ? RP_LV[so[x.k] - 1] : '')), MxReport.text(s, t)]; })]) },
      ...own.map((b) => ({ l: own.length > 1 ? `Noten in ${b.name} weitergeben` : 'Meine Noten weitergeben', s: 'Als Liste für die Klassenleitung', i: 'share-2', fn: () => Files.share(`Zeugnisnoten ${c.name}, ${b.name}`, `Zeugnisnoten ${c.name}, ${b.name}, ${MxMark.term(t)}\n${st.map((s) => { const v = MxReport.val(c, b, t, s.id); return v == null ? null : `${sNameRev(s)}: ${gs.format(v)}`; }).filter(Boolean).join('\n')}`) })),
      { sep: true }, { l: 'Haken bei „Fertig“ zurücksetzen', i: 'rotate-ccw', fn: () => { const r = MxReport.st().rem[`${c.id}|${t}`] || {}, old = deepCopy(r); Object.values(r).forEach((x) => { delete x.ok; }); re(); UI.toast('Zurückgesetzt', { undo: () => { MxReport.st().rem[`${c.id}|${t}`] = old; save(); App.refresh(); } }); } },
    ]);
  };
  MX_TILES.zeugnis = { l: 'Zeugnisse', i: 'scroll-text', g: 'Noten', sz: ['s', 'm'], nav: '/mx/zeugnis', draw: () => { const t = MxReport.t(), l = activeClasses().filter((c) => studentsOf(c.id).length), n = l.reduce((a, c) => a + studentsOf(c.id).length, 0), k = l.reduce((a, c) => a + MxReport.ok(c, t), 0); return { t: MxReport.zt(t), sub: k ? `${k} von ${n} Kindern fertig` : 'noch nicht angefangen' }; } };
}
