/* Schulplan Max – Beamer (Nr. 5): eigene Ansicht für die Klasse. Zeigt nie Noten, Fehlzeiten oder Notizen. */
'use strict';

const BM_MODES = [
  { v: 'still', l: 'Stillarbeit', s: 'Allein und ganz leise', i: 'volume-2' },
  { v: 'partner', l: 'Partnerarbeit', s: 'Zu zweit, im Flüsterton', i: 'users' },
  { v: 'gruppe', l: 'Gruppenarbeit', s: 'Leise in der Gruppe', i: 'users-round' },
  { v: 'plenum', l: 'Alle zusammen', s: 'Melden und zuhören', i: 'messages-square' },
  { v: 'pause', l: 'Pause', s: 'Gleich geht es weiter', i: 'coffee' },
];
const BM_TEXTS = ['Lest den Text und unterstreicht das Wichtigste.', 'Löst die Aufgaben auf dem Arbeitsblatt.', 'Vergleicht eure Ergebnisse zu zweit.', 'Schreibt den Hefteintrag ab.', 'Räumt auf und stellt die Stühle hoch.'];

const MxBeamer = {
  ch: null, win: null, open: false, iv: null, board: '', tafel: null, quiz: null, _im: '',
  st() { return Max.part('beamer', { cid: '', text: '', mode: '', timer: true, hw: false, pick: '', groups: null, mine: [] }); },
  c() { const s = MxBeamer.st(); return cls(s.cid) || cls(MxCmd.ctx().cid) || activeClasses()[0] || null; },
  timer() { return { t: Timer.total, l: Timer.left, e: Timer.endAt, r: Timer.running, d: Timer.done }; },
  hw(c) { return c ? sortBy(S.homework.filter((h) => h.classId === c.id && !h.done && h.due > today()), 'due')[0] : null; },
  // Das Bild für die Klasse
  html() {
    const s = MxBeamer.st(), c = MxBeamer.c(), col = c ? classColor(c) : MX_INK, { cur } = nowNext(), L = cur && c && cur.l.classId === c.id ? cur.l : null, h = s.hw ? MxBeamer.hw(c) : null, m = BM_MODES.find((x) => x.v === s.mode);
    const lines = (s.text || '').split('\n').map((x) => x.trim()).filter(Boolean);
    if (MxBeamer.quiz) return MxBeamer.quiz; // Klassen-Quiz (js/max/cards.js)
    // Digitale Tafel: füllt das ganze Bild, nur ein laufender Timer bleibt in der Ecke
    if (MxBeamer.tafel) return `<div class="bm bm-wb" style="background:${(WB_LOOK[MxBeamer.tafel.look] || WB_LOOK.gruen).bg}"><canvas class="wb-a"></canvas><canvas class="wb-z"></canvas>${s.timer && Timer.running ? '<div class="bm-timer"><b>00:00</b><i></i></div>' : ''}</div>`;
    let main;
    if (MxBeamer.board) main = `<img class="bm-board" src="${MxBeamer.board}" alt="">`;
    else if (s.groups && s.groups.length) main = `<div class="bm-groups" data-cols="${[1, 2, 3, 4, 5].filter((n) => n <= s.groups.length).join(',')}"><div data-fit="5.2">${s.groups.map((g, i) => `<section><b>${i + 1}</b><p>${g.map((x) => `<span>${esc(x)}</span>`).join('')}</p></section>`).join('')}</div></div>`;
    else if (lines.length) main = `<div class="bm-text"><div data-fit="${lines.length > 1 ? 6 : 10}">${lines.length > 1 ? `<ol>${lines.map((x) => `<li><span>${esc(x)}</span></li>`).join('')}</ol>` : esc(lines[0])}</div></div>`;
    else if (s.pick) main = `<div class="bm-text mid"><div data-fit="15">${esc(s.pick)}</div></div>`;
    else main = '<div class="bm-text mid"><div class="bm-clock" data-fit="27">00:00</div></div>';
    const busy = lines.length || (s.groups && s.groups.length) || MxBeamer.board;
    const side = `${s.timer ? '<div class="bm-timer"><b>00:00</b><i></i></div>' : ''}${m ? `<div class="bm-mode">${icon(m.i)}<span><b>${m.l}</b>${m.s}</span></div>` : ''}${s.pick && busy ? `<div class="bm-pick"><b>${esc(s.pick)}</b>ist dran</div>` : ''}`;
    const per = L && periodTime(L.period);
    return `<div class="bm" style="${Max.floodCss(col)}"><div class="bm-h"><b>${esc(c ? c.name : 'Schulplan Max')}</b><span>${esc(L ? subName(L.subjectId) : c && subjectsOf(c.id)[0] ? subjectsOf(c.id)[0].name : '')}</span>${per ? `<em>bis ${esc(per.e)}</em>` : ''}${busy || s.pick ? '<time class="bm-clock">00:00</time>' : ''}</div>
      <div class="bm-b${side ? '' : ' solo'}">${main}${side ? `<div class="bm-side">${side}</div>` : ''}</div>
      ${h ? `<div class="bm-f"><b>Hausaufgabe</b><span>${esc(h.title)}</span><em>bis ${esc(dow(h.due) >= 0 ? WD[dow(h.due)] : '')}, ${fmtDS(h.due)}</em></div>` : ''}</div>`;
  },
  // Bilder der Tafel nur mitschicken, wenn neue dazugekommen sind
  msg(all) { const m = { t: 'bild', html: MxBeamer.html(), timer: MxBeamer.timer() }, T = MxBeamer.tafel; if (T) { const k = Object.keys(T.im || {}).join(); m.tafel = { ...T }; if (!all && k === MxBeamer._im) delete m.tafel.im; MxBeamer._im = k; } return m; },
  // Striche, die gerade entstehen
  strokes(l) { if (!MxBeamer.tafel) return; const m = { t: 'strich', l }; if (MxBeamer.open || (MxBeamer.win && !MxBeamer.win.closed)) { if (MxBeamer.ch) MxBeamer.ch.postMessage(m); else if (MxBeamer.win) MxBeamer.win.postMessage(m, location.origin); } const f = document.querySelector('#bm-full .bm-scr'); if (f) WB.screen(f, MxBeamer.tafel, l); },
  // Änderung zeigen: im zweiten Fenster, im Vollbild und in der Vorschau
  push(x) {
    const s = MxBeamer.st();
    if (x && (x.text || x.groups || x.pick)) MxBeamer.tafel = null;
    if (x) { if (x.pick !== undefined && !Object.keys(x).some((k) => k !== 'pick')) s.pick = x.pick; else Object.assign(s, x); save(); }
    MxBeamer.send(); MxBeamer.draw();
  },
  send(all) {
    if (!MxBeamer.open && !(MxBeamer.win && !MxBeamer.win.closed)) return;
    const m = MxBeamer.msg(all);
    if (MxBeamer.ch) MxBeamer.ch.postMessage(m); else if (MxBeamer.win && !MxBeamer.win.closed) MxBeamer.win.postMessage(m, location.origin);
  },
  boot() {
    if (MxBeamer.ch || !window.BroadcastChannel) return;
    MxBeamer.ch = new BroadcastChannel('schulplan-max-beamer' + location.pathname.replace(/[^/]*$/, ''));
    MxBeamer.ch.onmessage = (e) => { const t = e.data && e.data.t; if (t === 'da') { MxBeamer.open = true; MxBeamer.send(true); MxBeamer.state(); } else if (t === 'weg') { MxBeamer.open = false; MxBeamer.state(); } };
  },
  draw() {
    const h = MxBeamer.html();
    ['#bm-prev', '#bm-full .bm-scr'].forEach((q) => { const el = document.querySelector(q); if (el) { if (!MxBeamer.tafel || el._h !== h) el.innerHTML = h; el._h = h; if (MxBeamer.tafel) WB.screen(el, MxBeamer.tafel); BmScreen.fit(el); BmScreen.tick(el, MxBeamer.timer()); } });
  },
  tick() { const t = MxBeamer.timer(); ['#bm-prev', '#bm-full .bm-scr'].forEach((q) => BmScreen.tick(document.querySelector(q), t)); const g = $('#bm-go'); if (g && g.dataset.r !== String(Timer.running)) { g.dataset.r = Timer.running; g.innerHTML = icon(Timer.running ? 'pause' : 'play') + (Timer.running ? 'Pause' : 'Start'); } },
  loop(on) { clearInterval(MxBeamer.iv); if (on) MxBeamer.iv = setInterval(MxBeamer.tick, 250); },
  canWin() { return window.SCHULPLAN_DESKTOP || (!Native.has && !matchMedia('(pointer: coarse)').matches); },
  // Zweites Fenster, möglichst gleich auf dem Beamer
  async second() {
    MxBeamer.boot();
    if (MxBeamer.win && !MxBeamer.win.closed) { MxBeamer.win.focus(); return; }
    let pos = 'width=1100,height=620';
    try { if (window.screen.isExtended && window.getScreenDetails) { const d = await window.getScreenDetails(), x = d.screens.find((q) => !q.isPrimary) || d.screens.find((q) => q !== d.currentScreen); if (x) pos = `left=${x.availLeft},top=${x.availTop},width=${x.availWidth},height=${x.availHeight}`; } } catch (e) { /* nicht erlaubt: normales Fenster */ }
    MxBeamer.win = window.open('beamer.html', 'schulplan-beamer', 'popup,' + pos);
    if (!MxBeamer.win && !window.SCHULPLAN_DESKTOP) { MxBeamer.full(); return; }
    setTimeout(() => { MxBeamer.open = true; MxBeamer.send(true); MxBeamer.state(); }, 700);
  },
  // Auf diesem Gerät zeigen (gespiegeltes Tablet, Handy am Beamer)
  full() {
    let el = $('#bm-full'); if (el) el.remove();
    el = document.createElement('div'); el.id = 'bm-full'; el.innerHTML = `<div class="bm-scr"></div><div class="bm-ctl"><button data-act="bm-timer" aria-label="Timer">${icon('timer')}</button><button data-act="bm-draw" aria-label="Wer ist dran?">${icon('shuffle')}</button><button data-act="bm-close" aria-label="Schließen">${icon('x')}</button></div>`;
    document.body.appendChild(el); MxFull.on(); MxFull.awake(true); MxBeamer.draw(); MxBeamer.loop(true);
    let t = 0; const wake = () => { el.classList.add('ctl'); clearTimeout(t); t = setTimeout(() => el.classList.remove('ctl'), 3500); }; el.addEventListener('pointerdown', wake); el.addEventListener('pointermove', wake); wake();
    requestAnimationFrame(() => requestAnimationFrame(() => MxBeamer.draw())); setTimeout(() => MxBeamer.draw(), 500);
  },
  shut() { const el = $('#bm-full'); if (!el) return false; el.remove(); MxFull.off(); MxFull.awake(Timer.running); if (!$('#bm-prev')) MxBeamer.loop(false); else MxBeamer.draw(); return true; },
  state() { const el = $('#bm-show'); if (!el) return; const on = MxBeamer.open || (MxBeamer.win && !MxBeamer.win.closed); el.innerHTML = MxBeamer.canWin() ? `${icon(on ? 'monitor' : 'projector')}${on ? 'Fenster ist offen' : 'Auf dem Beamer zeigen'}` : `${icon('maximize')}Im Vollbild zeigen`; },
  groups(n) {
    const c = MxBeamer.c(); if (!c) return; const ab = absentOn(c.id, today());
    const list = typeof MxRules !== 'undefined' ? MxRules.groups(c.id, { size: n, without: ab }) : (() => { const all = shuffle(studentsOf(c.id).filter((s) => !ab.has(s.id))), k = Math.max(1, Math.round(all.length / n)), out = Array.from({ length: k }, () => []); all.forEach((s, i) => out[i % k].push(s.id)); return out; })();
    const names = studentsOf(c.id).map((s) => s.firstName), nm = (id) => { const s = stu(id); return names.filter((x) => x === s.firstName).length > 1 ? `${s.firstName} ${(s.lastName || '')[0] || ''}.` : s.firstName; };
    Grouper.cid = c.id; Grouper.groups = { cid: c.id, list }; MxBeamer.push({ groups: list.map((g) => g.map(nm)) });
  },
  page(p) {
    const s = MxBeamer.st(); if (p.cid && cls(p.cid)) s.cid = p.cid; MxBeamer.boot();
    const c = MxBeamer.c(), all = activeClasses();
    if (!c) return { title: 'Beamer', tab: 'more', html: UI.empty('presentation', 'Lege zuerst eine Klasse an.', '<button class="btn btn-primary" data-nav="/classes" data-root>Zu den Klassen</button>') };
    const chip = (act, v, l, on, i) => `<button class="chip${on ? ' on' : ''}" data-act="${act}" data-v="${esc(v)}">${i ? icon(i) : ''}${esc(l)}</button>`;
    const texts = [...(s.mine || []), ...BM_TEXTS];
    return {
      title: 'Beamer', sub: 'Das sieht die Klasse', tab: 'more', cls: 'bmp', actions: [{ icon: 'eraser', act: 'bm-clear', label: 'Leeren' }],
      html: `${all.length > 1 ? `<div class="chips bm-cl">${all.map((x) => chip('bm-class', x.id, x.name, x.id === c.id)).join('')}</div>` : ''}
        <div class="bmp-g"><div class="bmp-l"><div class="bm-prev" id="bm-prev" data-act="${MxBeamer.canWin() ? 'bm-show' : 'bm-full'}"></div>
          <div class="bmp-b"><button class="btn btn-primary" id="bm-show" data-act="${MxBeamer.canWin() ? 'bm-show' : 'bm-full'}"></button>${MxBeamer.canWin() ? `<button class="btn" data-act="bm-full">${icon('maximize')}Vollbild hier</button>` : ''}</div></div>
        <div class="bmp-r">
          <div class="card"><div class="card-h"><h3>Arbeitsauftrag</h3>${s.text ? `<button class="link" data-act="bm-keep">${(s.mine || []).includes(s.text) ? 'Vorlage löschen' : 'Als Vorlage merken'}</button>` : ''}</div>
            <textarea class="inline-input" id="bm-text" data-input="bm-text" rows="3" placeholder="Was soll die Klasse tun? Mehrere Zeilen werden nummeriert.">${esc(s.text)}</textarea>
            <div class="chips bm-tx">${texts.map((t) => chip('bm-tpl', t, t.split('\n')[0].length > 44 ? t.split('\n')[0].slice(0, 42) + ' …' : t.split('\n')[0], s.text === t)).join('')}</div></div>
          <div class="card"><div class="card-h"><h3>Timer</h3><button class="link" data-act="bm-tog" data-v="timer">${s.timer ? 'Ausblenden' : 'Einblenden'}</button></div><div class="row bm-tr"><button class="btn btn-sm btn-primary" id="bm-go" data-act="ck-timer">${icon('play')}Start</button>${[1, 3, 5, 10, 15, 20].map((m) => `<button class="chip" data-act="ck-min" data-m="${m}">${m}</button>`).join('')}</div></div>
          <div class="card"><div class="card-h"><h3>Arbeitsform</h3></div><div class="chips">${BM_MODES.map((m) => chip('bm-mode', m.v, m.l, s.mode === m.v, m.i)).join('')}</div></div>
          <div class="card"><div class="card-h"><h3>Einblenden</h3></div><div class="chips">${chip('bm-draw', '', s.pick ? `${s.pick} ist dran` : 'Wer ist dran?', !!s.pick, 'shuffle')}${[2, 3, 4, 5].map((n) => chip('bm-gr', n, `${n}er-Gruppen`, !!s.groups && s.gn === n, 'users')).join('')}${chip('bm-tog', 'hw', 'Hausaufgabe', s.hw, 'book-open')}${typeof MxBoard !== 'undefined' ? (MxBeamer.tafel ? chip('wb-off', '', 'Tafel wegnehmen', true, 'pen-tool') : chip('wb-go', '', 'Digitale Tafel', false, 'pen-tool')) : ''}</div></div>
        </div></div>`,
      mount: () => { MxBeamer.draw(); MxBeamer.state(); MxBeamer.tick(); MxBeamer.loop(true); if (document.fonts) document.fonts.ready.then(() => MxBeamer.draw()); if (!MxBeamer.ro && window.ResizeObserver) MxBeamer.ro = new ResizeObserver(() => { const e = $('#bm-prev'); if (e) BmScreen.fit(e); }); if (MxBeamer.ro) { MxBeamer.ro.disconnect(); MxBeamer.ro.observe($('#bm-prev')); } },
      unmount: () => { if (!$('#bm-full')) MxBeamer.loop(false); },
    };
  },
};

if (Max.on()) {
  BmScreen.now = () => now();
  App.def('/mx/beamer', (p) => MxBeamer.page(p));
  App.def('/mx/beamer/:cid', (p) => MxBeamer.page(p));
  A['mx-beamer'] = (el) => { const id = el && el.dataset && el.dataset.id; if (id) { const s = MxBeamer.st(); if (s.cid !== id) Object.assign(s, { cid: id, pick: '', groups: null }); } if (MxFull.is()) MxFull.off(); App.navigate('/mx/beamer'); };
  A['bm-show'] = () => MxBeamer.second(); A['bm-full'] = () => MxBeamer.full(); A['bm-close'] = () => MxBeamer.shut();
  A['bm-class'] = (el) => { MxBeamer.push({ cid: el.dataset.v, pick: '', groups: null }); App.render(false); };
  A['bm-text'] = (el) => MxBeamer.push({ text: el.value });
  A['bm-tpl'] = (el) => { const s = MxBeamer.st(); MxBeamer.push({ text: s.text === el.dataset.v ? '' : el.dataset.v, groups: null }); App.render(false); };
  A['bm-keep'] = () => { const s = MxBeamer.st(); s.mine = s.mine || []; const i = s.mine.indexOf(s.text); if (i >= 0) s.mine.splice(i, 1); else { s.mine.unshift(s.text); s.mine = s.mine.slice(0, 12); } save(); App.render(false); UI.toast(i >= 0 ? 'Vorlage gelöscht' : 'Als Vorlage gemerkt'); };
  A['bm-mode'] = (el) => { const s = MxBeamer.st(); MxBeamer.push({ mode: s.mode === el.dataset.v ? '' : el.dataset.v }); App.render(false); };
  A['bm-tog'] = (el) => { const s = MxBeamer.st(), k = el.dataset.v; if (k === 'hw' && !s.hw && !MxBeamer.hw(MxBeamer.c())) { UI.toast('Für diese Klasse ist gerade keine Hausaufgabe offen'); return; } MxBeamer.push({ [k]: !s[k] }); App.render(false); };
  A['bm-gr'] = (el) => { const s = MxBeamer.st(), n = +el.dataset.v; if (s.groups && s.gn === n) MxBeamer.push({ groups: null, gn: 0 }); else { s.gn = n; MxBeamer.groups(n); } App.render(false); };
  A['bm-draw'] = (el) => { const s = MxBeamer.st(); if (s.pick && el.classList.contains('on')) { MxBeamer.push({ pick: '' }); App.render(false); return; } const c = MxBeamer.c(), k = c && MxCmd.draw1(c.id); if (!k) { UI.toast('Heute ist niemand da'); return; } MxBeamer.push({ pick: k.firstName || sName(k) }); if ($('#bm-prev') && !$('#bm-full')) App.render(false); };
  A['bm-timer'] = () => { A['ck-timer'](); };
  A['bm-clear'] = () => { const s = MxBeamer.st(), old = deepCopy(s); MxBeamer.board = ''; MxBeamer.tafel = null; if (typeof MxBoard !== 'undefined') MxBoard.on = false; MxBeamer.push({ text: '', mode: '', pick: '', groups: null, gn: 0, hw: false }); App.render(false); UI.toast('Beamer geleert', { undo: () => { MxBeamer.push(old); App.render(false); } }); };
  const back = App.handleBack; App.handleBack = function () { if (MxBeamer.shut()) return true; return back.apply(this, arguments); };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('#bm-full')) { e.stopPropagation(); MxBeamer.shut(); } }, true);
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && $('#bm-full') && !Native.has) MxBeamer.shut(); });
  window.addEventListener('resize', () => { const e = document.querySelector('#bm-full .bm-scr'); if (e) BmScreen.fit(e); });
}
