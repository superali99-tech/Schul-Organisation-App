/* Schulplan Max – Serienbriefe (Nr. 8): ein Text, für jedes Kind mit seinen Noten und Fehlzeiten */
'use strict';

const LT_VARS = [['Anrede', 'Anrede'], ['Vorname', 'Vorname'], ['Name', 'Voller Name'], ['Klasse', 'Klasse'], ['er/sie', 'er oder sie'], ['sein/ihr', 'sein oder ihr'], ['Noten', 'Alle Noten'], ['Schnitt', 'Notenschnitt'], ['Zeugnisnote', 'Zeugnisnote'], ['Fehltage', 'Fehltage'], ['unentschuldigt', 'Davon unentschuldigt'], ['Verspätungen', 'Verspätungen'], ['ohneHA', 'Vergessene Hausaufgaben'], ['ohneMaterial', 'Material vergessen'], ['Lob', 'Plus und Lob'], ['Fach', 'Fach'], ['Halbjahr', 'Halbjahr'], ['Datum', 'Datum'], ['Lehrkraft', 'Dein Name'], ['Schule', 'Schule']];
const LT_END = '\n\nFreundliche Grüße\n{Lehrkraft}';
const LT_TPL = [
  { k: 'stand', t: 'Leistungsstand', s: 'Noten und Fehlzeiten je Kind', i: 'award', subj: 'Leistungsstand von {Vorname}, {Halbjahr}', x: '{Anrede},\n\nhier ist eine kurze Übersicht, wie {Vorname} im {Halbjahr} steht.\n\n{Noten}\n\nFehltage: {Fehltage}, davon unentschuldigt: {unentschuldigt}\nVergessene Hausaufgaben: {ohneHA}\n\nWenn Sie Fragen haben, melden Sie sich gern bei mir.' + LT_END },
  { k: 'versetzung', t: 'Versetzung gefährdet', s: 'Nur an Kinder ab einem Schnitt deiner Wahl', i: 'triangle-alert', f: ['schnitt', 4.5], slip: true, hint: 'Für den amtlichen Bescheid nimm bitte das Formular deiner Schule.', subj: 'Hinweis zur Versetzung von {Vorname}', x: '{Anrede},\n\nnach jetzigem Stand ist die Versetzung von {Vorname} gefährdet. So steht {er/sie} im {Halbjahr}:\n\n{Noten}\n\nIch möchte gern mit Ihnen überlegen, was {Vorname} jetzt hilft. Bitte melden Sie sich in den nächsten Tagen, damit wir einen Termin finden.' + LT_END },
  { k: 'gespraech', t: 'Einladung zum Gespräch', s: 'Mit Platz für deinen Termin', i: 'messages-square', slip: true, subj: 'Einladung zum Gespräch über {Vorname}', x: '{Anrede},\n\ngern möchte ich mit Ihnen über {Vorname} sprechen: über das, was gut läuft, und über das, wobei wir {Vorname} gemeinsam unterstützen können.\n\nMein Vorschlag: [Tag, Uhrzeit, Raum]\n\nPasst Ihnen der Termin nicht, finden wir einen anderen.' + LT_END },
  { k: 'fehlzeiten', t: 'Fehlzeiten', s: 'Mit Tagen und Entschuldigungen', i: 'user-x', f: ['fehl', 5], subj: 'Fehlzeiten von {Vorname}', x: '{Anrede},\n\n{Vorname} hat im {Halbjahr} an {Fehltage} Tagen gefehlt, davon {unentschuldigt} Mal unentschuldigt. Bitte reichen Sie fehlende Entschuldigungen in den nächsten Tagen nach.\n\nGibt es einen Grund, bei dem wir helfen können? Dann sprechen Sie mich gern an.' + LT_END },
  { k: 'lob', t: 'Ein Lob', s: 'Eine gute Nachricht nach Hause', i: 'star', f: ['lob', 3], subj: 'Eine gute Nachricht über {Vorname}', x: '{Anrede},\n\nheute schreibe ich Ihnen einfach etwas Schönes: {Vorname} arbeitet im Unterricht sehr gut mit. In den letzten Wochen habe ich das {Lob} Mal notiert.\n\nBitte richten Sie {Vorname} aus, dass ich mich darüber freue.' + LT_END },
  { k: 'leer', t: 'Eigener Brief', s: 'Mit Anrede und Gruß', i: 'file-pen', subj: '', x: '{Anrede},\n\n' + LT_END },
];
const LT_FILTER = [['alle', 'Alle Kinder', ''], ['schnitt', 'Schnitt ab', ''], ['fehl', 'Fehltage ab', ''], ['unent', 'Unentschuldigt ab', ''], ['ha', 'Vergessene HA ab', ''], ['lob', 'Plus und Lob ab', '']];

const MxLetter = {
  st() { return Max.part('letters', { list: [] }); },
  get: (id) => MxLetter.st().list.find((x) => x.id === id),
  span() { const t = currentTerm(), [a, b] = termRange(t); return { t, from: a, to: b, l: t === '1' ? '1. Halbjahr' : '2. Halbjahr' }; },
  // Fehltage: ein Tag zählt einmal, auch wenn mehrere Stunden fehlen
  days(s, o) { const f = new Set(), all = new Set(); S.attendance.forEach((r) => { if (r.classId !== s.classId || !inRange(r.date, o.from, o.to)) return; const e = r.e && r.e[s.id]; if (e && e.s !== 'v') { all.add(r.date); if (e.s === 'f') f.add(r.date); } }); return { all: all.size, f: f.size, dates: [...f].sort() }; },
  obs: (s, kinds, o) => S.observations.filter((x) => x.studentId === s.id && kinds.includes(x.kind) && inRange(x.date, o.from, o.to)).length,
  avg(s, sub, o) { return studentAverage(s.id, s.classId, { subjectId: MxMark.q(s.classId, sub), from: o.from, to: o.to }); },
  grades(s, sub, o) {
    const gs = gsOf(s.classId), subs = subjectsOf(s.classId).filter((x) => !sub || x.id === sub);
    return subs.map((x) => { const a = MxLetter.avg(s, x.id, o); if (a.avg == null) return ''; const l = sortBy(assessmentsOf(s.classId, { subjectId: MxMark.q(s.classId, x.id), from: o.from, to: o.to }), 'date').map((q) => { const v = assessmentGrade(q, s.id); return v == null ? '' : `${q.title}${q.date ? `, ${fmtDS(q.date)}` : ''}: ${gs.format(v)}`; }).filter(Boolean); return `${x.name}: ${fmtNum(a.avg, gs.id === 'punkte' ? 1 : 2)}${gs.id === 'punkte' ? ' Punkte' : ''} im Schnitt\n${l.map((q) => '   ' + q).join('\n')}`; }).filter(Boolean).join('\n\n') || 'Es sind noch keine Noten eingetragen.';
  },
  val(k, s, L = {}) {
    const o = L.o || MxLetter.span(), m = s.gender === 'm', w = s.gender === 'w', V = s.firstName || sName(s), cap = (x) => x[0].toUpperCase() + x.slice(1);
    switch (k) {
      case 'Anrede': return s.parentName ? `Guten Tag ${s.parentName.replace(/^Fam\.\s*/i, 'Familie ')}` : `Liebe Eltern von ${V}`;
      case 'Vorname': return V; case 'Nachname': return s.lastName || ''; case 'Name': return sName(s); case 'Klasse': return cName(s.classId); case 'Eltern': return s.parentName || `Eltern von ${V}`;
      case 'er/sie': return m ? 'er' : w ? 'sie' : V; case 'Er/Sie': return cap(MxLetter.val('er/sie', s, L)); case 'ihn/sie': return m ? 'ihn' : w ? 'sie' : V; case 'ihm/ihr': return m ? 'ihm' : w ? 'ihr' : V;
      case 'sein/ihr': return m ? 'sein' : w ? 'ihr' : V + 's'; case 'Sein/Ihr': return cap(MxLetter.val('sein/ihr', s, L));
      case 'Noten': return MxLetter.grades(s, L.sub, o);
      case 'Schnitt': { const a = MxLetter.avg(s, L.sub, o).avg; return a == null ? '–' : fmtNum(a, gsOf(s.classId).id === 'punkte' ? 1 : 2); }
      case 'Zeugnisnote': { const b = L.sub || (subjectsOf(s.classId)[0] || {}).id || '', x = [o.t, 'year'].map((t) => MxMark.final(s.classId, b, t, s.id)).find((v) => v != null); return x == null ? '–' : String(x); }
      case 'Fehltage': return String(MxLetter.days(s, o).all); case 'unentschuldigt': return String(MxLetter.days(s, o).f); case 'Verspätungen': return String(attStats(s.id, o).v);
      case 'ohneHA': return String(MxLetter.obs(s, ['ha'], o)); case 'ohneMaterial': return String(MxLetter.obs(s, ['mat'], o)); case 'Störungen': return String(MxLetter.obs(s, ['stoer'], o)); case 'Lob': return String(MxLetter.obs(s, ['plus', 'lob'], o));
      case 'Fach': return L.sub ? subName(L.sub) : subjectsOf(s.classId).map((x) => x.name).join(', '); case 'Halbjahr': return o.l; case 'Datum': return fmtD(today());
      case 'Lehrkraft': return teacherName() || S.settings.teacher || ''; case 'Schule': return S.settings.school || '';
      default: return L.x && L.x[k] != null ? String(L.x[k]) : null;
    }
  },
  fill(t, s, L) { return String(t || '').replace(/\{([^{}\n]{1,30})\}/g, (all, k) => { const v = MxLetter.val(k.trim(), s, L); return v == null ? all : v; }).replace(/(\d\.\d\d\.)\./g, '$1'); },
  classes: (L) => (L.cids || []).map(cls).filter(Boolean),
  pool(L) {
    const o = MxLetter.span(), [f, v] = L.f || ['alle', 0], out = [];
    MxLetter.classes(L).forEach((c) => studentsOf(c.id).forEach((s) => {
      let ok = true; const gs = gsOf(c.id);
      if (f === 'schnitt') { const a = MxLetter.avg(s, L.sub, o).avg; ok = a != null && (gs.low ? a >= v : a <= v); } else if (f === 'fehl') ok = MxLetter.days(s, o).all >= v; else if (f === 'unent') ok = MxLetter.days(s, o).f >= v; else if (f === 'ha') ok = MxLetter.obs(s, ['ha'], o) >= v; else if (f === 'lob') ok = MxLetter.obs(s, ['plus', 'lob'], o) >= v;
      if (ok) out.push(s);
    }));
    return out;
  },
  to: (L) => MxLetter.pool(L).filter((s) => !(L.off || {})[s.id]),
  on: (s) => typeof KidsHub !== 'undefined' && KidsHub.connected(s.classId).some((x) => x.id === s.id),
  // ------------------------------------------------------------- Blatt (Vorschau und Druck sind dasselbe)
  body(t) { return String(t).trim().split(/\n{2,}/).map((p) => `<p>${p.split('\n').map((l) => (/^ {3}/.test(l) ? `<span class="in">${esc(l.trim())}</span>` : esc(l))).join('<br>')}</p>`).join('').replace(/<br><span/g, '<span').replace(/<\/span><br>/g, '</span>'); },
  sheet(s, subj, text, o = {}) {
    return `<div class="mxl"><div class="mxl-h"><b>${esc(S.settings.school || '')}</b><span>${esc(teacherName() || S.settings.teacher || '')}</span></div>
      <div class="mxl-a"><div>${o.kid ? '' : 'An die Eltern von<br>'}<b>${esc(sName(s))}</b><br>Klasse ${esc(cName(s.classId))}</div><time>${fmtDL(today()).replace(/^[^,]+,\s*/, '')}</time></div>
      <h1>${esc(subj)}</h1><div class="mxl-t">${MxLetter.body(text)}</div>
      ${o.slip && o.sx ? MxLetter.slip(s, o.sx) : o.slip ? `<div class="mxl-s"><i>Bitte hier abtrennen und zurückgeben</i><p>Ich habe den Brief „${esc(subj)}“ gelesen. ${esc(sName(s))}, Klasse ${esc(cName(s.classId))}</p><div><span>Datum</span><span>Unterschrift</span></div></div>` : ''}</div>`;
  },
  // Abschnitt mit Antworten zum Ankreuzen (Fragen an Eltern): q Frage, o Antworten, w Zeilen zum Ausfüllen, f Platz für Worte
  slip: (s, x) => `<div class="mxl-s"><i>Bitte hier abtrennen und zurückgeben</i><p><b>${esc(x.q)}</b> ${esc(sName(s))}, Klasse ${esc(cName(s.classId))}</p>${(x.w || []).map((l) => `<p class="w">${esc(l)}<u></u></p>`).join('')}<p class="o">${x.o.map((l) => `<span><em></em>${esc(l)}</span>`).join('')}</p>${x.f ? '<p class="w">Das möchte ich noch sagen<u></u></p>' : ''}<div><span>Datum</span><span>Unterschrift</span></div></div>`,
  // Lange Briefe werden etwas kleiner gesetzt, damit jeder auf eine Seite passt
  fit(html) {
    const h = document.createElement('div'); h.className = 'mxl-fit'; h.innerHTML = html; document.body.appendChild(h);
    h.querySelectorAll('.mxl').forEach((p) => { let f = 11; while (p.scrollHeight > p.clientHeight + 1 && f > 8) { f -= 0.5; p.style.fontSize = f + 'pt'; } if (p.scrollHeight > p.clientHeight + 1) p.classList.add('two'); });
    const r = h.innerHTML; h.remove(); return r;
  },
  print(list, title) { if (!list.length) return; Print.show(title || 'Briefe', MxLetter.fit(list.map((x) => MxLetter.sheet(x.s, x.subj, x.text, x)).join('')), { raw: true, page: 'A4' }); },
  log(s, title, how, x) { const o = Max.part('out', { list: [] }); o.list.push({ id: uid(), sid: s.id, at: new Date().toISOString(), t: title, how, x: String(x || '').slice(0, 4000) }); if (o.list.length > 3000) o.list.splice(0, o.list.length - 3000); },
  // An Schulplan Kids: Jedes Kind bekommt nur seinen eigenen Brief
  async kids(list, title) {
    const by = {}, st = Mail.st(), rec = { id: uid(), at: Date.now(), s: title, x: list.length === 1 ? list[0].text : `${plural(list.length, 'persönlicher Brief', 'persönliche Briefe')} an Eltern`, to: [], labels: [], team: '', kids: {}, ext: [] };
    list.forEach((x) => { const k = KidsHub.cls(x.s.classId); if (!k || !k.students[x.s.id]) return; const m = { id: uid(), ty: 'info', t: x.subj, x: x.text, at: Date.now(), ud: '', ut: '', to: [x.s.id], a: x.kid ? '' : 'eltern', created: Date.now(), mail: rec.id }; k.msgs = k.msgs || []; k.msgs.unshift(m); (by[x.s.classId] = by[x.s.classId] || []).push(m.id); rec.to.push(`s:${x.s.classId}:${x.s.id}:${x.kid ? 'k' : 'e'}`); MxLetter.log(x.s, x.subj, 'kids', x.text); });
    if (!rec.to.length) return false;
    rec.labels = Object.keys(by).map((cid) => `${plural(by[cid].length, 'Brief', 'Briefe')} an Eltern der ${cName(cid)}`); rec.kids = by; st.sent = [rec, ...st.sent].slice(0, 300); save();
    const ids = Object.keys(by), run = (i) => { if (i < ids.length) KidsHub.sendMsg(ids[i], by[ids[i]], { onClose: () => setTimeout(() => run(i + 1), 300) }); }; run(0); return true;
  },
  // Fertige Briefe verschicken: Wer Schulplan Kids hat, bekommt sie dort, der Rest wird gedruckt. done(how, briefe) merkt sich, was raus ist.
  async go(l, title, { print = (x) => MxLetter.print(x, title), done = () => {} } = {}) {
    const on = l.filter((x) => MxLetter.on(x.s)), off = l.filter((x) => !MxLetter.on(x.s)), pr = (x) => { x.forEach((q) => MxLetter.log(q.s, q.subj, 'print', q.text)); done('print', x); print(x); };
    if (!on.length) { UI.menu('Noch ist kein Kind verbunden', [{ l: 'Alle drucken', s: plural(l.length, 'Seite', 'Seiten'), i: 'printer', fn: () => pr(l) }, { l: 'Schulplan Kids verbinden', s: 'Dann kommen die Briefe direkt bei den Eltern an', i: 'smile', fn: () => App.navigate('/kids') }]); return; }
    if (off.length) { const v = await UI.menu(`${plural(on.length, 'Brief geht', 'Briefe gehen')} an Schulplan Kids`, [{ v: 'both', l: 'Senden, den Rest drucken', s: plural(off.length, 'Seite zum Drucken', 'Seiten zum Drucken'), i: 'printer' }, { v: 'on', l: 'Nur senden', i: 'send' }]); if (!v) return; if (v === 'both') pr(off); }
    done('kids', on); MxLetter.kids(on, title);
  },
  // Einzelner fertiger Brief (Automatik, Schülerakte)
  one(s, o) {
    const subj = MxLetter.fill(o.subj, s, o), text = MxLetter.fill(o.text, s, o), on = MxLetter.on(s), mail = s.parentEmail;
    const m = UI.open({ title: o.title || 'Brief an die Eltern', cls: 'lt-one', body: `<div class="lt-to">${UI.avatar(s, 'sm')}<div><b>${o.kid ? '' : 'Eltern von '}${esc(sName(s))}</b><span>${esc([s.parentName, `Klasse ${cName(s.classId)}`].filter(Boolean).join(', '))}</span></div></div>
      <label class="field"><span>Betreff</span><input id="lt1-s" value="${esc(subj)}"></label><label class="field"><span>Text</span><textarea id="lt1-x" rows="13">${esc(text)}</textarea></label>`,
      foot: `<button class="btn" id="lt1-more">${icon('ellipsis')}</button><button class="btn" id="lt1-p">${icon('printer')}Drucken</button><button class="btn btn-primary sp" id="lt1-go">${on ? `${icon('send')}Senden` : mail ? `${icon('at-sign')}E-Mail` : `${icon('share-2')}Teilen`}</button>`,
      onMount: (el, modal) => {
        const read = () => ({ s, subj: el.querySelector('#lt1-s').value.trim() || 'Brief', text: el.querySelector('#lt1-x').value, slip: o.slip, kid: o.kid }), done = (how) => { const x = read(); if (how !== 'kids') { MxLetter.log(s, x.subj, how, x.text); save(); } if (o.done) o.done(how); };
        const doPrint = () => { MxLetter.print([read()], read().subj); done('print'); modal.close(); }, doMail = () => { const x = read(); Mail.openMail(Mail.mailto([mail], x.subj, x.text)); done('mail'); modal.close(); }, doShare = () => { const x = read(); Files.share(x.subj, x.text); done('share'); modal.close(); };
        el.querySelector('#lt1-p').onclick = doPrint;
        el.querySelector('#lt1-go').onclick = async () => { if (on) { const x = read(); modal.close(); setTimeout(() => { MxLetter.kids([x], x.subj); done('kids'); }, 250); } else if (mail) doMail(); else doShare(); };
        el.querySelector('#lt1-more').onclick = () => UI.menu('Brief', [on && mail ? { l: 'Mit dem E-Mail-Programm senden', i: 'at-sign', fn: doMail } : null, on || mail ? { l: 'Teilen', i: 'share-2', fn: doShare } : null, { l: 'Text kopieren', i: 'copy', fn: () => { Files.copy(read().text); UI.toast('Text kopiert'); } }, { l: 'In Post öffnen', i: 'mail', fn: () => { const x = read(); modal.close(); setTimeout(() => Mail.compose({ to: on ? [`s:${s.classId}:${s.id}:e`] : [], s: x.subj, x: x.text }), 250); } }, o.done ? { l: 'Schon erledigt', i: 'check', fn: () => { o.done('ok'); modal.close(); } } : null]);
      } });
    return m;
  },
  // ------------------------------------------------------------- Seiten
  make(tpl, cids) { const t = LT_TPL.find((x) => x.k === tpl) || LT_TPL[LT_TPL.length - 1], c = MxCmd.ctx().cid, L = { id: uid(), t: t.t === 'Eigener Brief' ? 'Neuer Brief' : t.t, subj: t.subj, x: t.x, cids: cids || (c ? [c] : activeClasses().slice(0, 1).map((x) => x.id)), f: t.f ? [...t.f] : ['alle', 0], off: {}, sub: '', slip: !!t.slip, hint: t.hint || '', at: new Date().toISOString() }; const g = L.cids[0] && gsOf(L.cids[0]); if (g && !g.low && L.f[0] === 'schnitt') L.f[1] = 4; MxLetter.st().list.unshift(L); save(); return L; },
  home() {
    const l = MxLetter.st().list;
    return { title: 'Serienbriefe', sub: 'Ein Text, für jedes Kind mit seinen Zahlen', tab: 'more', cls: 'ltp', html: `
      <div class="lt-tpl">${LT_TPL.map((t) => `<button data-act="lt-new" data-id="${t.k}">${icon(t.i)}<b>${t.t}</b><span>${t.s}</span></button>`).join('')}</div>
      ${l.length ? `<div class="section-title">Meine Briefe</div><div class="card pad0"><div class="list">${l.map((L) => `<div class="li tap" data-nav="/mx/brief/${L.id}"><div class="li-ic">${icon('file-text')}</div><div class="li-main"><div class="li-t wrap">${esc(L.t || 'Brief')}</div><div class="li-s">${esc([MxLetter.classes(L).map((c) => c.name).join(', '), (L.sent || []).length ? `${L.sent[0].how === 'print' ? 'gedruckt' : 'gesendet'} ${relDay(L.sent[0].at.slice(0, 10))}` : 'Entwurf'].filter(Boolean).join(', '))}</div></div>${icon('chevron-right', 'chev')}</div>`).join('')}</div></div>` : ''}` };
  },
  i: 0,
  page(p) {
    const L = MxLetter.get(p.id); if (!L) return { title: 'Serienbriefe', tab: 'more', html: UI.empty('file-text', 'Diesen Brief gibt es nicht mehr.', '<button class="btn btn-primary" data-nav="/mx/briefe">Zu den Briefen</button>') };
    const pool = MxLetter.pool(L), to = MxLetter.to(L), kids = to.filter(MxLetter.on), fl = LT_FILTER.find((x) => x[0] === L.f[0]), subs = [...new Map(MxLetter.classes(L).flatMap((c) => subjectsOf(c.id)).map((x) => [x.id, x])).values()]; MxLetter.i = clamp(MxLetter.i, 0, Math.max(0, to.length - 1));
    return { title: L.t || 'Brief', sub: `${plural(to.length, 'Brief', 'Briefe')}`, tab: 'more', cls: 'ltp lt-ed', actions: [{ icon: 'ellipsis', act: 'lt-menu', id: L.id, label: 'Mehr' }], html: `
      <div class="lt-g"><div>
        <div class="card"><div class="card-h"><h3>Wer bekommt den Brief?</h3></div><div class="chips">${activeClasses().map((c) => `<button class="chip${L.cids.includes(c.id) ? ' on' : ''}" data-act="lt-class" data-id="${L.id}" data-v="${c.id}">${esc(c.name)}</button>`).join('')}</div>
          <div class="lt-f"><button class="btn btn-sm" data-act="lt-filter" data-id="${L.id}">${icon('list-filter')}${fl[1]}${L.f[0] === 'alle' ? '' : ' ' + fmtNumShort(L.f[1])}</button>${subs.length > 1 ? `<button class="btn btn-sm" data-act="lt-sub" data-id="${L.id}">${icon('book-open')}${L.sub ? esc(subName(L.sub)) : 'Alle Fächer'}</button>` : ''}<button class="btn btn-sm" data-act="lt-who" data-id="${L.id}">${icon('users')}${to.length} von ${pool.length}</button></div></div>
        <div class="card"><label class="field"><span>Betreff</span><input class="inline-input" data-input="lt-in" data-id="${L.id}" data-k="subj" value="${esc(L.subj)}" placeholder="Worum geht es?"></label>
          <label class="field"><span>Text</span><textarea class="inline-input" id="lt-x" data-input="lt-in" data-id="${L.id}" data-k="x" rows="13">${esc(L.x)}</textarea></label>
          <p class="lt-l">Tippe auf ein Feld, um es im Text einzufügen:</p><div class="chips lt-v">${LT_VARS.map((v) => `<button class="chip" data-act="lt-var" data-v="${v[0]}">${v[1]}</button>`).join('')}</div>
          <label class="lt-slip"><input type="checkbox" class="switch" data-change="lt-slip" data-id="${L.id}" ${L.slip ? 'checked' : ''}><span>Abschnitt zum Unterschreiben und Zurückgeben</span></label></div>
        ${L.hint ? `<p class="sy-hint">${icon('info')}${esc(L.hint)}</p>` : ''}</div>
      <div class="lt-r"><div class="lt-nav"><button class="btn btn-icon" data-act="lt-step" data-v="-1" aria-label="Vorheriges Kind">${icon('chevron-left')}</button><b id="lt-n"></b><button class="btn btn-icon" data-act="lt-step" data-v="1" aria-label="Nächstes Kind">${icon('chevron-right')}</button></div><div class="lt-pv" id="lt-pv"></div>
        <div class="lt-go"><button class="btn" data-act="lt-print" data-id="${L.id}" ${to.length ? '' : 'disabled'}>${icon('printer')}${to.length === kids.length || !kids.length ? 'Drucken' : `${to.length} drucken`}</button><button class="btn btn-primary" data-act="lt-send" data-id="${L.id}" ${to.length ? '' : 'disabled'}>${icon('send')}Senden</button></div></div></div>`,
      mount: () => { MxLetter.cur = L.id; MxLetter.prev(); } };
  },
  prev() {
    const L = MxLetter.get(MxLetter.cur), box = $('#lt-pv'); if (!L || !box) return; const to = MxLetter.to(L), s = to[MxLetter.i];
    $('#lt-n').textContent = s ? `${sName(s)}, ${MxLetter.i + 1} von ${to.length}` : 'Niemand ausgewählt';
    box.innerHTML = s ? MxLetter.fit(MxLetter.sheet(s, MxLetter.fill(L.subj, s, L) || 'Betreff', MxLetter.fill(L.x, s, L), L)) : `<div class="lt-none">${icon('users')}<p>Auf niemanden passt die Auswahl.</p></div>`;
    const pg = box.querySelector('.mxl'); if (pg) { const z = box.clientWidth / pg.offsetWidth; pg.style.transform = `scale(${z})`; box.style.height = pg.offsetHeight * z + 'px'; } else box.style.height = '';
  },
  letters(L) { return MxLetter.to(L).map((s) => ({ s, subj: MxLetter.fill(L.subj, s, L) || L.t, text: MxLetter.fill(L.x, s, L), slip: L.slip, sx: L.sx })); },
  mark(L, how, n) { L.sent = [{ at: new Date().toISOString(), how, n }, ...(L.sent || [])].slice(0, 20); save(); },
};

if (Max.on()) {
  App.def('/mx/briefe', () => MxLetter.home()); App.def('/mx/brief/:id', (p) => MxLetter.page(p));
  const L_ = (el) => MxLetter.get(el.dataset.id), re = () => { save(); App.render(false); };
  A['lt-new'] = (el) => { if (!activeClasses().length) { UI.toast('Lege zuerst eine Klasse an', { type: 'err' }); return; } MxLetter.i = 0; App.navigate('/mx/brief/' + MxLetter.make(el.dataset.id).id); };
  A['lt-class'] = (el) => { const L = L_(el), v = el.dataset.v, i = L.cids.indexOf(v); if (i >= 0) { if (L.cids.length > 1) L.cids.splice(i, 1); } else L.cids.push(v); MxLetter.i = 0; re(); };
  A['lt-sub'] = async (el) => { const L = L_(el), subs = [...new Map(MxLetter.classes(L).flatMap((c) => subjectsOf(c.id)).map((x) => [x.id, x])).values()], v = await UI.menu('Noten aus welchem Fach?', [{ v: '-', l: 'Alle Fächer', i: 'layers' }, ...subs.map((x) => ({ v: x.id, l: x.name, i: 'book-open' }))]); if (v) { L.sub = v === '-' ? '' : v; re(); } };
  A['lt-filter'] = async (el) => { const L = L_(el), v = await UI.menu('Wer bekommt den Brief?', LT_FILTER.map((x) => ({ v: x[0], l: x[0] === 'alle' ? x[1] : x[1] + ' …', i: { alle: 'users', schnitt: 'award', fehl: 'user-x', unent: 'triangle-alert', ha: 'book-open', lob: 'star' }[x[0]] }))); if (!v) return; let n = 0; if (v !== 'alle') { const t = await UI.prompt(LT_FILTER.find((x) => x[0] === v)[1], { value: fmtNumShort(L.f[0] === v ? L.f[1] : { schnitt: 4.5, fehl: 5, unent: 1, ha: 3, lob: 3 }[v]) }); n = parseNum(t); if (t == null || n == null || Number.isNaN(n)) return; } L.f = [v, n]; MxLetter.i = 0; re(); };
  A['lt-who'] = (el) => { const L = L_(el), pool = MxLetter.pool(L); UI.open({ title: 'Wer bekommt den Brief?', body: `<div class="lt-wl">${pool.map((s) => `<label><input type="checkbox" value="${s.id}" ${(L.off || {})[s.id] ? '' : 'checked'}><span>${esc(sName(s))}</span><small>${MxLetter.on(s) ? 'Schulplan Kids' : s.parentEmail ? 'E-Mail' : 'Drucken'}</small></label>`).join('') || '<p class="muted">Auf niemanden passt die Auswahl.</p>'}</div>`, foot: '<button class="btn btn-primary btn-block" data-close>Fertig</button>', onClose: () => re(), onMount: (m) => m.querySelectorAll('input').forEach((i) => { i.onchange = () => { L.off = L.off || {}; if (i.checked) delete L.off[i.value]; else L.off[i.value] = true; }; }) }); };
  A['lt-in'] = (el) => { L_(el)[el.dataset.k] = el.value; save(); MxLetter.prev(); };
  A['lt-slip'] = (el) => { L_(el).slip = el.checked; save(); MxLetter.prev(); };
  A['lt-var'] = (el) => { const t = $('#lt-x'), v = `{${el.dataset.v}}`, a = t.selectionStart ?? t.value.length, b = t.selectionEnd ?? a; t.setRangeText(v, a, b, 'end'); t.focus(); A['lt-in'](t); };
  A['lt-step'] = (el) => { const n = MxLetter.to(MxLetter.get(MxLetter.cur)).length; if (n) { MxLetter.i = (MxLetter.i + Number(el.dataset.v) + n) % n; MxLetter.prev(); } };
  A['lt-print'] = (el) => { const L = L_(el), l = MxLetter.letters(L); l.forEach((x) => MxLetter.log(x.s, x.subj, 'print', x.text)); MxLetter.mark(L, 'print', l.length); MxLetter.print(l, L.t); };
  A['lt-send'] = async (el) => {
    const L = L_(el), l = MxLetter.letters(L), open = /\[[^\]\n]+\]/.exec(l.map((x) => x.text).join('\n'));
    if (open && !(await UI.confirm(`Im Text steht noch ${esc(open[0])}. Trotzdem senden?`, { ok: 'Trotzdem senden' }))) return;
    MxLetter.go(l, L.t, { done: (how, x) => MxLetter.mark(L, how, x.length) });
  };
  A['lt-menu'] = (el) => { const L = L_(el); UI.menu(L.t, [{ l: 'Umbenennen', i: 'pencil', fn: async () => { const n = await UI.prompt('Name des Briefs', { value: L.t }); if (n && n.trim()) { L.t = n.trim(); re(); } } }, { l: 'Kopie anlegen', i: 'copy', fn: () => { const n = { ...deepCopy(L), id: uid(), t: L.t + ' (Kopie)', sent: [], at: new Date().toISOString() }; MxLetter.st().list.unshift(n); save(); App.navigate('/mx/brief/' + n.id, { replace: true }); } }, { l: 'Löschen', i: 'trash-2', danger: true, fn: () => { const l = MxLetter.st().list, i = l.indexOf(L); l.splice(i, 1); save(); App.back(); UI.toast('Brief gelöscht', { undo: () => { l.splice(i, 0, L); save(); App.refresh(); } }); } }]); };
}
