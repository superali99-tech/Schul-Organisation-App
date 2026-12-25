/* Schulplan Max – Jahresplaner: verteilt den Stoff auf die echten Stunden, Ferien und Ausfälle sind schon abgezogen */
'use strict';

// Liste mit dem Finger oder der Maus umsortieren. done bekommt die neue Reihenfolge der data-id
function mxSort(box, item, handle, done) {
  if (!box) return;
  box.addEventListener('pointerdown', (e) => {
    const h = e.target.closest(handle), it = h && h.closest(item); if (!it || !box.contains(it) || e.button) return; e.preventDefault(); try { h.setPointerCapture(e.pointerId); } catch (x) { /* egal */ }
    let y0 = e.clientY, moved = false; it.classList.add('mxd');
    const near = (k) => { let n = it[k]; while (n && !n.matches(item)) n = n[k]; return n; };
    const move = (v) => {
      it.style.transform = `translateY(${v.clientY - y0}px)`; const y = v.clientY, a = near('previousElementSibling'), b = near('nextElementSibling');
      // Der Finger entscheidet, nicht die Höhe der Zeile: So landet auch eine hohe Zeile genau dort, wo man sie hinzieht
      const half = (n) => Math.min(it.offsetHeight, n.offsetHeight) / 2, mid = (n) => { const q = n.getBoundingClientRect(); return q.top + q.height / 2; };
      const swap = (put) => { const o = it.offsetTop; put(); y0 += it.offsetTop - o; it.style.transform = `translateY(${v.clientY - y0}px)`; moved = true; Native.call('vibrate', 8); };
      // Verschoben wird immer der Nachbar: Die gezogene Zeile bleibt im Baum, sonst verliert sie den Finger
      if (a && y - half(a) < mid(a) - 4) swap(() => box.insertBefore(a, it.nextSibling)); else if (b && y + half(b) > mid(b) + 4) swap(() => box.insertBefore(b, it));
    };
    const up = () => { h.removeEventListener('pointermove', move); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up); it.classList.remove('mxd'); it.style.transform = ''; if (moved) done([...box.querySelectorAll(item)].map((x) => x.dataset.id)); };
    h.addEventListener('pointermove', move); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
  });
}

const MxYear = {
  st: () => { const s = Max.part('year', { o: {} }); s.o = s.o || {}; return s; },
  k: (cid, sub) => `${cid}|${MxMark.q(cid, sub) || ''}`,
  // Einstellungen je Klasse und Fach: Beginn und Puffer in Prozent
  o(cid, sub, make) { const s = MxYear.st(), k = MxYear.k(cid, sub); if (!s.o[k] && make) s.o[k] = { from: MxYear.start(), buf: 5 }; return s.o[k] || { from: MxYear.start(), buf: 5 }; },
  start() { const y = S.settings, t = today(); return t > addDays(y.yearStart, 45) && t < y.yearEnd ? t : y.yearStart; },
  combos: () => activeClasses().flatMap((c) => MxMark.subs(c.id).map((b) => ({ c, b, k: `${c.id}|${b.id}`, l: subjectsOf(c.id).length > 1 ? `${c.name} ${b.short || b.name}` : c.name }))),
  cur() { const l = MxYear.combos(), k = MxYear.st().cur, cx = MxCmd.ctx().cid; return l.find((x) => x.k === k) || l.find((x) => x.c.id === cx) || l[0] || null; },
  list(cid, sub) { const many = subjectsOf(cid).length > 1; return sortBy(S.units.filter((u) => u.classId === cid && (!many || !u.subjectId || u.subjectId === sub)), (u) => (u.o == null ? 1e6 : u.o), (u) => u.start || '9999'); },
  // Alle Stunden des Schuljahres, die nach Stundenplan wirklich stattfinden
  _m: null,
  slots(cid, sub) {
    const M = (MxYear._m = MxYear._m || Max.memo(() => ({})))(), q = MxMark.q(cid, sub), k = `${cid}|${q || ''}`; if (M[k]) return M[k];
    const { yearStart: a, yearEnd: z } = S.settings, out = [], trips = ((S.max.trips || {}).list || []).filter((t) => t.date && (t.cids || []).includes(cid));
    for (let d = a; d <= z; d = addDays(d, 1)) { if (dow(d) >= S.settings.days || holidayOn(d) || trips.some((t) => d >= t.date && d <= (t.end || t.date))) continue; lessonsOn(d).forEach((l) => { if (l.classId === cid && !l.cancelled && !l.holiday && (!q || !l.subjectId || l.subjectId === q)) out.push({ d, p: l.period }); }); }
    return (M[k] = out);
  },
  ix(sl, d) { let a = 0, b = sl.length; while (a < b) { const m = (a + b) >> 1; if (sl[m].d < d) a = m + 1; else b = m; } return a; },
  need: (u) => Math.max(1, Math.round(Number(u.lessons) || 1)) + (u.exam ? 1 : 0),
  // Der Plan: Themen der Reihe nach auf die Stunden legen
  plan(cid, sub) {
    const o = MxYear.o(cid, sub), sl = MxYear.slots(cid, sub), now = MxYear.ix(sl, today()), l = []; let p = MxYear.ix(sl, o.from), cur = false; const first = p;
    MxYear.list(cid, sub).forEach((u) => {
      const a = p, need = MxYear.need(u); let b = a + need - 1, late = 0;
      if (u.done) b = Math.max(a - 1, MxYear.ix(sl, addDays(u.done, 1)) - 1);
      else if (!cur) { cur = true; if (b < now && now < sl.length && a <= now) { late = now - b; b = now; } }
      const st = u.done ? 'done' : a <= now && !l.some((x) => x.st === 'cur') && !l.some((x) => x.st === 'next') ? 'cur' : 'next';
      l.push({ u, a, b, need, late, st, s: (sl[Math.max(0, Math.min(a, sl.length - 1))] || {}).d, e: (sl[clamp(b, 0, sl.length - 1)] || {}).d, over: b >= sl.length, used: clamp(now - a, 0, need) }); p = b + 1;
    });
    return { sl, now, l, first, rest: sl.length - p, left: sl.length - Math.max(now, first), buf: Math.round((sl.length - Math.max(now, first)) * o.buf / 100), o };
  },
  // Anfang und Ende auch in den Unterrichtsreihen von Schulplan festhalten
  sync(cid, sub) { MxYear.plan(cid, sub).l.forEach((x) => { if (x.s) { x.u.start = x.s; x.u.end = x.e || x.s; } }); },
  // Themen so strecken oder kürzen, dass sie genau bis zum Schuljahresende reichen
  fit(cid, sub) {
    const P = MxYear.plan(cid, sub), l = P.l.filter((x) => x.st !== 'done'); if (!l.length) return false; const a = l[0].a, ex = l.filter((x) => x.u.exam).length, min = l.map((x) => (x.st === 'cur' ? Math.max(1, P.now - x.a - (x.u.exam ? 1 : 0)) : 1)), av = P.sl.length - a - P.buf - ex; if (av < sum(min)) return false;
    const w = l.map((x) => Math.max(1, Number(x.u.lessons) || 1)); let n = w.map((v) => v * av / sum(w)); for (let r = 0; r < 6; r++) { const lo = n.map((v, i) => v < min[i]), fix = sum(min.filter((m, i) => lo[i])), free = sum(w.filter((v, i) => !lo[i])); if (!lo.some(Boolean) || !free) break; n = w.map((v, i) => (lo[i] ? min[i] : v * (av - fix) / free)); }
    const f = n.map((v, i) => Math.max(min[i], Math.floor(v))); let left = av - sum(f); n.map((v, i) => ({ i, r: v - Math.floor(v) })).sort((x, y) => y.r - x.r).forEach((x) => { if (left > 0) { f[x.i]++; left--; } });
    l.forEach((x, i) => { x.u.lessons = f[i]; }); return true;
  },
  // Eine Zeile je Thema, Stunden dahinter oder davor: „Bruchrechnung 12“, „12 Std. Bruchrechnung“, „3. Geometrie (8 Stunden)“
  parse(text) {
    return String(text || '').split('\n').map((x) => x.replace(/^\s*(?:[-–•*·]|\d{1,2}[.)])\s+/, '').trim()).filter(Boolean).map((x) => {
      let m = x.match(/^(.*?)[\s,;:|(\t-]*\b(\d{1,3})\s*(?:std\.?|h|stunden?|ustd\.?|x)?\s*\)?\s*$/i), n = 0; if (m && m[1].trim() && !/(?:klasse|unit|kapitel|teil|band|lektion|seite|s\.)$/i.test(m[1].trim())) { n = Number(m[2]); x = m[1]; } else if ((m = x.match(/^(\d{1,3})\s*(?:std\.?|h|stunden?|ustd\.?)\s+(.+)$/i))) { n = Number(m[1]); x = m[2]; }
      return { title: x.replace(/[\s,;:|(\t-]+$/, '').trim(), n: n > 0 && n < 200 ? n : 0 };
    }).filter((x) => x.title);
  },
  lines: (u) => String(u.plan || '').split('\n').map((x) => x.replace(/^\s*(?:[-–•*·]|\d{1,2}[.)])\s*/, '').trim()).filter(Boolean),
  // Was ist in dieser Stunde dran?
  at(cid, sub, d, p) {
    if (!MxYear.list(cid, sub).length) return null; const P = MxYear.plan(cid, sub), i = P.sl.findIndex((s) => s.d === d && s.p === p); if (i < 0) return null; const x = P.l.find((q) => i >= q.a && i <= q.b); if (!x) return null;
    const n = i - x.a + 1, exam = x.u.exam && i === x.b; return { u: x.u, n, of: x.b - x.a + 1, exam, line: exam ? 'Klassenarbeit' : MxYear.lines(x.u)[n - 1] || '' };
  },
  hols: (a, b) => S.events.filter((e) => e.type === 'ferien' && e.date <= b && (e.end || e.date) >= a),

  // ------------------------------------------------ Seite
  band(P, col) {
    const { yearStart: a, yearEnd: z } = S.settings, L = daysBetween(a, z) || 1, X = (d) => clamp(100 * daysBetween(a, d) / L, 0, 100), W = (s, e) => Math.max(0.6, X(addDays(e, 1)) - X(s)), M = []; for (let d = a.slice(0, 7) + '-01'; d <= z; d = addMonths(d, 1)) M.push(d);
    return `<div class="yb" style="${Max.floodCss(col)}"><div class="yb-b">${S.events.filter((e) => e.type === 'ferien' && e.date <= z && (e.end || e.date) >= a).map((e) => `<i class="f" style="left:${X(e.date)}%;width:${W(e.date, e.end || e.date)}%" title="${esc(e.title || 'Ferien')}"></i>`).join('')}${P.l.filter((x) => x.b >= x.a && x.s && x.a < P.sl.length).map((x) => `<button class="${x.st} ${P.l.indexOf(x) % 2 ? 'alt' : ''}" style="left:${X(x.s)}%;width:${W(x.s, x.e)}%" data-act="jp-show" data-id="${x.u.id}" title="${esc(x.u.title)}"><b>${P.l.indexOf(x) + 1}</b></button>`).join('')}${today() >= a && today() <= z ? `<em style="left:${X(today())}%"></em>` : ''}</div><div class="yb-m">${M.map((d) => `<span style="left:${X(d < a ? a : d)}%">${MONTHS[pd(d).getMonth()].slice(0, 3)}</span>`).join('')}</div></div>`;
  },
  row(x, i, P) {
    const u = x.u, h = x.s && x.e ? MxYear.hols(x.s, x.e).map((e) => e.title || 'Ferien') : [], ex = u.exam && !x.over && P.sl[x.b] ? P.sl[x.b].d : '';
    const sub = x.st === 'done' ? `fertig seit ${fmtDS(u.done)}` : x.a >= P.sl.length ? 'passt nicht mehr ins Schuljahr' : `${fmtDS(x.s)} bis ${x.over ? 'nach Schuljahresende' : fmtDS(x.e)}${h.length ? `, mit ${mxList(h)}` : ''}`;
    return `<div class="yr-i ${x.st} ${x.over ? 'over' : ''}" data-id="${u.id}"><button class="yr-c" data-act="jp-done" data-id="${u.id}" aria-label="${x.st === 'done' ? 'Wieder öffnen' : 'Als fertig abhaken'}">${x.st === 'done' ? icon('check') : i + 1}</button>
      <div class="yr-t" data-act="jp-edit" data-id="${u.id}"><b>${esc(u.title)}</b><small>${esc(sub)}</small>${x.st === 'cur' ? `<span class="yr-p"><u style="width:${Math.round(100 * Math.min(1, x.used / x.need))}%"></u></span><small>${x.late ? `läuft ${plural(x.late, 'Stunde', 'Stunden')} länger als geplant` : `${x.used} von ${plural(x.need, 'Stunde', 'Stunden')} gehalten`}</small>` : ''}${ex && x.st !== 'done' ? `<small class="yr-e">${icon('file-pen')}Arbeit am ${fmtDW(ex)}</small>` : ''}</div>
      ${x.st === 'done' ? `<span class="yr-d">${plural(Math.max(0, x.b - x.a + 1), 'Std.', 'Std.')}</span>` : `<div class="yr-s"><button data-act="jp-n" data-id="${u.id}" data-d="-1" aria-label="Eine Stunde weniger">${icon('minus')}</button><b>${x.need}</b><button data-act="jp-n" data-id="${u.id}" data-d="1" aria-label="Eine Stunde mehr">${icon('plus')}</button></div>`}<button class="yr-h" aria-label="Verschieben">${icon('grip-vertical')}</button></div>`;
  },
  rows(P) {
    const out = []; let last = '';
    P.l.forEach((x, i) => { if (last && x.s && x.st !== 'done') MxYear.hols(addDays(last, 1), addDays(x.s, -1)).forEach((e) => out.push(`<div class="yr-f">${icon('umbrella')}${esc(e.title || 'Ferien')}, ${fmtDS(e.date)} bis ${fmtDS(e.end || e.date)}</div>`)); out.push(MxYear.row(x, i, P)); if (x.b >= x.a && x.b < P.sl.length) last = x.e; });
    return out.join('');
  },
  head(P, c) {
    const need = sum(P.l.filter((x) => x.st !== 'done').map((x) => x.b - x.a + 1)), t = P.rest - P.buf, msg = !P.l.length ? 'noch nichts verplant' : P.rest < 0 ? `es fehlen ${plural(-P.rest, 'Stunde', 'Stunden')}` : t < 0 ? `nur ${P.rest} als Puffer` : P.rest === 0 ? 'genau verplant' : `${P.rest} noch frei`;
    return `<div class="rp-top yr-top" style="${Max.floodCss(classColor(c))}"><div><b>${P.left}</b><span>Stunden bis zum Schuljahresende, ${msg}</span></div>${P.l.some((x) => x.st !== 'done') && P.rest !== P.buf ? `<button data-act="jp-fit">${icon('wand-sparkles')}Passend machen</button>` : ''}</div>`;
  },
  page() {
    const x = MxYear.cur(); if (!x) return { title: 'Jahresplaner', back: true, tab: 'more', html: UI.empty('calendar-range', 'Leg zuerst eine Klasse an.') };
    const { c, b } = x, P = MxYear.plan(c.id, b.id), all = MxYear.combos();
    return { title: 'Jahresplaner', sub: 'Ferien sind schon abgezogen', back: true, tab: 'more', hue: c.color, cls: 'yrp', actions: P.l.length ? [{ icon: 'printer', act: 'jp-print', label: 'Drucken' }, { icon: 'ellipsis', act: 'jp-more', label: 'Mehr' }] : [],
      html: `${all.length > 1 ? `<div class="chips mx-kc">${all.map((q) => `<button class="chip ${q === x || q.k === x.k ? 'on' : ''}" data-act="jp-class" data-v="${q.k}">${esc(q.l)}</button>`).join('')}</div>` : ''}
        ${!P.sl.length ? UI.empty('calendar-range', `Für ${esc(x.l)} steht noch keine Stunde im Stundenplan.`, `<button class="btn btn-primary" data-nav="/timetable">Zum Stundenplan</button>`) : `<div id="yr-x">${MxYear.body(P, c)}</div><div class="rp-b"><button class="btn btn-primary" data-act="jp-add">${icon('plus')}Thema</button><button class="btn" data-act="jp-paste">${icon('clipboard-paste')}Themenliste einfügen</button>${!P.l.length && MxYear.donors(x).length ? `<button class="btn" data-act="jp-from">${icon('copy')}Von anderer Klasse</button>` : ''}</div>`}`,
      mount: (el) => MxYear.wire(el) };
  },
  body: (P, c) => `${MxYear.head(P, c)}${P.l.length ? MxYear.band(P, classColor(c)) : ''}${P.l.length ? `<div class="card yr-l">${MxYear.rows(P)}</div>` : `<div class="card yr-0"><p>Schreib deine Themen untereinander, gern mit Stunden dahinter. Die App legt sie auf die echten Stunden aus deinem Stundenplan.</p></div>`}`,
  wire(el) { mxSort($('.yr-l', el), '.yr-i', '.yr-h', (ids) => { const x = MxYear.cur(); ids.forEach((id, i) => { const u = byId('units', id); if (u) u.o = i; }); MxYear.commit(x); }); },
  // Nur den Plan neu zeichnen, damit die Seite beim Antippen von Plus und Minus ruhig bleibt
  commit(x) { MxYear.sync(x.c.id, x.b.id); save(); const el = [...$$('#yr-x')].pop(); if (!el) { App.render(false); return; } el.innerHTML = MxYear.body(MxYear.plan(x.c.id, x.b.id), x.c); MxYear.wire(el); },
  donors: (x) => MxYear.combos().filter((q) => q.k !== x.k && MxYear.list(q.c.id, q.b.id).length),
  add(x, l) { const { c, b } = x, P = MxYear.plan(c.id, b.id), n0 = MxYear.list(c.id, b.id).length; MxYear.o(c.id, b.id, true); const free = Math.max(l.length, P.rest - P.buf), kn = sum(l.map((q) => q.n)), un = l.filter((q) => !q.n).length, each = un ? Math.max(1, Math.floor((free - kn) / un)) : 0; const ids = l.map((q, i) => upsert('units', { title: q.title, classId: c.id, subjectId: b.id || '', lessons: q.n || each, exam: !!q.exam, plan: q.plan || '', goals: q.goals || '', notes: '', color: '', o: n0 + i }).id); return ids; },
  print(x) {
    const P = MxYear.plan(x.c.id, x.b.id), wk = (d) => `KW ${isoWeek(d)}`;
    Print.show(`Jahresplan ${x.c.name}${x.b.name && x.b.id ? ', ' + x.b.name : ''} ${S.settings.year || ''}`, `<div class="mr"><table><tr><th style="width:27mm">Zeitraum</th><th>Thema und Inhalte</th><th style="width:15mm">Stunden</th><th style="width:27mm">Arbeit</th></tr>${P.l.filter((q) => q.a < P.sl.length || q.st === 'done').map((q) => `<tr><td>${wk(q.s)}${wk(q.s) === wk(q.e) ? '' : ` bis ${isoWeek(q.e)}`}<br>${fmtDS(q.s)} bis ${fmtDS(q.e)}</td><td><b>${esc(q.u.title)}</b>${q.u.goals ? `<br>${nl2br(q.u.goals)}` : ''}${MxYear.lines(q.u).length ? `<br>${MxYear.lines(q.u).map(esc).join(' · ')}` : ''}${MxYear.hols(q.s, q.e).length ? `<br><i>mit ${esc(mxList(MxYear.hols(q.s, q.e).map((e) => e.title || 'Ferien')))}</i>` : ''}</td><td>${Math.max(0, q.b - q.a + 1)}</td><td>${q.u.exam && !q.over && P.sl[q.b] ? fmtDS(P.sl[q.b].d) : ''}</td></tr>`).join('')}</table></div>`);
  },
  form(u) {
    const x = MxYear.cur(), is = !!u, P = is ? MxYear.plan(x.c.id, x.b.id) : null, me = is && P.l.find((q) => q.u.id === u.id);
    UI.form({ title: is ? 'Thema' : 'Neues Thema', submit: 'Speichern',
      fields: [{ k: 'title', label: 'Thema', req: true, ph: 'zum Beispiel Bruchrechnung' }, { k: 'lessons', label: 'Stunden', type: 'number', min: 1, max: 200, half: true }, { k: 'exam', label: 'Am Ende eine Klassenarbeit', type: 'switch', hint: 'Dafür kommt eine Stunde dazu' }, { k: 'plan', label: 'Was in welcher Stunde drankommt', type: 'textarea', rows: 5, ph: 'Eine Zeile je Stunde, freiwillig' }, { k: 'goals', label: 'Ziele', type: 'textarea', rows: 2 }],
      values: is ? { title: u.title, lessons: u.lessons || 1, exam: !!u.exam, plan: u.plan || '', goals: u.goals || '' } : { lessons: 10 },
      extraFoot: is && u.exam && me && !me.over && P.sl[me.b] ? `<button type="button" class="btn" data-act="jp-cal" data-id="${u.id}">${icon('calendar-plus')}Arbeit in den Kalender</button>` : '',
      onSave: (v) => { const d = { title: v.title.trim(), lessons: Math.max(1, Math.round(Number(v.lessons) || 1)), exam: !!v.exam, plan: v.plan || '', goals: v.goals || '' }; if (is) Object.assign(u, d); else { const [id] = MxYear.add(x, [{ title: d.title, n: d.lessons, exam: d.exam, plan: d.plan, goals: d.goals }]); if (!id) return false; } MxYear.sync(x.c.id, x.b.id); save(); App.render(false); return true; },
      onDelete: is ? () => { const i = S.units.indexOf(u); S.units.splice(i, 1); MxYear.sync(x.c.id, x.b.id); save(); App.render(false); UI.toast('Thema gelöscht', { undo: () => { S.units.splice(i, 0, u); MxYear.sync(x.c.id, x.b.id); save(); App.render(false); } }); } : null });
  },
  // Kurzer Hinweis auf der Stunde
  hint(l, d) {
    const p = Number(l.period), y = cls(l.classId) && !l.cancelled ? MxYear.at(l.classId, l.subjectId, d, p) : null; if (!y) return ''; const e = lessonEntry(l.classId, d, p); if (e && e.topic) return '';
    return `<div class="card yr-w"><div><b>${esc(y.u.title)}</b><small>Laut Jahresplan Stunde ${y.n} von ${y.of}${y.line ? `: ${esc(y.line)}` : ''}</small></div><button class="btn btn-primary sm" data-act="jp-take" data-d="${d}" data-p="${p}">Eintragen</button></div>`;
  },
};

if (Max.on()) {
  const X_ = () => MxYear.cur(), U_ = (el) => byId('units', el.dataset.id);
  App.def('/mx/jahr', () => MxYear.page());
  A['jp-class'] = (el) => { MxYear.st().cur = el.dataset.v; MxMark.cid(el.dataset.v.split('|')[0]); save(); App.render(); };
  A['jp-n'] = (el) => { const u = U_(el), x = X_(); u.lessons = clamp((Math.round(Number(u.lessons)) || 1) + Number(el.dataset.d), 1, 200); MxYear.commit(x); };
  A['jp-done'] = (el) => { const u = U_(el), x = X_(), P = MxYear.plan(x.c.id, x.b.id), q = P.l.find((r) => r.u === u); if (u.done) delete u.done; else { const i = P.now - 1, d = i >= q.a ? P.sl[Math.min(i, P.sl.length - 1)].d : q.a > 0 && P.sl[q.a - 1] ? P.sl[q.a - 1].d : today(); u.done = d; const ls = P.l.filter((r) => r.a < q.a && !r.u.done); ls.forEach((r) => { r.u.done = r.e && r.e < d ? r.e : d; }); } MxYear.commit(x); if (u.done) UI.toast(`„${u.title}“ ist fertig`, { undo: () => { delete u.done; MxYear.commit(x); } }); };
  A['jp-edit'] = (el) => MxYear.form(U_(el)); A['jp-add'] = () => MxYear.form(null);
  A['jp-show'] = (el) => { const r = [...$$(`.yr-i[data-id="${el.dataset.id}"]`)].pop(); if (r) { r.scrollIntoView({ block: 'center', behavior: 'smooth' }); r.classList.remove('hit'); void r.offsetWidth; r.classList.add('hit'); } };
  A['jp-fit'] = () => { const x = X_(), l = MxYear.list(x.c.id, x.b.id), old = l.map((u) => u.lessons); if (!MxYear.fit(x.c.id, x.b.id)) { UI.toast('Es sind mehr Themen als Stunden. Nimm ein Thema heraus.', { type: 'err' }); return; } MxYear.commit(x); UI.toast('Reicht jetzt genau bis zum Schuljahresende', { undo: () => { l.forEach((u, i) => { u.lessons = old[i]; }); MxYear.commit(x); } }); };
  A['jp-paste'] = async () => { const v = await UI.prompt('Themen, eines je Zeile', { multiline: true, ph: 'Bruchrechnung 12\nGeometrie 8\nProzentrechnung', ok: 'Verteilen' }); if (!v) return; const l = MxYear.parse(v), x = X_(); if (!l.length) return; MxYear.add(x, l); MxYear.sync(x.c.id, x.b.id); save(); App.render(false); const P = MxYear.plan(x.c.id, x.b.id); UI.toast(`${plural(l.length, 'Thema', 'Themen')} verteilt${P.rest < 0 ? `, es fehlen ${-P.rest} Stunden` : ''}`); };
  A['jp-from'] = async () => { const x = X_(), d = MxYear.donors(x), v = await UI.menu('Von welcher Klasse?', d.map((q) => ({ v: q.k, l: q.l, s: plural(MxYear.list(q.c.id, q.b.id).length, 'Thema', 'Themen'), i: 'copy' }))); if (!v) return; const q = d.find((z) => z.k === v); MxYear.add(x, MxYear.list(q.c.id, q.b.id).map((u) => ({ title: u.title, n: Number(u.lessons) || 0, exam: u.exam, plan: u.plan, goals: u.goals }))); MxYear.sync(x.c.id, x.b.id); save(); App.render(false); };
  A['jp-print'] = () => MxYear.print(X_());
  A['jp-more'] = () => { const x = X_(), o = MxYear.o(x.c.id, x.b.id, true); UI.menu(x.l, [{ l: 'Puffer am Ende', s: o.buf ? `${o.buf} % der Stunden bleiben frei` : 'kein Puffer', i: 'shield', fn: async () => { const v = await UI.menu('Wie viele Stunden sollen frei bleiben?', [0, 5, 10, 15].map((n) => ({ v: String(n), l: n ? `${n} %` : 'Keine', on: o.buf === n }))); if (v != null) { o.buf = Number(v); MxYear.commit(x); } } }, { l: 'Der Plan beginnt am …', s: fmtD(o.from), i: 'calendar', fn: async () => { const v = await UI.prompt('Beginn des Plans', { value: o.from, type: 'date' }); if (v) { o.from = v; MxYear.commit(x); } } }, MxYear.donors(x).length ? { l: 'Themen von anderer Klasse holen', i: 'copy', fn: () => A['jp-from']() } : null, { l: 'Als Tabelle speichern', i: 'file-spreadsheet', fn: () => { const P = MxYear.plan(x.c.id, x.b.id); Files.csv(`Jahresplan_${x.c.name.replace(/\W+/g, '_')}.csv`, [['Von', 'Bis', 'Thema', 'Stunden', 'Ziele'], ...P.l.map((q) => [fmtD(q.s), fmtD(q.e), q.u.title, Math.max(0, q.b - q.a + 1), q.u.goals || ''])]); } }, { l: 'Alle Themen löschen', i: 'trash-2', danger: true, sep: true, fn: async () => { const l = MxYear.list(x.c.id, x.b.id); if (!(await UI.confirm(`${plural(l.length, 'Thema', 'Themen')} aus dem Plan löschen?`, { ok: 'Löschen', danger: true }))) return; S.units = S.units.filter((u) => !l.includes(u)); save(); App.render(false); UI.toast('Plan geleert', { undo: () => { S.units.push(...l); save(); App.render(false); } }); } }]); };
  A['jp-cal'] = (el) => { const u = U_(el), x = X_(), P = MxYear.plan(x.c.id, x.b.id), q = P.l.find((r) => r.u === u), s = P.sl[q.b], t = periodTime(s.p) || {}; if (!S.events.some((e) => e.unitId === u.id && e.date === s.d)) { S.events = S.events.filter((e) => e.unitId !== u.id); upsert('events', { title: `Klassenarbeit ${x.c.name}: ${u.title}`, type: 'frist', date: s.d, end: '', time: t.s || '', endTime: t.e || '', classId: x.c.id, notes: '', unitId: u.id }); save(); } const n = S.events.filter((e) => e.unitId !== u.id && e.classId === x.c.id && /arbeit|klausur|test/i.test(e.title) && weekStart(e.date) === weekStart(s.d)).length; UI.toast(`Steht am ${fmtDW(s.d)} im Kalender${n ? `. Achtung: In dieser Woche steht schon ${n === 1 ? 'eine Arbeit' : n + ' Arbeiten'}` : ''}`, { ms: 5000 }); };
  A['jp-take'] = (el) => { const l = lessonAt(el.dataset.d, Number(el.dataset.p)), y = l && MxYear.at(l.classId, l.subjectId, el.dataset.d, l.period); if (!y) return; const e = ensureLessonEntry(l.classId, l.subjectId, el.dataset.d, l.period); e.topic = y.line && !y.exam ? `${y.u.title}: ${y.line}` : y.exam ? `Klassenarbeit: ${y.u.title}` : y.u.title; e.unitId = y.u.id; save(); App.render(false); UI.toast('Thema eingetragen'); };
  Max.page('/lesson/:date/:period', (p, old) => { const v = old(p), l = v && lessonAt(p.date, Number(p.period)); if (l) { const h = MxYear.hint(l, p.date); if (h) v.html = h + v.html; } return v; });
  MX_TILES.jahr = { l: 'Jahresplan', i: 'calendar-range', g: 'Unterricht', sz: ['m', 'l', 's'], nav: '/mx/jahr', draw: () => { const l = MxYear.combos().map((x) => ({ x, P: MxYear.list(x.c.id, x.b.id).length ? MxYear.plan(x.c.id, x.b.id) : null })).filter((q) => q.P).map((q) => ({ ...q, cur: q.P.l.find((r) => r.st === 'cur') || q.P.l.find((r) => r.st === 'next') })).filter((q) => q.cur), bad = l.filter((q) => q.P.rest < 0).length; return { n: l.length || '', warn: bad > 0, sub: !l.length ? 'Stoff auf das Jahr verteilen' : bad ? `${bad === 1 ? 'ein Plan ist' : bad + ' Pläne sind'} zu voll` : 'alles im Plan', rows: l.map((q) => mxRow(mxMark(q.x.c), esc(q.cur.u.title), esc(q.cur.st === 'cur' ? `Stunde ${Math.min(q.cur.need, q.cur.used + 1)} von ${q.cur.need}` : `ab ${fmtDS(q.cur.s)}`), `data-act="jp-go" data-v="${q.x.k}"`)), empty: 'Noch kein Plan' }; } };
  A['jp-go'] = (el) => { MxYear.st().cur = el.dataset.v; save(); App.navigate('/mx/jahr'); };
}
