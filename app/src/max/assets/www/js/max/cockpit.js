/* Schulplan Max – Stunden-Cockpit (Nr. 4): Sitzplan, Anwesenheit, Mitarbeit und Timer auf einer Fläche im Vollbild */
'use strict';

// Vollbild und wacher Bildschirm (Browser, Computer und Android)
const MxFull = {
  lock: null,
  is() { return !!document.fullscreenElement || document.body.classList.contains('full'); },
  async on(el = document.documentElement) {
    document.body.classList.add('full'); Native.call('immersive', true);
    try { if (el.requestFullscreen && !Native.has) await el.requestFullscreen({ navigationUI: 'hide' }); } catch (e) { /* nicht erlaubt: geht auch ohne */ }
  },
  off() { document.body.classList.remove('full'); Native.call('immersive', false); try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) { /* egal */ } },
  toggle() { if (MxFull.is()) MxFull.off(); else MxFull.on(); },
  async awake(on) {
    Native.call('keepScreenOn', !!on);
    try { if (on && navigator.wakeLock && !MxFull.lock) { MxFull.lock = await navigator.wakeLock.request('screen'); MxFull.lock.addEventListener('release', () => { MxFull.lock = null; }); } else if (!on && MxFull.lock) { await MxFull.lock.release(); MxFull.lock = null; } } catch (e) { /* egal */ }
  },
};
document.addEventListener('fullscreenchange', () => { document.body.classList.toggle('full', !!document.fullscreenElement); });

// Werkzeuge: antippen, dann Kinder antippen
const CK_TOOLS = [
  { v: 'fehlt', l: 'Fehlt', i: 'user-round-x', c: '#cc1f2e' },
  { v: 'spaet', l: 'Zu spät', i: 'clock', c: '#985300' },
  { v: 'plus', l: 'Plus', i: 'plus', c: '#137338' },
  { v: 'minus', l: 'Minus', i: 'minus', c: '#c9410c' },
  { v: 'ha', l: 'Ohne HA', i: 'book-open', c: '#8632dd' },
  { v: 'mat', l: 'Ohne Material', i: 'backpack', c: '#05728f' },
  { v: 'stoer', l: 'Störung', i: 'megaphone', c: '#c91c68' },
  { v: 'lob', l: 'Lob', i: 'star', c: '#5046e0' },
  { v: 'info', l: 'Akte', i: 'eye', c: '#52607a' },
];

const Cockpit = {
  tool: 'fehlt', undo: [], pick: '', iv: null, anim: null, l: null, c: null, d: '',
  // Stunde bestimmen: aus der Adresse, sonst die laufende oder nächste
  find(p) {
    if (p.date && p.period != null) { const l = lessonAt(p.date, Number(p.period)); return l && cls(l.classId) ? { d: p.date, l } : null; }
    const { cur, next } = nowNext(), x = [cur, next].find((y) => y && cls(y.l.classId));
    if (x) return { d: today(), l: x.l };
    for (let i = 1; i < 30; i++) { const d = addDays(today(), i), l = lessonsOn(d).find((y) => !y.cancelled && !y.holiday && cls(y.classId)); if (l) return { d, l }; }
    return null;
  },
  rec(make) { const { c, d, l } = Cockpit; return make ? attEnsure(c.id, d, l.period) : attRecord(c.id, d, l.period); },
  live() { const { d, l } = Cockpit, p = periodTime(l.period); return d === today() && p && nowMin() >= tmin(p.s) && nowMin() < tmin(p.e); },
  left() { const p = periodTime(Cockpit.l.period); return p ? tmin(p.e) - nowMin() : 0; },
  // Kinder auf ihre Plätze setzen; ohne Sitzplan der Reihe nach
  seats() {
    const c = Cockpit.c, all = studentsOf(c.id), p = S.seating[c.id], placed = p ? Object.entries(p.seats || {}).filter(([, id]) => all.some((s) => s.id === id)) : [];
    if (!placed.length) return { auto: true, cols: 0, cells: all.map((s) => ({ s })), rest: [], front: 'top' };
    const used = new Set(placed.map(([, id]) => id)), rows = placed.map(([k]) => +k.split('_')[0]), cs = placed.map(([k]) => +k.split('_')[1]);
    const r0 = Math.min(...rows), r1 = Math.max(...rows), c0 = Math.min(...cs), c1 = Math.max(...cs), cells = [];
    for (let r = r0; r <= r1; r++) for (let k = c0; k <= c1; k++) cells.push({ s: stu((p.seats || {})[`${r}_${k}`]) });
    return { auto: false, cols: c1 - c0 + 1, cells, rest: all.filter((s) => !used.has(s.id)), front: p.front || 'top' };
  },
  marks(s) {
    const { c, d } = Cockpit, n = {};
    S.observations.forEach((o) => { if (o.studentId === s.id && o.date === d) n[o.kind] = (n[o.kind] || 0) + 1; });
    return n;
  },
  // Ein Platz
  seat(s) {
    if (!s) return '<div class="ck-s gap"></div>';
    const { c, d, l } = Cockpit, r = Cockpit.rec(), e = r && r.e[s.id], n = Cockpit.marks(s);
    const early = !r && absentOn(c.id, d).has(s.id);
    const st = e ? e.s : early ? 'x' : '';
    const txt = { f: 'fehlt', e: 'entschuldigt', b: 'beurlaubt', v: e && e.m ? `${e.m} Min. zu spät` : 'zu spät', x: 'fehlte vorhin' }[st] || '';
    const chip = (k, t) => (n[k] ? `<i class="ck-m ${k}">${t}</i>` : '');
    const more = chip('plus', '+' + n.plus) + chip('minus', '−' + n.minus) + chip('ha', 'HA') + chip('mat', 'Mat.') + chip('stoer', 'St.') + chip('lob', '★');
    const twin = Cockpit.twins.has(s.firstName);
    return `<button class="ck-s ${st ? 'is-' + st : ''} ${Cockpit.pick === s.id ? 'pick' : ''}" data-act="ck-seat" data-id="${s.id}"><b>${esc(s.firstName || s.lastName)}${twin && s.lastName ? ` ${esc(s.lastName[0])}.` : ''}</b>${txt ? `<small>${txt}</small>` : ''}${more ? `<span class="ck-ms">${more}</span>` : ''}</button>`;
  },
  redraw(sid) {
    const el = sid && document.querySelector(`.ck-s[data-id="${sid}"]`), s = stu(sid);
    if (el && s) { const t = document.createElement('template'); t.innerHTML = Cockpit.seat(s); el.replaceWith(t.content.firstElementChild); }
    Cockpit.counts();
  },
  counts() {
    const r = Cockpit.rec(), all = studentsOf(Cockpit.c.id), e = r ? Object.values(r.e) : [], ab = e.filter((x) => x.s !== 'v').length, el = $('#ck-count'); if (!el) return;
    const v = e.filter((x) => x.s === 'v').length, ob = S.observations.filter((o) => o.classId === Cockpit.c.id && o.date === Cockpit.d), k = (x) => ob.filter((o) => o.kind === x).length;
    el.innerHTML = r ? `<b>${all.length - ab}</b> da${ab ? `, <b>${ab}</b> ${ab === 1 ? 'fehlt' : 'fehlen'}` : ''}${v ? `, <b>${v}</b> zu spät` : ''}` : 'Anwesenheit noch offen';
    const b = $('#ck-all'); if (b) b.hidden = !!r;
    const un = $('#ck-undo'); if (un) un.disabled = !Cockpit.undo.length;
    const sum_ = $('#ck-sum'); if (sum_) sum_.innerHTML = [['plus', 'Plus'], ['minus', 'Minus'], ['ha', 'Ohne HA'], ['mat', 'Ohne Material'], ['stoer', 'Störungen'], ['lob', 'Lob']].filter((x) => k(x[0])).map((x) => `<span><b>${k(x[0])}</b>${x[1]}</span>`).join('') || '<span class="muted">Noch nichts notiert</span>';
  },
  // Werkzeug auf ein Kind anwenden
  apply(s) {
    const T = Cockpit.tool, { c, d, l } = Cockpit; let back;
    if (T === 'info') { MxFull.is() && MxFull.off(); App.navigate(App.match('/mx/akte/' + s.id) ? '/mx/akte/' + s.id : '/student/' + s.id); return; }
    if (T === 'fehlt' || T === 'spaet') {
      const fresh = !Cockpit.rec(), r = Cockpit.start(), old = r.e[s.id] ? { ...r.e[s.id] } : null; let n = null;
      if (T === 'fehlt') n = !old || old.s === 'v' ? { ...(old || {}), s: 'f' } : old.s === 'f' ? { ...old, s: 'e' } : null;
      else if (!old || old.s !== 'v') { const p = periodTime(l.period), m = Cockpit.live() ? clamp(nowMin() - tmin(p.s), 1, 90) : 0; n = { ...(old || {}), s: 'v', ...(m ? { m } : {}) }; }
      if (n) r.e[s.id] = n; else delete r.e[s.id];
      back = () => { if (old) r.e[s.id] = old; else delete r.e[s.id]; if (fresh) Cockpit.dropRec(r); };
    } else {
      const hw = T === 'ha' ? S.homework.find((h) => h.classId === c.id && h.due === d) : null;
      const o = upsert('observations', { studentId: s.id, classId: c.id, date: d, kind: T, text: '', ...(hw ? { hwId: hw.id } : {}) });
      back = () => removeById('observations', o.id);
    }
    Cockpit.undo.push({ sid: s.id, back }); if (Cockpit.undo.length > 40) Cockpit.undo.shift();
    save(); Native.call('vibrate', 12); Cockpit.redraw(s.id);
  },
  // Anwesenheit beginnen: Wer heute schon fehlte, ist vorgemerkt
  start() {
    const had = Cockpit.rec(); if (had) return had;
    const ab = absentOn(Cockpit.c.id, Cockpit.d), r = Cockpit.rec(true);
    ab.forEach((id) => { const o = S.attendance.find((x) => x !== r && x.classId === Cockpit.c.id && x.date === Cockpit.d && x.e[id] && x.e[id].s !== 'v'); r.e[id] = { s: o ? o.e[id].s : 'f' }; });
    if (ab.size) setTimeout(() => ab.forEach((id) => Cockpit.redraw(id)), 0);
    return r;
  },
  dropRec(r) { if (!Object.keys(r.e).length) { removeById('attendance', r.id); } },
  // Zufall: läuft über die Plätze und bleibt bei einem Kind stehen
  draw() {
    clearInterval(Cockpit.anim); const s = MxCmd.draw1(Cockpit.c.id); if (!s) { UI.toast('Heute ist niemand da'); return; }
    const seats = $$('.ck-s[data-id]').filter((x) => !/is-(f|e|b|x)/.test(x.className)); let n = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 14; const old = Cockpit.pick; Cockpit.pick = ''; if (old) Cockpit.redraw(old);
    const end = () => { clearInterval(Cockpit.anim); seats.forEach((x) => x.classList.remove('roll')); Cockpit.pick = s.id; Cockpit.redraw(s.id); Cockpit.banner(s); Native.call('vibrate', 40); if (typeof MxBeamer !== 'undefined') MxBeamer.push({ pick: sName(s) }); };
    if (!n || seats.length < 3) { end(); return; }
    Cockpit.anim = setInterval(() => { seats.forEach((x) => x.classList.remove('roll')); if (--n <= 0) { end(); return; } seats[Math.floor(Math.random() * seats.length)].classList.add('roll'); }, 85);
  },
  banner(s) {
    const b = $('#ck-pick'); if (!b) return;
    b.innerHTML = s ? `<b>${esc(sName(s))}</b><span>ist dran</span><button data-act="ck-pk" data-k="plus" aria-label="Plus">${icon('plus')}</button><button data-act="ck-pk" data-k="minus" aria-label="Minus">${icon('minus')}</button><button data-act="ck-draw" aria-label="Nächstes Kind">${icon('shuffle')}</button><button data-act="ck-pk" data-k="" aria-label="Schließen">${icon('x')}</button>` : '';
    b.hidden = !s;
  },
  tick() {
    const el = $('#ck-left'); if (!el) return;
    const { l, d } = Cockpit, p = periodTime(l.period), n = nowMin();
    const live = Cockpit.live(), left = Cockpit.left();
    const t = live ? `noch ${left} Min.` : d === today() && p && n < tmin(p.s) ? `beginnt in ${tmin(p.s) - n} Min.` : d === today() ? 'Stunde ist vorbei' : relDay(d);
    if (el.textContent !== t) el.textContent = t;
    const bar = $('#ck-bar'); if (bar && p) bar.style.width = live ? Math.min(100, 100 * (n - tmin(p.s)) / Math.max(1, tmin(p.e) - tmin(p.s))) + '%' : '0';
    const end = $('#ck-end'); if (end) end.classList.toggle('hot', live && left <= 7);
    const tm = $('#ck-time'); if (tm) { const x = Timer.fmt(Timer.left); if (tm.textContent !== x) tm.textContent = x; const box = $('#ck-timer'); box.classList.toggle('run', Timer.running); box.classList.toggle('done', Timer.done); const f = Timer.total ? Timer.left / Timer.total : 0; box.style.setProperty('--f', f.toFixed(3)); const b = $('#ck-go'); if (b && b.dataset.r !== String(Timer.running)) { b.dataset.r = Timer.running; b.innerHTML = icon(Timer.running ? 'pause' : 'play'); b.setAttribute('aria-label', Timer.running ? 'Pause' : 'Start'); } }
  },
  page(p) {
    const f = Cockpit.find(p);
    if (!f) return { title: 'Stunden-Cockpit', html: UI.empty('gauge', S.classes.length ? 'In den nächsten Wochen steht keine Stunde im Stundenplan.' : 'Lege zuerst eine Klasse und deinen Stundenplan an.', `<button class="btn btn-primary" data-nav="/timetable" data-root>Zum Stundenplan</button>`) };
    const { d, l } = f, c = cls(l.classId), key = d + l.period;
    if (Cockpit.key !== key) { Cockpit.key = key; Cockpit.undo = []; Cockpit.pick = ''; Cockpit.tool = 'fehlt'; }
    Object.assign(Cockpit, { d, l, c });
    const names = studentsOf(c.id).map((s) => s.firstName); Cockpit.twins = new Set(names.filter((x, i) => names.indexOf(x) !== i));
    if (Cockpit.rec() && Cockpit.tool === 'fehlt' && !Cockpit.undo.length) Cockpit.tool = 'plus';
    const seats = Cockpit.seats(), prev = prevLessonEntry(c.id, d, l.subjectId), e = lessonEntry(c.id, d, l.period), due = S.homework.filter((h) => h.classId === c.id && h.due === d);
    const board = '<div class="ck-board">Tafel</div>', per = periodTime(l.period) || {};
    const grid = `<div class="ck-grid ${seats.auto ? 'auto' : ''}" style="--n:${seats.cols}">${seats.cells.map((x) => Cockpit.seat(x.s)).join('')}</div>`;
    const info = [prev && prev.topic ? ['history', 'Letzte Stunde', esc(prev.topic)] : null, ...due.map((h) => ['book-open', 'Heute fällig', esc(h.title)]), e && e.topic ? ['notebook-pen', 'Thema heute', esc(e.topic)] : null].filter(Boolean);
    return {
      title: c.name, stage: true, cls: 'ck', tab: 'timetable',
      html: `<div class="ck-top" style="${Max.floodCss(classColor(c))}">
          <button class="tb-btn" data-act="ck-exit" aria-label="Zurück">${icon('arrow-left')}</button>
          <div class="ck-t"><h1>${esc(c.name)}</h1><p>${esc(mxList([subName(l.subjectId), `${l.period + 1}. Stunde`]))}, <span id="ck-left"></span></p></div>
          <button class="tb-btn" data-act="wb-go" data-id="${c.id}" aria-label="Tafel" title="Tafel">${icon('pen-tool')}</button>
          <button class="tb-btn" data-act="mx-beamer" data-id="${c.id}" aria-label="Beamer" title="Beamer">${icon('presentation')}</button>
          <button class="tb-btn" data-act="mx-full" aria-label="Vollbild" title="Vollbild">${icon('maximize')}</button>
          <i class="ck-bar"><i id="ck-bar"></i></i></div>
        <div class="ck-main"><div class="ck-room">
          <div class="ck-pick" id="ck-pick" hidden></div>
          ${studentsOf(c.id).length ? `${!seats.auto && seats.front === 'top' ? board : ''}${grid}${!seats.auto && seats.front !== 'top' ? board : ''}${seats.rest.length ? `<p class="ck-r">Ohne Platz</p><div class="ck-grid auto">${seats.rest.map((s) => Cockpit.seat(s)).join('')}</div>` : ''}${seats.auto ? `<button class="btn btn-sm ck-plan" data-nav="/class/${c.id}/seating">${icon('armchair')}Sitzplan anlegen</button>` : ''}` : UI.empty('users', 'In dieser Klasse sind noch keine Kinder.', `<button class="btn btn-primary" data-nav="/class/${c.id}/students">Kinder eintragen</button>`)}
        </div>
        <aside class="ck-side">
          <div class="ck-card ck-timer" id="ck-timer"><b id="ck-time">05:00</b><div class="ck-tb"><button id="ck-go" class="ck-play" data-act="ck-timer" aria-label="Start">${icon('play')}</button><button data-act="ck-reset" aria-label="Zurücksetzen">${icon('rotate-ccw')}</button></div><div class="ck-min">${[1, 3, 5, 10, 15, 20].map((m) => `<button data-act="ck-min" data-m="${m}">${m}</button>`).join('')}</div></div>
          <button class="ck-card ck-draw" data-act="ck-draw">${icon('shuffle')}<span>Wer ist dran?</span></button>
          <div class="ck-card ck-info"><h2>Heute</h2><div id="ck-sum" class="ck-sum"></div>${info.map((x) => `<div class="ck-in">${icon(x[0])}<span><small>${x[1]}</small>${x[2]}</span></div>`).join('')}</div>
          <button class="ck-card ck-end" id="ck-end" data-act="ck-end">${icon('flag')}<span>Stunde abschließen</span></button>
        </aside></div>
        <div class="ck-foot"><div class="ck-line"><span id="ck-count"></span><button id="ck-all" data-act="ck-all">${icon('check-check')}Alle da</button><button id="ck-undo" data-act="ck-undo" disabled>${icon('undo-2')}Zurück</button></div>
          <div class="ck-tools" role="radiogroup" aria-label="Werkzeug">${CK_TOOLS.map((t) => `<button role="radio" aria-checked="${t.v === Cockpit.tool}" class="${t.v === Cockpit.tool ? 'on' : ''}" style="--k:${t.c}" data-act="ck-tool" data-v="${t.v}">${icon(t.i)}<span>${t.l}</span></button>`).join('')}</div></div>`,
      mount: () => { MxFull.awake(true); Cockpit.counts(); Cockpit.tick(); if (Cockpit.pick) Cockpit.banner(stu(Cockpit.pick)); clearInterval(Cockpit.iv); Cockpit.iv = setInterval(Cockpit.tick, 250); const on = document.querySelector('.ck-tools .on'); if (on) on.scrollIntoView({ inline: 'center', block: 'nearest' }); },
      unmount: () => { clearInterval(Cockpit.iv); clearInterval(Cockpit.anim); if (!Timer.running) MxFull.awake(false); },
    };
  },
  // Abschluss: Thema, Hausaufgabe und Notiz in einem Schritt ins Klassenbuch
  finish() {
    const { c, d, l } = Cockpit, e = lessonEntry(c.id, d, l.period), nx = nextLessonDate(c.id, d, l.subjectId) || addDays(d, 7), hw = e && e.hwId ? byId('homework', e.hwId) : null;
    const r = Cockpit.rec(), ab = r ? Object.entries(r.e).filter(([, x]) => x.s !== 'v').map(([id]) => stu(id)).filter(Boolean) : [];
    UI.form({ title: 'Stunde abschließen', submit: 'Fertig', fields: [
      { type: 'html', html: `<div class="ck-res">${r ? `<span>${icon('user-check')}${ab.length ? `Es ${ab.length === 1 ? 'fehlt' : 'fehlen'}: ${esc(ab.map(sShort).join(', '))}` : 'Alle waren da'}</span>` : `<span class="hot">${icon('triangle-alert')}Die Anwesenheit ist noch offen</span>`}</div>` },
      ...(r ? [] : [{ k: 'all', label: 'Alle waren da', type: 'switch' }]),
      { k: 'topic', label: 'Thema der Stunde', ph: 'z. B. Brüche kürzen' },
      { k: 'content', label: 'Verlauf oder Notiz', type: 'textarea', rows: 2 },
      { k: 'hw', label: 'Hausaufgabe', ph: 'z. B. S. 45, Nr. 3 bis 5' }, { k: 'due', label: 'Fällig am', type: 'date', if: '' },
    ], values: { topic: e ? e.topic : '', content: e ? e.content : '', hw: hw ? hw.title : '', due: hw ? hw.due : nx, all: false }, onSave: (v) => {
      const x = ensureLessonEntry(c.id, l.subjectId, d, l.period); x.topic = (v.topic || '').trim(); x.content = v.content || ''; x.status = 'gehalten';
      const t = (v.hw || '').trim();
      if (t && hw) { hw.title = t; hw.due = v.due || nx; } else if (t) { const h = upsert('homework', { classId: c.id, subjectId: l.subjectId || '', title: t, desc: '', given: d, due: v.due || nx, done: false }); x.hwId = h.id; }
      x.homework = t; if (v.all && !Cockpit.rec()) Cockpit.start();
      save(); if (MxFull.is()) MxFull.off(); App.navigate('/today', { root: true }); UI.toast(`${c.name} ist eingetragen`);
    } });
  },
};

if (Max.on()) {
  App.def('/mx/cockpit/:date/:period', (p) => Cockpit.page(p));
  App.def('/mx/cockpit', (p) => Cockpit.page(p));
  A['ck-seat'] = (el) => { const s = stu(el.dataset.id); if (s) Cockpit.apply(s); };
  A['ck-tool'] = (el) => { Cockpit.tool = el.dataset.v; $$('.ck-tools button').forEach((b) => { const on = b === el; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); }); };
  A['ck-all'] = () => { const n = absentOn(Cockpit.c.id, Cockpit.d).size; Cockpit.start(); save(); Cockpit.counts(); Cockpit.tool = 'plus'; App.render(false); UI.toast(n ? `Gespeichert, ${plural(n, 'Kind fehlt', 'Kinder fehlen')}` : 'Alle sind da'); };
  A['ck-undo'] = () => { const u = Cockpit.undo.pop(); if (!u) return; u.back(); save(); Cockpit.redraw(u.sid); };
  A['ck-draw'] = () => Cockpit.draw();
  A['ck-pk'] = (el) => { const id = Cockpit.pick, s = stu(id); if (el.dataset.k && s) { const t = Cockpit.tool; Cockpit.tool = el.dataset.k; Cockpit.apply(s); Cockpit.tool = t; } Cockpit.pick = ''; Cockpit.banner(null); if (s) Cockpit.redraw(id); };
  A['ck-timer'] = () => { if (Timer.running) Timer.pause(); else Timer.start(); Cockpit.tick(); if (typeof MxBeamer !== 'undefined') MxBeamer.push(); };
  A['ck-reset'] = () => { Timer.reset(); MxFull.awake(true); Cockpit.tick(); if (typeof MxBeamer !== 'undefined') MxBeamer.push(); };
  A['ck-min'] = (el) => { Timer.set(+el.dataset.m * 60); Timer.start(); Cockpit.tick(); if (typeof MxBeamer !== 'undefined') MxBeamer.push(); };
  A['ck-end'] = () => Cockpit.finish();
  A['ck-exit'] = () => { if (MxFull.is()) MxFull.off(); if (App.stack.length > 1) App.back(); else App.navigate('/today', { root: true }); };
  A['mx-full'] = () => MxFull.toggle();
}
