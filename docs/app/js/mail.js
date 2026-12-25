/* Schul-Mail – das kleine E-Mail-System von Schulplan, ganz ohne eigenen Server:
   · Kollegium: Ende-zu-Ende verschlüsselt über den Team-Abgleich (wie der Chat)
   · Kinder und Eltern: über Schulplan Kids (automatisch, als Link, per QR-Code oder E-Mail an die Eltern)
   · Andere Adressen: über das E-Mail-Programm des Geräts
   Was Kinder und Eltern aus Schulplan Kids schicken, landet ebenfalls im Posteingang. */
'use strict';

const MAIL_KEEP_DAYS = 180;
const MAIL_FOLDERS = [
  { v: 'in', l: 'Posteingang', i: 'inbox' },
  { v: 'sent', l: 'Gesendet', i: 'send' },
  { v: 'draft', l: 'Entwürfe', i: 'pencil' },
  { v: 'arch', l: 'Archiv', i: 'archive' },
];
const MAIL_GROUP = { team: '#4f46e5', kids: '#ea580c', eltern: '#db2777', ext: '#64748b' };

// Alte E-Mails im Team-Abgleich aufräumen (die Cloud-Datei bleibt klein)
function mailPrune(t) {
  if (!Array.isArray(t.mails)) return;
  const cut = Date.now() - MAIL_KEEP_DAYS * 86400000;
  t.mails = t.mails.filter((m) => (m.at || 0) >= cut);
}

const Mail = {
  folder: 'in',
  q: '',
  cmp: null,
  st() {
    if (!S.mail || typeof S.mail !== 'object') S.mail = {};
    const m = S.mail;
    ['read', 'star', 'arch', 'del'].forEach((k) => { if (!m[k] || typeof m[k] !== 'object') m[k] = {}; });
    ['drafts', 'sent'].forEach((k) => { if (!Array.isArray(m[k])) m[k] = []; });
    return m;
  },
  teamOn() { return typeof Team !== 'undefined' && Team.on(); },
  tm() { const t = S.team; if (!t) return []; if (!Array.isArray(t.mails)) t.mails = []; return t.mails; },
  forMe(m) { return Mail.teamOn() && !!m && m.by !== S.team.me && !!(m.enc && m.enc.keys && m.enc.keys[S.team.me]); },
  plain(m) { return typeof ChatCrypto !== 'undefined' ? ChatCrypto.plain.get(m.id + m.updatedAt) : null; },
  openMail(href) { window.location.href = href; },

  // ---------------------------------------------------------------- Empfänger
  // Kürzel: all · m:<Mitglied> · c:<Klasse>:k|e · s:<Klasse>:<Kind>:k|e · x:<E-Mail-Adresse>
  tok(t) {
    if (t === 'all') return { l: 'Ganzes Kollegium', g: 'team', ic: 'school' };
    if (t.startsWith('x:')) return { l: t.slice(2), g: 'ext', ic: 'at-sign' };
    const [k, a, b, c] = t.split(':');
    if (k === 'm') return { l: (typeof memberFull === 'function' && memberFull(a)) || 'Kolleg:in', g: 'team', ic: 'user-round', m: S.team && S.team.members.find((x) => x.id === a) };
    if (k === 'c') { const cl = cls(a); return { l: `${cl ? cl.name : 'Klasse'} · ${b === 'e' ? 'alle Eltern' : 'alle Kinder'}`, g: b === 'e' ? 'eltern' : 'kids', ic: b === 'e' ? 'users' : 'school' }; }
    if (k === 's') { const s = stu(b); return { l: `${c === 'e' ? 'Eltern von ' : ''}${s ? sName(s) : 'Schüler:in'}`, g: c === 'e' ? 'eltern' : 'kids', ic: c === 'e' ? 'users' : 'user-round' }; }
    return { l: t, g: 'ext', ic: 'mail' };
  },
  // Alle möglichen Empfänger (für Vorschläge und die Auswahl)
  dir() {
    const out = [];
    if (Mail.teamOn()) {
      const others = teamMembersAlive().filter((m) => m.id !== S.team.me);
      if (others.length) out.push({ tok: 'all', l: 'Ganzes Kollegium', sub: plural(others.length, 'Kolleg:in', 'Kolleg:innen'), g: 'team', ic: 'school' });
      others.forEach((m) => out.push({ tok: 'm:' + m.id, l: memberFull(m.id) || teamMemberName(m.id), sub: [m.role, m.short].filter(Boolean).join(' · ') || 'Kollegium', g: 'team', m }));
    }
    if (typeof KidsHub !== 'undefined') {
      activeClasses().forEach((c) => {
        const kids = KidsHub.connected(c.id);
        if (!kids.length) return;
        out.push({ tok: `c:${c.id}:k`, l: `Klasse ${c.name} – alle Kinder`, sub: plural(kids.length, 'Kind mit Schulplan Kids', 'Kinder mit Schulplan Kids'), g: 'kids', ic: 'school', c });
        out.push({ tok: `c:${c.id}:e`, l: `Klasse ${c.name} – alle Eltern`, sub: 'Über Schulplan Kids', g: 'eltern', ic: 'users', c });
        kids.forEach((s) => {
          out.push({ tok: `s:${c.id}:${s.id}:k`, l: sName(s), sub: `Kind · Klasse ${c.name}`, g: 'kids', ic: 'user-round', c, s });
          out.push({ tok: `s:${c.id}:${s.id}:e`, l: `Eltern von ${sName(s)}`, sub: `Eltern · Klasse ${c.name}`, g: 'eltern', ic: 'users', c, s });
        });
      });
    }
    return out;
  },
  av(d) {
    if (d.m) return memberAvatar(d.m);
    return `<span class="av ml-gav" style="--gc:${MAIL_GROUP[d.g] || MAIL_GROUP.ext}">${icon(d.ic || 'mail')}</span>`;
  },
  emailOf(v) {
    const e = Account.normEmail(v);
    return Account.validEmail(e) ? e : '';
  },
  suggest(q, have) {
    const s = String(q || '').trim().toLowerCase();
    if (!s) return [];
    const words = s.split(/\s+/);
    const hit = Mail.dir().filter((d) => !have.includes(d.tok) && words.every((w) => (d.l + ' ' + (d.sub || '')).toLowerCase().includes(w))).slice(0, 7);
    const e = Mail.emailOf(q);
    if (e && !have.includes('x:' + e)) hit.unshift({ tok: 'x:' + e, l: e, sub: 'Mit deinem E-Mail-Programm senden', g: 'ext', ic: 'at-sign' });
    return hit;
  },

  // ---------------------------------------------------------------- Einträge
  kidAv(name, seed) { return `<span class="av" style="--h:${hashInt(String(seed || name)) % 360}">${esc(initials(name).slice(0, 2) || '?')}</span>`; },
  items() {
    const st = Mail.st();
    const out = [];
    if (Mail.teamOn()) {
      for (const m of Mail.tm()) {
        const key = 't-' + m.id;
        if (!Mail.forMe(m) || st.del[key]) continue;
        const p = Mail.plain(m);
        const who = memberFull(m.by) || teamMemberName(m.by, true);
        out.push({
          key, kind: 'team', at: m.at || 0, from: who, fromSub: 'Kollegium', av: memberAvatar(memberById(m.by)),
          subj: p ? p.s || '(Kein Betreff)' : p === null ? 'Nicht lesbar' : 'Verschlüsselte E-Mail', prev: p ? p.x || '' : '', lock: p === undefined,
          unread: !st.read[m.id], star: !!st.star[key], imp: !!(p && p.imp), folder: st.arch[key] ? 'arch' : 'in', m, p,
        });
      }
    }
    if (typeof KidsHub !== 'undefined' && S.kidsHub) {
      for (const x of S.kidsHub.inbox || []) {
        const key = 'k-' + x.id;
        if (st.del[key]) continue;
        const s = stu(x.sid), c = cls(x.classId);
        const kid = s ? sName(s) : x.name || 'Schüler:in';
        const ex = x.kind !== 'msg';
        const by = String(x.by || '').trim();
        const from = by && by !== kid ? by : kid;
        const parent = x.ro === 'eltern' || (x.ro !== 'kind' && ex && by && by !== kid);
        const role = parent ? `Eltern von ${s ? s.firstName || kid : kid}` : by && by !== kid ? `für ${kid}` : 'Schüler:in';
        out.push({
          key, kind: 'kids', at: x.created || 0, from, fromSub: [role, c ? 'Klasse ' + c.name : ''].filter(Boolean).join(' · '), tag: [parent ? 'Eltern' : by && by !== kid ? 'für ' + (s ? s.firstName || kid : kid) : 'Kind', c ? c.name : ''].filter(Boolean).join(' · '), av: Mail.kidAv(from, x.sid),
          subj: ex ? `Entschuldigung: ${excuseRange(x)}` : x.subj || 'Nachricht', prev: ex ? [x.reason ? EXCUSE_REASONS[x.reason] || '' : '', x.note || ''].filter(Boolean).join(' · ') : x.note || '',
          unread: !x.seen, star: !!st.star[key], imp: false, folder: st.arch[key] ? 'arch' : 'in', ex, x,
        });
      }
      // Nachrichten an die Kinder, die nicht über Schul-Mail geschrieben wurden
      for (const [cid, k] of Object.entries(S.kidsHub.classes || {})) {
        const c = cls(cid);
        for (const m of k.msgs || []) {
          const key = 'n-' + m.id;
          if (m.mail || !m.sent || st.del[key]) continue;
          const n = (m.to || []).length;
          const to = `${m.a === 'eltern' ? 'Eltern' : 'Kinder'} · ${n ? plural(n, 'Kind', 'Kinder') + ' der ' : ''}Klasse ${c ? c.name : '?'}`;
          out.push({ key, kind: 'kmsg', at: m.at || m.created || 0, from: 'An: ' + to, fromSub: KIDS_NAME, av: Mail.av({ g: m.a === 'eltern' ? 'eltern' : 'kids', ic: 'send' }), subj: m.t || 'Nachricht', prev: m.x || '', unread: false, star: !!st.star[key], imp: false, folder: st.arch[key] ? 'arch' : 'sent', m, cid });
        }
      }
    }
    for (const r of st.sent) {
      const key = 's-' + r.id;
      if (st.del[key]) continue;
      const first = (r.to || [])[0];
      out.push({ key, kind: 'sent', at: r.at, from: 'An: ' + (r.labels || []).join(', '), fromSub: '', av: first ? Mail.av(Mail.tok(first)) : Mail.av({ g: 'ext' }), subj: r.s || '(Kein Betreff)', prev: r.x || '', unread: false, star: !!st.star[key], imp: !!r.imp, folder: st.arch[key] ? 'arch' : 'sent', r });
    }
    for (const d of st.drafts) {
      const key = 'd-' + d.id;
      out.push({ key, kind: 'draft', at: d.at, from: (d.to || []).length ? 'An: ' + d.to.map((t) => Mail.tok(t).l).join(', ') : 'Noch kein Empfänger', fromSub: '', av: Mail.av({ g: 'ext', ic: 'pencil' }), subj: d.s || '(Kein Betreff)', prev: d.x || '', unread: false, star: false, imp: !!d.imp, folder: 'draft', d });
    }
    return out;
  },
  find(key) { return Mail.items().find((it) => it.key === key) || null; },
  unread() { try { return Mail.items().filter((it) => it.folder === 'in' && it.unread).length; } catch (e) { return 0; } },
  match(it) {
    const q = Mail.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const s = [it.from, it.fromSub, it.subj, it.prev].join(' ').toLowerCase();
    return q.every((w) => s.includes(w));
  },
  markRead(it, on = true) {
    if (it.kind === 'team') { const st = Mail.st(); if (on) { if (st.read[it.m.id]) return false; st.read[it.m.id] = Date.now(); } else delete st.read[it.m.id]; }
    else if (it.kind === 'kids') { if (!!it.x.seen === on) return false; it.x.seen = on; }
    else return false;
    save();
    return true;
  },
  // Neue E-Mails aus dem Team-Abgleich melden (Inhalt bleibt privat – nur der Absender wird genannt)
  notifyNew(list) {
    if (!list.length) return;
    const by = list[list.length - 1].by;
    const who = memberFull(by) || teamMemberName(by, true);
    notifyNow(list.length > 1 ? 'Schul-Mail' : `E-Mail von ${who}`, list.length > 1 ? `${list.length} neue E-Mails` : 'Neue E-Mail', list.length > 1 ? '/mail' : '/mail/t-' + list[0].id);
    if (typeof navBadges === 'function') navBadges();
  },
  async decryptAll() {
    if (!Mail.teamOn() || typeof ChatCrypto === 'undefined') return false;
    let any = false;
    for (const m of Mail.tm()) {
      if (!Mail.forMe(m) && m.by !== S.team.me) continue;
      if (Mail.plain(m) !== undefined) continue;
      await ChatCrypto.decrypt(m);
      any = true;
    }
    return any;
  },

  // ---------------------------------------------------------------- Anzeige
  row(it) {
    const s = [it.from, it.fromSub, it.subj, it.prev].join(' ').toLowerCase();
    const go = it.kind === 'draft' ? `data-act="ml-draft" data-id="${it.key}"` : `data-nav="/mail/${it.key}"`;
    return `<div class="ml-row ${it.unread ? 'unread' : ''}" ${go} data-s="${esc(s)}">${it.av}<div class="ml-main">
      <div class="ml-top ${it.tag ? 'has-sub' : ''}"><b class="ml-from">${esc(it.from)}</b>${it.tag ? `<span class="ml-fsub">${esc(it.tag)}</span>` : ''}<small class="ml-time">${esc(chatTime(it.at))}</small></div>
      <div class="ml-subj">${it.imp ? icon('flag', 'ml-imp') : ''}${it.lock ? icon('lock', 'ml-lock') : ''}<span>${esc(it.subj)}</span></div>
      ${it.prev ? `<div class="ml-prev">${esc(String(it.prev).replace(/\s+/g, ' ').trim().replace(/^(.{150}\S*)\s.*$/, '$1 …'))}</div>` : ''}</div>
      ${it.kind === 'draft' ? '' : `<button class="ml-star ${it.star ? 'on' : ''}" data-act="ml-star" data-id="${it.key}" aria-label="${it.star ? 'Markierung entfernen' : 'Markieren'}" aria-pressed="${it.star}">${icon('star')}</button>`}</div>`;
  },
  when(ms) { return new Date(ms).toLocaleString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); },
  view(it) {
    let to = '';
    let body = '';
    if (it.kind === 'team') {
      const p = it.p;
      if (p === undefined) body = `<div class="ml-wait">${icon('lock')}<span>Wird entschlüsselt …</span></div>`;
      else if (!p) body = `<div class="banner warn">${icon('triangle-alert')}<div>Diese E-Mail kann auf diesem Gerät nicht geöffnet werden. Sie wurde für einen anderen Schlüssel verschlüsselt.</div></div>`;
      else {
        to = (p.all ? ['Ganzes Kollegium'] : (p.to || []).map((id) => (id === S.team.me ? 'dich' : memberFull(id) || teamMemberName(id, true)))).join(', ');
        body = `<div class="ml-text">${linkify(p.x || '')}</div>${p._verified ? '' : `<p class="muted small ml-note">${icon('triangle-alert')}<span>Der Absender konnte nicht bestätigt werden.</span></p>`}`;
      }
    } else if (it.kind === 'kids') {
      const x = it.x;
      to = 'dich';
      if (it.ex) {
        body = `<div class="card ml-ex"><dl class="kv">
          <dt>Fehlt</dt><dd>${esc(excuseRange(x))}${x.periods ? ' · ' + esc(x.periods) : ''}</dd>
          ${x.reason ? `<dt>Grund</dt><dd>${esc(EXCUSE_REASONS[x.reason] || x.reason)}</dd>` : ''}
          ${x.note ? `<dt>Nachricht</dt><dd>${nl2br(x.note)}</dd>` : ''}</dl></div>
          ${x.applied ? `<div class="banner ok">${icon('circle-check')}<div>Im Klassenbuch als <b>entschuldigt</b> eingetragen.</div></div>` : `<button class="btn btn-primary btn-block" data-act="kx-apply" data-id="${x.id}">${icon('user-check')}Als entschuldigt eintragen</button>`}`;
      } else body = `<div class="ml-text">${linkify(x.note || '')}</div>`;
      body += `<p class="muted small ml-note">${icon('smile')}<span>Gesendet mit ${KIDS_NAME} – verschlüsselt, nur du kannst sie öffnen.</span></p>`;
    } else if (it.kind === 'sent') {
      const r = it.r;
      to = (r.labels || []).join(', ');
      const how = [];
      if (r.team) how.push(`${icon('lock')}Kollegium: verschlüsselt über den Team-Abgleich${r.missing && r.missing.length ? ` – ${esc(r.missing.map((id) => teamMemberName(id, true)).join(', '))} ${r.missing.length === 1 ? 'hat' : 'haben'} noch keinen Schlüssel` : ''}`);
      if (Object.keys(r.kids || {}).length) how.push(`${icon('smile')}Kinder und Eltern: über ${KIDS_NAME}`);
      if ((r.ext || []).length) how.push(`${icon('at-sign')}${esc(r.ext.join(', '))}: über dein E-Mail-Programm`);
      body = `<div class="ml-text">${linkify(r.x || '')}</div>${how.length ? `<div class="ml-how">${how.map((h) => `<span>${h}</span>`).join('')}</div>` : ''}
        ${Object.keys(r.kids || {}).length ? `<button class="btn btn-soft btn-block" data-act="ml-kids-again" data-id="${it.key}">${icon('share-2')}Nochmal an die Kinder teilen</button>` : ''}`;
    } else if (it.kind === 'kmsg') {
      to = it.from.replace(/^An: /, '');
      body = `<div class="ml-text">${linkify(it.m.x || '')}</div><p class="muted small ml-note">${icon('smile')}<span>Gesendet über ${KIDS_NAME}${it.m.via ? ' (' + esc({ auto: 'automatisch', link: 'als Link', mail: 'per E-Mail', qr: 'per QR-Code' }[it.m.via] || it.m.via) + ')' : ''}.</span></p>`;
    }
    return `<article class="ml-read">
      <div class="ml-hrow"><h2 class="ml-h">${it.imp ? `<span class="badge red ml-impb">${icon('flag')}Wichtig</span>` : ''}${esc(it.subj)}</h2><button class="ml-star big ${it.star ? 'on' : ''}" data-act="ml-star" data-id="${it.key}" aria-label="${it.star ? 'Markierung entfernen' : 'Markieren'}" aria-pressed="${it.star}">${icon('star')}</button></div>
      <div class="ml-meta">${it.av}<div class="ml-mm"><b>${esc(it.kind === 'sent' || it.kind === 'kmsg' ? 'Du' : it.from)}</b>${it.fromSub && it.kind !== 'sent' && it.kind !== 'kmsg' ? `<span>${esc(it.fromSub)}</span>` : ''}${to ? `<span class="ml-to">an ${esc(to)}</span>` : ''}</div><small class="ml-date">${esc(Mail.when(it.at))}</small></div>
      ${body}</article>`;
  },
  acts(it) {
    if (it.kind === 'draft') return '';
    const b = (act, ic, l, extra = '') => `<button class="ml-act" data-act="${act}" data-id="${it.key}" ${extra}>${icon(ic)}<span>${l}</span></button>`;
    const out = [];
    if (it.kind === 'team' && it.p) {
      out.push(b('ml-reply', 'reply', 'Antworten'));
      if (it.p.all || (it.p.to || []).filter((id) => id !== S.team.me).length) out.push(b('ml-reply-all', 'reply-all', 'Allen antworten'));
    }
    if (it.kind === 'kids') out.push(b('ml-reply', 'reply', 'Antworten'));
    if (it.kind !== 'team' || it.p) out.push(b('ml-fwd', 'forward', 'Weiterleiten'));
    return out.length ? `<div class="ml-acts">${out.join('')}</div>` : '';
  },

  // ---------------------------------------------------------------- Schreiben
  quote(it) {
    const txt = it.kind === 'team' ? (it.p && it.p.x) || '' : it.kind === 'kids' ? it.x.note || '' : (it.r && it.r.x) || (it.m && it.m.x) || '';
    return `\n\n— Am ${Mail.when(it.at)} schrieb ${it.kind === 'sent' || it.kind === 'kmsg' ? 'ich' : it.from}:\n${String(txt).split('\n').map((l) => '> ' + l).join('\n')}`;
  },
  re(s, pre) { const t = String(s || '').replace(/^((re|aw|fwd|wg):\s*)+/i, ''); return `${pre}: ${t}`.slice(0, 160); },
  reply(it, all) {
    let to = [];
    if (it.kind === 'team') {
      to = ['m:' + it.m.by];
      if (all && it.p) {
        if (it.p.all) to = ['all'];
        else (it.p.to || []).forEach((id) => { if (id !== S.team.me && !to.includes('m:' + id)) to.push('m:' + id); });
      }
    } else if (it.kind === 'kids') {
      const x = it.x;
      const k = KidsHub.cls(x.classId);
      if (!k || !k.students[x.sid]) { UI.toast('Dieses Kind ist nicht mehr mit Schulplan Kids verbunden', { type: 'err', ms: 4500 }); return; }
      const parent = x.ro === 'eltern' || (x.ro !== 'kind' && it.ex);
      to = [`s:${x.classId}:${x.sid}:${parent ? 'e' : 'k'}`];
    }
    Mail.compose({ to, s: Mail.re(it.subj, 'Re'), x: Mail.quote(it), title: 'Antworten', focus: 'x' });
  },
  forward(it) {
    const txt = it.kind === 'team' ? (it.p && it.p.x) || '' : it.kind === 'kids' ? it.x.note || '' : (it.r && it.r.x) || (it.m && it.m.x) || '';
    const head = `\n\n— Weitergeleitete E-Mail —\nVon: ${it.kind === 'sent' || it.kind === 'kmsg' ? 'mir' : it.from}\nDatum: ${Mail.when(it.at)}\nBetreff: ${it.subj}\n\n`;
    Mail.compose({ to: [], s: Mail.re(it.subj, 'WG'), x: head + txt, title: 'Weiterleiten', focus: 'to' });
  },
  chips(c) {
    return c.to.map((t) => { const d = Mail.tok(t); return `<span class="mlc-chip" style="--gc:${MAIL_GROUP[d.g] || MAIL_GROUP.ext}">${icon(d.ic)}<span>${esc(d.l)}</span><button type="button" data-x="rm" data-t="${esc(t)}" aria-label="${esc(d.l)} entfernen">${icon('x')}</button></span>`; }).join('');
  },
  how(c) {
    const g = new Set(c.to.map((t) => Mail.tok(t).g));
    const out = [];
    if (g.has('team')) out.push(`${icon('lock')}<span><b>Kollegium:</b> Ende-zu-Ende verschlüsselt über den Team-Abgleich${typeof Sync !== 'undefined' && Sync.connected() ? ' – kommt gleich an' : ' – kommt beim nächsten Abgleich an'}.</span>`);
    if (g.has('kids') || g.has('eltern')) out.push(`${icon('smile')}<span><b>Kinder und Eltern:</b> über ${KIDS_NAME}${typeof KidsFeed !== 'undefined' && KidsFeed.link() ? ' – automatisch, dazu als Link zum Teilen' : ' – danach teilst du den Link, z. B. in WhatsApp oder per E-Mail an die Eltern'}.</span>`);
    if (g.has('ext')) out.push(`${icon('at-sign')}<span><b>Andere Adressen:</b> über dein E-Mail-Programm.</span>`);
    return out.map((h) => `<div class="mlc-howi">${h}</div>`).join('');
  },
  compose(o = {}) {
    if (Mail.cmp) Mail.cmp.close();
    const st = Mail.st();
    const c = { id: o.draft || '', to: [...new Set(o.to || [])], s: o.s || '', x: o.x || '', imp: !!o.imp };
    let done = false;
    let el = null;
    const read = () => {
      if (!el) return;
      c.s = el.querySelector('#mlc-s').value;
      c.x = el.querySelector('#mlc-x').value;
      c.imp = el.querySelector('#mlc-imp').checked;
    };
    const m = UI.open({
      title: o.title || 'Neue E-Mail', full: true, cls: 'ml-cmp',
      body: `<div class="mlc">
        <div class="mlc-row mlc-to"><span class="mlc-l">An</span><div class="mlc-box" id="mlc-box"><span id="mlc-chips" class="mlc-chips"></span><input id="mlc-in" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="next" placeholder="Name, Klasse oder E-Mail" aria-label="Empfänger"></div>
          <button type="button" class="mlc-add" data-x="pick" aria-label="Empfänger auswählen">${icon('user-plus')}</button></div>
        <div class="mlc-sugg" id="mlc-sugg" hidden></div>
        <div class="mlc-row"><span class="mlc-l">Betreff</span><input id="mlc-s" maxlength="160" autocomplete="off" value="${esc(c.s)}" aria-label="Betreff"></div>
        <textarea id="mlc-x" class="mlc-x" placeholder="Schreib deine Nachricht …" aria-label="Nachricht">${esc(c.x)}</textarea>
        <label class="mlc-imp"><input type="checkbox" id="mlc-imp" ${c.imp ? 'checked' : ''}>${icon('flag')}<span>Als wichtig markieren</span></label>
        <div class="mlc-how" id="mlc-how"></div>
      </div>`,
      foot: `<button class="btn btn-ghost mlc-del" data-x="discard" aria-label="Verwerfen" title="Verwerfen">${icon('trash-2')}</button><span class="sp"></span><button class="btn btn-soft" data-x="draft">${icon('pencil')}Entwurf</button><button class="btn btn-primary" data-x="send">${icon('send-horizontal')}Senden</button>`,
      onClose: () => {
        Mail.cmp = null;
        if (done) return;
        read();
        if (!c.to.length && !c.s.trim() && !c.x.trim()) return;
        Mail.saveDraft(c);
        UI.toast('Als Entwurf gespeichert');
        if (App.path.startsWith('/mail')) App.refresh();
      },
      onMount: (sheet, mm) => {
        el = sheet;
        const inp = sheet.querySelector('#mlc-in');
        const sugg = sheet.querySelector('#mlc-sugg');
        let hits = [];
        const draw = () => {
          sheet.querySelector('#mlc-chips').innerHTML = Mail.chips(c);
          sheet.querySelector('#mlc-how').innerHTML = Mail.how(c);
          inp.placeholder = c.to.length ? 'Weitere …' : 'Name, Klasse oder E-Mail';
        };
        const showSugg = () => {
          hits = Mail.suggest(inp.value, c.to);
          sugg.hidden = !hits.length;
          sugg.innerHTML = hits.map((d, i) => `<button type="button" class="mlc-s ${i ? '' : 'first'}" data-x="add" data-t="${esc(d.tok)}">${Mail.av(d)}<span class="mlc-sm"><b>${esc(d.l)}</b>${d.sub ? `<small>${esc(d.sub)}</small>` : ''}</span></button>`).join('');
        };
        const add = (t) => { if (t && !c.to.includes(t)) c.to.push(t); inp.value = ''; showSugg(); draw(); };
        // Eingetippte Adresse übernehmen (Enter, Komma, Senden)
        const commit = () => {
          const v = inp.value.trim().replace(/[,;]+$/, '');
          if (!v) return true;
          if (hits.length) { add(hits[0].tok); return true; }
          const e = Mail.emailOf(v);
          if (e) { add('x:' + e); return true; }
          return false;
        };
        inp.addEventListener('input', showSugg);
        inp.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ',' || e.key === ';') {
            if (!inp.value.trim()) return;
            e.preventDefault();
            if (!commit()) UI.toast('Kein Empfänger gefunden – wähle aus der Liste oder gib eine E-Mail-Adresse ein', { type: 'err', ms: 4000 });
          } else if (e.key === 'Backspace' && !inp.value && c.to.length) { c.to.pop(); draw(); }
        });
        inp.addEventListener('blur', () => setTimeout(() => { if (!sheet.contains(document.activeElement)) sugg.hidden = true; }, 150));
        sheet.addEventListener('click', async (e) => {
          const b = e.target.closest('[data-x]');
          if (!b) { if (e.target.closest('#mlc-box')) inp.focus(); return; }
          const x = b.dataset.x;
          if (x === 'rm') { c.to = c.to.filter((t) => t !== b.dataset.t); draw(); }
          else if (x === 'add') { add(b.dataset.t); inp.focus(); }
          else if (x === 'pick') { const r = await Mail.pick(c.to); if (r) { c.to = r; draw(); } }
          else if (x === 'draft') mm.close();
          else if (x === 'discard') {
            read();
            if ((c.s.trim() || c.x.trim()) && !(await UI.confirm('Diese E-Mail verwerfen?', { title: 'Verwerfen', danger: true, ok: 'Verwerfen' }))) return;
            done = true;
            if (c.id) { st.drafts = st.drafts.filter((d) => d.id !== c.id); save(); }
            mm.close();
            if (App.path.startsWith('/mail')) App.refresh();
          } else if (x === 'send') {
            if (!commit()) { UI.toast(`„${inp.value.trim()}“ ist kein Empfänger – wähle aus der Liste oder gib eine E-Mail-Adresse ein`, { type: 'err', ms: 4500 }); inp.focus(); return; }
            read();
            b.disabled = true;
            let ok = false;
            try { ok = await Mail.send(c); } catch (err) { console.error(err); UI.toast('Die E-Mail konnte nicht gesendet werden', { type: 'err' }); }
            b.disabled = false;
            if (!ok) return;
            done = true;
            mm.close();
          }
        });
        draw();
        setTimeout(() => {
          const f = o.focus === 'x' ? sheet.querySelector('#mlc-x') : !c.to.length ? inp : !c.s ? sheet.querySelector('#mlc-s') : sheet.querySelector('#mlc-x');
          if (f) { f.focus(); if (f.id === 'mlc-x') try { f.setSelectionRange(0, 0); f.scrollTop = 0; } catch (err) { /* egal */ } }
        }, 260);
      },
    });
    Mail.cmp = m;
    return m;
  },
  saveDraft(c) {
    const st = Mail.st();
    const d = { id: c.id || uid(), at: Date.now(), to: c.to.slice(0, 200), s: c.s.slice(0, 160), x: c.x.slice(0, 20000), imp: !!c.imp };
    st.drafts = [d, ...st.drafts.filter((y) => y.id !== d.id)].slice(0, 50);
    save();
    return d;
  },
  // Empfänger auswählen (Kollegium, Klassen, einzelne Kinder und Eltern, andere Adressen)
  pick(cur) {
    return new Promise((res) => {
      const sel = new Set(cur);
      let ok = false;
      const dir = Mail.dir();
      const team = dir.filter((d) => d.g === 'team');
      const row = (d) => `<label class="mlp-row"><input type="checkbox" value="${esc(d.tok)}" ${sel.has(d.tok) ? 'checked' : ''}>${Mail.av(d)}<span class="mlp-m"><b>${esc(d.l)}</b>${d.sub ? `<small>${esc(d.sub)}</small>` : ''}</span><span class="mlp-ck">${icon('check')}</span></label>`;
      const classes = typeof KidsHub !== 'undefined' ? activeClasses().filter((c) => KidsHub.connected(c.id).length) : [];
      let body = `<div class="section-title">${icon('users')}Kollegium</div>`;
      body += team.length ? `<div class="card pad0 mlp-list">${team.map(row).join('')}</div>`
        : `<div class="card mlp-empty"><p>${Mail.teamOn() ? 'In deinem Kollegium ist noch niemand außer dir. Lade Kolleg:innen ein.' : 'Gründe ein Schulteam oder nimm eine Einladung an – dann kannst du deinen Kolleg:innen schreiben.'}</p><button type="button" class="btn btn-soft btn-sm" data-x="team">${icon('users')}Kollegium öffnen</button></div>`;
      body += `<div class="section-title">${icon('smile')}Klassen, Kinder und Eltern</div>`;
      body += classes.length ? classes.map((c) => {
        const all = dir.filter((d) => d.c && d.c.id === c.id && !d.s);
        const one = dir.filter((d) => d.c && d.c.id === c.id && d.s);
        const n = one.filter((d) => sel.has(d.tok)).length;
        return `<div class="card pad0 mlp-list mlp-cls"><div class="mlp-ch" style="--cc:${classColor(c)}">${esc(c.name)}</div>${all.map(row).join('')}<details class="mlp-more" ${n ? 'open' : ''}><summary>${icon('chevron-right')}Einzelne Kinder und Eltern (${KidsHub.connected(c.id).length})</summary>${one.map(row).join('')}</details></div>`;
      }).join('') : `<div class="card mlp-empty"><p>Verbinde Schüler:innen mit ${KIDS_NAME} – dann kannst du Kindern und Eltern hier schreiben.</p><button type="button" class="btn btn-soft btn-sm" data-x="kids">${icon('smile')}${KIDS_NAME} öffnen</button></div>`;
      const ext = [...sel].filter((t) => t.startsWith('x:'));
      body += `<div class="section-title">${icon('at-sign')}Andere E-Mail-Adresse</div><div class="card pad0 mlp-list" id="mlp-ext">${ext.map((t) => row({ tok: t, l: t.slice(2), sub: 'Über dein E-Mail-Programm', g: 'ext', ic: 'at-sign' })).join('')}</div>
        <div class="mlp-add"><input type="email" id="mlp-x" inputmode="email" autocapitalize="off" spellcheck="false" placeholder="name@beispiel.de" aria-label="E-Mail-Adresse"><button type="button" class="btn btn-soft" data-x="addx">${icon('plus')}Hinzufügen</button></div>`;
      const m = UI.open({
        title: 'Empfänger', cls: 'ml-pick', body,
        foot: `<span class="mlp-n" id="mlp-n"></span><span class="sp"></span><button class="btn btn-primary" data-x="ok">${icon('check')}Übernehmen</button>`,
        onClose: () => res(ok ? [...sel] : null),
        onMount: (sheet, mm) => {
          const count = () => { const n = sel.size; sheet.querySelector('#mlp-n').textContent = n ? plural(n, 'Empfänger', 'Empfänger') + ' gewählt' : 'Noch niemand gewählt'; };
          sheet.addEventListener('change', (e) => {
            const cb = e.target.closest('input[type=checkbox]');
            if (!cb) return;
            if (cb.checked) sel.add(cb.value); else sel.delete(cb.value);
            count();
          });
          const addx = () => {
            const inp = sheet.querySelector('#mlp-x');
            const e = Mail.emailOf(inp.value);
            if (!e) { UI.toast('Das ist keine gültige E-Mail-Adresse', { type: 'err' }); inp.focus(); return; }
            const t = 'x:' + e;
            if (!sel.has(t)) { sel.add(t); sheet.querySelector('#mlp-ext').insertAdjacentHTML('beforeend', row({ tok: t, l: e, sub: 'Über dein E-Mail-Programm', g: 'ext', ic: 'at-sign' })); }
            inp.value = '';
            count();
          };
          sheet.querySelector('#mlp-x').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addx(); } });
          sheet.addEventListener('click', (e) => {
            const b = e.target.closest('[data-x]');
            if (!b) return;
            const x = b.dataset.x;
            if (x === 'ok') { ok = true; mm.close(); }
            else if (x === 'addx') addx();
            else if (x === 'team' || x === 'kids') { UI.closeAll(); App.navigate(x === 'team' ? '/team' : '/kids'); }
          });
          count();
        },
      });
    });
  },

  // ---------------------------------------------------------------- Senden
  mailto(to, s, x) {
    const head = `mailto:${to.join(',')}?subject=${encodeURIComponent(s)}&body=`;
    let href = head + encodeURIComponent(x);
    if (href.length > 1900) { Files.copy(x); href = head + encodeURIComponent('Der Text ist kopiert – bitte hier einfügen.'); }
    return href;
  },
  async send(c) {
    const st = Mail.st();
    const toks = [...new Set(c.to)];
    if (!toks.length) { UI.toast('Bitte wähle mindestens einen Empfänger', { type: 'err' }); return false; }
    const s = c.s.trim().replace(/\s+/g, ' ').slice(0, 160);
    const x = c.x.replace(/\s+$/, '').slice(0, 20000);
    if (!s && !x.trim()) { UI.toast('Bitte schreib einen Betreff oder einen Text', { type: 'err' }); return false; }
    const wantTeam = toks.some((t) => t === 'all' || t.startsWith('m:'));
    if (wantTeam && !Mail.teamOn()) { UI.toast('Für E-Mails ans Kollegium brauchst du zuerst ein Schulteam', { type: 'err', ms: 4500 }); return false; }
    const me = Mail.teamOn() ? S.team.me : '';
    let teamIds = toks.includes('all') ? teamMembersAlive().map((m) => m.id) : [];
    toks.filter((t) => t.startsWith('m:')).forEach((t) => teamIds.push(t.slice(2)));
    teamIds = [...new Set(teamIds)].filter((id) => id !== me && memberById(id) && !(S.team.removed || {})[id]);
    if (wantTeam && !teamIds.length) { UI.toast('Im Kollegium ist noch niemand außer dir', { type: 'err' }); return false; }
    // Kinder und Eltern je Klasse
    const plan = {};
    for (const t of toks) {
      const p = t.split(':');
      if (p[0] !== 'c' && p[0] !== 's') continue;
      const g = plan[p[1]] = plan[p[1]] || { k: false, e: false, sk: [], se: [] };
      if (p[0] === 'c') g[p[2] === 'e' ? 'e' : 'k'] = true;
      else (p[3] === 'e' ? g.se : g.sk).push(p[2]);
    }
    const ext = toks.filter((t) => t.startsWith('x:')).map((t) => t.slice(2));
    const rec = { id: c.id || uid(), at: Date.now(), s, x, imp: !!c.imp, to: toks, labels: toks.map((t) => Mail.tok(t).l), team: '', kids: {}, ext };
    if (teamIds.length) {
      if (!(await ChatCrypto.ensureKeys())) { UI.toast('Kein Schulteam', { type: 'err' }); return false; }
      const payload = { s, x, imp: !!c.imp, to: teamIds, all: toks.includes('all') };
      const { enc, missing } = await ChatCrypto.encrypt([...teamIds, me], payload);
      if (!Object.keys(enc.keys).some((id) => id !== me)) { UI.toast('Die Empfänger haben noch keinen Schlüssel – sie müssen Schulplan einmal öffnen und abgleichen', { type: 'err', ms: 6000 }); return false; }
      const tmail = Team.touch({ id: uid(), at: Date.now(), enc });
      Mail.tm().push(tmail);
      ChatCrypto.plain.set(tmail.id + tmail.updatedAt, { ...payload, _verified: true });
      rec.team = tmail.id;
      if (missing.length) rec.missing = missing;
    }
    const kmsgs = {};
    let kidsSkipped = 0;
    for (const [cid, g] of Object.entries(plan)) {
      const k = KidsHub.cls(cid);
      if (!k) { kidsSkipped++; continue; }
      const add = (to, a) => {
        const msg = { id: uid(), ty: 'info', t: s || x.trim().split('\n')[0].slice(0, 80) || 'Nachricht', x, at: Date.now(), ud: '', ut: '', to, a, created: Date.now(), mail: rec.id };
        k.msgs = k.msgs || [];
        k.msgs.unshift(msg);
        (kmsgs[cid] = kmsgs[cid] || []).push(msg.id);
      };
      const sk = g.k ? [] : g.sk.filter((id) => k.students[id]);
      const se = g.e ? [] : g.se.filter((id) => k.students[id]);
      if (g.k) add([], '');
      if (g.e) add([], 'eltern');
      if (sk.length) add(sk, '');
      if (se.length) add(se, 'eltern');
      kidsSkipped += g.sk.length - sk.length + g.se.length - se.length;
    }
    rec.kids = kmsgs;
    st.sent = [rec, ...st.sent.filter((y) => y.id !== rec.id)].slice(0, 300);
    st.drafts = st.drafts.filter((d) => d.id !== rec.id);
    if (teamIds.length) { Team.changed(); if (Sync.connected()) setTimeout(() => Sync.run(true), 600); } else save();
    // Danach: Teilen für die Kinder (je Klasse) und das E-Mail-Programm für andere Adressen
    const steps = [];
    Object.keys(kmsgs).forEach((cid) => steps.push((next) => KidsHub.sendMsg(cid, kmsgs[cid], { onClose: next })));
    if (ext.length) steps.push((next) => { Mail.openMail(Mail.mailto(ext, s, x)); next(); });
    const run = (i) => { if (i < steps.length) steps[i](() => setTimeout(() => run(i + 1), 300)); };
    const parts = [];
    if (teamIds.length) parts.push(Sync.connected() ? 'Ans Kollegium gesendet ✓' : 'Fürs Kollegium gespeichert – kommt beim nächsten Abgleich an');
    if (!parts.length && !steps.length) parts.push('Gesendet ✓');
    if (parts.length) UI.toast(parts.join(' · '), { ms: 3500 });
    if (rec.missing) setTimeout(() => UI.toast(`${rec.missing.map((id) => teamMemberName(id, true)).join(', ')} ${rec.missing.length === 1 ? 'hat' : 'haben'} noch keinen Schlüssel (älteres Schulplan) und kann die E-Mail nicht lesen.`, { ms: 5500 }), 3600);
    if (kidsSkipped) setTimeout(() => UI.toast('Einige Kinder sind nicht mehr mit Schulplan Kids verbunden und bekommen die E-Mail nicht.', { ms: 5000 }), 600);
    setTimeout(() => run(0), 350);
    if (App.path.startsWith('/mail')) setTimeout(() => App.refresh(), 50);
    if (typeof navBadges === 'function') navBadges();
    return true;
  },
};

// ------------------------------------------------------------------ Seiten
App.def('/mail', () => {
  Mail.st();
  // Von außen kommend: Posteingang ohne Suche; zurück aus einer E-Mail: Ordner und Suche bleiben
  if (!(App.view && App.view.mail)) { Mail.folder = 'in'; Mail.q = ''; }
  const f = Mail.folder;
  const all = Mail.items();
  const list = sortBy(all.filter((it) => it.folder === f), (it) => -it.at);
  const count = (v) => all.filter((it) => it.folder === v && (v === 'in' ? it.unread : true)).length;
  let h = `<div class="ml-search">${icon('search')}<input type="search" id="ml-q" data-input="ml-q" placeholder="E-Mails durchsuchen" value="${esc(Mail.q)}" aria-label="E-Mails durchsuchen" autocomplete="off"></div>
    <div class="ml-tabs" role="tablist">${MAIL_FOLDERS.map((x) => { const n = count(x.v); return `<button role="tab" aria-selected="${x.v === f}" class="${x.v === f ? 'on' : ''}" data-act="ml-folder" data-f="${x.v}">${icon(x.i)}<span>${x.l}</span>${n && (x.v === 'in' || x.v === 'draft') ? `<i class="ml-n ${x.v === 'in' ? 'red' : ''}">${n}</i>` : ''}</button>`; }).join('')}</div>`;
  if (f === 'in' && !Mail.q && !Mail.teamOn()) h += `<div class="banner">${icon('users')}<div>Für E-Mails an Kolleg:innen: <a data-nav="/team">Kollegium einrichten</a>. An Klassen, Kinder, Eltern und andere Adressen kannst du gleich schreiben.</div></div>`;
  else if (f === 'in' && !Mail.q && typeof Sync !== 'undefined' && !Sync.connected()) h += `<div class="banner">${icon('refresh-cw')}<div>E-Mails im Kollegium kommen über den <b>Team-Abgleich</b> an. Für automatische Zustellung die gemeinsame <a data-nav="/team">Cloud-Datei</a> verbinden.</div></div>`;
  if (list.length) {
    const q = Mail.q.trim().toLowerCase();
    h += `<div class="card pad0 ml-list">${list.map((it) => Mail.row(it).replace('<div class="ml-row', q && !Mail.match(it) ? '<div hidden class="ml-row' : '<div class="ml-row')).join('')}</div>
      <div class="ml-none" ${q && !list.some((it) => Mail.match(it)) ? '' : 'hidden'}>${UI.empty('mail-search', 'Nichts gefunden.')}</div>`;
  } else {
    const e = { in: ['inbox', 'Dein Posteingang ist leer. Hier landen E-Mails aus dem Kollegium und Nachrichten von Kindern und Eltern aus ' + KIDS_NAME + '.'], sent: ['send', 'Noch nichts gesendet.'], draft: ['pencil', 'Keine Entwürfe.'], arch: ['archive', 'Das Archiv ist leer.'] }[f];
    h += UI.empty(e[0], e[1], f === 'in' || f === 'sent' ? `<button class="btn btn-primary" data-act="ml-new">${icon('pencil')}Neue E-Mail</button>` : '');
  }
  h += `<p class="muted small center ml-foot">${icon('lock')} Im Kollegium Ende-zu-Ende verschlüsselt, an Kinder und Eltern über ${KIDS_NAME} – ohne Server.</p>`;
  return {
    title: 'Schul-Mail', tab: 'more', icon: 'mail', html: h, mail: true,
    fab: { act: 'ml-new', icon: 'pencil', label: 'Neue E-Mail' },
    actions: typeof KidsHub !== 'undefined' ? [{ act: 'kx-paste', icon: 'clipboard-paste', label: 'Nachricht von Kindern oder Eltern einfügen' }] : [],
    mount: () => {
      Mail.decryptAll().then((any) => { if (any && App.path === '/mail' && !UI.stack.length) App.refresh(); });
    },
  };
});

App.def('/mail/:key', (p) => {
  const it = Mail.find(p.key);
  if (!it) return { title: 'Schul-Mail', tab: 'more', icon: 'mail', back: true, mail: true, html: UI.empty('mail', 'Diese E-Mail gibt es nicht mehr.', `<button class="btn" data-nav="/mail">${icon('inbox')}Zum Posteingang</button>`) };
  if (it.kind === 'draft') { setTimeout(() => { App.back(); Mail.compose({ draft: it.d.id, to: it.d.to, s: it.d.s, x: it.d.x, imp: it.d.imp, title: 'Entwurf' }); }, 0); return { title: 'Entwurf', tab: 'more', back: true, mail: true, html: '' }; }
  const actions = [];
  if (it.kind === 'team' || it.kind === 'kids') actions.push({ act: 'ml-unread', id: it.key, icon: 'mail', label: 'Als ungelesen markieren' });
  actions.push({ act: 'ml-arch', id: it.key, icon: it.folder === 'arch' ? 'archive-restore' : 'archive', label: it.folder === 'arch' ? 'Zurücklegen' : 'Archivieren' });
  actions.push({ act: 'ml-del', id: it.key, icon: 'trash-2', label: 'Löschen' });
  return {
    title: it.kind === 'sent' || it.kind === 'kmsg' ? 'Gesendet' : 'E-Mail', tab: 'more', icon: 'mail', back: true, cls: 'ml-page', mail: true,
    html: Mail.view(it) + Mail.acts(it), actions,
    mount: () => {
      if (Mail.markRead(it) && typeof navBadges === 'function') navBadges();
      if (it.kind === 'team' && it.p === undefined) ChatCrypto.decrypt(it.m).then(() => { if (App.path === '/mail/' + it.key && !UI.stack.length) App.refresh(); });
    },
  };
});

// ------------------------------------------------------------------ Aktionen
A['ml-new'] = () => Mail.compose();
A['ml-q'] = (el) => {
  Mail.q = el.value;
  const q = Mail.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  let n = 0;
  document.querySelectorAll('#view .ml-row').forEach((r) => {
    const hit = q.every((w) => (r.dataset.s || '').includes(w));
    r.hidden = !hit;
    if (hit) n++;
  });
  const none = document.querySelector('#view .ml-none');
  if (none) none.hidden = n > 0;
};
A['ml-draft'] = (el) => {
  const d = Mail.st().drafts.find((y) => 'd-' + y.id === el.dataset.id);
  if (d) Mail.compose({ draft: d.id, to: d.to, s: d.s, x: d.x, imp: d.imp, title: 'Entwurf' });
};
A['ml-folder'] = (el) => { Mail.folder = el.dataset.f; App.refresh(); };
A['ml-star'] = (el) => {
  const st = Mail.st();
  const k = el.dataset.id;
  if (st.star[k]) delete st.star[k]; else st.star[k] = Date.now();
  save();
  App.refresh();
};
A['ml-unread'] = (el) => {
  const it = Mail.find(el.dataset.id);
  if (!it) return;
  Mail.markRead(it, false);
  App.back();
  UI.toast('Als ungelesen markiert');
};
A['ml-arch'] = (el) => {
  const st = Mail.st();
  const k = el.dataset.id;
  const was = !!st.arch[k];
  if (was) delete st.arch[k]; else st.arch[k] = Date.now();
  save();
  App.back();
  UI.toast(was ? 'Zurückgelegt' : 'Archiviert', { undo: () => { if (was) st.arch[k] = Date.now(); else delete st.arch[k]; save(); App.refresh(); } });
};
A['ml-del'] = (el) => {
  const st = Mail.st();
  const it = Mail.find(el.dataset.id);
  if (!it) return;
  let undo;
  if (it.kind === 'kids') {
    const i = S.kidsHub.inbox.indexOf(it.x);
    S.kidsHub.inbox.splice(i, 1);
    undo = () => S.kidsHub.inbox.splice(Math.max(0, i), 0, it.x);
  } else if (it.kind === 'sent') {
    st.sent = st.sent.filter((r) => r !== it.r);
    undo = () => { st.sent.push(it.r); st.sent.sort((a, b) => b.at - a.at); };
  } else {
    st.del[it.key] = Date.now();
    undo = () => { delete st.del[it.key]; };
  }
  delete st.star[it.key];
  save();
  App.back();
  UI.toast('E-Mail gelöscht', { undo: () => { undo(); save(); App.refresh(); } });
};
A['ml-reply'] = (el) => { const it = Mail.find(el.dataset.id); if (it) Mail.reply(it, false); };
A['ml-reply-all'] = (el) => { const it = Mail.find(el.dataset.id); if (it) Mail.reply(it, true); };
A['ml-fwd'] = (el) => { const it = Mail.find(el.dataset.id); if (it) Mail.forward(it); };
A['ml-kids-again'] = (el) => {
  const it = Mail.find(el.dataset.id);
  if (!it || !it.r) return;
  const ids = Object.entries(it.r.kids || {}).filter(([cid]) => KidsHub.cls(cid));
  const run = (i) => { if (i < ids.length) KidsHub.sendMsg(ids[i][0], ids[i][1], { onClose: () => setTimeout(() => run(i + 1), 300) }); };
  run(0);
};
