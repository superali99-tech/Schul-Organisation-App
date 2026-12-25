/* Schulplan Kids – Lernkarten (ab 5.0): Karten umdrehen, Quiz, Schreiben, Paare finden und Abzeichen sammeln.
   Die Stapel legt die Lehrkraft in Schulplan Max an; sie kommen verschlüsselt mit einer Nachricht oder dem Klassen-Update (dk).
   Was ein Kind schon kann, steht nur auf seinem eigenen Gerät (S.kids.learn) und wird nirgends hingeschickt. */
'use strict';

const KC_DAYS = [0, 1, 2, 4, 8, 16]; // So viele Tage ruht eine Karte. Je sicherer sie sitzt, desto länger
const KC_COL = ['#2563eb', '#7c3aed', '#be185d', '#c2410c', '#0f766e', '#15803d'];
// Kürzel, Name, so geht es, Symbol, Farbe, Ziel, Stand
const KC_BADGES = [
  ['start', 'Losgelegt', 'Übe zum ersten Mal.', 'rocket', '#2563eb', 1, (x) => x.runs],
  ['t3', '3 Tage am Stück', 'Übe an 3 Tagen hintereinander.', 'flame', '#c2410c', 3, (x) => x.top],
  ['t7', '7 Tage am Stück', 'Übe an 7 Tagen hintereinander.', 'flame', '#be185d', 7, (x) => x.top],
  ['t30', '30 Tage am Stück', 'Übe an 30 Tagen hintereinander.', 'flame', '#7c3aed', 30, (x) => x.top],
  ['k50', '50 gewusst', 'Beantworte 50 Karten richtig.', 'lightbulb', '#0f766e', 50, (x) => x.ok],
  ['k250', '250 gewusst', 'Beantworte 250 Karten richtig.', 'brain', '#7c3aed', 250, (x) => x.ok],
  ['k1000', '1000 gewusst', 'Beantworte 1000 Karten richtig.', 'crown', '#a16207', 1000, (x) => x.ok],
  ['alle', 'Einmal durch', 'Wisse jede Karte aus einem Stapel.', 'layers', '#15803d', 1, () => KCards.full(1)],
  ['profi', 'Sitzt für immer', 'Wisse einen ganzen Stapel auch nach Wochen noch.', 'trophy', '#a16207', 1, () => KCards.full(5)],
  ['null', 'Ohne Fehler', 'Schaffe ein Quiz mit 10 Fragen ohne Fehler.', 'star', '#be185d', 1, (x) => x.zero],
  ['schreib', 'Richtig geschrieben', 'Schreibe 10 Antworten hintereinander richtig.', 'pencil', '#2563eb', 1, (x) => x.typed],
  ['blitz', 'Blitzschnell', 'Finde alle Paare in 30 Sekunden.', 'zap', '#c2410c', 1, (x) => x.fast],
];

const KCards = {
  st() {
    const k = Kids.st(), x = (k.learn = k.learn || {});
    ['d', 'days', 'b', 'best', 'rev'].forEach((n) => { x[n] = x[n] || {}; }); ['ok', 'runs', 'top', 'zero', 'typed', 'fast'].forEach((n) => { x[n] = x[n] || 0; });
    return x;
  },
  // Stapel prüfen und in eine feste Form bringen – der Inhalt kommt von außen
  norm(d) {
    if (!d || typeof d !== 'object' || !d.i || !Array.isArray(d.c)) return null;
    const t = (x) => String(x == null ? '' : x).trim().slice(0, 240), c = d.c.filter((x) => Array.isArray(x) && t(x[0]) && t(x[1])).slice(0, 200).map((x) => [t(x[0]), t(x[1])]);
    return c.length ? { i: String(d.i).replace(/[^\w-]/g, '').slice(0, 40), n: String(d.n || 'Lernkarten').slice(0, 80), s: String(d.s || '').slice(0, 60), d: /^\d{4}-\d\d-\d\d$/.test(d.d) ? d.d : '', c } : null;
  },
  decks() {
    return Kids.links().flatMap((l) => {
      const m = new Map(); [...((l.data || {}).dk || []), ...(l.xd || [])].forEach((d) => { const x = KCards.norm(d); if (x) m.set(x.i, x); });
      return [...m.values()].map((d) => ({ ...d, _l: l, _k: `${l.id}:${d.i}`, col: KC_COL[Math.abs(hashInt(d.i)) % KC_COL.length] }));
    }).sort((a, b) => (KCards.soon(b) ? 1 : 0) - (KCards.soon(a) ? 1 : 0) || String(a.d).localeCompare(String(b.d)));
  },
  get: (k) => KCards.decks().find((d) => d._k === k),
  soon: (d) => !!d.d && d.d >= today(),
  id: (c) => String(hashInt(c[0] + '|' + c[1])),
  // Fach einer Karte: -1 = neu, 0 = noch nicht gewusst, 5 = sitzt
  box(d, c) { const e = (KCards.st().d[d._k] || {})[KCards.id(c)]; return e ? e[0] : -1; },
  known: (d) => d.c.filter((c) => KCards.box(d, c) > 0).length,
  full: (n) => (KCards.decks().some((d) => d.c.length >= 5 && d.c.every((c) => KCards.box(d, c) >= n)) ? 1 : 0),
  // Was heute dran ist: fällige Wiederholungen und ein paar neue Karten, vor einem Termin entsprechend mehr
  plan(d, t = today()) {
    const p = KCards.st().d[d._k] || {}, old = [], neu = [];
    d.c.forEach((c) => { const e = p[KCards.id(c)]; if (!e) neu.push(c); else if (e[1] <= t) old.push([e[0], c]); });
    const done = Object.values(p).filter((e) => e[2] === t).length, left = d.d && d.d >= t ? Math.max(1, daysBetween(t, d.d)) : 0, per = Math.max(10, left ? Math.ceil((neu.length + done) / left) : 0);
    return [...sortBy(old, (x) => x[0]).map((x) => x[1]), ...neu.slice(0, Math.max(0, per - done))];
  },
  due: () => sum(KCards.decks().map((d) => KCards.plan(d).length)),
  mark(d, c, ok) {
    const x = KCards.st(), t = today(), p = (x.d[d._k] = x.d[d._k] || {}), id = KCards.id(c), e = p[id] || [0, t, t];
    if (!ok) { e[0] = 0; e[1] = t; } else if (e[1] <= t) { e[0] = Math.min(5, e[0] + 1); e[1] = addDays(t, KC_DAYS[e[0]]); }
    p[id] = e; if (ok) x.ok++; KCards.day();
  },
  day() { const y = KCards.st().days, t = today(); y[t] = (y[t] || 0) + 1; const old = addDays(t, -400); Object.keys(y).forEach((k) => { if (k < old) delete y[k]; }); save(); },
  streak() { const y = KCards.st().days; let d = today(), n = 0; if (!y[d]) d = addDays(d, -1); while (y[d]) { n++; d = addDays(d, -1); } return n; },
  // Neue Abzeichen vergeben; liefert die gerade erst geschafften
  award() { const x = KCards.st(); x.top = Math.max(x.top, KCards.streak()); const l = KC_BADGES.filter((b) => !x.b[b[0]] && b[6](x) >= b[5]); l.forEach((b) => { x.b[b[0]] = today(); }); save(); return l; },
  forget(link) { const x = KCards.st(); ['d', 'best', 'rev'].forEach((n) => Object.keys(x[n]).forEach((k) => { if (k.startsWith(link + ':')) delete x[n][k]; })); },
  // ------------------------------------------------------------ Fragen bauen und prüfen (auch für das Klassen-Quiz in Schulplan Max)
  // Falsche Antworten aus demselben Stapel, möglichst ähnlich. Nichts, was auch richtig wäre
  wrong(d, c, n, side = 1) {
    const a = c[side], o = 1 - side, key = (x) => x.trim().toLowerCase(), num = (x) => (/\d/.test(x) ? Number(x.replace(/[^\d,.-]/g, '').replace(',', '.')) : NaN), seen = new Set(d.c.filter((x) => key(x[o]) === key(c[o])).map((x) => key(x[side])));
    const l = d.c.map((x) => x[side]).filter((x) => { const k = key(x); if (seen.has(k)) return false; seen.add(k); return true; }), v = num(a);
    return shuffle(sortBy(l, (x) => { const w = num(x); return Number.isFinite(v) && Number.isFinite(w) ? Math.abs(w - v) : Math.abs(x.length - a.length) + (Number.isFinite(v) !== Number.isFinite(w) ? 50 : 0); }).slice(0, Math.max(6, n * 2))).slice(0, n);
  },
  flat: (x) => (/\d/.test(x) ? String(x).toLowerCase().replace(/\s+/g, '').replace(/[−–]/g, '-').replace(/\./g, ',') : String(x).toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[„“”"'’‘`´.,;:!?¿¡/–—-]/g, ' ').replace(/\s+/g, ' ').trim()),
  // 2 = richtig, 1 = nur ein Buchstabe daneben, 0 = falsch
  check(input, answer) {
    const i = KCards.flat(input); if (!i) return 0;
    const all = [answer, ...(/\d/.test(answer) ? [] : answer.split(/[/;,]|\soder\s/))].map(KCards.flat).filter(Boolean); if (all.includes(i)) return 2;
    const near = (a, b) => { if (Math.abs(a.length - b.length) > 1) return false; let k = 0; while (k < a.length && a[k] === b[k]) k++; const x = a.slice(k), y = b.slice(k); return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2)); };
    return !/\d/.test(answer) && all.some((x) => x.length > 3 && near(i, x)) ? 1 : 0;
  },
  // ------------------------------------------------------------ Üben
  run(d, mode) {
    const x = KCards.st(), rev = !!x.rev[d._k], F = rev ? 1 : 0, B = 1 - F, due = KCards.plan(d), rest = shuffle(d.c.filter((c) => !due.includes(c))), t0 = Date.now(), first = new Set(), miss = new Set();
    const q = mode === 'karten' ? (due.length ? due : rest).slice(0, 15) : mode === 'paare' ? shuffle(d.c.filter((c, i) => d.c.findIndex((y) => y[0] === c[0] || y[1] === c[1]) === i)).slice(0, 6) : shuffle([...due, ...rest].slice(0, 10)), N = q.length;
    let i = 0, done = 0, open = false, busy = false, over = false, opts = [], iv = null, pick = null, found = 0;
    const m = UI.open({ full: true, noHead: true, cls: 'kl', body: `<div class="kl-w" style="--kc:${d.col}"></div>`, onClose: () => { clearInterval(iv); document.removeEventListener('keydown', key); if (App.path.startsWith('/k')) App.refresh(); if (typeof navBadges === 'function') navBadges(); } });
    const w = m.el.querySelector('.kl-w'), buzz = (n) => Native.call('vibrate', n), size = (s) => (s.length > 90 ? ' xs' : s.length > 34 ? ' s' : s.length > 14 ? ' m' : '');
    const head = (r) => `<div class="kl-h"><button type="button" data-x="zu" aria-label="Beenden">${icon('x')}</button><i><u style="width:${Math.round((100 * done) / N)}%"></u></i><span>${r}</span></div>`;
    const next = () => { if (over) return; open = false; busy = false; if (i >= q.length) { end(); return; } draw(); };
    const say = (ok) => { const c = q[i]; if (ok) { done++; if (!miss.has(c)) first.add(c); } else miss.add(c); KCards.mark(d, c, ok); i++; };
    function draw() {
      const c = q[i], again = miss.has(c) ? '<em>Noch einmal</em>' : '';
      if (mode === 'karten') w.innerHTML = `${head(`${Math.min(done + 1, N)} von ${N}`)}<button type="button" class="kl-c" data-x="um" aria-live="polite"><span class="kl-i"><span class="kl-s"><span class="kl-t${size(c[F])}">${esc(c[F])}</span>${again}</span><span class="kl-s kl-r"><small>${esc(c[F])}</small><span class="kl-t${size(c[B])}">${esc(c[B])}</span></span></span></button><div class="kl-b"><button type="button" class="kl-go" data-x="um">Umdrehen</button></div>`;
      else if (mode === 'quiz') { opts = shuffle([c[B], ...KCards.wrong(d, c, 3, B)]); w.innerHTML = `${head(`${i + 1} von ${N}`)}<div class="kl-q"><span class="kl-t${size(c[F])}">${esc(c[F])}</span></div><div class="kl-o">${opts.map((o, j) => `<button type="button" data-x="a" data-v="${j}"><span>${esc(o)}</span>${icon('check')}</button>`).join('')}</div>`; }
      else if (mode === 'tippen') { w.innerHTML = `${head(`${i + 1} von ${N}`)}<div class="kl-q"><span class="kl-t${size(c[F])}">${esc(c[F])}</span></div><form class="kl-y"><input class="inline-input" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="Deine Antwort" placeholder="Deine Antwort"><div class="kl-z" hidden></div><button type="submit" class="kl-go">Prüfen</button></form>`; w.querySelector('input').focus(); }
    }
    function pairs() {
      const tiles = shuffle(q.flatMap((c, j) => [[j, c[0]], [j, c[1]]]));
      w.innerHTML = `${head('0 s')}<div class="kl-p">${tiles.map(([j, s]) => `<button type="button" data-x="p" data-v="${j}"><span>${esc(s)}</span></button>`).join('')}</div>`;
      iv = setInterval(() => { const s = w.querySelector('.kl-h span'); if (s) s.textContent = `${Math.round((Date.now() - t0) / 1000)} s`; }, 500);
    }
    function end() {
      over = true; clearInterval(iv); const s = Math.round((Date.now() - t0) / 1000), f = first.size, old = x.best[d._k]; x.runs++;
      if (mode === 'paare') { KCards.day(); if (N >= 6 && s <= 30) x.fast = 1; if (!old || s < old) x.best[d._k] = s; }
      if (mode === 'quiz' && N >= 10 && f === N) x.zero = 1; if (mode === 'tippen' && N >= 10 && f === N) x.typed = 1;
      const b = KCards.award(), left = KCards.plan(d).length, r = f / N, good = mode === 'paare' || r >= 0.6; buzz(60);
      w.innerHTML = `<div class="kl-h"><button type="button" data-x="zu" aria-label="Beenden">${icon('x')}</button></div><div class="kl-e"><span class="kl-m" style="--bc:${b.length ? b[0][4] : d.col}">${icon(b.length ? b[0][3] : good ? 'party-popper' : 'lightbulb')}</span>
        <h2>${b.length ? 'Neues Abzeichen!' : mode === 'paare' ? 'Alle gefunden!' : r >= 0.9 ? 'Super!' : r >= 0.6 ? 'Gut gemacht!' : 'Dranbleiben lohnt sich!'}</h2>
        ${b.length ? `<p class="kl-nb">${b.map((y) => esc(y[1])).join('<br>')}</p>` : ''}<p>${mode === 'paare' ? `${plural(N, 'Paar', 'Paare')} in ${s} Sekunden${old && s < old ? `. Dein neuer Rekord!` : old ? `. Dein Rekord: ${old} Sekunden` : ''}` : mode === 'karten' ? `${f} von ${N} gleich gewusst` : `${f} von ${N} richtig`}</p>
        ${mode !== 'paare' && miss.size ? `<div class="kl-ms"><b>Schau dir diese noch einmal an:</b>${[...miss].slice(0, 8).map((c) => `<div><span>${esc(c[0])}</span><span>${esc(c[1])}</span></div>`).join('')}</div>` : ''}</div>
        <div class="kl-b"><button type="button" class="kl-2" data-x="neu">${mode === 'karten' ? (left ? 'Weiter lernen' : 'Noch einmal') : 'Noch einmal'}</button><button type="button" class="kl-go" data-x="zu">Fertig</button></div>`;
    }
    function answer(el) {
      if (busy) return; busy = true; const c = q[i], ok = opts[Number(el.dataset.v)] === c[B]; buzz(ok ? 25 : 80);
      w.querySelectorAll('.kl-o button').forEach((o, j) => { o.disabled = true; o.classList.add(opts[j] === c[B] ? 'ja' : o === el ? 'nein' : 'weg'); }); say(ok);
      if (ok) setTimeout(next, 750); else w.insertAdjacentHTML('beforeend', '<div class="kl-b"><button type="button" class="kl-go" data-x="weiter">Weiter</button></div>');
    }
    function typed() {
      if (busy) { next(); return; } const c = q[i], inp = w.querySelector('input'), r = KCards.check(inp.value, c[B]), z = w.querySelector('.kl-z'); if (!inp.value.trim() && !inp.dataset.leer) { inp.dataset.leer = 1; inp.placeholder = 'Leer lassen, wenn du es nicht weißt'; return; }
      busy = true; inp.readOnly = true; buzz(r === 2 ? 25 : 80); z.hidden = false; z.className = `kl-z ${['nein', 'fast', 'ja'][r]}`; z.innerHTML = r === 2 ? `${icon('check')}<span>Richtig${KCards.flat(inp.value) !== KCards.flat(c[B]) ? `: ${esc(c[B])}` : '!'}</span>` : `<span>${r === 1 ? 'Fast! Schau genau hin:' : 'Richtig ist:'}<b>${esc(c[B])}</b></span>`; w.querySelector('.kl-go').textContent = 'Weiter'; say(r === 2);
    }
    function pair(el) {
      if (busy || el.classList.contains('ok')) return; if (!pick) { pick = el; el.classList.add('on'); return; } if (pick === el) { el.classList.remove('on'); pick = null; return; }
      const a = pick; pick = null; if (a.dataset.v === el.dataset.v) { [a, el].forEach((b) => { b.classList.remove('on'); b.classList.add('ok'); b.disabled = true; }); found++; done = found; w.querySelector('.kl-h u').style.width = `${Math.round((100 * found) / N)}%`; buzz(25); if (found === N) setTimeout(end, 450); } else { busy = true; el.classList.add('on', 'no'); a.classList.add('no'); buzz(80); setTimeout(() => { [a, el].forEach((b) => b.classList.remove('on', 'no')); busy = false; }, 520); }
    }
    function flip() { if (open) return; open = true; w.querySelector('.kl-c').classList.add('auf'); w.querySelector('.kl-b').innerHTML = `<button type="button" class="kl-2" data-x="nein">Noch nicht</button><button type="button" class="kl-go" data-x="ja">Gewusst</button>`; }
    function key(e) {
      if (e.ctrlKey || e.metaKey || e.altKey || over) return; const k = e.key;
      if (mode === 'karten') { if (!open && (k === ' ' || k === 'Enter')) { e.preventDefault(); flip(); } else if (open && ['ArrowRight', 'Enter', ' '].includes(k)) { e.preventDefault(); act('ja'); } else if (open && k === 'ArrowLeft') { e.preventDefault(); act('nein'); } } else if (mode === 'quiz') { const b = w.querySelectorAll('.kl-o button')[Number(k) - 1]; if (b && !busy) answer(b); else if (k === 'Enter' && w.querySelector('[data-x="weiter"]')) { e.preventDefault(); next(); } }
    }
    function act(a, el) {
      if (a === 'zu') m.close(); else if (a === 'neu') { m.close(); setTimeout(() => KCards.run(d, mode), 240); } else if (a === 'um') flip(); else if (a === 'a') answer(el); else if (a === 'weiter') next(); else if (a === 'p') pair(el);
      else if ((a === 'ja' || a === 'nein') && open) { const c = q[i]; say(a === 'ja'); if (a === 'nein') q.push(c); next(); }
    }
    w.addEventListener('click', (e) => { const b = e.target.closest('[data-x]'); if (b) act(b.dataset.x, b); }); w.addEventListener('submit', (e) => { e.preventDefault(); typed(); }); document.addEventListener('keydown', key);
    if (mode === 'paare') pairs(); else draw();
  },
  // ------------------------------------------------------------ Bausteine
  sub: (d) => [d.s, d._l.t].filter(Boolean).join(', '),
  till: (d) => (KCards.soon(d) ? (d.d === today() ? 'Bis heute' : d.d === addDays(today(), 1) ? 'Bis morgen' : `Bis ${fmtDW(d.d)}`) : ''),
  card(d) { const n = KCards.plan(d).length, k = KCards.known(d); return `<button type="button" class="kl-d" style="--kc:${d.col}" data-nav="/k/deck/${d._k}">${KCards.till(d) ? `<em>${esc(KCards.till(d))}</em>` : ''}<b>${esc(d.n)}</b><span>${esc(KCards.sub(d))}</span><span class="kl-k">${n ? `${plural(n, 'Karte', 'Karten')} heute dran` : 'Für heute geschafft'}</span><i><u style="width:${Math.round((100 * k) / d.c.length)}%"></u></i></button>`; },
  badge(b) { const x = KCards.st(), has = x.b[b[0]], v = Math.min(b[5], b[6](x)); return `<button type="button" class="kl-a${has ? ' on' : ''}" style="--bc:${b[4]}" data-act="kc-badge" data-id="${b[0]}"><span>${icon(b[3])}</span><b>${esc(b[1])}</b>${!has && b[5] > 1 ? `<small>${v} von ${b[5]}</small>` : ''}</button>`; },
  // Auf der Startseite: Stapel, bei denen heute etwas dran ist
  home() { const l = KCards.decks().map((d) => [d, KCards.plan(d).length]).filter((x) => x[1]); return l.length ? `<div class="section-title">${icon('layers')}Lernkarten</div><div class="card pad0"><div class="list">${l.slice(0, 3).map(([d, n]) => `<div class="li" data-nav="/k/deck/${d._k}"><div class="li-ic set-ic" style="--lc:${d.col}">${icon('layers')}</div><div class="li-main"><div class="li-t">${esc(d.n)}</div><div class="li-s">${esc([`${plural(n, 'Karte', 'Karten')} heute dran`, KCards.till(d)].filter(Boolean).join(' · '))}</div></div>${icon('chevron-right', 'chev')}</div>`).join('')}</div></div>` : ''; },
  // Knopf unter einer Nachricht, mit der ein Stapel gekommen ist
  msg(m) { const d = m.dk && KCards.decks().find((x) => x._l === m._l && x.i === m.dk); return d ? `<div class="ka-b"><button type="button" class="btn btn-primary" data-nav="/k/deck/${d._k}">${icon('layers')}Jetzt üben</button></div>` : ''; },
  // Heute und an den nächsten zwei Tagen erinnern, danach nicht mehr. Dazu einmal am Tag vor dem Termin
  reminders(add, n) {
    const l = KCards.decks(), y = KCards.st().days, t = today(); if (!l.length) return;
    [0, 1, 2].forEach((j) => { const day = addDays(t, j), c = sum(l.map((d) => KCards.plan(d, day).length)); if (c && !(j === 0 && y[t])) add('kc' + day, dateTimeMs(day, n.cardsTime || '16:30'), `Lernkarten: ${plural(c, 'Karte ist', 'Karten sind')} dran`, l.filter((d) => KCards.plan(d, day).length).map((d) => d.n).slice(0, 3).join(', '), '/k/cards'); });
    l.forEach((d) => { if (d.d && KCards.known(d) < d.c.length) add('kd' + d._k, dateTimeMs(addDays(d.d, -1), '17:15'), `Morgen ist es so weit: ${d.n}`, `${plural(d.c.length - KCards.known(d), 'Karte fehlt', 'Karten fehlen')} dir noch.`, '/k/deck/' + d._k); });
  },
};

App.def('/k/cards', () => {
  const l = KCards.decks(), n = KCards.due(), s = KCards.streak(), x = KCards.st(), got = KC_BADGES.filter((b) => x.b[b[0]]).length;
  if (!l.length) return { title: 'Lernkarten', tab: 'kmore', icon: 'layers', html: UI.empty('layers', 'Noch keine Lernkarten. Sobald dir deine Lehrkraft einen Stapel schickt, findest du ihn hier.') };
  return { title: 'Lernkarten', tab: 'kmore', icon: 'layers', html: `<div class="kl-top"><div><b>${n ? plural(n, 'Karte', 'Karten') : 'Geschafft!'}</b><span>${n ? (n === 1 ? 'ist heute dran' : 'sind heute dran') : 'Für heute ist alles geübt.'}</span></div>${s ? `<div class="kl-fl">${icon('flame')}<b>${s}</b><span>${s === 1 ? 'Tag' : 'Tage'}</span></div>` : ''}</div>
    <div class="kl-g">${l.map(KCards.card).join('')}</div>
    <div class="section-title">${icon('medal')}Abzeichen <span class="badge">${got} von ${KC_BADGES.length}</span></div><div class="kl-as">${KC_BADGES.map(KCards.badge).join('')}</div>` };
});
App.def('/k/deck/:k', (p) => {
  const d = KCards.get(p.k); if (!d) return { title: 'Lernkarten', tab: 'kmore', html: UI.empty('layers', 'Diesen Stapel gibt es nicht mehr.') };
  const x = KCards.st(), n = KCards.plan(d).length, k = KCards.known(d), N = d.c.length, best = x.best[d._k], way = (m, i, l, s, ok) => `<button type="button" data-act="kc-run" data-k="${d._k}" data-m="${m}" ${ok ? '' : 'disabled'}>${icon(i)}<span><b>${l}</b><small>${s}</small></span></button>`;
  return { title: d.n, sub: KCards.sub(d), tab: 'kmore', icon: 'layers', html: `<div class="kl-d kl-big" style="--kc:${d.col}">${KCards.till(d) ? `<em>${esc(KCards.till(d))}</em>` : ''}<b>${k} von ${N}</b><span>${k === N ? 'Du kannst schon alle Karten' : 'Karten kannst du schon'}</span><i><u style="width:${Math.round((100 * k) / N)}%"></u></i><button type="button" class="kl-go" data-act="kc-run" data-k="${d._k}" data-m="karten">${n ? `${plural(Math.min(n, 15), 'Karte', 'Karten')} lernen` : 'Trotzdem üben'}</button></div>
    <div class="kl-ws">${way('quiz', 'list-checks', 'Quiz', 'Tippe die richtige Antwort an', N >= 3)}${way('tippen', 'pencil', 'Schreiben', 'Tippe die Antwort selbst ein', true)}${way('paare', 'copy', 'Paare finden', best ? `Dein Rekord: ${best} Sekunden` : 'Was gehört zusammen?', N >= 4)}</div>
    <div class="card"><label class="field-switch field"><span class="sw-l">Andersherum fragen<small>Zuerst die Rückseite zeigen</small></span><input type="checkbox" class="switch" data-change="kc-rev" data-k="${d._k}" ${x.rev[d._k] ? 'checked' : ''}></label></div>
    <div class="section-title">Alle Karten</div><div class="card pad0 kl-l">${d.c.map((c) => { const b = KCards.box(d, c); return `<div><span>${esc(c[0])}</span><span>${esc(c[1])}</span><i aria-label="${b < 0 ? 'Neu' : b ? `Fach ${b} von 5` : 'Noch nicht gewusst'}">${[1, 2, 3, 4, 5].map((j) => `<u class="${b >= j ? 'on' : ''}"></u>`).join('')}</i></div>`; }).join('')}</div>` };
});
A['kc-run'] = (el) => { const d = KCards.get(el.dataset.k); if (d) KCards.run(d, el.dataset.m); };
A['kc-rev'] = (el) => { const r = KCards.st().rev; if (el.checked) r[el.dataset.k] = 1; else delete r[el.dataset.k]; save(); };
A['kc-badge'] = (el) => { const b = KC_BADGES.find((x) => x[0] === el.dataset.id), at = KCards.st().b[b[0]]; UI.toast(at ? `${b[1]}: geschafft am ${fmtD(at)}` : b[2]); };
