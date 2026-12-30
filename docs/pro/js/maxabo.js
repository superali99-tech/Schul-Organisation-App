/* Schulplan Max als Abo in Schulplan und Schulplan Pro:
   - Zeichen und Funktionsliste von Max,
   - 7 Tage Test, Schlüssel mit Zugangspasswort, Bestellung,
   - Wechsel zwischen der normalen Ansicht (index.html) und der Max-Ansicht (max.html).
   Die Max-Ansicht hat dieselben Daten. Sie entsteht beim Bauen (tools/bundle.js, abo()) und setzt MAX_SHELL. */
'use strict';

// Zeichen von Schulplan Max: M mit farbiger Spitze
const mxLogo = (bg = 'var(--nav)', a = '#fff', v = 'var(--hi)') => `<svg class="mx-logo" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="12" fill="${bg}"/><path d="M11.4 12.2 20 22.5 28.6 12.2" fill="none" stroke="${v}" stroke-width="6.2" stroke-linecap="round" stroke-linejoin="round"/><rect x="8.2" y="9" width="6.4" height="22" rx="3.2" fill="${a}"/><rect x="25.4" y="9" width="6.4" height="22" rx="3.2" fill="${a}"/></svg>`;
// Dasselbe Zeichen als Symbol, z. B. auf der Anmeldeseite
ICONS['max-logo'] = '<g stroke="none"><path d="M3.9 4.9 12 14.5l8.1-9.6" fill="none" stroke="var(--hi)" stroke-width="5.7"/><rect x="1" y="2" width="5.8" height="20" rx="2.9" fill="#fff"/><rect x="17.2" y="2" width="5.8" height="20" rx="2.9" fill="#fff"/></g>';

// Die 24 Funktionen von Max: für die Seite „Schulplan Max“ und den Vergleich
const MAX_FEATURES = [
  { t: 'Neues Aussehen', c: '#52607a', l: [
    { l: 'Startseite aus Kacheln', s: 'Verschieben, vergrößern, färben', i: 'layout-dashboard', nav: '/today' },
    { l: 'Ein Feld für alles', s: 'Suchen und Befehle auf jeder Seite', i: 'search', act: 'mx-cmd' },
    { l: 'Liste und Details nebeneinander', s: 'Am PC und auf dem Tablet quer', i: 'columns-2', nav: '/classes' },
    { l: 'Stunden-Cockpit', s: 'Sitzplan, Anwesenheit und Timer im Vollbild', i: 'gauge', nav: '/mx/cockpit' },
    { l: 'Beamer-Modus', s: 'Eigene Ansicht für die Klasse', i: 'presentation', nav: '/mx/beamer' }] },
  { t: 'Zeit sparen', c: '#5046e0', l: [
    { l: 'Handy und PC gleich', s: 'Verschlüsselt über deine eigene Cloud', i: 'monitor-smartphone', nav: '/mx/sync' },
    { l: 'Automatik', s: 'Legt fertige Briefe und Aufgaben bereit', i: 'zap', nav: '/mx/auto' },
    { l: 'Serienbriefe', s: 'Mit Noten und Fehlzeiten je Kind', i: 'mails', nav: '/mx/briefe' },
    { l: 'Vertretungs-Vorschlag', s: 'Wer in der Stunde frei hat', i: 'user-round-search', nav: '/mx/vertretung' },
    { l: 'Dateien zur Stunde', s: 'Fotos und Dokumente ablegen', i: 'paperclip', nav: '/mx/ablage' }] },
  { t: 'Noten und Zeugnis', c: '#c9410c', l: [
    { l: 'Zeugnis-Assistent', s: 'Die ganze Klasse in einem Rutsch', i: 'scroll-text', nav: '/mx/zeugnis' },
    { l: 'Was wäre, wenn …', s: 'Noten vorausberechnen', i: 'calculator', nav: '/mx/was' },
    { l: 'Noten-Warnung', s: 'Zeigt, bei wem es schlechter wird', i: 'trending-down', nav: '/mx/verlauf' },
    { l: 'Schülerakte', s: 'Zeitleiste für das Elterngespräch', i: 'folder-open', nav: '/mx/akte' },
    { l: 'Ankreuztests', s: 'Mit der Kamera auswerten', i: 'scan-line', nav: '/mx/test' }] },
  { t: 'Unterricht', c: '#1f5fe0', l: [
    { l: 'Jahresplaner', s: 'Verteilt den Stoff und rechnet Ferien ein', i: 'calendar-range', nav: '/mx/jahr' },
    { l: 'Sitzplan mit Regeln', s: 'Zum Beispiel: Ben nicht neben Tim', i: 'armchair', nav: '/mx/sitz' },
    { l: 'Digitale Tafel', s: 'Schreiben, zeichnen, speichern', i: 'pen-tool', nav: '/mx/tafel' },
    { l: 'Ausflugs-Planer', s: 'Kosten, Zimmer und Packliste', i: 'bus', nav: '/mx/ausflug' }] },
  { t: 'Eltern und Kinder', c: '#137338', l: [
    { l: 'Eltern stimmen zu', s: 'Mit Unterschrift in Schulplan Kids', i: 'signature', nav: '/mx/fragen/ja' },
    { l: 'Sprechtag', s: 'Eltern wählen ihren Termin selbst', i: 'calendar-clock', nav: '/mx/sprechtag' },
    { l: 'Umfragen', s: 'Antworten zählen sich von selbst', i: 'vote', nav: '/mx/fragen/wahl' },
    { l: 'Monatsbericht', s: 'Für jedes Kind, fertig zum Senden', i: 'file-heart', nav: '/mx/bericht' },
    { l: 'Lernkarten und Quiz', s: 'Mit Abzeichen in Schulplan Kids', i: 'layers', nav: '/mx/karten' }] },
];

// ------------------------------------------------------------------ Preise
function maxEur(n) { return n.toFixed(2).replace('.', ',') + ' €'; }
const MAX_PLANS = {
  monat: { l: 'Monat', price: MAX_SHOP.price, text: `${maxEur(MAX_SHOP.price)} pro Monat`, contract: `${MAX_SHOP.name} (Abo, ${maxEur(MAX_SHOP.price)} pro Monat)`, run: '1 Monat, verlängert sich jeweils um 1 Monat', end: 'Jederzeit zum Ende des bezahlten Monats, ohne Frist', pay: `Rechnung per E-Mail, Überweisung innerhalb von ${MAX_SHOP.payDays} Tagen, monatlich im Voraus` },
  jahr: { l: 'Jahr', price: MAX_SHOP.year, text: `${maxEur(MAX_SHOP.year)} für 12 Monate`, contract: `${MAX_SHOP.name} (12 Monate, ${maxEur(MAX_SHOP.year)})`, run: '12 Monate, endet von selbst, keine Verlängerung', end: 'Nicht nötig, der Vertrag endet nach 12 Monaten von selbst', pay: `Rechnung per E-Mail, einmalige Überweisung innerhalb von ${MAX_SHOP.payDays} Tagen` },
};
const maxSaved = () => Math.round((12 * MAX_SHOP.price - MAX_SHOP.year) * 100) / 100;

// ------------------------------------------------------------------ Schlüssel prüfen (Max-App und Max-Abo)
// Ergebnis: Eintrag für die Lizenz oder 'invalid' | 'needpass' | 'pass' | 'wait' | 'pro' | 'expired'.
// soft: Der Schlüssel kann auch zu einer anderen Ausgabe gehören, ein falscher zählt nicht als Fehlversuch.
// known(name): Passwort wurde auf diesem Gerät für diese Person schon einmal bestätigt
async function maxKeyCheck(raw, pass, { soft = false, known = null } = {}) {
  const no = (r) => { MaxTry.fail(); return MaxTry.left() ? 'wait' : r; }, at = new Date().toISOString(), pw = String(pass || '').trim();
  if (!soft && MaxTry.left()) return 'wait';
  if (!/^\s*SPP1-/i.test(raw)) {
    if (!(await masterKeyIs('max', raw))) return soft ? 'invalid' : no('invalid');
    if (MaxTry.left()) return 'wait';
    if (!pw) return 'needpass';
    if (!(await maxPassIs(pw, MAX_PASS, raw))) return no('pass');
    MaxTry.set(null);
    return { ok: true, master: true, key: '', name: '', no: '', until: '', at };
  }
  const p = await Pro.verify(raw);
  if (!p) return soft ? 'invalid' : no('invalid');
  if (p.payload.p !== 'max') return 'pro';
  if (p.payload.u < today()) return 'expired';
  if (p.payload.z && !(known && known(p.payload.n || ''))) {
    if (MaxTry.left()) return 'wait';
    if (!pw) return 'needpass';
    if (!(await maxPassIs(pw, p.payload.z))) return no('pass');
  }
  MaxTry.set(null);
  return { ok: true, master: false, key: p.key, name: p.payload.n || '', no: p.payload.no || '', until: p.payload.u, at };
}
const maxKeyError = (r) => ({ wait: MaxTry.text(), needpass: 'Bitte gib auch das Zugangspasswort ein.', pass: 'Das Zugangspasswort stimmt nicht. Achte auf Groß- und Kleinschreibung.', pro: 'Das ist ein Schlüssel für Schulplan Pro. Schulplan Max braucht einen eigenen Schlüssel.', expired: 'Dieser Schlüssel ist abgelaufen. Bitte nimm den aktuellen Schlüssel.' }[r] || 'Dieser Schlüssel ist ungültig. Prüfe bitte die Schreibweise.');

// ------------------------------------------------------------------ Status, Test, Schlüssel und Wechsel der Ansicht
const MaxAbo = {
  failed: false, // Max-Ansicht ist in dieser Sitzung nicht gestartet
  avail() { return typeof EDITION !== 'undefined' && (EDITION === 'full' || EDITION === 'pro'); },
  // S.settings.maxAbo: { ok, master, key, name, no, until, at, trialStart, trialEnd, order, cancel, withdraw, view: 'normal', hello, was }
  st() { if (!S.settings.maxAbo || typeof S.settings.maxAbo !== 'object') S.settings.maxAbo = {}; return S.settings.maxAbo; },
  get() { return (S && S.settings && S.settings.maxAbo) || {}; },
  trialActive() { const p = MaxAbo.get(); return MaxAbo.avail() && !!(p.trialEnd && today() < p.trialEnd); },
  trialLeft() { const p = MaxAbo.get(); return p.trialEnd ? Math.max(0, daysBetween(today(), p.trialEnd)) : 0; },
  keyActive() { const p = MaxAbo.get(); return MaxAbo.avail() && !!(p.ok && (p.master || (p.until && today() <= p.until))); },
  active() { return MaxAbo.keyActive() || MaxAbo.trialActive(); },
  status() { const p = MaxAbo.get(); return MaxAbo.keyActive() ? 'on' : MaxAbo.trialActive() ? 'trial' : p.ok && p.until ? 'expired' : p.trialEnd ? 'ended' : 'none'; },
  label() {
    const p = MaxAbo.get();
    return { on: p.master ? 'Dauerhaft aktiv' : `Bezahlt bis ${fmtD(p.until)}`, trial: `Test: noch ${plural(MaxAbo.trialLeft(), 'Tag', 'Tage')}`, expired: `Abgelaufen am ${fmtD(p.until)}`, ended: 'Testphase beendet', none: `${MAX_SHOP.trialDays} Tage kostenlos testen` }[MaxAbo.status()];
  },
  startTrial() {
    const p = MaxAbo.st();
    if (p.trialEnd) { UI.toast('Die Testphase wurde auf diesem Gerät schon genutzt', { type: 'err' }); return; }
    p.trialStart = today(); p.trialEnd = addDays(today(), MAX_SHOP.trialDays);
    save(); Native.call('vibrate', 60);
    MaxAbo.started();
  },
  endTrial() { const p = MaxAbo.st(); if (MaxAbo.trialActive()) { p.trialEnd = today(); delete p.hello; save(); if (mxShell()) MaxAbo.go(false, '/max'); else { Pro.apply(); App.refresh(); } } },
  // Gehört dieser Schlüssel zu Schulplan Max?
  async isKey(raw) { if (/^\s*SPP1-/i.test(raw)) { const p = await Pro.verify(raw); return !!(p && p.payload.p === 'max'); } return masterKeyIs('max', raw); },
  async activate(raw, pass, soft) {
    if (!String(raw || '').trim()) return 'empty';
    const cur = MaxAbo.get(), r = await maxKeyCheck(raw, pass, { soft, known: (n) => !!(cur.ok && cur.key && n && n === cur.name) });
    if (typeof r === 'string') return r;
    const p = MaxAbo.st(), was = MaxAbo.active();
    Object.assign(p, r); delete p.view; delete p.was; if (!was) p.hello = 1;
    save(); Pro.apply();
    return 'ok';
  },
  async recheck() {
    const p = MaxAbo.get();
    if (!p.ok || !p.key || p.master) return;
    const k = await Pro.verify(p.key);
    if (!k || k.payload.p !== 'max' || k.payload.u !== p.until) { p.ok = false; save(); if (!MaxAbo.check()) App.refresh(); }
  },

  // ---------------------------------------------------------------- Normale Ansicht oder Max-Ansicht
  K: location.pathname.replace(/[^/]*$/, ''), // je App (Ordner) getrennt
  flag(on) { try { if (on) localStorage.setItem('sp-shell:' + MaxAbo.K, 'max'); else localStorage.removeItem('sp-shell:' + MaxAbo.K); } catch (e) { /* egal */ } Native.call('setShell', on ? 'max' : ''); },
  // Zählt Starts der Max-Ansicht, die nicht durchgelaufen sind (max.html erhöht, ein guter Start setzt zurück)
  tries(set) { const k = 'sp-shell-try:' + MaxAbo.K; try { if (set === 0) localStorage.removeItem(k); return Number(localStorage.getItem(k)) || 0; } catch (e) { return 0; } },
  ready() { return mxShell() || !!window.MAX_READY; },
  want() { return MaxAbo.active() && MaxAbo.get().view !== 'normal' && MaxAbo.ready(); },
  // Passt die geöffnete Seite zum Abo? true = die Seite wechselt gerade
  check() {
    if (window.SP_GO) return true;
    if (!S || !MaxAbo.avail()) return false;
    if (mxShell()) {
      if (MaxAbo.want()) return false;
      const p = MaxAbo.st(), s = MaxAbo.status();
      if (s === 'expired' || s === 'ended') { p.was = s; delete p.hello; }
      MaxAbo.go(false); return true;
    }
    if (/[?&]max=aus/.test(location.search)) { MaxAbo.failed = true; try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { /* egal */ } }
    if (!MaxAbo.want() || MaxAbo.failed || MaxAbo.tries() >= 3) { if (MaxAbo.want()) MaxAbo.failed = true; MaxAbo.flag(false); return false; }
    MaxAbo.go(true); return true;
  },
  go(on, path) {
    if (window.SP_GO) return;
    Store.save.flush(); MaxAbo.flag(on); window.SP_GO = 1;
    const o = document.createElement('div'); o.className = 'mxa-go'; o.setAttribute('role', 'status');
    o.innerHTML = on ? `${mxLogo('#272d35', '#fff', '#ffd23f')}<span>Schulplan Max wird geladen</span>` : '<span>Normale Ansicht wird geladen</span>';
    document.body.appendChild(o);
    setTimeout(() => location.replace((on ? 'max.html' : 'index.html') + location.search.replace(/[?&]max=aus/, '') + (path ? '#' + path : location.hash)), 30);
  },
  // Von Hand wechseln (Knopf auf der Seite „Schulplan Max“)
  view(max) {
    const p = MaxAbo.st();
    if (max) delete p.view; else p.view = 'normal';
    MaxAbo.failed = false; MaxAbo.tries(0); save();
    if (max && !MaxAbo.ready()) { UI.toast('Die Max-Ansicht ist in dieser Ausgabe nicht enthalten', { type: 'err' }); return; }
    if (max !== mxShell()) MaxAbo.go(max, '/today');
  },
  // Nach dem Freischalten: gleich in die Max-Ansicht
  started() {
    const p = MaxAbo.st(); delete p.view; delete p.was; p.hello = 1; save();
    if (mxShell()) { delete p.hello; save(); App.refresh(); UI.toast('Schulplan Max ist freigeschaltet ✓'); return; }
    MaxAbo.failed = false; MaxAbo.tries(0);
    if (MaxAbo.ready()) MaxAbo.go(true, '/today'); else { Pro.apply(); App.refresh(); UI.toast('Schulplan Max ist freigeschaltet ✓'); }
  },
  // Einmaliger Hinweis nach dem Start: Willkommen in Max oder zurück in der normalen Ansicht
  note() {
    if (!S || !MaxAbo.avail() || !S.settings.maxAbo) return false;
    const p = MaxAbo.st(), close = (el, m) => el.querySelector('[data-x="ok"]').addEventListener('click', () => m.close());
    if (mxShell() && p.hello) {
      delete p.hello; save();
      UI.open({ title: 'Willkommen bei Schulplan Max', body: `<p class="text2" style="margin-top:0">Alles, was du schon eingetragen hast, ist da. Das hier ist neu:</p><ul class="upd-notes">
          <li>${icon('check')}<span>Die Startseite besteht aus Kacheln. Du kannst sie verschieben, vergrößern und färben.</span></li>
          <li>${icon('check')}<span>Mit der Lupe suchst du und gibst Befehle, auf jeder Seite.</span></li>
          <li>${icon('check')}<span>Alle Max-Funktionen und den Weg zurück zur normalen Ansicht findest du unter „Mehr“ bei „Schulplan Max“.</span></li></ul>
          ${MaxAbo.status() === 'trial' ? `<p class="text2">Dein Test läuft bis ${esc(fmtDL(addDays(p.trialEnd, -1)))} und endet von selbst.</p>` : ''}`,
        foot: '<span class="sp"></span><button class="btn btn-primary" data-x="ok">Los geht’s</button>', onMount: close });
      return true;
    }
    if (!mxShell() && p.was) {
      const t = p.was === 'ended'; delete p.was; save();
      UI.open({ title: t ? 'Dein Max-Test ist vorbei' : 'Schulplan Max ist abgelaufen', body: `<p class="text2" style="margin-top:0">Du siehst wieder die normale Ansicht. Alle Daten sind noch da, auch die aus den Max-Funktionen. ${t ? 'Es entstehen keine Kosten.' : 'Mit dem neuen Schlüssel geht es genau dort weiter.'}</p>`,
        foot: '<button class="btn btn-ghost" data-x="ok">Schließen</button><span class="sp"></span><button class="btn btn-primary" data-x="go">Schulplan Max ansehen</button>',
        onMount: (el, m) => { close(el, m); el.querySelector('[data-x="go"]').addEventListener('click', () => { m.close(); App.navigate('/max'); }); } });
      return true;
    }
    if (MaxAbo.failed) UI.toast('Die Max-Ansicht konnte nicht starten. Du siehst die normale Ansicht.', { type: 'err', ms: 5000 });
    return false;
  },

  // ---------------------------------------------------------------- Einstiege in der normalen Ansicht
  badge() { const s = MaxAbo.status(); return s === 'on' || s === 'trial' ? '<span class="badge mxa-b">Max</span>' : s === 'none' ? '<span class="badge acc">Testen</span>' : ''; },
  settingsItem() {
    if (!MaxAbo.avail() || mxShell()) return '';
    return `<div class="li" data-nav="/max"><div class="li-ic mxa-li">${mxLogo('#14181d', '#fff', '#ffd23f')}</div><div class="li-main"><div class="li-t">${MAX_SHOP.name}</div><div class="li-s">${esc(MaxAbo.status() === 'none' ? `Neues Aussehen und 24 Funktionen · ${MAX_SHOP.trialDays} Tage gratis testen` : MaxAbo.label())}</div></div>${MaxAbo.badge() || icon('chevron-right', 'chev')}</div>`;
  },
  tile() {
    if (!MaxAbo.avail() || mxShell()) return '';
    return `<button class="mf mxa-tile" data-nav="/max">${mxLogo('#272d35', '#fff', '#ffd23f')}<span class="sp"><b>${MAX_SHOP.name}</b><small>${esc(MaxAbo.status() === 'none' ? `Neues Aussehen und 24 Funktionen. ${MAX_SHOP.trialDays} Tage gratis` : MaxAbo.label())}</small></span>${icon('chevron-right')}</button>`;
  },
  card() {
    if (!MaxAbo.avail() || mxShell()) return '';
    return `<div class="card pro-appcard mxa-card"><div class="pro-appcard-ic">${mxLogo('#14181d', '#fff', '#ffd23f')}</div><div class="sp"><b>Noch mehr: ${MAX_SHOP.name}</b><span>Komplett neues Aussehen, 24 Funktionen, die es nur dort gibt, und alles aus Pro. Mit denselben Daten.</span><button class="btn btn-soft btn-sm" data-nav="/max">${icon('arrow-right')}Schulplan Max ansehen</button></div></div>`;
  },

  // ---------------------------------------------------------------- Verträge (Kündigen und Widerrufen)
  // Alle Verträge zur Auswahl; vorgewählt ist der, um den es wahrscheinlich geht
  pick: '',
  contracts() { return [{ v: 'pro', l: `${PRO_SHOP.name} (Abo, ${proPriceText()})` }, { v: 'monat', l: MAX_PLANS.monat.contract }, { v: 'jahr', l: MAX_PLANS.jahr.contract }, { v: 'x', l: 'Anderer Vertrag' }]; },
  preset() {
    const m = MaxAbo.avail() ? MaxAbo.get() : {};
    if (typeof edMax === 'function' && edMax()) return 'x';
    if (MaxAbo.pick === 'max' || (m.order && !(Pro.avail() && Pro.st().order))) return m.order && m.order.plan === 'jahr' ? 'jahr' : 'monat';
    return 'pro';
  },
  contractField() {
    const c = MaxAbo.preset();
    return `<label class="field"><span>Vertrag *</span><select name="ct">${MaxAbo.contracts().map((o) => `<option value="${o.v}" ${o.v === c ? 'selected' : ''}>${esc(o.l)}</option>`).join('')}</select></label>
      <label class="field" data-ct-x ${c === 'x' ? '' : 'hidden'}><span>Bezeichnung des Vertrags *</span><input name="contract" value="${edMax() ? 'Schulplan Max (App)' : ''}" placeholder="z. B. Schulplan Max (App)"></label>`;
  },
  contractOf(f) { const v = f.ct.value; return { v, name: v === 'x' ? f.contract.value.trim() : MaxAbo.contracts().find((o) => o.v === v).l, max: v === 'monat' || v === 'jahr' || /max/i.test(v === 'x' ? f.contract.value : ''), short: v === 'pro' ? PRO_SHOP.name : v === 'x' ? f.contract.value.trim() : MAX_SHOP.name }; },
  // Angaben zur Person: vom Vertrag, der gerade gewählt ist
  who(v) { const p = v === 'pro' ? (Pro.avail() ? Pro.st() : {}) : MaxAbo.avail() ? MaxAbo.get() : edMax() ? ProLicense.st() : {}, o = p.order || {}; return { name: o.name || p.name || '', email: o.email || '', no: p.no || '', at: o.at ? new Date(o.at).toISOString().slice(0, 10) : '' }; },
};

// Zeichen und Aufräumen gelten auch in der normalen Ansicht; die Max-Ansicht setzt eigene Fassungen
App.onForget = () => MxKeep.forget();
App.onWipe = () => {
  if (!MaxAbo.avail() || !S.max || !Object.keys(S.max).length) return null;
  Native.call('mxClear'); try { localStorage.removeItem(mxOwn('sp-max-sync')); } catch (e) { /* egal */ }
  return Promise.race([Promise.all(['kv', 'files'].map((n) => MxDB.clear(n).catch(() => {}))), new Promise((r) => { setTimeout(r, 4000); })]);
};
setTimeout(() => { if (S && MaxAbo.avail() && !mxShell() && S.max && Object.keys(S.max).length) MxKeep.purge().catch(() => {}); }, 9000);

// ------------------------------------------------------------------ Seite „Schulplan Max“
const MAX_PICS = [['start', 'Startseite aus Kacheln'], ['befehl', 'Ein Feld für alles'], ['akte', 'Schülerakte'], ['sitz', 'Sitzplan mit Regeln'], ['jahr', 'Jahresplaner'], ['briefe', 'Serienbriefe']];
App.def('/max', () => {
  if (mxShell()) return App.routes.find((r) => r.pattern === '/pro').fn({});
  if (!MaxAbo.avail()) return { title: MAX_SHOP.name, html: UI.empty('layers', `${MAX_SHOP.name} gibt es in der Vollversion von Schulplan und in Schulplan Pro.`) };
  const s = MaxAbo.status(), p = MaxAbo.get(), on = MaxAbo.active(), canBuy = proReady() || !!MAX_SHOP.checkoutUrl, sell = !window.SCHULPLAN_IOS;
  const bn = (cls_, ic, t, x) => `<div class="banner ${cls_}">${icon(ic)}<div><b>${t}</b><br><span class="text2">${x}</span></div></div>`;
  const cta = on ? `<button class="btn mxa-cta" data-act="max-open">${icon('arrow-right')}Max-Ansicht öffnen</button>`
    : s === 'none' ? `<button class="btn mxa-cta" data-act="max-trial">${icon('gift')}${MAX_SHOP.trialDays} Tage kostenlos testen</button><small>Ohne Zahlungsdaten. Endet von selbst.</small>`
    : sell && canBuy ? `<button class="btn mxa-cta" data-act="max-buy">${icon('shopping-cart')}Schulplan Max bestellen</button>`
    : `<button class="btn mxa-cta" data-act="max-key">${icon('key')}Schlüssel eingeben</button>`;
  let h = `<section class="mxa-hero"><div class="mxa-h">${mxLogo('#272d35', '#fff', '#ffd23f')}<h2>${MAX_SHOP.name}</h2>
    <p>Schulplan sieht damit komplett anders aus und kann 24 Dinge mehr. Alles aus Schulplan und Pro ist dabei, und deine Daten bleiben dieselben.</p>${cta}</div></section>`;
  if (s === 'on') h += bn('ok', 'badge-check', p.master ? 'Schulplan Max ist dauerhaft aktiv' : 'Schulplan Max ist aktiv', p.master ? 'Du siehst gerade die normale Ansicht.' : `Bezahlt bis ${esc(fmtDL(p.until))}${p.no ? ' · Nr. ' + esc(p.no) : ''}. Du siehst gerade die normale Ansicht.`);
  if (s === 'trial') h += bn('ok', 'gift', `Test aktiv, noch ${plural(MaxAbo.trialLeft(), 'Tag', 'Tage')}`, `Er endet am ${esc(fmtDL(addDays(p.trialEnd, -1)))} von selbst. Es entstehen keine Kosten.`);
  if (s === 'expired') h += bn('warn', 'triangle-alert', `Abgelaufen am ${esc(fmtD(p.until))}`, 'Gib den neuen Schlüssel ein oder bestelle Schulplan Max noch einmal. Deine Daten sind alle noch da.');
  if (s === 'ended') h += bn('', 'info', 'Deine Testphase ist vorbei', 'Deine Daten aus den Max-Funktionen bleiben erhalten. Mit dem Abo geht es genau dort weiter.');
  if (on && (MaxAbo.failed || MaxAbo.tries() >= 3)) h += bn('warn', 'triangle-alert', 'Die Max-Ansicht ist nicht gestartet', 'Tippe oben auf „Max-Ansicht öffnen“, um es noch einmal zu versuchen.');
  h += MaxAbo.cancelNote();
  h += `<div class="mxa-gal" tabindex="0" aria-label="Bilder aus Schulplan Max">${MAX_PICS.map(([f, t]) => `<figure><img src="media/max-h-${f}.webp" alt="${esc(t)}" width="640" height="1385" loading="lazy"><figcaption>${esc(t)}</figcaption></figure>`).join('')}</div>`;
  if (s !== 'on' && sell) {
    const plan = (k, t, sub, extra = '') => `<div class="mxa-plan ${k}"><span class="mxa-pt">${t}</span><b>${maxEur(MAX_PLANS[k].price)}</b><small>${sub}</small>${extra}<button class="btn ${k === 'jahr' ? 'btn-primary' : ''}" data-act="max-buy" data-plan="${k}" ${canBuy ? '' : 'disabled'}>Bestellen</button></div>`;
    h += `<div class="section-title">Preis</div><div class="mxa-plans">${plan('monat', 'Monat', 'pro Monat, kündbar zum Ende des bezahlten Monats')}${plan('jahr', 'Jahr', 'für 12 Monate, endet von selbst', `<i>${maxEur(maxSaved())} gespart</i>`)}</div>
      <p class="muted small mxa-vat">Gesamtpreise. ${vatText(MAX_SHOP.price)}${canBuy ? '' : ' Bestellen geht in Kürze.'}</p>`;
  }
  h += `<div class="section-title">Das gibt es nur in Max</div><div class="mxa-f">${MAX_FEATURES.map((g) => `<section class="card" style="--c:${g.c}"><h3>${esc(g.t)}</h3>${g.l.map((f) => `<div class="mxa-r"><span class="mxa-ic">${icon(ICONS[f.i] ? f.i : 'circle')}</span><span><b>${esc(f.l)}</b><small>${esc(f.s)}</small></span></div>`).join('')}</section>`).join('')}</div>`;
  h += `<div class="section-title">Schulplan, Pro und Max im Vergleich</div>${proCompareTable()}`;
  h += `<div class="section-title">So geht es</div><ol class="up-steps">
    <li><b>Testen</b><span>${MAX_SHOP.trialDays} Tage alles ausprobieren. Danach siehst du wieder die normale Ansicht.</span></li>
    ${sell ? `<li><b>Bestellen</b><span>${esc(MAX_PLANS.monat.text)} oder ${esc(MAX_PLANS.jahr.text)}. Du bekommst eine Rechnung per E-Mail und überweist.</span></li>` : ''}
    <li><b>Freischalten</b><span>Du bekommst deinen Max-Schlüssel und das Zugangspasswort per E-Mail. Das Passwort brauchst du nur beim ersten Mal.</span></li>
    <li><b>Umschalten</b><span>Du kannst jederzeit zwischen der Max-Ansicht und der normalen Ansicht wechseln.</span></li></ol>`;
  h += `<div class="pro-actions"><button class="btn btn-block" data-act="max-key">${icon('key')}${on && s === 'on' ? 'Anderen Schlüssel eingeben' : 'Max-Schlüssel eingeben'}</button>${s === 'trial' ? '<button class="btn btn-ghost btn-block" data-act="max-end">Test vorzeitig beenden</button>' : ''}</div>
    <div class="card"><p class="small text2" style="margin:0">Ein Max-Schlüssel schaltet auch Schulplan, Schulplan Pro und die Max-App frei. Es gelten die <a class="lk" data-legal="agbpro">AGB für Schulplan Pro und Schulplan Max</a> mit Widerrufsbelehrung und die <a class="lk" data-legal="privacy">Datenschutzerklärung</a>.</p></div>
    <button class="btn btn-ghost btn-block danger mt" data-act="max-contract" data-to="/pro/kuendigen">${icon('calendar-x')}Verträge hier kündigen</button>
    <button class="btn btn-ghost btn-block" data-act="max-contract" data-to="/pro/widerrufen">${icon('undo-2')}Vertrag hier widerrufen</button>`;
  return { title: MAX_SHOP.name, tab: 'more', icon: 'layers', back: true, html: `<div class="mxa">${h}</div>`, mount: (el) => el.querySelectorAll('.mxa-gal img').forEach((i) => i.addEventListener('error', () => { const g = i.closest('.mxa-gal'); i.closest('figure').remove(); if (g && !g.children.length) g.remove(); })) };
});
MaxAbo.cancelNote = () => {
  const p = MaxAbo.get(), t = (x) => esc(new Date(x.at).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }));
  return p.withdraw ? `<div class="banner">${icon('undo-2')}<div><b>Widerruf erstellt am ${t(p.withdraw)}</b><br><span class="text2">Die Bestätigung bekommst du per E-Mail.</span></div></div>` : p.cancel ? `<div class="banner">${icon('calendar-x')}<div><b>Kündigung erstellt am ${t(p.cancel)}</b><br><span class="text2">Zum ${esc(p.cancel.when)}. Die Bestätigung bekommst du per E-Mail.</span></div></div>` : '';
};
// Bereich „Abo“ auf der Seite „Schulplan Max“ in der Max-Ansicht
MaxAbo.shellSection = () => {
  const s = MaxAbo.status(), sell = s !== 'on' && !window.SCHULPLAN_IOS;
  return `${MaxAbo.cancelNote()}<div class="section-title">Dein Abo</div><div class="card pad0"><div class="list">
    ${setItem('app-window', 'Zur normalen Ansicht', 'Schulplan wie bisher, mit denselben Daten', 'data-act="max-normal"')}
    ${sell ? setItem('shopping-cart', 'Schulplan Max bestellen', `${MAX_PLANS.monat.text} oder ${MAX_PLANS.jahr.text}`, 'data-act="max-buy"') : ''}
    ${setItem('key', s === 'on' ? 'Schlüssel ändern' : 'Max-Schlüssel eingeben', 'Zum Beispiel den neuen für den nächsten Zeitraum', 'data-act="max-key"')}
    ${s === 'trial' ? setItem('x', 'Test vorzeitig beenden', `Sonst endet er am ${fmtD(addDays(MaxAbo.get().trialEnd, -1))} von selbst`, 'data-act="max-end"') : ''}
    ${setItem('calendar-x', 'Verträge hier kündigen', 'Abo von Schulplan Max oder Schulplan Pro', 'data-act="max-contract" data-to="/pro/kuendigen"')}
    ${setItem('undo-2', 'Vertrag hier widerrufen', 'Innerhalb von 14 Tagen nach Vertragsschluss', 'data-act="max-contract" data-to="/pro/widerrufen"')}
    ${setItem('scale', 'Bedingungen', 'AGB, Datenschutz und Impressum', 'data-nav="/legal"')}
  </div></div>`;
};

// ------------------------------------------------------------------ Aktionen
A['max-trial'] = () => MaxAbo.startTrial();
A['max-open'] = () => MaxAbo.view(true);
A['max-normal'] = () => MaxAbo.view(false);
A['max-end'] = async () => { if (await UI.confirm('Den Test jetzt beenden? Du siehst dann wieder die normale Ansicht. Ein neuer Test ist danach nicht möglich.', { ok: 'Beenden' })) MaxAbo.endTrial(); };
A['max-contract'] = (el) => { MaxAbo.pick = 'max'; App.navigate(el.dataset.to); };
A['max-key'] = (el, e, key = '') => UI.form({
  title: 'Max-Schlüssel eingeben', submit: 'Freischalten', values: { key },
  fields: [
    { k: 'key', label: 'Lizenzschlüssel für Schulplan Max', req: true, ph: 'MAX-… oder SPP1-…' },
    { k: 'pass', label: 'Zugangspasswort', type: 'password', hint: 'Steht zusammen mit dem Schlüssel in deiner E-Mail. Du brauchst es nur beim ersten Mal.' },
  ],
  onMount: (m) => { const i = m.querySelector('[name="key"]'); i.id = 'au-key-max'; i.setAttribute('autocapitalize', 'characters'); i.setAttribute('autocorrect', 'off'); i.spellcheck = false; if (key) setTimeout(() => m.querySelector('[name="pass"]').focus(), 300); },
  onSave: async (v) => {
    const r = await MaxAbo.activate(v.key, v.pass);
    if (r !== 'ok') { UI.toast(maxKeyError(r), { type: 'err', ms: 4500 }); return false; }
    Native.call('vibrate', 60);
    setTimeout(() => MaxAbo.started(), 250);
    return true;
  },
});
A['max-buy'] = (el) => {
  if (MAX_SHOP.checkoutUrl) { proOpen(MAX_SHOP.checkoutUrl); return; }
  if (!proReady()) { UI.toast('Bestellen geht in Kürze.', { type: 'err' }); return; }
  const st = S.settings, a = Account.get() || {}, proPaid = EDITION === 'full' && Pro.keyActive() && !Pro.st().master;
  const sum = (k) => { const x = MAX_PLANS[k]; return { type: 'html', if: 'plan=' + k, html: `<div class="pro-sum"><b>Deine Bestellung</b><dl class="kv"><dt>Leistung</dt><dd>${MAX_SHOP.name} in Schulplan und Schulplan Pro: Max-Ansicht, 24 Max-Funktionen (u. a. Zeugnis-Assistent, digitale Tafel, Ankreuztests, Geräte-Abgleich) und alles aus Schulplan Pro</dd><dt>Preis</dt><dd><b>${esc(x.text)}</b> (Gesamtpreis). ${vatText(x.price)}</dd><dt>Laufzeit</dt><dd>${esc(x.run)}</dd><dt>Kündigung</dt><dd>${esc(x.end)}</dd><dt>Zahlung</dt><dd>${esc(x.pay)}</dd></dl></div>` }; };
  const now = 'Ich stimme ausdrücklich zu, dass ihr vor Ablauf der Widerrufsfrist mit der Vertragserfüllung beginnt. Mir ist bekannt, dass ich durch diese Zustimmung mit Beginn der Vertragserfüllung mein Widerrufsrecht verliere.';
  UI.form({
    title: `${MAX_SHOP.name} bestellen`,
    fields: [
      { k: 'plan', label: 'Laufzeit', type: 'seg', opts: [{ v: 'monat', l: 'Monat' }, { v: 'jahr', l: 'Jahr' }] },
      { k: 'name', label: 'Vor- und Nachname', req: true },
      { k: 'email', label: 'E-Mail (für Rechnung und Schlüssel)', type: 'email', req: true },
      { k: 'address', label: 'Anschrift für die Rechnung', type: 'textarea', rows: 2, req: true, ph: 'Straße, PLZ, Ort' },
      { k: 'now', label: 'Sofort starten (Widerrufsrecht erlischt)', type: 'switch', hint: `${now} Ohne Zustimmung kommt der Schlüssel nach Ablauf der 14-tägigen Widerrufsfrist.` },
      ...(proPaid ? [{ k: 'proEnd', label: 'Mein Pro-Abo dafür beenden', type: 'switch', hint: 'Schulplan Max enthält alles aus Pro. Schon bezahlte Tage rechnen wir dir an.' }] : []),
      { k: 'agb', label: 'Ich akzeptiere die AGB für Schulplan Pro und Schulplan Max', type: 'switch' },
      { type: 'html', html: '<p class="small text2" style="margin:2px 0 6px"><a class="lk" data-legal="agbpro">AGB mit Widerrufsbelehrung und Muster-Widerrufsformular</a> · <a class="lk" data-legal="privacy">Datenschutzerklärung</a></p>' },
      sum('monat'), sum('jahr'),
    ],
    values: { plan: (el && el.dataset && el.dataset.plan) || 'monat', proEnd: true, name: [a.first, a.last].filter(Boolean).join(' ') || st.teacher || '', email: a.method === 'email' || a.email ? a.email || '' : '' },
    submit: 'Zahlungspflichtig bestellen',
    onSave: (v) => {
      if (!v.agb) { UI.toast('Bitte die AGB akzeptieren', { type: 'err' }); return false; }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email)) { UI.toast('Bitte eine gültige E-Mail-Adresse angeben', { type: 'err' }); return false; }
      const x = MAX_PLANS[v.plan] || MAX_PLANS.monat;
      const text = [
        `Hiermit bestelle ich ${MAX_SHOP.name} zum Preis von ${x.text} (Gesamtpreis).`, '',
        `Name: ${v.name}`, `E-Mail: ${v.email}`, `Rechnungsanschrift: ${String(v.address).replace(/\n+/g, ', ')}`, '',
        `Laufzeit: ${x.run}.`, `Kündigung: ${x.end}.`,
        proPaid && v.proEnd ? 'Mein Abo Schulplan Pro soll enden, sobald Schulplan Max startet. Schon bezahlte Tage rechnet ihr mir an.' : null,
        v.now ? now : 'Die Freischaltung soll erst nach Ablauf der 14-tägigen Widerrufsfrist beginnen.',
        `Ich akzeptiere die AGB für Schulplan Pro und Schulplan Max (Fassung vom ${LEGAL_STAND}) und habe die Widerrufsbelehrung erhalten.`, '',
        `Gesendet aus ${EDITION === 'pro' ? 'Schulplan Pro' : 'Schulplan'} am ${new Date().toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })}.`,
      ].filter((l) => l !== null).join('\n');
      const subject = `Bestellung ${MAX_SHOP.name} (${x.l}) – ${v.name}`;
      const href = `mailto:${SELLER.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
      MaxAbo.st().order = { at: Date.now(), plan: v.plan, name: v.name, email: v.email, now: !!v.now };
      save();
      setTimeout(() => UI.open({
        title: 'Bestellung absenden',
        body: `<p class="text2" style="margin-top:0">Deine Bestellung ist vorbereitet. Tippe auf <b>E-Mail öffnen</b> und sende sie ab. Du bekommst dann die Bestätigung mit AGB und Widerrufsbelehrung, die Rechnung und nach der Zahlung deinen Schlüssel mit dem Zugangspasswort.</p>
          <pre class="up-mail">${esc(text)}</pre><p class="muted small">Klappt es nicht? Kopiere den Text und schicke ihn an <b>${esc(SELLER.email)}</b>.</p>`,
        foot: `<button class="btn btn-ghost" data-x="copy">${icon('copy')}Text kopieren</button><span class="sp"></span><a class="btn btn-primary" href="${esc(href)}">${icon('send')}E-Mail öffnen</a>`,
        onMount: (m) => m.querySelector('[data-x="copy"]').addEventListener('click', () => Files.copy(`An: ${SELLER.email}\nBetreff: ${subject}\n\n${text}`)),
      }), 250);
    },
  });
};
