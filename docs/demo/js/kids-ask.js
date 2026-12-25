/* Schulplan Kids – Fragen der Lehrkraft beantworten (ab 5.0): zustimmen und unterschreiben, bei Umfragen abstimmen,
   eine Zeit beim Elternsprechtag aussuchen. Die Frage steht in der Nachricht (m.q), die Antwort geht verschlüsselt als
   SPE1-Code zurück. Lehrkräfte mit einer älteren Version bekommen die Antwort als normale Nachricht.
   Dazu gehören: ASK_NOTE, askSlots, askSignSVG in js/kids-link.js. */
'use strict';

const KAsk = {
  // Frage prüfen und in eine feste Form bringen – der Inhalt kommt von außen
  norm(q) {
    if (!q || typeof q !== 'object' || !['ja', 'wahl', 'termin', 'fix'].includes(q.k) || !q.i) return null;
    const day = (d) => /^\d{4}-\d\d-\d\d$/.test(d), int = (n, a, b) => clamp(Math.round(Number(n)) || 0, a, b);
    const z = (Array.isArray(q.z) ? q.z : []).filter((x) => Array.isArray(x) && day(x[0])).slice(0, 6).map((x) => [x[0], int(x[1], 0, 1439), int(x[2], 0, 1440)]);
    const o = (Array.isArray(q.o) ? q.o : []).slice(0, 14).map((x) => String(x || '').slice(0, 140));
    if ((q.k === 'ja' && !o[0]) || (q.k === 'wahl' && o.length < 2) || ((q.k === 'termin' || q.k === 'fix') && !z.length)) return null;
    return { i: String(q.i).slice(0, 40), k: q.k, o, z, s: !!q.s, m: !!q.m, f: !!q.f, n: !!q.n, d: day(q.d) ? q.d : '', l: int(q.l, 5, 120) || 10, x: new Set((Array.isArray(q.x) ? q.x : []).map(Number)), r: String(q.r || '').slice(0, 80) };
  },
  ans: (q) => Kids.st().ans[q.i],
  late: (q) => !!q.d && q.d < today(),
  slot(q, i) { return askSlots(q.z, q.l).find((s) => s.i === i); },
  slotText: (s) => (s ? `${fmtDW(s.d)}, ${askMin(s.m)} Uhr` : ''),
  // Antwort in Worten – für die Anzeige und für ältere Versionen der Lehrer-App
  words(q, a) {
    if (q.k === 'ja') return a ? q.o[0] : q.o[1] || 'Nein';
    if (q.k === 'wahl') return (a || []).map((i) => q.o[i]).filter(Boolean).join(', ') || 'Nichts davon';
    if (q.k === 'termin') return Array.isArray(a) && a.length ? `Wunsch: ${KAsk.slotText(KAsk.slot(q, a[0]))}${a.length > 1 ? `, sonst ${KAsk.slotText(KAsk.slot(q, a[1]))}` : ''}` : 'Wir können leider nicht';
    return '';
  },
  // Offene Fragen: die neueste Nachricht zu jeder Frage, noch nicht beantwortet und nicht abgelaufen
  todo() {
    const seen = new Set(), out = [];
    Kids.msgs().forEach((m) => { const q = KAsk.norm(m.q); if (!q || q.k === 'fix' || seen.has(q.i) || !kmsgLive(m)) return; seen.add(q.i); if (!KAsk.ans(q) && !KAsk.late(q)) out.push({ m, q }); });
    return out;
  },
  open(shown = []) {
    const has = new Set(shown.slice(0, 2).map((m) => m._k)), l = KAsk.todo().filter((x) => !has.has(x.m._k));
    if (!l.length) return '';
    return `<div class="section-title">${icon('pencil')}Noch nicht beantwortet <span class="badge red">${l.length}</span></div><div class="card pad0"><div class="list">${l.slice(0, 4).map(({ m, q }) => `<button type="button" class="li" data-act="ka-open" data-k="${esc(m._k)}"><div class="li-ic set-ic" style="--lc:${kmsgType(m).c}">${icon(KAsk.icon(q))}</div><div class="li-main"><div class="li-t">${esc(m.t)}</div><div class="li-s">${esc([m.a === 'eltern' && !Kids.parent() ? 'Zeig das deinen Eltern' : m._l.t || 'Deine Lehrkraft', q.d ? 'bis ' + fmtDW(q.d) : ''].filter(Boolean).join(', '))}</div></div>${icon('chevron-right', 'chev')}</button>`).join('')}</div></div>`;
  },
  icon: (q) => ({ ja: q.s ? 'signature' : 'circle-check', wahl: 'vote', termin: 'calendar-clock', fix: 'calendar-check' })[q.k],
  // Der Teil unter dem Nachrichtentext
  card(m, nav) {
    const q = KAsk.norm(m.q); if (!q) return '';
    const k = `data-k="${esc(m._k)}"`, r = KAsk.ans(q), btn = (l, i, cls = 'btn-primary', x = '') => `<button class="btn ${cls}" data-act="ka-open" ${k} ${x}>${icon(i)}${l}</button>`;
    if (q.k === 'fix') {
      const s = askSlots(q.z, q.l)[0]; if (!s) return '';
      return `<div class="ka ka-ok">${icon('calendar-check')}<div><b>${esc(KAsk.slotText(s))}</b><small>Dieser Termin steht fest${q.r ? `. Ort: ${esc(q.r)}` : ''}</small></div></div>${nav ? '' : `<div class="ka-b"><button class="btn btn-soft" data-act="ka-ics" ${k}>${icon('calendar')}In den Kalender</button></div>`}`;
    }
    if (r) return `<div class="ka ka-ok">${icon('circle-check')}<div><b>${esc(KAsk.words(q, r.a))}</b><small>Beantwortet von ${esc(r.by)} am ${esc(fmtD(iso(new Date(r.at))))}</small></div></div>${nav ? '' : `<div class="ka-b"><button class="btn btn-soft" data-act="ka-again" ${k}>${icon('share-2')}Nochmal senden</button>${KAsk.late(q) || q.n ? '' : btn('Ändern', 'pencil', 'btn-ghost')}</div>`}`;
    if (KAsk.late(q)) return `<div class="ka">${icon('clock')}<div><b>Die Zeit zum Antworten ist vorbei</b><small>Schreib deiner Lehrkraft, wenn noch etwas offen ist.</small></div></div>`;
    const due = q.d ? `<div class="k-msg-until">${icon('calendar-clock')}Bitte antworten bis ${esc(fmtDW(q.d))}</div>` : '';
    if (nav) return `${due}<div class="ka-b"><span class="btn btn-primary">${icon(KAsk.icon(q))}Antworten</span></div>`;
    if (q.k === 'ja') return `${due}<div class="ka-b">${btn(esc(q.o[0]), q.s ? 'signature' : 'check', 'btn-primary', 'data-v="1"')}${q.o[1] ? btn(esc(q.o[1]), 'x', 'btn-soft', 'data-v="0"') : ''}</div>`;
    return `${due}<div class="ka-b">${btn(q.k === 'termin' ? 'Zeit aussuchen' : 'Antworten', KAsk.icon(q))}</div>`;
  },
  // Bis wann antworten? Einen Tag vorher erinnern. Feste Sprechtag-Termine: am Abend davor.
  reminders(add) {
    KAsk.todo().forEach(({ m, q }) => { if (q.d) add('ka' + q.i, dateTimeMs(addDays(q.d, -1), '17:00'), `Morgen ist der letzte Tag: ${m.t}`, m.a === 'eltern' ? 'Deine Eltern haben noch nicht geantwortet.' : 'Du hast noch nicht geantwortet.', '/k/msgs'); });
    Kids.msgs().forEach((m) => { const q = KAsk.norm(m.q), s = q && q.k === 'fix' && askSlots(q.z, q.l)[0]; if (s) add('kf' + m._k, dateTimeMs(addDays(s.d, -1), '18:00'), `Morgen um ${askMin(s.m)} Uhr: ${m.t}`, [m._l.t, q.r].filter(Boolean).join(', '), '/k/msgs'); });
  },
  // ---------------------------------------------------------------- Antworten
  form(m, pre) {
    const q = KAsk.norm(m.q); if (!q || q.k === 'fix') return;
    const l = m._l, r = KAsk.ans(q) || {}, par = m.a === 'eltern' || q.s, me = (l.me && l.me.me) || {}, kid = me.n || l.n || '', st = { a: pre != null ? pre : r.a, g: r.g || '' }, slots = askSlots(q.z, q.l), mine = new Set(Array.isArray(r.a) ? r.a : []);
    if (q.k === 'wahl' && !Array.isArray(st.a)) st.a = []; if (q.k === 'termin' && !Array.isArray(st.a)) st.a = [];
    const free = (s) => !q.x.has(s.i) || mine.has(s.i), dt = [...new Set(slots.map((s) => s.d))];
    const pick = q.k === 'ja' ? (q.o[1] ? `<div class="ka-o">${[1, 0].map((v) => `<button type="button" data-a="${v}">${icon(v ? 'check' : 'x')}<span>${esc(q.o[v ? 0 : 1])}</span></button>`).join('')}</div>` : '')
      : q.k === 'wahl' ? `<p class="ka-h">${q.m ? 'Du kannst mehrere antippen.' : 'Tippe eine Antwort an.'}</p><div class="ka-o">${q.o.map((x, i) => `<button type="button" data-a="${i}">${icon(q.m ? 'square' : 'circle')}<span>${esc(x)}</span></button>`).join('')}</div>`
        : `<p class="ka-h">Tippe zuerst die liebste Zeit an, dann eine zweite. Die zweite zählt, falls die erste schon weg ist.</p>${dt.map((d) => `<b class="ka-d">${esc(fmtDL(d))}</b><div class="ka-t">${slots.filter((s) => s.d === d).map((s) => `<button type="button" data-a="${s.i}" ${free(s) ? '' : 'disabled'}>${askMin(s.m)}</button>`).join('')}</div>`).join('')}<button type="button" class="btn btn-ghost btn-sm" data-none>Wir können an keinem Termin</button>`;
    UI.open({
      title: m.t, cls: 'ka-sheet',
      body: `${pick}
        ${q.f ? `<label class="field"><span>Möchtest du etwas dazu schreiben?</span><textarea class="inline-input" name="c" rows="2" maxlength="600" placeholder="Freiwillig">${esc(r.c || '')}</textarea></label>` : ''}
        <label class="field"><span>${par ? 'Name eines Elternteils' : 'Dein Name'}</span><input class="inline-input" name="by" value="${esc(r.by || (Kids.parent() && Account.name()) || (par ? '' : kid))}" placeholder="${par ? 'z. B. Anna Muster' : ''}" autocomplete="name"></label>
        ${q.s ? `<div class="field"><span>Unterschrift</span><div class="ka-s"><svg viewBox="0 0 300 110"><path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg><em>Hier mit dem Finger unterschreiben</em><button type="button" data-clear aria-label="Unterschrift löschen">${icon('rotate-ccw')}</button></div></div>` : ''}
        ${par ? `<label class="cg-check"><input type="checkbox" name="ok"><span>Ich bin erziehungsberechtigt oder volljährig.</span></label>` : ''}
        ${q.n ? `<p class="ka-h">Ohne Namen: Deine Lehrkraft sieht, dass ${par ? 'ihr geantwortet habt, aber nicht, was ihr gewählt habt' : 'du geantwortet hast, aber nicht, was du gewählt hast'}. Es zählt die erste Antwort.</p>` : ''}
        <p class="ka-e small" hidden></p>`,
      foot: `<button class="btn btn-primary btn-block" data-go>${icon('send')}Antwort senden</button>`,
      onMount: (el, dlg) => {
        const err = (t) => { const e = el.querySelector('.ka-e'); e.textContent = t; e.hidden = !t; if (t) e.scrollIntoView({ block: 'nearest' }); };
        const show = () => {
          el.querySelectorAll('[data-a]').forEach((b) => { const v = +b.dataset.a, on = q.k === 'ja' ? st.a != null && +st.a === v : st.a.includes(v); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); if (q.k === 'wahl') b.querySelector('.i').outerHTML = icon(on ? (q.m ? 'square-check' : 'circle-check') : q.m ? 'square' : 'circle'); if (q.k === 'termin') b.dataset.n = on ? st.a.indexOf(v) + 1 : ''; });
          const n = el.querySelector('[data-none]'); if (n) n.classList.toggle('on', !!st.none);
        };
        el.addEventListener('click', (e) => {
          const b = e.target.closest('[data-a]'); err('');
          if (b) { const v = +b.dataset.a; st.none = false; if (q.k === 'ja') st.a = v; else if (q.k === 'wahl') st.a = q.m ? (st.a.includes(v) ? st.a.filter((x) => x !== v) : [...st.a, v]) : [v]; else st.a = st.a.includes(v) ? st.a.filter((x) => x !== v) : st.a.length > 1 ? [st.a[0], v] : [...st.a, v]; show(); }
          if (e.target.closest('[data-none]')) { st.a = []; st.none = !st.none; show(); }
          if (e.target.closest('[data-go]')) go();
        });
        if (q.s) KAsk.pad(el.querySelector('.ka-s'), st);
        const go = async () => {
          const by = el.querySelector('[name="by"]').value.replace(/\s+/g, ' ').trim(), ok = el.querySelector('[name="ok"]'), c = el.querySelector('[name="c"]');
          if (q.k === 'ja' && !q.o[1]) st.a = 1;
          if (q.k === 'ja' ? st.a == null : !st.a.length && !(q.k === 'termin' && st.none)) return err(q.k === 'termin' ? 'Bitte tippe eine Zeit an.' : 'Bitte tippe eine Antwort an.');
          if (!by) return err(par ? 'Bitte trag den Namen eines Elternteils ein.' : 'Bitte trag deinen Namen ein.');
          if (q.s && st.g.length < 30) return err('Bitte unterschreib noch im Feld.');
          if (ok && !ok.checked) return err('Bitte bestätige, dass du erziehungsberechtigt oder volljährig bist.');
          dlg.close(); setTimeout(() => KAsk.send(m, q, { a: q.k === 'ja' ? +st.a : st.a, by, g: q.s ? st.g : '', c: c ? c.value.trim() : '', ro: par ? 'eltern' : 'kind' }), 250);
        };
        show();
      },
    });
  },
  // Unterschreiben: Finger, Stift oder Maus. Gespeichert wird nur die Linie, kein Bild.
  pad(box, st) {
    const svg = box.querySelector('svg'), path = svg.querySelector('path'), show = () => { path.setAttribute('d', askSign(st.g)); box.classList.toggle('has', !!st.g); }; let id = null, x = 0, y = 0;
    const at = (e) => { const r = svg.getBoundingClientRect(); return [clamp(Math.round(((e.clientX - r.left) * 300) / r.width), 0, 300), clamp(Math.round(((e.clientY - r.top) * 110) / r.height), 0, 110)]; };
    const move = (e) => { if (e.pointerId !== id) return; const [a, b] = at(e); if (Math.hypot(a - x, b - y) < 2.4 || st.g.length > 3600) return; st.g += `l${a - x} ${b - y}`; x = a; y = b; show(); };
    svg.addEventListener('pointerdown', (e) => { if (id != null) return; id = e.pointerId; try { svg.setPointerCapture(id); } catch (x2) { /* egal */ } [x, y] = at(e); st.g += `M${x} ${y}l0 0`; show(); e.preventDefault(); });
    svg.addEventListener('pointermove', (e) => { (e.getCoalescedEvents ? e.getCoalescedEvents() : [e]).forEach(move); if (!(e.getCoalescedEvents && e.getCoalescedEvents().length)) move(e); });
    ['pointerup', 'pointercancel'].forEach((n) => svg.addEventListener(n, (e) => { if (e.pointerId === id) id = null; }));
    box.querySelector('[data-clear]').addEventListener('click', () => { st.g = ''; show(); });
    show();
  },
  async send(m, q, r) {
    const l = m._l, k = Kids.st(), kid = (l.me && l.me.me && l.me.me.n) || l.n || r.by, who = (l.data && l.data.teacher) || l.t || 'Lehrkraft', w = KAsk.words(q, r.a);
    const x = { id: uid(), kind: 'msg', name: kid, cls: l.cn, t: `Antwort: ${m.t}`.slice(0, 160), n: q.n ? 'Antwort auf die Umfrage' : w + (r.c ? '\n' + r.c : ''), by: r.by, ro: r.ro, at: Date.now(), q: { i: q.i, a: r.a, ...(r.c ? { c: r.c } : {}), ...(r.g ? { g: r.g } : {}) } };
    let code; try { code = `SPE1.${l.h}.${l.c}.${l.tag}.${await KCrypto.seal(l.s, x)}`; } catch (e) { console.error(e); UI.toast('Die Antwort konnte nicht verschlüsselt werden', { type: 'err' }); return; }
    const link = Kids.link([code], [l]), text = `Antwort (${KIDS_NAME})\n${m.t}: beantwortet von ${r.by}${kid && kid !== r.by ? ` für ${kid}` : ''}, Klasse ${l.cn}\n\nFür die Lehrkraft. Öffnet sich direkt in Schulplan, die Antwort ist verschlüsselt:\n${link}`;
    k.ans[q.i] = { a: r.a, by: r.by, at: x.at, c: r.c || '', g: r.g || '', text, link, l: l.id };
    k.sentMsgs.unshift({ id: x.id, t: x.t, n: w + (r.c ? '\n' + r.c : ''), ro: r.ro, teachers: [who], links: [l.id], at: x.at, text, link }); k.sentMsgs = k.sentMsgs.slice(0, 40);
    const ids = Object.keys(k.ans); if (ids.length > 80) sortBy(ids, (i) => k.ans[i].at).slice(0, ids.length - 80).forEach((i) => { delete k.ans[i]; });
    save(); if (App.path === '/k/msgs' || App.path === '/k') App.refresh(); else App.navigate('/k/msgs');
    setTimeout(() => KAsk.share(m, q, k.ans[q.i]), 150);
  },
  share(m, q, r) { Kids.shareSheet({ title: 'Antwort senden', subject: KAsk.words(q, r.a), sub: m.t, icon: KAsk.icon(q), color: '#16a34a', text: r.text, link: r.link, targets: [m._l], shareTitle: 'Antwort an die Lehrkraft', mailSubject: `Antwort: ${m.t}` }); },
  ics(m) {
    const q = KAsk.norm(m.q), s = q && askSlots(q.z, q.l)[0]; if (!s) return;
    const t = (min) => `${s.d.replace(/-/g, '')}T${pad2(Math.floor(min / 60))}${pad2(min % 60)}00`, c = (x) => String(x || '').replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n');
    Files.save('Termin.ics', 'text/calendar', ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Schulplan//Kids//DE', 'BEGIN:VEVENT', `UID:${q.i}-${s.i}@schulplan`, `DTSTART:${t(s.m)}`, `DTEND:${t(s.m + q.l)}`, `SUMMARY:${c(m.t)}`, q.r ? `LOCATION:${c(q.r)}` : '', 'END:VEVENT', 'END:VCALENDAR'].filter(Boolean).join('\r\n'));
  },
};
{
  const M = (el) => Kids.allMsgs().find((x) => x._k === el.dataset.k);
  A['ka-open'] = (el) => { const m = M(el); if (m) KAsk.form(m, el.dataset.v != null ? +el.dataset.v : undefined); };
  A['ka-again'] = (el) => { const m = M(el), q = m && KAsk.norm(m.q), r = q && KAsk.ans(q); if (r) KAsk.share(m, q, r); };
  A['ka-ics'] = (el) => { const m = M(el); if (m) KAsk.ics(m); };
}
