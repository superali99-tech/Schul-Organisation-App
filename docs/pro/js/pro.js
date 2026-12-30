/* Schulplan Pro – Abo mit 7 Tagen kostenlosem Test.
   - Testphase: startet auf dem Gerät, endet automatisch, kein Abo, keine Zahlungsdaten
   - Abo: Pro-Schlüssel (SPP1-…) mit Ablaufdatum, offline über eine digitale Signatur geprüft (tools/lizenz.js pro)
   - Kündigen: „Verträge hier kündigen" (§ 312k BGB) in der App und auf der Website
   - Pro-Funktionen: Schulplan KI ohne API (läuft auf dem Gerät), Vorlagen-Bibliothek, Methoden-Koffer,
     „Mein Schuljahr in Zahlen", 12 Pro-Werkzeuge (js/pro-plus.js, js/pro-plus2.js) und Premium-Farbwelten. Ein gültiger Pro-Schlüssel schaltet seit 4.3 auch die Vollversion frei (siehe AppLicense in js/account.js). */
'use strict';

const PRO_FEATURES = [
  ['bot', 'Schulplan KI – ohne API', 'Versteht freie Sätze, schreibt Elternbriefe und Zeugnisbemerkungen und rechnet mit deinen Daten. Läuft direkt auf deinem Gerät: kein API-Schlüssel, kein Internet, keine Übertragung.'],
  ['book-marked', 'Vorlagen-Bibliothek', 'Fertige Elternbriefe, Checklisten und Texte für die Klassenleitung – anpassen, kopieren, teilen.'],
  ['lightbulb', 'Methoden-Koffer', 'Erprobte Unterrichtsmethoden mit Ablauf, Dauer und Sozialform.'],
  ['chart-column', 'Mein Schuljahr in Zahlen', 'Deine Auswertung über alle Klassen: Stunden, Noten, Fehlzeiten, Hausaufgaben.'],
  ['layout-grid', '12 Pro-Werkzeuge', 'Rücklauf-Listen, Förderpläne, Bewertungsbögen, Aufgabenanalyse, Konferenz-Liste, Elternsprechtag-Planer, Vertretungsmappe, Wochenbericht, Fehlzeiten-Wächter, Strichliste mit Ampel, Stundenentwurf und verschlüsselte Sicherung.'],
  ['palette', 'Premium-Farbwelten', 'Exklusive Farbthemen: Aurora, Gold und Nordlicht.'],
  ['gift', 'Laufend neue Inhalte', 'Neue Vorlagen und Methoden kommen mit den Updates dazu.'],
];
const PRO_THEMES = [
  { v: 'aurora', l: 'Aurora', a: '#7c3aed', b: '#06b6d4', pro: true },
  { v: 'gold', l: 'Gold', a: '#b45309', b: '#eab308', pro: true },
  { v: 'nordlicht', l: 'Nordlicht', a: '#0f766e', b: '#a3e635', pro: true },
];
PRO_THEMES.forEach((t) => { if (!THEMES.some((x) => x.v === t.v)) THEMES.push(t); });

// Vergleich Schulplan / Pro – wie in Shops: eine Zeile je Funktion, Häkchen je Tarif
const PRO_COMPARE = [
  ['In allen enthalten'],
  ['Stundenplan, Klassen, Noten & Anwesenheit', 1, 1],
  ['Kalender, Aufgaben, Hausaufgaben & Notizen', 1, 1],
  ['Kollegium, Chat & Vertretungen', 1, 1],
  ['Erinnerungen & Widgets', 1, 1],
  ['Schulplan Kids: Updates & Nachrichten', 1, 1],
  ['Assistent mit festen Befehlen', 1, 1],
  ['Designstudio mit über 30 Vorlagen', 1, 1, 'Arbeitsblätter, Wochenpläne, Stundenpläne, Urkunden, Kärtchen – gestalten und drucken'],
  ['Design-KI – ohne API', 1, 1, 'Beschreiben, was du brauchst – die KI gestaltet es, offline auf dem Gerät'],
  ['Mit Pro und Max'],
  ['Designstudio Pro', 0, 1, '16 Pro-Vorlagen, Generatoren für Rechenblätter und Rätsel, Klassensatz mit Namen, QR-Codes, eigene Vorlagen'],
  ['Drucken ohne Wasserzeichen', 0, 1, 'Das kleine Schulplan-Logo unten rechts abschalten'],
  ['Schulplan KI – ohne API', 0, 1, 'Freie Sätze, Elternbriefe und Zeugnisbemerkungen – direkt auf dem Gerät'],
  ['Vorlagen-Bibliothek', 0, 1, 'Elternbriefe, Checklisten und Texte'],
  ['Methoden-Koffer', 0, 1, 'Methoden mit Ablauf, Dauer und Sozialform'],
  ['Mein Schuljahr in Zahlen', 0, 1, 'Auswertung über alle Klassen'],
  ['Rücklauf-Listen', 0, 1, 'Zettel, Geld und Einverständnisse je Kind abhaken'],
  ['Förderpläne', 0, 1, 'Ziele, Maßnahmen und Überprüfung – mit Druck'],
  ['Bewertungsbögen', 0, 1, 'Kriterien antippen, die Note rechnet die App'],
  ['Aufgabenanalyse', 0, 1, 'Punkte je Aufgabe und Lösungsquote'],
  ['Konferenz-Liste', 0, 1, 'Noten, Fehlzeiten und Hinweise je Klasse'],
  ['Elternsprechtag-Planer', 0, 1, 'Zeitfenster, Einladung und Terminzettel'],
  ['Vertretungsmappe', 0, 1, 'Alles für die Vertretung auf einem Blatt'],
  ['Wochenbericht', 0, 1, 'Deine Woche als Text und zum Drucken'],
  ['Fehlzeiten-Wächter', 0, 1, 'Auffällige Fehlzeiten früh erkennen'],
  ['Strichliste mit Ampel', 0, 1, 'Hausaufgaben, Material und Mitarbeit'],
  ['Stundenentwurf', 0, 1, 'Phasen, Zeiten, Sozialformen und Medien'],
  ['Verschlüsselte Sicherung', 0, 1, 'Backup mit Passwort (AES-256)'],
  ['Premium-Farbwelten', 0, 1, 'Aurora, Gold und Nordlicht'],
  ['Schulplan Pro-App', 0, 1, 'Eigene App mit Pro-Zentrale, Arbeitszeit, Klassenarbeiten-Planer, Korrekturen und Auswertungen'],
  ['Laufend neue Inhalte', 0, 1, 'Neue Vorlagen und Methoden mit den Updates'],
];
function proCompareTable() {
  const ck = (v) => (v ? `<span class="cmp-y" role="img" aria-label="enthalten">${icon('check')}</span>` : `<span class="cmp-n" role="img" aria-label="nicht enthalten">${icon('minus')}</span>`);
  const price = PRO_SHOP.price.toFixed(2).replace('.', ',');
  return `<div class="card pad0 cmp cmp3"><table class="cmp-t">
    <thead><tr><th scope="col">Funktion</th><th scope="col">Schulplan<small>mit Lizenz</small></th><th scope="col" class="cmp-pro">Pro<small>${esc(price)} €</small></th><th scope="col" class="cmp-max">Max<small>${maxEur(MAX_SHOP.price)}</small></th></tr></thead>
    <tbody>${[...PRO_COMPARE, ['Nur mit Max'], ...MAX_FEATURES.map((g) => [g.t, 0, 0, g.l.map((x) => x.l).join(', ')])].map(([t, f, p, d]) => (f === undefined
      ? `<tr class="cmp-g"><th scope="rowgroup" colspan="4">${esc(t)}</th></tr>`
      : `<tr><td><b>${esc(t)}</b>${d ? `<small>${esc(d)}</small>` : ''}</td><td>${ck(f)}</td><td class="cmp-pro">${ck(p)}</td><td class="cmp-max">${ck(1)}</td></tr>`)).join('')}</tbody>
  </table></div>
  <p class="muted small cmp-note">Pro und Max: Preis pro Monat. Max gibt es auch für 12 Monate (${maxEur(MAX_SHOP.year)}).</p>`;
}

function proOpen(url) { if (Native.has) location.href = url; else window.open(url, '_blank', 'noopener'); }
function proPriceText() { return `${PRO_SHOP.price.toFixed(2).replace('.', ',')} € pro ${PRO_SHOP.period}`; }

// ------------------------------------------------------------------ Status, Test und Schlüssel
const Pro = {
  avail() { return typeof EDITION === 'undefined' || EDITION === 'full' || edOwn(); },
  // Eigene Apps „Schulplan Pro“ und „Schulplan Max“: freigeschaltet mit Lizenzschlüssel (ProLicense), ohne Testphase und Kauf in der App
  app() { return edOwn(); },
  st() { if (!S.settings.pro || typeof S.settings.pro !== 'object') S.settings.pro = {}; return S.settings.pro; },
  trialActive() { if (Pro.app()) return false; const p = Pro.st(); return !!(p.trialEnd && today() < p.trialEnd); },
  trialLeft() { const p = Pro.st(); return p.trialEnd ? Math.max(0, daysBetween(today(), p.trialEnd)) : 0; },
  keyActive() {
    if (Pro.app()) return typeof ProLicense !== 'undefined' && ProLicense.ok();
    const p = Pro.st();
    return !!(p.ok && (p.master || (p.until && today() <= p.until)));
  },
  active() { return Pro.avail() && (Pro.keyActive() || Pro.trialActive() || MaxAbo.active()); }, // Max enthält alles aus Pro
  status() {
    const p = Pro.st();
    if (Pro.app()) return Pro.active() ? 'pro' : 'expired';
    if (Pro.keyActive()) return 'pro';
    if (MaxAbo.active()) return 'max';
    if (Pro.trialActive()) return 'trial';
    if (p.ok && p.until) return 'expired';
    if (p.trialEnd) return 'trial-ended';
    return 'none';
  },
  label() {
    const p = Pro.st();
    if (Pro.app()) return typeof ProLicense !== 'undefined' ? (ProLicense.ok() || !MaxAbo.active() ? ProLicense.label() : 'In Schulplan Max enthalten') : '';
    return { max: 'In Schulplan Max enthalten', pro: p.master ? 'Dauerhaft aktiv' : `Aktiv bis ${fmtD(p.until)}`, trial: `Test: noch ${plural(Pro.trialLeft(), 'Tag', 'Tage')}`, expired: `Abgelaufen am ${fmtD(p.until)}`, 'trial-ended': 'Testphase beendet', none: '7 Tage kostenlos testen' }[Pro.status()];
  },
  startTrial() {
    const p = Pro.st();
    if (p.trialEnd) { UI.toast('Die Testphase wurde auf diesem Gerät schon genutzt', { type: 'err' }); return; }
    p.trialStart = today(); p.trialEnd = addDays(today(), PRO_SHOP.trialDays);
    save(); Pro.apply(); Native.call('vibrate', 60);
    if (typeof Festive !== 'undefined' && Festive.play && Festive.on()) { try { Festive.play('summer', null, true, 'Willkommen bei Schulplan Pro!'); } catch (e) { /* egal */ } }
    App.refresh();
    UI.toast(`Schulplan Pro ist ${PRO_SHOP.trialDays} Tage freigeschaltet – viel Spaß! 🎉`, { ms: 4500 });
  },
  endTrial() { const p = Pro.st(); if (p.trialEnd && today() < p.trialEnd) { p.trialEnd = today(); save(); Pro.apply(); App.refresh(); UI.toast('Testphase beendet'); } },
  parse(key) {
    const k = String(key || '').replace(/\s+/g, '');
    const m = /^SPP1-([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)$/.exec(k);
    if (!m) return null;
    try { return { key: k, data: m[1], sig: lcB64(m[2]), payload: JSON.parse(new TextDecoder().decode(lcB64(m[1]))) }; } catch (e) { return null; }
  },
  async verify(key) {
    const p = Pro.parse(key);
    if (!p || !p.payload || p.payload.v !== 1 || p.payload.t !== 'pro' || !/^\d{4}-\d{2}-\d{2}$/.test(p.payload.u || '')) return null;
    return (await licSigned(p)) ? p : null;
  },
  async activate(key) {
    if (!/^\s*SPP1-/.test(String(key || '')) && (await masterKeyIs('pro', key))) {
      Object.assign(Pro.st(), { ok: true, master: true, key: '', name: '', no: '', until: '', at: new Date().toISOString() });
      save(); Pro.apply();
      return 'ok';
    }
    const p = await Pro.verify(key);
    if (!p) return 'invalid';
    if (p.payload.u < today()) return 'expired';
    Object.assign(Pro.st(), { ok: true, master: false, key: p.key, name: p.payload.n || '', no: p.payload.no || '', until: p.payload.u, at: new Date().toISOString() });
    save(); Pro.apply();
    return 'ok';
  },
  async recheck() {
    const p = Pro.st();
    if (p.ok && p.key && !p.master && !(await Pro.verify(p.key))) { p.ok = false; save(); }
    Pro.apply();
  },
  apply() {
    document.body.classList.toggle('is-pro', Pro.active());
    const th = THEMES.find((t) => t.v === S.settings.themeColor);
    if (th && th.pro && !Pro.active() && !Pro.app()) { S.settings.themeColor = 'indigo'; save(); applyTheme(); }
  },
  moreTile() {
    if (!Pro.avail()) return '';
    const s = Pro.status();
    return `<div class="team-tile pro-tile ${Pro.active() ? 'on' : ''}" data-nav="/pro"><div class="team-logo">${icon('gem')}</div>
      <div class="sp"><b>${PRO_SHOP.name}</b><span>${s === 'none' ? `KI ohne API, Vorlagen & mehr · ${PRO_SHOP.trialDays} Tage gratis` : esc(Pro.label())}</span></div>
      ${s === 'trial' || s === 'pro' || s === 'max' ? '<span class="badge pro-b">Pro</span>' : s === 'none' ? '<span class="badge acc">Gratis testen</span>' : ''}${icon('chevron-right')}</div>`;
  },
  settingsItem() {
    if (!Pro.avail()) return '';
    if (mxShell()) return setItem('badge-check', 'Schulplan Max', edMax() ? ProLicense.label() : MaxAbo.label(), 'data-nav="/pro"');
    const s = Pro.status();
    return setItem('gem', PRO_SHOP.name, s === 'none' ? `KI ohne API, 12 Pro-Werkzeuge & mehr · ${PRO_SHOP.trialDays} Tage gratis testen` : Pro.label(), 'data-nav="/pro"', s === 'trial' || s === 'pro' || s === 'max' ? '<span class="badge pro-b">Pro</span>' : s === 'none' ? '<span class="badge acc">Testen</span>' : '');
  },
  settingsSection() {
    if (!Pro.avail()) return '';
    return `<div class="section-title">Verträge</div><div class="card pad0"><div class="list">
      ${setItem('calendar-x', 'Verträge hier kündigen', 'Abo von Schulplan Pro oder Schulplan Max', 'data-nav="/pro/kuendigen"')}
      ${setItem('rotate-ccw', 'Vertrag hier widerrufen', 'Innerhalb von 14 Tagen nach Vertragsschluss', 'data-nav="/pro/widerrufen"')}
    </div></div>`;
  },
  // Pro-Seite oder Hinweis, wenn Pro nicht aktiv ist
  gate(title, ic, html, extra = {}) {
    if (Pro.active()) return { title, icon: ic, tab: 'more', html, ...extra };
    return {
      title, icon: ic, tab: 'more',
      html: `<div class="pro-lock"><div class="pro-lock-ic">${icon('gem')}</div><h2>${esc(title)} ist Teil von ${PRO_SHOP.name}</h2>
        <p class="text2">${Pro.status() === 'none' ? `Teste alle Pro-Funktionen ${PRO_SHOP.trialDays} Tage kostenlos – ohne Zahlungsdaten, die Testphase endet von selbst.` : 'Mit einem aktiven Abo ist diese Seite wieder für dich da.'}</p>
        <div class="btn-row center">${Pro.status() === 'none' ? `<button class="btn btn-primary btn-lg" data-act="pro-trial">${icon('gift')}${PRO_SHOP.trialDays} Tage gratis testen</button>` : ''}<button class="btn" data-nav="/pro">Mehr erfahren</button></div></div>`,
    };
  },
};

// ------------------------------------------------------------------ Seiten
App.def('/pro', () => {
  if (!Pro.avail()) return { title: PRO_SHOP.name, html: UI.empty('gem', `${PRO_SHOP.name} gibt es in der Vollversion von Schulplan.`) };
  if (Pro.app() && typeof ProApp !== 'undefined') return ProApp.page();
  const s = Pro.status();
  const p = Pro.st();
  const canBuy = (typeof proReady === 'function' && proReady()) || !!PRO_SHOP.checkoutUrl;
  let h = `<div class="pro-hero"><div class="pro-hero-ic">${icon('gem')}</div><h2>${PRO_SHOP.name}</h2>
    <p>Premium-Funktionen, 12 Pro-Werkzeuge für Klassenleitung und Unterricht – und ein KI-Assistent, der ohne API auskommt.</p>
    <div class="pro-price"><b>${esc(PRO_SHOP.price.toFixed(2).replace('.', ','))} €</b><span>pro ${esc(PRO_SHOP.period)} · monatlich kündbar</span></div>
    <small>${vatText(PRO_SHOP.price)}</small></div>`;
  // Status
  if (s === 'trial') h += `<div class="banner ok">${icon('gift')}<div><b>Testphase aktiv – noch ${plural(Pro.trialLeft(), 'Tag', 'Tage')}</b><br><span class="text2">Endet am ${esc(fmtDL(addDays(p.trialEnd, -1)))} automatisch. Danach entstehen keine Kosten – es sei denn, du schließt ein Abo ab.</span></div></div>`;
  if (s === 'pro' && p.master) h += `<div class="banner ok">${icon('badge-check')}<div><b>Schulplan Pro ist dauerhaft aktiv</b><br><span class="text2">Alle Pro-Funktionen sind auf diesem Gerät freigeschaltet.</span></div></div>`;
  else if (s === 'pro') h += `<div class="banner ok">${icon('badge-check')}<div><b>Schulplan Pro ist aktiv</b><br><span class="text2">Bezahlt bis ${esc(fmtDL(p.until))}${p.name ? ' · ' + esc(p.name) : ''}${p.no ? ' · Nr. ' + esc(p.no) : ''}. Den neuen Schlüssel für den nächsten Monat bekommst du nach Zahlungseingang per E-Mail.</span></div></div>`;
  if (s === 'max') h += `<div class="banner ok">${icon('badge-check')}<div><b>In Schulplan Max enthalten</b><br><span class="text2">Mit Max sind alle Pro-Funktionen frei. ${esc(MaxAbo.label())}.</span></div></div>`;
  if (s === 'expired') h += `<div class="banner warn">${icon('triangle-alert')}<div><b>Dein Pro-Zugang ist am ${esc(fmtD(p.until))} abgelaufen</b><br><span class="text2">Gib den neuen Pro-Schlüssel ein oder schließe das Abo erneut ab. Deine Daten bleiben vollständig erhalten.</span></div></div>`;
  if (s === 'trial-ended') h += `<div class="banner">${icon('info')}<div><b>Deine Testphase ist vorbei</b><br><span class="text2">Alles aus der Vollversion kannst du mit deinem Lizenzschlüssel weiter nutzen. Pro-Funktionen gibt es mit dem Abo.</span></div></div>`;
  if (p.cancel) h += `<div class="banner">${icon('calendar-x')}<div><b>Kündigung gesendet am ${esc(new Date(p.cancel.at).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }))}</b><br><span class="text2">Zum ${esc(p.cancel.when)}. Die Bestätigung bekommst du per E-Mail.</span></div></div>`;
  // Funktionen
  h += `<div class="section-title">${icon('sparkles')}Schulplan, Pro und Max im Vergleich</div>${proCompareTable()}${MaxAbo.card()}`;
  h += `<div class="card pro-appcard"><div class="pro-appcard-ic">${icon('smartphone')}</div><div class="sp"><b>Die Schulplan Pro-App</b><span>Eigene App mit Pro-Zentrale, Arbeitszeit, Klassenarbeiten-Planer, Korrekturen und Auswertungen. Mit deinem Pro-Schlüssel freischalten.</span><button class="btn btn-soft btn-sm" data-act="pro-app-dl">${icon('download')}Zur Pro-App</button></div></div>`;
  if (Pro.active()) {
    h += `<div class="section-title">${icon('layout-grid')}Deine Pro-Seiten</div><div class="card pad0"><div class="list">
      ${setItem('layout-grid', 'Pro-Werkzeuge', `${typeof PRO_TOOLS !== 'undefined' ? PRO_TOOLS.length : 12} Werkzeuge für Klassenleitung und Unterricht`, 'data-nav="/pro/werkzeuge"')}
      ${setItem('bot', 'Schulplan KI', 'Assistent ohne API öffnen', 'data-nav="/assistant"')}
      ${setItem('book-marked', 'Vorlagen-Bibliothek', `${PRO_TEMPLATES.length} Vorlagen`, 'data-nav="/pro/vorlagen"')}
      ${setItem('lightbulb', 'Methoden-Koffer', `${PRO_METHODS.length} Methoden`, 'data-nav="/pro/methoden"')}
      ${setItem('chart-column', 'Mein Schuljahr in Zahlen', 'Auswertung über alle Klassen', 'data-nav="/pro/jahr"')}
    </div></div>
    <div class="section-title">${icon('palette')}Premium-Farbwelten</div><div class="card"><div class="themes">${PRO_THEMES.map((t) => `<label class="theme-o"><input type="radio" name="pth" ${S.settings.themeColor === t.v ? 'checked' : ''} data-act="pro-theme" data-v="${t.v}"><span style="--ta:${t.a};--tb:${t.b}">${icon('check')}</span><small>${esc(t.l)}</small></label>`).join('')}</div></div>`;
  }
  // Aktionen
  h += `<div class="pro-actions">`;
  if (s === 'none') h += `<button class="btn btn-primary btn-lg btn-block" data-act="pro-trial">${icon('gift')}${PRO_SHOP.trialDays} Tage kostenlos testen</button><p class="muted small center" style="margin:4px 0 10px">Ohne Zahlungsdaten. Endet automatisch – kein Abo.</p>`;
  // In der iPhone-/iPad-App kein Kauf (App-Store-Regeln) – Testphase und Pro-Schlüssel gehen
  if (s !== 'pro' && !MaxAbo.keyActive() && !window.SCHULPLAN_IOS) h += `<button class="btn ${s === 'none' ? '' : 'btn-primary'} btn-block" data-act="pro-buy" ${canBuy ? '' : 'disabled'}>${icon('gem')}${PRO_SHOP.name} abonnieren</button>${canBuy ? '' : '<p class="muted small center" style="margin:4px 0 10px">Das Abo kann in Kürze abgeschlossen werden. Die Testphase geht schon jetzt.</p>'}`;
  h += `<button class="btn btn-block" data-act="pro-key">${icon('key')}Pro-Schlüssel eingeben</button>`;
  if (s === 'trial') h += `<button class="btn btn-ghost btn-block" data-act="pro-end-trial">Testphase vorzeitig beenden</button>`;
  h += `</div>`;
  h += `<div class="section-title">${icon('list-checks')}So funktioniert's</div><ol class="up-steps">
    <li><b>Testen:</b> ${PRO_SHOP.trialDays} Tage alle Pro-Funktionen – ohne Bestellung und ohne Zahlungsdaten.</li>
    <li><b>Abonnieren:</b> ${esc(proPriceText())}. Du bekommst eine Rechnung per E-Mail und zahlst per Überweisung.</li>
    <li><b>Freischalten:</b> Nach Zahlungseingang kommt dein Pro-Schlüssel per E-Mail – einfügen, fertig.</li>
    <li><b>Kündigen:</b> Jederzeit zum Ende des bezahlten Monats – über „Verträge hier kündigen", ohne Frist.</li></ol>
    <div class="card"><p class="small text2" style="margin:0">Wichtig: Pro ergänzt nur neue Funktionen – alles aus der Vollversion bleibt dir mit deinem Lizenzschlüssel erhalten. Ein Pro-Schlüssel gilt zugleich als Lizenzschlüssel für Schulplan. Es gelten die <a class="lk" data-legal="agbpro">AGB für Schulplan Pro und Schulplan Max</a> mit Widerrufsbelehrung und die <a class="lk" data-legal="privacy">Datenschutzerklärung</a>.</p></div>
    <button class="btn btn-ghost btn-block danger mt" data-nav="/pro/kuendigen">${icon('calendar-x')}Verträge hier kündigen</button>
    <button class="btn btn-ghost btn-block" data-nav="/pro/widerrufen">${icon('undo-2')}Vertrag hier widerrufen</button>`;
  return { title: PRO_SHOP.name, tab: 'more', icon: 'gem', html: h };
});

A['pro-trial'] = () => Pro.startTrial();
A['pro-end-trial'] = async () => { if (await UI.confirm('Testphase jetzt beenden? Ein neuer Test ist danach nicht mehr möglich.', { ok: 'Beenden' })) Pro.endTrial(); };
A['pro-theme'] = (el) => { if (!Pro.active()) return; S.settings.themeColor = el.dataset.v; save(); applyTheme(); UI.toast('Farbwelt aktiviert ✨'); };
A['pro-key'] = async () => {
  const k = await UI.prompt('Pro-Schlüssel eingeben', { label: 'Der Schlüssel wird beim Eingeben verdeckt.', ph: 'SPP1-…', type: 'password', ok: 'Freischalten' });
  if (!k) return;
  if (await MaxAbo.isKey(k.trim())) { A['max-key'](null, null, k.trim()); return; } // Max-Schlüssel: dazu gehört das Zugangspasswort
  const r = await Pro.activate(k);
  if (r === 'ok') { Native.call('vibrate', 60); App.refresh(); UI.toast(Pro.st().master ? `${PRO_SHOP.name} ist dauerhaft aktiv ✓` : `${PRO_SHOP.name} ist aktiv bis ${fmtD(Pro.st().until)} ✓`, { ms: 4500 }); }
  else UI.toast(r === 'expired' ? 'Dieser Schlüssel ist schon abgelaufen' : 'Dieser Schlüssel ist ungültig', { type: 'err' });
};
A['pro-buy'] = () => {
  if (PRO_SHOP.checkoutUrl) { proOpen(PRO_SHOP.checkoutUrl); return; }
  if (!(typeof proReady === 'function' && proReady())) { UI.toast('Das Abo kann in Kürze abgeschlossen werden.', { type: 'err' }); return; }
  const st = S.settings;
  UI.form({
    title: `${PRO_SHOP.name} abonnieren`,
    fields: [
      { k: 'name', label: 'Vor- und Nachname', req: true },
      { k: 'email', label: 'E-Mail (für Rechnung und Schlüssel)', type: 'email', req: true },
      { k: 'address', label: 'Anschrift für die Rechnung', type: 'textarea', rows: 2, req: true, ph: 'Straße, PLZ, Ort' },
      { k: 'now', label: 'Sofort starten (Widerrufsrecht erlischt)', type: 'switch', hint: 'Ich stimme ausdrücklich zu, dass ihr vor Ablauf der Widerrufsfrist mit der Vertragserfüllung beginnt. Mir ist bekannt, dass ich durch diese Zustimmung mit Beginn der Vertragserfüllung mein Widerrufsrecht verliere. Ohne Zustimmung kommt der Pro-Schlüssel nach Ablauf der 14-tägigen Widerrufsfrist.' },
      { k: 'agb', label: 'Ich akzeptiere die AGB für Schulplan Pro und Schulplan Max', type: 'switch' },
      { type: 'html', html: `<p class="small text2" style="margin:2px 0 6px"><a class="lk" data-legal="agbpro">AGB mit Widerrufsbelehrung und Muster-Widerrufsformular</a> · <a class="lk" data-legal="privacy">Datenschutzerklärung</a></p>` },
      { type: 'html', html: `<div class="pro-sum"><b>Deine Bestellung</b><dl class="kv"><dt>Leistung</dt><dd>${PRO_SHOP.name}: Schulplan KI ohne API, Vorlagen-Bibliothek, Methoden-Koffer, Mein Schuljahr, 12 Pro-Werkzeuge (u. a. Förderpläne, Bewertungsbögen, Konferenz-Liste, verschlüsselte Sicherung), Premium-Farbwelten</dd><dt>Preis</dt><dd><b>${esc(proPriceText())}</b> (Gesamtpreis). ${vatText(PRO_SHOP.price)}</dd><dt>Laufzeit</dt><dd>1 Monat, verlängert sich jeweils um 1 Monat</dd><dt>Kündigung</dt><dd>Jederzeit zum Ende des bezahlten Monats, ohne Frist</dd><dt>Zahlung</dt><dd>Rechnung per E-Mail, Überweisung innerhalb von ${PRO_SHOP.payDays} Tagen, monatlich im Voraus</dd></dl></div>` },
    ],
    values: { name: [st.title === 'Frau' || st.title === 'Herr' ? '' : st.title, st.teacher].filter(Boolean).join(' ') },
    submit: 'Zahlungspflichtig abonnieren',
    onSave: (v) => {
      if (!v.agb) { UI.toast('Bitte die AGB für Schulplan Pro und Schulplan Max akzeptieren', { type: 'err' }); return false; }
      const lines = [
        `Hiermit abonniere ich ${PRO_SHOP.name} zum Preis von ${proPriceText()} (Gesamtpreis).`, '',
        `Name: ${v.name}`, `E-Mail: ${v.email}`, `Rechnungsanschrift: ${String(v.address).replace(/\n+/g, ', ')}`, '',
        'Laufzeit: 1 Monat, verlängert sich jeweils um 1 Monat; jederzeit zum Ende des bezahlten Monats kündbar.',
        v.now ? 'Ich stimme ausdrücklich zu, dass ihr vor Ablauf der Widerrufsfrist mit der Vertragserfüllung beginnt. Mir ist bekannt, dass ich durch diese Zustimmung mit Beginn der Vertragserfüllung mein Widerrufsrecht verliere.' : 'Die Freischaltung soll erst nach Ablauf der 14-tägigen Widerrufsfrist beginnen.',
        `Ich akzeptiere die AGB für Schulplan Pro und Schulplan Max (Fassung vom ${LEGAL_STAND}) und habe die Widerrufsbelehrung erhalten.`, '',
        `Gesendet aus Schulplan am ${new Date().toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })}.`,
      ];
      const subject = `Abo ${PRO_SHOP.name} – ${v.name}`;
      const text = lines.join('\n');
      const href = `mailto:${SELLER.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
      Pro.st().order = { at: Date.now(), name: v.name, email: v.email, now: !!v.now };
      save();
      setTimeout(() => UI.open({
        title: 'Abo abschließen',
        body: `<p class="text2" style="margin-top:0">Deine Bestellung ist vorbereitet. Tippe auf <b>E-Mail öffnen</b> und sende sie ab. Du bekommst dann die Bestätigung mit AGB und Widerrufsbelehrung, die Rechnung und deinen Pro-Schlüssel per E-Mail.</p>
          <pre class="up-mail">${esc(text)}</pre><p class="muted small">Klappt es nicht? Kopiere den Text und schicke ihn an <b>${esc(SELLER.email)}</b>.</p>`,
        foot: `<button class="btn btn-ghost" data-x="copy">${icon('copy')}Text kopieren</button><span class="sp"></span><a class="btn btn-primary" href="${esc(href)}">${icon('send')}E-Mail öffnen</a>`,
        onMount: (el) => el.querySelector('[data-x="copy"]').addEventListener('click', () => Files.copy(`An: ${SELLER.email}\nBetreff: ${subject}\n\n${text}`)),
      }), 250);
    },
  });
};

// ------------------------------------------------------------------ Kündigen (§ 312k BGB)
App.def('/pro/kuendigen', () => {
  const who = MaxAbo.who(MaxAbo.preset()), test = (Pro.avail() && Pro.st().trialEnd && !Pro.st().ok) || (MaxAbo.get().trialEnd && !MaxAbo.get().ok);
  const h = `<div class="card"><h3 style="margin-top:0">${icon('calendar-x')}Vertrag kündigen</h3>
    <p class="text2 small">Hier kündigst du dein Abo – ohne Kundenkonto. Monats-Abos enden zum Ende des bezahlten Monats, ohne Frist. Nach dem Absenden bekommst du eine Bestätigung mit Datum und Uhrzeit zum Speichern; die Eingangsbestätigung schicken wir dir unverzüglich per E-Mail.</p>
    ${test ? `<div class="banner">${icon('info')}<div>Du nutzt nur die kostenlose Testphase? Die endet automatisch – kündigen musst du nichts.</div></div>` : ''}
    <form class="form" id="kd-form" onsubmit="return false">
      <div class="field"><span>Art der Kündigung *</span><div class="seg seg-form"><label class="seg-o"><input type="radio" name="kind" value="ordentlich" checked><span>Ordentlich</span></label><label class="seg-o"><input type="radio" name="kind" value="außerordentlich"><span>Außerordentlich</span></label></div></div>
      <label class="field" id="kd-reason" hidden><span>Grund der außerordentlichen Kündigung *</span><textarea name="reason" rows="2"></textarea></label>
      <label class="field"><span>Vor- und Nachname *</span><input name="name" autocomplete="name" value="${esc(who.name)}"></label>
      <label class="field"><span>E-Mail-Adresse (für die Bestätigung) *</span><input name="email" type="email" autocomplete="email" value="${esc(who.email)}"></label>
      <label class="field"><span>Kundennummer oder Schlüssel-Nr. (falls zur Hand)</span><input name="no" value="${esc(who.no)}"></label>
      ${MaxAbo.contractField()}
      <div class="field"><span>Kündigen zum *</span><div class="seg seg-form"><label class="seg-o"><input type="radio" name="when" value="next" checked><span>Nächstmöglich</span></label><label class="seg-o"><input type="radio" name="when" value="date"><span>Datum</span></label></div></div>
      <label class="field" id="kd-date" hidden><span>Gewünschtes Datum</span><input name="date" type="date" value="${esc(today())}"></label>
    </form>
    <div class="banner" id="kd-year" hidden>${icon('info')}<div>Schulplan Max für 12 Monate endet von selbst und verlängert sich nicht. Du musst nichts kündigen. Möchtest du früher aussteigen, geht das nur aus wichtigem Grund („Außerordentlich“).</div></div>
    <button class="btn btn-primary btn-block btn-lg danger-fill" id="kd-go">${icon('calendar-x')}Jetzt kündigen</button></div>`;
  return {
    title: 'Verträge hier kündigen', tab: 'more', icon: 'calendar-x', html: h,
    mount: (el) => {
      const f = el.querySelector('#kd-form');
      const sync = () => { proCtSync(f); el.querySelector('#kd-year').hidden = f.ct.value !== 'jahr' || f.kind.value !== 'ordentlich'; el.querySelector('#kd-reason').hidden = f.kind.value !== 'außerordentlich'; el.querySelector('#kd-date').hidden = f.when.value !== 'date'; };
      f.addEventListener('change', sync); sync();
      el.querySelector('#kd-go').addEventListener('click', () => {
        const ct = MaxAbo.contractOf(f);
        const v = { kind: f.kind.value, reason: f.reason.value.trim(), name: f.name.value.trim(), email: f.email.value.trim(), no: f.no.value.trim(), contract: ct.name, when: f.when.value === 'date' && f.date.value ? `${fmtD(f.date.value)} (bzw. nächstmöglich)` : 'nächstmöglichen Zeitpunkt' };
        if (!v.name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email) || !v.contract || (v.kind === 'außerordentlich' && !v.reason)) { UI.toast('Bitte alle Pflichtfelder (*) ausfüllen', { type: 'err' }); return; }
        const at = new Date();
        const stamp = at.toLocaleString('de-DE', { dateStyle: 'long', timeStyle: 'medium' });
        const text = [`Kündigung ${v.contract}`, '', `Hiermit kündige ich ${v.kind === 'ordentlich' ? 'ordentlich' : 'außerordentlich'} meinen Vertrag „${v.contract}" zum ${v.when}.`, v.kind === 'außerordentlich' ? `Grund: ${v.reason}` : '', '', `Name: ${v.name}`, `E-Mail: ${v.email}`, v.no ? `Kundennummer / Schlüssel-Nr.: ${v.no}` : '', '', `Abgegeben am ${stamp} über „Verträge hier kündigen" in der Schulplan-App.`, 'Bitte bestätigt mir den Eingang und das Vertragsende per E-Mail.'].filter((x, i, a) => x !== '' || a[i - 1] !== '').join('\n');
        proDeclNote(ct, 'cancel', { at: at.getTime(), when: v.when, email: v.email });
        if (ct.v === 'pro' && PRO_SHOP.cancelUrl) proOpen(PRO_SHOP.cancelUrl); else if (ct.v === 'monat' && MAX_SHOP.cancelUrl) proOpen(MAX_SHOP.cancelUrl);
        proDeclSheet({ what: 'Kündigungserklärung', title: 'Kündigung erstellt', stamp, text, subject: `Kündigung ${ct.short} – ${v.name}`, file: `Kuendigung-${ct.v === 'pro' ? 'Schulplan-Pro' : ct.v === 'x' ? 'Vertrag' : 'Schulplan-Max'}-${today()}.txt` });
      });
    },
  };
});

// Vertrag gewechselt: Feld für „Anderer Vertrag“ zeigen, bekannte Angaben eintragen (Eingaben bleiben)
function proCtSync(f) {
  f.querySelector('[data-ct-x]').hidden = f.ct.value !== 'x';
  if (f.dataset.ct === f.ct.value) return;
  f.dataset.ct = f.ct.value; const w = MaxAbo.who(f.ct.value);
  [['name', w.name], ['email', w.email], ['no', w.no], ['ordered', w.at]].forEach(([k, v]) => { const i = f[k]; if (i && v && (!i.value || i.dataset.auto === i.value)) { i.value = v; } if (i) i.dataset.auto = v || i.dataset.auto || ''; });
}
// Kündigung oder Widerruf merken (für den Hinweis auf der Seite des Abos)
function proDeclNote(ct, k, x) {
  if (ct.v === 'pro' && Pro.avail()) Pro.st()[k] = x; else if (ct.max && MaxAbo.avail()) MaxAbo.st()[k] = x; else return;
  save();
}

// Bestätigung einer Erklärung (Kündigung/Widerruf) mit Datum und Uhrzeit – speichern, kopieren, per E-Mail senden
function proDeclSheet({ what, title, stamp, text, subject, file }) {
  const mail = SELLER.email ? `mailto:${SELLER.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}` : '';
  UI.open({
    title,
    body: `<div class="banner ok">${icon('circle-check')}<div><b>Deine ${esc(what)} vom ${esc(stamp)}</b><br><span class="text2">Speichere sie als Nachweis. ${mail ? 'Sende sie jetzt mit „E-Mail senden“ ab – dann bestätigen wir dir den Eingang.' : ''}</span></div></div><pre class="up-mail">${esc(text)}</pre>${SELLER.email ? `<p class="muted small">Empfänger: <b>${esc(SELLER.email)}</b></p>` : '<p class="muted small">Die Kontaktadresse wird vor dem Verkaufsstart ergänzt.</p>'}`,
    foot: `<button class="btn btn-ghost" data-x="save">${icon('download')}Speichern</button><button class="btn btn-ghost" data-x="copy">${icon('copy')}Kopieren</button><span class="sp"></span>${mail ? `<a class="btn btn-primary" href="${esc(mail)}">${icon('send')}E-Mail senden</a>` : ''}`,
    onMount: (m) => {
      m.querySelector('[data-x="copy"]').addEventListener('click', () => Files.copy(text));
      m.querySelector('[data-x="save"]').addEventListener('click', () => Files.save(file, 'text/plain', text));
    },
  });
}

// ------------------------------------------------------------------ Widerrufen (Widerrufsfunktion)
App.def('/pro/widerrufen', () => {
  const who = MaxAbo.who(MaxAbo.preset()), ordered = who.at;
  const h = `<div class="card"><h3 style="margin-top:0">${icon('undo-2')}Vertrag hier widerrufen</h3>
    <p class="text2 small">Als Verbraucher:in kannst du dein Abo innerhalb von 14 Tagen nach Vertragsschluss ohne Angabe von Gründen widerrufen – Einzelheiten in der <a class="lk" data-legal="agbpro">Widerrufsbelehrung</a>. Nach dem Bestätigen bekommst du deine Widerrufserklärung mit Datum und Uhrzeit zum Speichern; den Eingang bestätigen wir dir unverzüglich per E-Mail.</p>
    <form class="form" id="wd-form" onsubmit="return false">
      <label class="field"><span>Vor- und Nachname *</span><input name="name" autocomplete="name" value="${esc(who.name)}"></label>
      ${MaxAbo.contractField()}
      <label class="field"><span>Bestellt am</span><input name="ordered" type="date" value="${esc(ordered)}"></label>
      <label class="field"><span>Kundennummer oder Schlüssel-Nr. (falls zur Hand)</span><input name="no" value="${esc(who.no)}"></label>
      <label class="field"><span>E-Mail-Adresse für die Bestätigung *</span><input name="email" type="email" autocomplete="email" value="${esc(who.email)}"></label>
    </form>
    <button class="btn btn-primary btn-block btn-lg danger-fill" id="wd-go">${icon('undo-2')}Widerruf bestätigen</button></div>`;
  return {
    title: 'Vertrag hier widerrufen', tab: 'more', icon: 'undo-2', html: h,
    mount: (el) => {
      const f = el.querySelector('#wd-form');
      f.addEventListener('change', () => proCtSync(f)); proCtSync(f);
      el.querySelector('#wd-go').addEventListener('click', () => {
        const ct = MaxAbo.contractOf(f);
        const v = { name: f.name.value.trim(), contract: ct.name, ordered: f.ordered.value, no: f.no.value.trim(), email: f.email.value.trim() };
        if (!v.name || !v.contract || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email)) { UI.toast('Bitte alle Pflichtfelder (*) ausfüllen', { type: 'err' }); return; }
        const at = new Date();
        const stamp = at.toLocaleString('de-DE', { dateStyle: 'long', timeStyle: 'medium' });
        const text = [`Widerruf ${v.contract}`, '', `Hiermit widerrufe ich den von mir abgeschlossenen Vertrag „${v.contract}“${v.ordered ? `, bestellt am ${fmtD(v.ordered)}` : ''}.`, '', `Name: ${v.name}`, `E-Mail für die Bestätigung: ${v.email}`, v.no ? `Kundennummer / Schlüssel-Nr.: ${v.no}` : '', '', `Abgegeben am ${stamp} über „Vertrag hier widerrufen“ in der Schulplan-App.`, 'Bitte bestätigt mir den Eingang des Widerrufs per E-Mail.'].filter((x, i, a) => x !== '' || a[i - 1] !== '').join('\n');
        proDeclNote(ct, 'withdraw', { at: at.getTime(), email: v.email });
        proDeclSheet({ what: 'Widerrufserklärung', title: 'Widerruf erstellt', stamp, text, subject: `Widerruf ${ct.short} – ${v.name}`, file: `Widerruf-${ct.v === 'pro' ? 'Schulplan-Pro' : ct.v === 'x' ? 'Vertrag' : 'Schulplan-Max'}-${today()}.txt` });
      });
    },
  };
});

// ------------------------------------------------------------------ Vorlagen-Bibliothek
const PRO_TEMPLATES = [
  { id: 'fahrt', cat: 'Elternbriefe', t: 'Klassenfahrt', x: 'Liebe Eltern der Klasse {Klasse},\n\nvom [Datum] bis [Datum] fährt unsere Klasse nach [Ort]. Wir wohnen in [Unterkunft] und haben ein abwechslungsreiches Programm geplant.\n\nDie Kosten betragen voraussichtlich [Betrag] € (Fahrt, Unterkunft, Verpflegung, Programm). Bitte überweisen Sie den Betrag bis zum [Datum] auf [Konto/Verwendungszweck]. Wenn die Kosten für Sie eine Hürde sind, sprechen Sie mich gern vertraulich an – es gibt Unterstützungsmöglichkeiten.\n\nAm [Datum] um [Uhrzeit] lade ich Sie zu einem Informationsabend in Raum [Raum] ein.\n\nBitte geben Sie den Abschnitt unten bis zum [Datum] zurück.\n\nMit freundlichen Grüßen\n{Lehrkraft}\n\n- - - - - - - - - - - - - - - - - - - -\nName des Kindes: ______________________\n[ ] Mein Kind nimmt an der Klassenfahrt teil.\n[ ] Mein Kind braucht besondere Verpflegung/Medikamente: ______________\nUnterschrift: ______________________' },
  { id: 'wandertag', cat: 'Elternbriefe', t: 'Wandertag / Ausflug', x: 'Liebe Eltern der Klasse {Klasse},\n\nam [Datum] machen wir einen Ausflug nach/zu [Ziel]. Treffpunkt ist um [Uhrzeit] an [Treffpunkt], zurück sind wir gegen [Uhrzeit].\n\nBitte geben Sie Ihrem Kind mit: wetterfeste Kleidung, festes Schuhwerk, ausreichend Essen und Trinken sowie [ggf. Betrag] € für [Eintritt/Fahrkarte].\n\nBei Fragen erreichen Sie mich über das Sekretariat.\n\nMit freundlichen Grüßen\n{Lehrkraft}' },
  { id: 'elternabend', cat: 'Elternbriefe', t: 'Einladung zum Elternabend', x: 'Liebe Eltern der Klasse {Klasse},\n\nhiermit lade ich Sie herzlich zum Elternabend ein:\n\nDatum: [Datum]\nUhrzeit: [Uhrzeit]\nOrt: Raum [Raum], {Schule}\n\nTagesordnung:\n1. Begrüßung und Rückblick\n2. Informationen zum Schulhalbjahr (Unterricht, Leistungsnachweise, Termine)\n3. Wahl der Elternvertretung\n4. Klassenfahrt / Ausflüge\n5. Verschiedenes\n\nIch freue mich auf Ihr Kommen und den Austausch.\n\nMit freundlichen Grüßen\n{Lehrkraft}' },
  { id: 'fehl', cat: 'Elternbriefe', t: 'Hinweis auf Fehlzeiten', x: 'Liebe Eltern von [Name],\n\nin den letzten Wochen hat [Name] im Unterricht der Klasse {Klasse} mehrfach gefehlt, davon [Anzahl] Stunden ohne Entschuldigung.\n\nRegelmäßiger Unterrichtsbesuch ist wichtig für den Lernerfolg. Bitte denken Sie daran, Fehlzeiten rechtzeitig zu entschuldigen. Gern möchte ich mit Ihnen besprechen, wie wir [Name] gemeinsam unterstützen können. Bitte melden Sie sich für einen Gesprächstermin.\n\nMit freundlichen Grüßen\n{Lehrkraft}' },
  { id: 'lob', cat: 'Elternbriefe', t: 'Lob an die Eltern', x: 'Liebe Eltern von [Name],\n\nich möchte Ihnen heute einfach eine gute Nachricht schicken: [Name] hat sich in letzter Zeit sehr positiv entwickelt. Besonders aufgefallen ist mir [konkretes Beispiel, z. B. die engagierte Mitarbeit im Gruppenprojekt].\n\nDarüber freue ich mich sehr – bitte richten Sie [Name] ein großes Lob aus!\n\nHerzliche Grüße\n{Lehrkraft}' },
  { id: 'material', cat: 'Elternbriefe', t: 'Material mitbringen', x: 'Liebe Eltern der Klasse {Klasse},\n\nfür den Unterricht in [Fach] benötigt Ihr Kind ab [Datum] folgendes Material:\n\n- [Material 1]\n- [Material 2]\n- [Material 3]\n\nBitte beschriften Sie alles mit dem Namen Ihres Kindes. Vielen Dank für Ihre Unterstützung!\n\nMit freundlichen Grüßen\n{Lehrkraft}' },
  { id: 'gespraech', cat: 'Elternbriefe', t: 'Einladung zum Elterngespräch', x: 'Liebe Eltern von [Name],\n\ngern möchte ich mich mit Ihnen über die schulische Entwicklung von [Name] austauschen. Ich schlage folgende Termine vor:\n\n- [Datum], [Uhrzeit]\n- [Datum], [Uhrzeit]\n\nBitte teilen Sie mir mit, welcher Termin Ihnen passt, oder schlagen Sie einen anderen vor. Das Gespräch findet in Raum [Raum] statt (auf Wunsch auch telefonisch).\n\nMit freundlichen Grüßen\n{Lehrkraft}' },
  { id: 'regeln', cat: 'Klassenleitung', t: 'Klassenregeln', x: 'Unsere Klassenregeln – Klasse {Klasse}\n\n1. Wir begegnen uns freundlich und respektvoll.\n2. Wir hören einander zu und lassen andere ausreden.\n3. Wir melden uns, bevor wir sprechen.\n4. Wir gehen sorgsam mit eigenen und fremden Sachen um.\n5. Wir sind pünktlich und haben unser Material dabei.\n6. Wir helfen uns gegenseitig.\n7. Konflikte lösen wir mit Worten – wenn nötig mit Hilfe.\n\nUnterschriften der Klasse:' },
  { id: 'dienste', cat: 'Klassenleitung', t: 'Klassendienste', x: 'Klassendienste – Klasse {Klasse}, Woche vom [Datum]\n\nTafeldienst: ____________\nOrdnungsdienst: ____________\nBlumen/Pflanzen: ____________\nFenster & Licht: ____________\nAustausch Klassenbuch: ____________\nMüll & Recycling: ____________\n\nWechsel jeden Montag.' },
  { id: 'erste-woche', cat: 'Checklisten', t: 'Schuljahresbeginn', x: 'Checkliste Schuljahresbeginn\n\n[ ] Stundenplan und Raumplan in Schulplan eintragen\n[ ] Klassenlisten aktualisieren, neue Schüler:innen anlegen\n[ ] Notenschlüssel und Gewichtung prüfen\n[ ] Ferien und Termine im Kalender eintragen\n[ ] Klassenregeln besprechen\n[ ] Elternbrief zum Schuljahresstart\n[ ] Termin für den ersten Elternabend\n[ ] Sitzplan erstellen\n[ ] Klassendienste verteilen\n[ ] Schulbücher ausgeben und Liste führen' },
  { id: 'zeugnisse', cat: 'Checklisten', t: 'Zeugnisphase', x: 'Checkliste Zeugnisse\n\n[ ] Alle Leistungsnachweise eingetragen?\n[ ] Fehlzeiten geprüft (entschuldigt/unentschuldigt)\n[ ] Zeugnisnoten in Schulplan berechnen und prüfen\n[ ] Bemerkungen zum Arbeits- und Sozialverhalten formulieren\n[ ] Noten an die Klassenleitung melden (Frist: [Datum])\n[ ] Zeugniskonferenz am [Datum] vorbereiten\n[ ] Gefährdete Schüler:innen und Eltern informieren\n[ ] Zeugnisse ausgeben am [Datum]' },
  { id: 'fahrt-check', cat: 'Checklisten', t: 'Klassenfahrt planen', x: 'Checkliste Klassenfahrt\n\n[ ] Genehmigung durch die Schulleitung\n[ ] Ziel, Unterkunft und Anreise buchen\n[ ] Begleitpersonen klären\n[ ] Elternbrief und Elternabend\n[ ] Kosten einsammeln, Unterstützung klären\n[ ] Einverständniserklärungen und Notfallkontakte\n[ ] Gesundheitsinfos (Allergien, Medikamente) – vertraulich\n[ ] Programm und Packliste\n[ ] Erste-Hilfe-Set\n[ ] Abrechnung nach der Fahrt' },
  { id: 'vertretung', cat: 'Checklisten', t: 'Vertretungsmaterial', x: 'Vertretungsstunde – Klasse {Klasse}, [Fach]\n\nThema: [aktuelles Thema]\nMaterial: liegt im Fach / im Ordner [Ort]\n\nAblauf:\n1. Begrüßung, Anwesenheit eintragen (5 Min.)\n2. Wiederholung: [kurze Aufgabe] (10 Min.)\n3. Arbeitsauftrag: [Buch S./Arbeitsblatt] (25 Min.)\n4. Ergebnisse vergleichen / einsammeln (5 Min.)\n\nHinweise zur Klasse: [z. B. Sitzplan liegt bei]\nVielen Dank! {Lehrkraft}' },
  { id: 'rueckmeldung', cat: 'Rückmeldungen', t: 'Lernstand-Rückmeldung', x: 'Rückmeldung für [Name] – [Fach], Klasse {Klasse}\n\nDas kannst du schon richtig gut:\n- [Stärke 1]\n- [Stärke 2]\n\nDaran arbeiten wir als Nächstes:\n- [Ziel 1]\n- [Ziel 2]\n\nMein Tipp: [konkreter Tipp]\n\n{Lehrkraft}' },
  { id: 'lobsaetze', cat: 'Rückmeldungen', t: 'Lob-Sätze für Hefte', x: 'Toll gemacht – man sieht, wie viel Mühe du dir gegeben hast!\nDeine Ideen bringen die ganze Klasse weiter.\nSehr sorgfältig und übersichtlich – weiter so!\nDu hast dich richtig gesteigert. Das ist ein großer Schritt!\nKlasse erklärt – das hilft auch den anderen.\nStark, wie du drangeblieben bist!' },
];
function proFill(text) {
  const st = S.settings;
  return text.replace(/\{Lehrkraft\}/g, [st.title, st.teacher].filter(Boolean).join(' ') || '[Name der Lehrkraft]').replace(/\{Schule\}/g, st.school || '[Schule]').replace(/\{Klasse\}/g, '[Klasse]');
}
App.def('/pro/vorlagen', () => {
  const groups = groupBy(PRO_TEMPLATES, (t) => t.cat);
  const html = [...groups].map(([cat, list]) => `<div class="section-title">${esc(cat)}</div><div class="card pad0"><div class="list">${list.map((t) => `<div class="li" data-act="pro-tpl" data-id="${t.id}"><div class="li-ic set-ic" style="--lc:#7c3aed">${icon(cat === 'Checklisten' ? 'list-checks' : cat === 'Klassenleitung' ? 'users' : cat === 'Rückmeldungen' ? 'star' : 'mail')}</div><div class="li-main"><div class="li-t">${esc(t.t)}</div><div class="li-s">${esc(t.x.replace(/\s+/g, ' ').slice(0, 70))} …</div></div>${icon('chevron-right', 'chev')}</div>`).join('')}</div></div>`).join('');
  return Pro.gate('Vorlagen-Bibliothek', 'book-marked', html);
});
function proTextSheet(title, text) {
  UI.open({
    title,
    body: `<textarea class="inp pro-text" rows="14">${esc(text)}</textarea><p class="muted small">Text in [Klammern] ersetzen, dann kopieren oder teilen.</p>`,
    foot: `<button class="btn btn-ghost" data-x="note">${icon('sticky-note')}Als Notiz</button><span class="sp"></span><button class="btn" data-x="share">${icon('share-2')}Teilen</button><button class="btn btn-primary" data-x="copy">${icon('copy')}Kopieren</button>`,
    onMount: (el, m) => {
      const ta = el.querySelector('textarea');
      el.querySelector('[data-x="copy"]').addEventListener('click', () => Files.copy(ta.value));
      el.querySelector('[data-x="share"]').addEventListener('click', () => Files.share(title, ta.value));
      el.querySelector('[data-x="note"]').addEventListener('click', () => { S.notes.push({ id: uid(), title: title.slice(0, 40), body: ta.value, color: '', pinned: false, classId: '', updated: new Date().toISOString() }); save(); m.close(); UI.toast('Als Notiz gespeichert ✓'); });
    },
  });
}
A['pro-tpl'] = (el) => { if (!Pro.active()) { App.navigate('/pro'); return; } const t = PRO_TEMPLATES.find((x) => x.id === el.dataset.id); if (t) proTextSheet(t.t, proFill(t.x)); };

// ------------------------------------------------------------------ Methoden-Koffer
const PRO_METHODS = [
  ['Think-Pair-Share', 'Einzel → Partner → Plenum', '10–20 Min.', 'Erarbeitung', 'Alle denken zuerst allein nach und notieren Ideen, tauschen sich dann zu zweit aus und stellen die besten Gedanken der Klasse vor. Aktiviert alle, auch Stille.'],
  ['Gruppenpuzzle', 'Gruppen', '45–90 Min.', 'Erarbeitung', 'Stammgruppen teilen ein Thema in Teile. Expertengruppen erarbeiten je einen Teil, danach erklären die Expert:innen ihn in der Stammgruppe. Jede:r ist für einen Teil verantwortlich.'],
  ['Placemat', 'Gruppen à 4', '15–25 Min.', 'Einstieg / Erarbeitung', 'Ein großes Blatt mit vier Randfeldern und einem Mittelfeld. Jede:r schreibt still ins eigene Feld, dann einigt sich die Gruppe auf das Wichtigste in der Mitte.'],
  ['Galeriegang', 'Gruppen', '20–30 Min.', 'Präsentation', 'Gruppenergebnisse hängen als Plakate im Raum. Die Gruppen wandern von Station zu Station, ein:e Expert:in erklärt, die anderen geben Rückmeldung auf Klebezetteln.'],
  ['Kugellager', 'Innen- und Außenkreis', '10–15 Min.', 'Austausch / Wiederholung', 'Zwei Kreise stehen sich gegenüber und tauschen sich kurz aus. Auf Signal rückt der Außenkreis weiter – so entstehen viele kurze Gespräche.'],
  ['Blitzlicht', 'Plenum', '5 Min.', 'Abschluss / Reflexion', 'Jede:r sagt reihum in einem Satz, wie es läuft oder was hängen geblieben ist. Nicht kommentieren – nur sammeln.'],
  ['Fishbowl', 'Innen- und Außenkreis', '20–30 Min.', 'Diskussion', 'Eine kleine Gruppe diskutiert im Innenkreis, die anderen beobachten. Ein freier Stuhl erlaubt es, kurz mitzudiskutieren.'],
  ['Lerntempoduett', 'Einzel → Partner', '20–40 Min.', 'Erarbeitung', 'Wer mit der Einzelaufgabe fertig ist, steht auf und sucht sich eine Partnerin oder einen Partner, die oder der ebenfalls fertig ist. Jede:r arbeitet im eigenen Tempo.'],
  ['Stationenlernen', 'Einzel / Partner', '1–3 Stunden', 'Übung / Erarbeitung', 'Verschiedene Stationen mit Pflicht- und Wahlaufgaben. Ein Laufzettel zeigt den Fortschritt. Ideal zum Üben und Differenzieren.'],
  ['Mindmap', 'Einzel / Gruppe', '10–20 Min.', 'Einstieg / Sicherung', 'Ein Begriff in der Mitte, Hauptäste mit Oberbegriffen, Zweige mit Details. Macht Zusammenhänge sichtbar.'],
  ['Daumenprobe', 'Plenum', '1 Min.', 'Diagnose', 'Daumen hoch, Mitte oder runter: Wie sicher fühlt ihr euch? Schnelles Stimmungsbild, bevor es weitergeht.'],
  ['Exit-Ticket', 'Einzel', '5 Min.', 'Abschluss / Diagnose', 'Zum Stundenende beantworten alle eine kurze Frage auf einem Zettel (z. B. „Was habe ich gelernt? Was ist noch unklar?") und geben ihn beim Rausgehen ab.'],
  ['Bienenkorb', 'Nachbarn', '3–5 Min.', 'Aktivierung', 'Kurzes Murmelgespräch mit dem Sitznachbarn zu einer Frage – danach melden sich mehr Kinder, weil sie ihre Antwort schon ausprobiert haben.'],
  ['Partnerinterview', 'Partner', '10–15 Min.', 'Einstieg / Kennenlernen', 'Paare befragen sich gegenseitig mit vorbereiteten Fragen und stellen danach die Antworten der Partnerin oder des Partners vor.'],
  ['Vier Ecken', 'Plenum', '10–15 Min.', 'Einstieg / Meinungsbild', 'Vier Antworten hängen in den Raumecken. Alle gehen zu ihrer Ecke, tauschen sich dort aus und begründen ihre Wahl.'],
  ['Schreibgespräch', 'Gruppen', '15–20 Min.', 'Erarbeitung / Diskussion', 'Auf einem Plakat steht eine Frage. Die Gruppe „diskutiert" schweigend nur schriftlich, kommentiert und verbindet Beiträge mit Pfeilen.'],
  ['Lerntheke', 'Einzel / Partner', '1–2 Stunden', 'Übung', 'Aufgaben in verschiedenen Schwierigkeitsstufen liegen an einer Theke. Die Kinder wählen passend zu ihrem Lernstand und kontrollieren mit Lösungen.'],
  ['Lernen durch Lehren', 'Gruppen', '1–2 Stunden', 'Erarbeitung', 'Kleine Gruppen bereiten einen Teil des Stoffs vor und unterrichten ihn der Klasse – mit Übung und kurzer Kontrolle.'],
  ['ABC-Liste', 'Einzel / Partner', '10 Min.', 'Einstieg / Wiederholung', 'Zu jedem Buchstaben des Alphabets einen Begriff zum Thema finden. Zeigt Vorwissen und eignet sich als Wiederholung.'],
  ['Rollenspiel', 'Gruppen', '20–45 Min.', 'Anwendung', 'Eine Situation wird mit Rollenkarten gespielt und danach gemeinsam ausgewertet: Was ist passiert? Was hätte man anders machen können?'],
  ['Pro-und-Contra-Debatte', 'Plenum', '30–45 Min.', 'Diskussion', 'Zwei Seiten sammeln Argumente und tragen sie abwechselnd vor. Beobachter:innen bewerten die Überzeugungskraft der Argumente.'],
  ['Quizrunde', 'Teams', '10–20 Min.', 'Wiederholung', 'Fragen zum Thema in Runden, Teams sammeln Punkte. Mit Joker und Schätzfrage wird es spannend – perfekt vor Klassenarbeiten.'],
  ['Fehlerdetektiv', 'Einzel / Partner', '10–15 Min.', 'Übung', 'Ein Text oder eine Rechnung enthält absichtlich Fehler. Wer findet alle und kann sie erklären?'],
  ['Wochenplan', 'Einzel', 'eine Woche', 'Freiarbeit', 'Pflicht- und Wahlaufgaben für die Woche. Die Kinder planen selbst, wann sie was erledigen, und haken ab.'],
];
App.def('/pro/methoden', () => {
  const html = `<div class="card pad0"><div class="list">${PRO_METHODS.map((m, i) => `<div class="li" data-act="pro-method" data-i="${i}"><div class="li-ic set-ic" style="--lc:${COLORS[i % COLORS.length]}">${icon('lightbulb')}</div><div class="li-main"><div class="li-t">${esc(m[0])}</div><div class="li-s">${esc(m[1])} · ${esc(m[2])} · ${esc(m[3])}</div></div>${icon('chevron-right', 'chev')}</div>`).join('')}</div></div>`;
  return Pro.gate('Methoden-Koffer', 'lightbulb', html);
});
A['pro-method'] = (el) => {
  if (!Pro.active()) { App.navigate('/pro'); return; }
  const m = PRO_METHODS[Number(el.dataset.i)];
  UI.open({
    title: m[0],
    body: `<div class="chips"><span class="chip">${icon('users')}${esc(m[1])}</span><span class="chip">${icon('clock')}${esc(m[2])}</span><span class="chip">${icon('layers')}${esc(m[3])}</span></div><p>${esc(m[4])}</p>`,
    foot: `<button class="btn btn-ghost" data-x="note">${icon('sticky-note')}Als Notiz</button><span class="sp"></span><button class="btn btn-primary" data-x="close">Schließen</button>`,
    onMount: (b, mm) => {
      b.querySelector('[data-x="close"]').addEventListener('click', () => mm.close());
      b.querySelector('[data-x="note"]').addEventListener('click', () => { S.notes.push({ id: uid(), title: 'Methode: ' + m[0], body: `${m[0]} (${m[1]}, ${m[2]}, ${m[3]})\n\n${m[4]}`, color: '#ddd6fe', pinned: false, classId: '', updated: new Date().toISOString() }); save(); mm.close(); UI.toast('Als Notiz gespeichert ✓'); });
    },
  });
};

// ------------------------------------------------------------------ Mein Schuljahr in Zahlen
App.def('/pro/jahr', () => {
  const st = S.settings;
  const from = st.yearStart, to = st.yearEnd;
  const inY = (d) => d && inRange(d, from, to);
  const classes = activeClasses();
  const held = S.lessons.filter((l) => inY(l.date) && l.status !== 'ausgefallen' && (l.topic || l.content)).length;
  const fell = S.lessons.filter((l) => inY(l.date) && l.status === 'ausgefallen').length;
  const grades = S.assessments.filter((a) => inY(a.date)).reduce((n, a) => n + Object.values(a.grades || {}).filter((g) => g && g.v != null).length, 0);
  const hw = S.homework.filter((h) => inY(h.given || h.due)).length;
  const tasksDone = S.tasks.filter((t) => t.done).length;
  const perDay = [0, 1, 2, 3, 4].map((d) => S.timetable.filter((t) => t.day === d).length);
  const maxDay = Math.max(1, ...perDay);
  let html = UI.stats([{ v: classes.length, l: 'Klassen' }, { v: S.students.filter((s) => cls(s.classId) && !cls(s.classId).archived).length, l: 'Schüler:innen' }, { v: held, l: 'Stunden dokumentiert' }, { v: grades, l: 'Noten vergeben' }, { v: hw, l: 'Hausaufgaben' }, { v: tasksDone, l: 'Aufgaben erledigt' }]);
  html += `<div class="section-title">${icon('calendar-days')}Deine Woche (Stunden laut Plan)</div><div class="card"><div class="pro-bars">${perDay.map((n, i) => `<div><span style="height:${Math.round((n / maxDay) * 100)}%"></span><b>${n}</b><small>${WDS[i]}</small></div>`).join('')}</div></div>`;
  if (classes.length) {
    html += `<div class="section-title">${icon('users')}Klassen im Vergleich</div><div class="card pad0"><div class="list">${classes.map((c) => {
      const studs = studentsOf(c.id);
      const avgs = studs.map((s) => studentAverage(s.id, c.id).avg).filter((v) => v != null);
      const recs = S.attendance.filter((r) => r.classId === c.id).length;
      const abs = sum(studs.map((s) => attStats(s.id).absent));
      const quote = recs && studs.length ? Math.max(0, 100 - (100 * abs) / (recs * studs.length)) : null;
      return `<div class="li" data-nav="/class/${c.id}"><div class="li-ic set-ic" style="--lc:${classColor(c)}">${icon('users')}</div><div class="li-main"><div class="li-t">${esc(c.name)}</div><div class="li-s">${plural(studs.length, 'Schüler:in', 'Schüler:innen')}${quote != null ? ` · Anwesenheit ${fmtNum(quote, 0)} %` : ''}</div></div>${avgs.length ? avgBadge(gsOf(c.id), avg(avgs)) : '<span class="muted small">–</span>'}</div>`;
    }).join('')}</div></div>`;
  }
  html += `<p class="muted small" style="margin:8px 4px">Schuljahr ${esc(st.year || '')} · ${fell ? plural(fell, 'Stunde', 'Stunden') + ' ausgefallen · ' : ''}Alle Werte werden auf deinem Gerät berechnet.</p>`;
  return Pro.gate('Mein Schuljahr in Zahlen', 'chart-column', html);
});

// ================================================================== Schulplan KI – ohne API
// Ein kleines lernendes Textmodell (Naive Bayes über Wörter, Wortpaare und Buchstabengruppen),
// trainiert beim Start auf Beispielsätzen und lokal mit deinen Korrekturen. Nichts verlässt das Gerät.
const PRO_INTENTS = {
  tag: ['was steht heute an', 'was habe ich morgen', 'wie sieht mein tag aus', 'was ist morgen los', 'zeig mir meinen tag', 'was muss ich heute machen', 'was kommt heute', 'mein programm für morgen', 'habe ich morgen unterricht', 'wie viele stunden habe ich heute', 'was liegt am freitag an', 'was ist übermorgen'],
  woche: ['was steht diese woche an', 'wie sieht meine woche aus', 'übersicht für die nächste woche', 'was kommt nächste woche', 'wochenplan zeigen', 'was ist diese woche los', 'meine woche'],
  aufgaben: ['welche aufgaben sind offen', 'was muss ich noch erledigen', 'zeig meine todos', 'was ist noch offen', 'habe ich noch aufgaben', 'liste meine aufgaben', 'was steht auf meiner liste', 'offene punkte'],
  aufgabe_neu: ['ich muss noch die kopien machen', 'denk dran dass ich die tests korrigieren muss', 'schreib auf dass ich bücher bestellen muss', 'pack auf meine liste klassenarbeit korrigieren', 'kannst du mir eine aufgabe anlegen', 'füge hinzu elternbrief schreiben', 'nicht vergessen arbeitsblätter drucken', 'ich sollte bis freitag die noten eintragen', 'todo zeugnisse schreiben', 'trag ein dass ich den raum buchen muss', 'ich muss morgen die liste abgeben'],
  termin_neu: ['ich habe am montag einen termin beim schulamt', 'elternabend am dienstag um 19 uhr eintragen', 'trag die konferenz für donnerstag ein', 'am 3.12. ist wandertag', 'plane eine besprechung am freitag um 13 uhr', 'nächste woche mittwoch ist fortbildung', 'notier den elternsprechtag am 20.11.', 'treffen mit der schulleitung morgen um 10', 'zahnarzt am freitag um 15 uhr'],
  ha_neu: ['die 7a soll bis freitag buch seite 45 machen', 'gib der 5b als hausaufgabe arbeitsblatt 3', 'hausaufgabe für die 6c vokabeln lernen', 'die klasse 8a muss das gedicht auswendig lernen', 'hausaufgaben 9b aufgabe 4 bis montag', 'als ha bekommt die 7a die übung 2', 'die 5a soll das kapitel lesen'],
  notiz_neu: ['merk dir dass der beamer in raum 12 kaputt ist', 'schreib dir auf kopierer code 4711', 'notiz der elternabend war gut besucht', 'halte fest dass max heute gefehlt hat', 'speichere als notiz neue bücher bestellen', 'merke dir das passwort für den drucker steht im fach'],
  erinnern: ['sag mir in einer stunde bescheid wegen der kopien', 'gib mir um 15 uhr bescheid wegen der konferenz', 'gib mir morgen früh einen hinweis wegen der ausflugsliste', 'kannst du mich später an den elternanruf erinnern', 'in 20 minuten pause machen erinnern', 'bitte erinnern um 7 uhr an die schlüssel', 'weck mich um 6'],
  ferien: ['wann sind ferien', 'wie lange noch bis zu den ferien', 'wann sind die nächsten ferien', 'wann ist schulfrei', 'nächster freier tag', 'wie viele tage noch bis zu den sommerferien', 'wann ist urlaub'],
  geburtstag: ['wer hat geburtstag', 'stehen geburtstage an', 'welche schüler haben bald geburtstag', 'geburtstage diese woche', 'hat jemand geburtstag'],
  schnitt: ['wie ist der notendurchschnitt der 7a', 'durchschnitt der klasse 5b', 'wie steht die 8c', 'notenschnitt 6a', 'wie gut ist die klasse', 'welche note hat die 9b im schnitt', 'wie ist der schnitt von max', 'welche note hat lisa', 'wie steht anna in mathe', 'noten von tom'],
  schwach: ['wer ist versetzungsgefährdet', 'wer steht schlecht', 'welche schüler brauchen hilfe', 'wer hat eine fünf', 'schwache schüler in der 7a', 'wer könnte sitzen bleiben', 'wer ist gefährdet'],
  fehlzeiten: ['wer fehlt am häufigsten', 'fehlzeiten der 7a', 'wie oft hat max gefehlt', 'wer hat die meisten fehlstunden', 'unentschuldigte fehlzeiten', 'wer kommt oft zu spät', 'wie viele fehltage hat lisa'],
  pruefungen: ['welche klassenarbeiten stehen an', 'wann ist die nächste klassenarbeit', 'welche tests kommen', 'prüfungen in den nächsten wochen', 'was muss ich korrigieren', 'wann schreibt die 7a', 'welche klausuren kommen'],
  naechste: ['wann habe ich die 7a wieder', 'wann sehe ich die 5b', 'nächste stunde mit der 8c', 'was ist meine nächste stunde', 'wo muss ich als nächstes hin', 'welcher raum ist jetzt', 'wann habe ich wieder mathe', 'wann ist meine nächste stunde'],
  brief: ['schreib einen elternbrief zur klassenfahrt', 'elternbrief für den wandertag', 'einladung zum elternabend schreiben', 'brief an die eltern wegen fehlzeiten', 'schreibe eine mitteilung an die eltern', 'entwirf ein schreiben für den ausflug', 'lobbrief an die eltern', 'brief material mitbringen', 'formuliere einen elternbrief'],
  zeugnis: ['schreib eine zeugnisbemerkung für max', 'formuliere eine rückmeldung für lisa', 'zeugnistext für tom aus der 7a', 'beurteilung schreiben für anna', 'lernentwicklungsbericht für ben', 'bemerkung zum arbeitsverhalten von mia', 'zeugnisbemerkung'],
  statistik: ['wie viele schüler habe ich', 'wie viele klassen habe ich', 'wie viele noten habe ich eingetragen', 'statistik zeigen', 'zahlen zu meinem schuljahr', 'wie viele stunden habe ich gehalten', 'auswertung'],
  vorlage: ['zeig mir vorlagen', 'gibt es eine checkliste', 'checkliste für die klassenfahrt', 'klassenregeln vorlage', 'methode für gruppenarbeit', 'idee für den stundeneinstieg', 'welche methoden gibt es', 'unterrichtsmethode vorschlagen'],
  hilfe: ['was kannst du', 'hilfe', 'wie funktionierst du', 'was kann ich dich fragen', 'zeig mir beispiele', 'befehle', 'was geht alles'],
  hallo: ['hallo', 'hi', 'guten morgen', 'moin', 'servus', 'hey', 'danke', 'vielen dank', 'super danke', 'cool', 'wie geht es dir', 'tschüss', 'gute nacht'],
};
const PRO_SAMPLE = { tag: 'Was steht morgen an?', woche: 'Wie sieht meine Woche aus?', aufgaben: 'Welche Aufgaben sind offen?', aufgabe_neu: 'Ich muss bis Freitag die Tests korrigieren', termin_neu: 'Elternabend am Dienstag um 19 Uhr', ha_neu: 'Die 7a soll bis Freitag Buch S. 45 machen', notiz_neu: 'Merk dir: Beamer in Raum 12 kaputt', erinnern: 'Sag mir in einer Stunde Bescheid wegen der Kopien', ferien: 'Wann sind die nächsten Ferien?', geburtstag: 'Wer hat bald Geburtstag?', schnitt: 'Wie ist der Notendurchschnitt meiner Klassen?', schwach: 'Wer ist versetzungsgefährdet?', fehlzeiten: 'Wer fehlt am häufigsten?', pruefungen: 'Welche Klassenarbeiten stehen an?', naechste: 'Was ist meine nächste Stunde?', brief: 'Schreib einen Elternbrief zur Klassenfahrt', zeugnis: 'Schreib eine Zeugnisbemerkung für …', statistik: 'Zeig mir mein Schuljahr in Zahlen', vorlage: 'Welche Methoden gibt es?', hilfe: 'Was kannst du?', hallo: 'Hallo!' };
const PRO_STOP = new Set(['der', 'die', 'das', 'den', 'dem', 'des', 'ein', 'eine', 'einen', 'einem', 'und', 'oder', 'bitte', 'mal', 'doch', 'ja', 'nur', 'auch', 'noch', 'so', 'es', 'zu', 'im', 'in', 'an', 'am', 'um', 'mit', 'von', 'vom', 'für', 'auf', 'ist', 'sind']);

const ProAI = {
  model: null,
  clips: {},
  lastLow: null,
  norm(text) {
    let t = ' ' + String(text || '').toLowerCase() + ' ';
    t = t.replace(/\b\d{1,2}\.\d{1,2}\.(\d{2,4})?/g, ' zdatum ').replace(/\b\d{1,2}(:\d{2})? ?uhr\b/g, ' zzeit ');
    (S.classes || []).forEach((c) => { if (c.name) t = t.replace(new RegExp('(^|[^\\wäöüß])' + c.name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=$|[^\\wäöüß])', 'g'), '$1 zklasse '); });
    t = t.replace(/\b\d{1,2}[a-z]\b/g, ' zklasse ');
    (S.students || []).forEach((s) => { [s.firstName, s.lastName].filter((n) => n && n.length > 2).forEach((n) => { t = t.replace(new RegExp('(^|[^\\wäöüß])' + n.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=$|[^\\wäöüß])', 'g'), '$1 zname '); }); });
    return t;
  },
  feats(text) {
    const words = ProAI.norm(text).replace(/[^a-zäöüß0-9 ]+/g, ' ').split(/\s+/).filter((w) => w && !PRO_STOP.has(w));
    const stem = (w) => (w.length > 5 ? w.replace(/(ungen|ung|en|er|es|e|n|s)$/, '') : w);
    const out = {};
    const add = (f, n = 1) => { out[f] = (out[f] || 0) + n; };
    words.forEach((w, i) => {
      const s = stem(w);
      add('w:' + s, 1);
      if (i) add('b:' + stem(words[i - 1]) + '_' + s, 1);
      if (w.length > 3 && w[0] !== 'z') { const p = `^${w}$`; for (let j = 0; j + 4 <= p.length; j++) add('c:' + p.slice(j, j + 4), 0.25); }
    });
    return out;
  },
  train() {
    const learned = (S.settings.pro && S.settings.pro.learn) || {};
    const m = { classes: {}, vocab: new Set() };
    Object.entries(PRO_INTENTS).forEach(([intent, list]) => {
      const c = { n: 0, tot: 0, f: {} };
      [...list, ...(learned[intent] || [])].forEach((ex) => {
        c.n++;
        Object.entries(ProAI.feats(ex)).forEach(([f, v]) => { c.f[f] = (c.f[f] || 0) + v; c.tot += v; m.vocab.add(f); });
      });
      m.classes[intent] = c;
    });
    m.docs = Object.values(m.classes).reduce((n, c) => n + c.n, 0);
    ProAI.model = m;
    return m;
  },
  classify(text) {
    const m = ProAI.model || ProAI.train();
    const f = ProAI.feats(text);
    const V = m.vocab.size + 1;
    const scores = Object.entries(m.classes).map(([intent, c]) => {
      let s = Math.log(c.n / m.docs);
      Object.entries(f).forEach(([k, v]) => { if (m.vocab.has(k)) s += v * Math.log(((c.f[k] || 0) + 0.3) / (c.tot + 0.3 * V)); });
      return [intent, s];
    }).sort((a, b) => b[1] - a[1]);
    const mx = scores[0][1];
    const ex = scores.map(([i, s]) => [i, Math.exp(s - mx)]);
    const z = ex.reduce((n, [, e]) => n + e, 0);
    const known = Object.keys(f).filter((k) => m.vocab.has(k)).length;
    return { top: ex.map(([i, e]) => ({ intent: i, p: e / z })), known };
  },
  learn(text, intent) {
    const p = Pro.st();
    p.learn = p.learn || {};
    const list = (p.learn[intent] = p.learn[intent] || []);
    if (!list.includes(text) && list.length < 60) { list.push(text.slice(0, 160)); save(); ProAI.model = null; }
  },
  clip(text) { const id = uid(); ProAI.clips[id] = text; return id; },
  textBlock(title, text) {
    const id = ProAI.clip(text);
    return `<b>${esc(title)}</b><pre class="as-letter">${esc(text)}</pre><div class="btn-row"><button class="btn btn-sm" data-act="pro-clip" data-id="${id}">${icon('copy')}Kopieren</button><button class="btn btn-sm" data-act="pro-clip-edit" data-id="${id}" data-t="${esc(title)}">${icon('pencil')}Bearbeiten</button></div>`;
  },

  // ---------------------------------------------------------------- Erkennen von Klassen, Schüler:innen, Fächern
  findClass(text) {
    const t = text.toLowerCase();
    return activeClasses().find((c) => new RegExp('(^|[^\\wäöüß])' + c.name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=$|[^\\wäöüß])').test(t)) || null;
  },
  findStudent(text) {
    const words = text.toLowerCase().replace(/[^a-zäöüß ]+/g, ' ').split(/\s+/).filter((w) => w.length > 2);
    const lev = (a, b) => { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; };
    let best = null;
    S.students.filter((s) => cls(s.classId) && !cls(s.classId).archived).forEach((s) => {
      let score = 0;
      [[s.firstName, 2], [s.lastName, 2]].forEach(([n, w]) => {
        if (!n) return;
        const nl = n.toLowerCase();
        if (words.includes(nl)) score += w;
        else if (nl.length > 4 && words.some((x) => lev(x, nl) <= 1)) score += w * 0.6;
      });
      if (score && (!best || score > best.score)) best = { s, score };
    });
    return best ? best.s : null;
  },
  findSubject(text) { const t = text.toLowerCase(); return S.subjects.find((s) => t.includes(s.name.toLowerCase()) || (s.short && new RegExp('\\b' + s.short.toLowerCase() + '\\b').test(t))) || null; },
  strip(text, patterns) { let t = ' ' + text + ' '; patterns.forEach((re) => { t = t.replace(re, ' '); }); return cleanTitle(t.replace(/\s+/g, ' ').trim()); },

  // ---------------------------------------------------------------- Antworten
  async answer(text) {
    const { top, known } = ProAI.classify(text);
    const best = top[0];
    // Korrektur gelernt: Wer nach einer unsicheren Antwort einen Vorschlag antippt, bringt mir den Satz bei
    if (ProAI.lastLow && Date.now() - ProAI.lastLow.at < 120000) {
      const hit = Object.entries(PRO_SAMPLE).find(([, s]) => s === text);
      if (hit) ProAI.learn(ProAI.lastLow.text, hit[0]);
      ProAI.lastLow = null;
    }
    if (!known || best.p < 0.34) {
      ProAI.lastLow = { text, at: Date.now() };
      return { html: 'Das habe ich noch nicht sicher verstanden. Meintest du eins davon? <span class="muted small">(Wenn du antippst, lerne ich den Satz.)</span>', chips: top.slice(0, 3).map((x) => PRO_SAMPLE[x.intent]) };
    }
    const fn = ProAI.handlers[best.intent];
    const r = fn ? await fn(text) : null;
    return r ? { ...r, html: r.html + (best.p < 0.6 ? `<br><span class="muted small">Nicht das Richtige? Versuch: ${esc(PRO_SAMPLE[top[1].intent])}</span>` : '') } : null;
  },
  handlers: {
    tag: (text) => { const d = parseWhen(text).date || today(); return { html: `<b>${d === today() ? 'Heute' : esc(relDay(d))}, ${esc(fmtDW(d))}</b><br>${daySummary(d)}` }; },
    woche: (text) => { const ws = /nächst|kommend/i.test(text) ? addDays(weekStart(today()), 7) : weekStart(today()); return { html: Array.from({ length: S.settings.days || 5 }, (_, i) => addDays(ws, i)).map((d) => `<b>${esc(fmtDW(d))}</b><br>${daySummary(d)}`).join('<br><br>') }; },
    aufgaben: () => offlineAnswer('Welche Aufgaben sind offen?'),
    ferien: () => offlineAnswer('Wann sind die nächsten Ferien?'),
    geburtstag: () => offlineAnswer('Geburtstag'),
    aufgabe_neu: (text) => {
      const w = parseWhen(text);
      const title = capFirst(ProAI.strip(w.rest, [/\b(ich muss( noch)?|muss ich( noch)?|denk dran,?( dass)?( ich)?|schreib( dir)? auf,?( dass)?( ich)?|pack auf meine liste|kannst du( mir)?( bitte)?( eine)? aufgabe anlegen|füge hinzu|nicht vergessen|ich sollte|todo|to-do|trag ein,?( dass)?( ich)?|aufgabe|bis|muss|sollte|anlegen|eintragen|hinzufügen|erledigen)\b/gi]));
      if (!title) return { html: 'Wie soll die Aufgabe heißen?' };
      upsert('tasks', { title, due: w.date || '', time: w.time || '', prio: 0, cat: '', remind: !!w.time, done: false, created: today() });
      save();
      return { html: `✅ Aufgabe angelegt: <b>${esc(title)}</b>${w.date ? ` – fällig ${whenText(w.date)}${w.time ? ' um ' + w.time + ' Uhr' : ''}` : ''}`, done: true, chips: ['Welche Aufgaben sind offen?'] };
    },
    termin_neu: (text) => {
      const w = parseWhen(text);
      if (!w.date) return { html: 'An welchem Tag? Sag zum Beispiel <i>„am 3.12. um 19 Uhr“</i> oder <i>„nächsten Dienstag“</i>.' };
      const title = capFirst(ProAI.strip(w.rest, [/\b(ich habe|hab ich|trag( die| den| das)?|eintragen|ein|plane?|notier( dir)?|ist|einen termin|termin|für|beim|bei der|bei dem)\b/gi])) || 'Termin';
      const type = /konferenz/i.test(title) ? 'konferenz' : /elternabend/i.test(title) ? 'elternabend' : /sprechtag/i.test(title) ? 'sprechtag' : /ausflug|wandertag|fahrt/i.test(title) ? 'ausflug' : /fortbildung/i.test(title) ? 'fortbildung' : 'termin';
      upsert('events', { title, type, date: w.date, time: w.time || '', remind: w.time ? '60' : '1440' });
      save();
      return { html: `📅 Termin eingetragen: <b>${esc(title)}</b> ${whenText(w.date)}${w.time ? ' um ' + w.time + ' Uhr' : ''}.`, done: true };
    },
    ha_neu: (text) => {
      const c = ProAI.findClass(text);
      if (!c) return { html: `Für welche Klasse? Deine Klassen: ${activeClasses().map((x) => esc(x.name)).join(', ') || '–'}` };
      const w = parseWhen(text);
      const title = capFirst(ProAI.strip(w.rest.replace(new RegExp(c.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'ig'), ' '), [/\b(die klasse|der klasse|klasse|soll|sollen|muss|müssen|gib|gibt|als hausaufgabe|hausaufgaben?|als ha|ha|bekommt|bekommen|für die|für|bis|machen|erledigen|auf)\b/gi]));
      if (!title) return { html: 'Was ist die Hausaufgabe?' };
      upsert('homework', { title, classId: c.id, subjectId: (subjectsOf(c.id)[0] || {}).id || '', given: today(), due: w.date || nextLessonDate(c.id, today()) || addDays(today(), 7), desc: '', done: false });
      save();
      return { html: `📖 Hausaufgabe für <b>${esc(c.name)}</b>: ${esc(title)}`, done: true };
    },
    notiz_neu: (text) => {
      const body = capFirst(ProAI.strip(text, [/^\s*(merk( dir)?|merke( dir)?|schreib( dir)? auf|notiz|notiere|halte fest|speichere als notiz)\b:?/i, /^\s*(dass|das)\b/i]));
      if (!body) return { html: 'Was soll in der Notiz stehen?' };
      S.notes.push({ id: uid(), title: body.slice(0, 40), body, color: '', pinned: false, classId: '', updated: new Date().toISOString() });
      save();
      return { html: `🗒️ Notiz gespeichert: „${esc(body.slice(0, 80))}“`, done: true };
    },
    erinnern: (text) => {
      const t = text.replace(/\b(sag( mir)?|gib( mir)?|weck( mich)?|kannst du( mich)?|bitte|bescheid|einen hinweis|erinnern|später)\b/gi, ' ').replace(/\bwegen\b/gi, ' an ');
      return offlineAnswer('Erinnere mich ' + t.replace(/\s+/g, ' ').trim());
    },
    schnitt: (text) => {
      const s = ProAI.findStudent(text);
      if (s) {
        const gs = gsOf(s.classId);
        const all = studentAverage(s.id, s.classId);
        const subs = subjectsOf(s.classId).map((x) => [x, studentAverage(s.id, s.classId, { subjectId: x.id }).avg]).filter(([, v]) => v != null);
        return { html: `<b>${esc(sName(s))}</b> (${esc(cName(s.classId))}): Ø ${avgBadge(gs, all.avg)}${subs.length > 1 ? '<br>' + subs.map(([x, v]) => `${esc(x.name)}: ${avgBadge(gs, v)}`).join(' · ') : ''}<br><span class="muted small">${plural(all.n, 'Note', 'Noten')} eingetragen</span>` };
      }
      const c = ProAI.findClass(text);
      const list = c ? [c] : activeClasses();
      if (!list.length) return { html: 'Du hast noch keine Klassen angelegt.' };
      return { html: list.map((k) => { const avgs = studentsOf(k.id).map((x) => studentAverage(x.id, k.id).avg).filter((v) => v != null); return `<b>${esc(k.name)}</b>: ${avgs.length ? avgBadge(gsOf(k.id), avg(avgs)) + ` <span class="muted small">(${avgs.length} mit Noten)</span>` : '<span class="muted">noch keine Noten</span>'}`; }).join('<br>') };
    },
    schwach: (text) => {
      const c = ProAI.findClass(text);
      const list = (c ? studentsOf(c.id) : S.students.filter((s) => cls(s.classId) && !cls(s.classId).archived)).map((s) => ({ s, a: studentAverage(s.id, s.classId).avg })).filter((x) => x.a != null && gsOf(x.s.classId).failing(x.a));
      return { html: list.length ? `Im Moment mit nicht ausreichendem Schnitt:<br>${sortBy(list, (x) => -x.a).map((x) => `• ${esc(sName(x.s))} (${esc(cName(x.s.classId))}) ${avgBadge(gsOf(x.s.classId), x.a)}`).join('<br>')}<br><span class="muted small">Tipp: Ein frühes Elterngespräch hilft oft.</span>` : `Niemand${c ? ' in der ' + esc(c.name) : ''} steht aktuell im nicht ausreichenden Bereich. 👍` };
    },
    fehlzeiten: (text) => {
      const s = ProAI.findStudent(text);
      if (s) { const a = attStats(s.id); return { html: `<b>${esc(sName(s))}</b>: ${a.f} unentschuldigt, ${a.e} entschuldigt, ${a.v}× verspätet${a.minutes ? ` (${a.minutes} Min.)` : ''}.` }; }
      const c = ProAI.findClass(text);
      const list = (c ? studentsOf(c.id) : S.students.filter((x) => cls(x.classId) && !cls(x.classId).archived)).map((x) => ({ x, a: attStats(x.id) })).filter((r) => r.a.absent || r.a.v);
      if (!list.length) return { html: 'Keine Fehlzeiten erfasst. 👍' };
      const late = /spät/i.test(text);
      return { html: `${late ? 'Am häufigsten verspätet' : 'Die meisten Fehlstunden'}${c ? ' in der ' + esc(c.name) : ''}:<br>${sortBy(list, (r) => -(late ? r.a.v : r.a.absent)).slice(0, 6).map((r) => `• ${esc(sName(r.x))}${c ? '' : ' (' + esc(cName(r.x.classId)) + ')'}: ${late ? r.a.v + '× verspätet' : `${r.a.absent} (davon ${r.a.f} unentschuldigt)`}`).join('<br>')}` };
    },
    pruefungen: (text) => {
      const c = ProAI.findClass(text);
      const td = today();
      const ex = sortBy(S.assessments.filter((a) => (cat(a.catId) || {}).exam && a.date && (!c || a.classId === c.id)), 'date');
      const up = ex.filter((a) => a.date >= td).slice(0, 8);
      const toGrade = ex.filter((a) => a.date < td && a.date >= addDays(td, -30)).filter((a) => studentsOf(a.classId).some((s) => assessmentGrade(a, s.id) == null));
      return { html: `${up.length ? `<b>Kommende Prüfungen</b><br>${up.map((a) => `📝 ${esc(fmtDW(a.date))}: ${esc(a.title)} (${esc(cName(a.classId))}) – in ${daysBetween(td, a.date)} Tagen`).join('<br>')}` : 'Keine Prüfungen geplant.'}${toGrade.length ? `<br><br><b>Noch zu korrigieren</b><br>${toGrade.map((a) => `✏️ ${esc(a.title)} (${esc(cName(a.classId))})`).join('<br>')}` : ''}` };
    },
    naechste: (text) => {
      const c = ProAI.findClass(text);
      const sub = ProAI.findSubject(text);
      const nm = nowMin();
      for (let i = 0; i < 21; i++) {
        const d = addDays(today(), i);
        if (holidayOn(d)) continue;
        const l = lessonsOn(d).find((x) => !x.cancelled && (!c || x.classId === c.id) && (!sub || x.subjectId === sub.id) && (i > 0 || (tmin((periodTime(x.period) || {}).e) || 0) > nm));
        if (l) { const p = periodTime(l.period) || {}; return { html: `Nächste Stunde${c ? ' mit der ' + esc(c.name) : sub ? ' ' + esc(sub.name) : ''}: <b>${esc(whenText(d))}, ${l.period + 1}. Stunde</b>${p.s ? ` (${esc(p.s)}–${esc(p.e)})` : ''} · ${esc(lessonLabel(l))}${lessonRoom(l) ? ' · Raum ' + esc(lessonRoom(l)) : ''}` }; }
      }
      return { html: 'In den nächsten drei Wochen habe ich keine passende Stunde im Stundenplan gefunden.' };
    },
    brief: (text) => {
      const t = text.toLowerCase();
      const c = ProAI.findClass(text);
      const w = parseWhen(text);
      const id = /fahrt|reise/.test(t) ? 'fahrt' : /wander|ausflug|exkursion/.test(t) ? 'wandertag' : /elternabend/.test(t) ? 'elternabend' : /fehl|abwesen/.test(t) ? 'fehl' : /lob/.test(t) ? 'lob' : /material/.test(t) ? 'material' : /gespräch/.test(t) ? 'gespraech' : null;
      const money = /(\d+(?:[,.]\d{1,2})?)\s?(€|euro)/i.exec(text);
      if (!id) return { html: 'Welche Art von Elternbrief? Ich habe Vorlagen für:', chips: ['Elternbrief zur Klassenfahrt', 'Einladung zum Elternabend', 'Elternbrief Wandertag', 'Lobbrief an die Eltern'] };
      let x = proFill(PRO_TEMPLATES.find((y) => y.id === id).x);
      if (c) x = x.replace(/\[Klasse\]/g, c.name);
      if (w.date) x = x.replace('[Datum]', fmtDL(w.date));
      if (w.time) x = x.replace('[Uhrzeit]', w.time + ' Uhr');
      if (money) x = x.replace('[Betrag]', money[1]);
      return { html: ProAI.textBlock('Entwurf: ' + PRO_TEMPLATES.find((y) => y.id === id).t, x) };
    },
    zeugnis: (text) => {
      const s = ProAI.findStudent(text);
      if (!s) return { html: 'Für wen? Nenne den Namen, z. B. <i>„Zeugnisbemerkung für Max Muster“</i>.' };
      const first = s.firstName || sName(s);
      const gs = gsOf(s.classId);
      const a = studentAverage(s.id, s.classId).avg;
      const lvl = a == null ? 3 : gs.level(a);
      const obs = S.observations.filter((o) => o.studentId === s.id);
      const n = (k) => obs.filter((o) => o.kind === k).length;
      const att = attStats(s.id);
      const parts = [];
      parts.push(lvl <= 2 ? `${first} arbeitet sehr zuverlässig und erzielt gute bis sehr gute Ergebnisse.` : lvl === 3 ? `${first} zeigt insgesamt solide Leistungen und arbeitet überwiegend zuverlässig.` : lvl === 4 ? `${first} erbringt in Teilen ausreichende Leistungen und kann durch mehr Übung noch deutlich sicherer werden.` : `${first} braucht im Moment noch viel Unterstützung, um die Anforderungen sicher zu erfüllen.`);
      if (n('plus') > n('minus') + 1) parts.push(`${first} beteiligt sich aktiv und mit eigenen Ideen am Unterricht.`);
      else if (n('minus') > n('plus') + 1) parts.push(`Eine regelmäßigere Beteiligung am Unterricht würde ${first} helfen, Gelerntes zu festigen.`);
      if (n('lob')) parts.push(`Besonders hervorzuheben ist ${first}s Engagement, das mehrfach positiv aufgefallen ist.`);
      if (n('ha') >= 3) parts.push(`Die Hausaufgaben sollte ${first} zuverlässiger erledigen.`);
      if (n('mat') >= 3) parts.push(`Arbeitsmaterialien sollten vollständig mitgebracht werden.`);
      if (n('stoer') >= 3) parts.push(`Wir arbeiten gemeinsam daran, dass ${first} Regeln im Unterricht noch besser einhält.`);
      if (att.f >= 3) parts.push(`Die unentschuldigten Fehlzeiten sollten zukünftig vermieden werden.`);
      parts.push(lvl <= 3 ? `Weiter so!` : `Ich bin zuversichtlich, dass ${first} mit Ausdauer Fortschritte machen wird.`);
      return { html: ProAI.textBlock(`Bemerkung für ${sName(s)}`, parts.join(' ')) + '<span class="muted small">Entwurf aus deinen Noten, Beobachtungen und Fehlzeiten – bitte prüfen und anpassen.</span>' };
    },
    statistik: () => { setTimeout(() => App.navigate('/pro/jahr'), 500); return { html: `${plural(activeClasses().length, 'Klasse', 'Klassen')}, ${plural(S.students.length, 'Schüler:in', 'Schüler:innen')}, ${plural(S.assessments.length, 'Leistungsnachweis', 'Leistungsnachweise')}. Ich öffne „Mein Schuljahr in Zahlen“ …` }; },
    vorlage: (text) => { const m = /methode|einstieg|idee|gruppenarbeit/i.test(text); setTimeout(() => App.navigate(m ? '/pro/methoden' : '/pro/vorlagen'), 500); return { html: m ? `Ich öffne den Methoden-Koffer mit ${PRO_METHODS.length} Methoden …` : `Ich öffne die Vorlagen-Bibliothek mit ${PRO_TEMPLATES.length} Vorlagen …` }; },
    hilfe: () => ({ html: '<b>Schulplan KI</b> versteht freie Sätze – ohne API und ohne Internet. Ich kann Einträge anlegen, deinen Tag zusammenfassen, Noten und Fehlzeiten auswerten, Elternbriefe und Zeugnisbemerkungen entwerfen und die nächste Stunde finden. Probier:', chips: [PRO_SAMPLE.aufgabe_neu, PRO_SAMPLE.schwach, PRO_SAMPLE.brief, PRO_SAMPLE.naechste] }),
    hallo: (text) => ({ html: /dank/i.test(text) ? 'Gern geschehen! 😊' : /tschüss|nacht/i.test(text) ? 'Bis bald – schönen Feierabend! 👋' : `Hallo${teacherName() ? ' ' + esc(teacherName()) : ''}! 👋 Womit kann ich helfen?`, chips: [PRO_SAMPLE.tag, PRO_SAMPLE.aufgaben] }),
  },
};
A['pro-clip'] = (el) => { const t = ProAI.clips[el.dataset.id]; if (t) Files.copy(t); };
A['pro-clip-edit'] = (el) => { const t = ProAI.clips[el.dataset.id]; if (t) proTextSheet(el.dataset.t || 'Text', t); };

setTimeout(() => { if (typeof S !== 'undefined' && S && Pro.avail()) Pro.recheck(); }, 300);
