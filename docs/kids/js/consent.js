/* Zustimmung zu Nutzungsbedingungen und Datenschutzerklärung:
   - nach einem Update bzw. wenn sich die Texte ändern (blockierender Dialog),
   - beim ersten Start (im Willkommens-Dialog),
   - beim Gründen/Beitreten im Kollegium, bei der Anmeldung im Schulleitermodus und für den KI-Modus.
   Zustimmungen werden nur lokal gespeichert (Fassung + Zeitpunkt). Rechtstexte: js/legal.js. */
'use strict';

const CONSENT_SCOPES = {
  team: {
    text: 'Beim Gründen bzw. Beitreten teilst du dein Profil und alles, was du im Kollegium veröffentlichst, mit den Mitgliedern dieses Teams – Ende-zu-Ende verschlüsselt.',
    label: 'Ich stimme der Weitergabe im Kollegium zu und halte die Regeln für das Kollegium ein',
    err: 'Bitte stimme zu, damit du das Kollegium nutzen kannst',
  },
  leader: {
    text: 'Der Schulleitermodus ist nur für Mitglieder der Schulleitung oder von ihr beauftragte Personen. Du verwaltest damit auch Daten des Kollegiums, z. B. Abwesenheiten.',
    label: 'Ich gehöre zur Schulleitung bzw. bin beauftragt und beachte die Nutzungsbedingungen',
    err: 'Bitte bestätige, dass du zur Schulleitung gehörst',
  },
  ai: {
    text: 'Im KI-Modus gehen deine Fragen und die dafür nötigen Einträge direkt von deinem Gerät an Anthropic (USA). Dort gilt nicht dasselbe Datenschutzniveau wie in der EU. Schülerdaten nur, wenn du sie zusätzlich freigibst.',
    label: 'Ich willige in die Übermittlung an Anthropic ein (jederzeit widerrufbar)',
    err: 'Für den KI-Modus brauchen wir deine Einwilligung',
  },
};

const Consent = {
  get() { const c = S.settings && S.settings.consent; return c && typeof c === 'object' ? c : {}; },
  ok(scope = 'base') { return Consent.get()[scope] === LEGAL_VERSION; },
  set(scope) { S.settings.consent = { ...Consent.get(), [scope]: LEGAL_VERSION, [scope + 'At']: new Date().toISOString() }; save(); },
  revoke(scope) {
    const c = { ...Consent.get() };
    delete c[scope]; delete c[scope + 'At'];
    c[scope + 'Revoked'] = new Date().toISOString();
    S.settings.consent = c; save();
  },
  doc(doc) {
    if (doc === 'licenses') return { title: 'Lizenzen', lead: 'Schulplan nutzt Software und Schriften anderer Projekte. Es gelten deren Lizenzen.', sections: [['dritt', 'Verwendete Software', `<p>Symbole: Lucide Icons (ISC) · Schrift: ${typeof edMax === 'function' && edMax() ? 'Figtree und Inter' : 'Inter'} (SIL Open Font License 1.1) · QR-Codes: qrcode-generator (MIT) und jsQR (Apache License 2.0) · KI-Modus: Anthropic TypeScript SDK (Apache License 2.0) · Desktop: Electron (MIT) und Chromium (BSD-3-Clause und weitere).</p><p>Die Nutzungsrechte an Schulplan selbst stehen in den <a class="lk" data-legal="terms">Nutzungsbedingungen</a>.</p>`]] };
    const all = legalDocs('app');
    return all[doc] || all.terms;
  },
  // Welche Rechtstexte es in dieser Ausgabe gibt
  list() {
    const ed = typeof EDITION !== 'undefined' ? EDITION : 'full';
    return ['terms', 'privacy', ...(ed === 'kids' ? [] : ['agb']), ...(ed === 'full' || edOwn() ? ['agbpro'] : []), 'imprint', 'licenses'];
  },
  // „1. Text“ bzw. „§ 1 Text“ → ['1.', 'Text']
  splitH(h) { const m = /^(§\s?\d+|\d+\.)\s+(.*)$/.exec(h); return m ? [m[1], m[2]] : ['', h]; },
  sections(d) {
    return d.sections.map(([id, h, html]) => {
      const [n, t] = Consent.splitH(h);
      return `<section class="legal-sec${id === 'kurz' ? ' is-sum' : ''}" id="lg-${id}"><h3>${n ? `<span class="lp-hn">${n}</span>` : ''}<span>${t}</span></h3>${html}</section>`;
    }).join('');
  },
  html(doc) {
    const d = Consent.doc(doc);
    return `<p class="muted small legal-lead">${d.lead}</p>` + Consent.sections(d);
  },
  // Rechtstext als ganze, gut lesbare Seite: Kopf, Inhaltsverzeichnis, Text, Kontakt, weitere Texte
  page(doc, inModal) {
    const key = LEGAL_META[doc] ? doc : 'terms';
    const d = Consent.doc(key);
    const words = d.sections.reduce((n, s) => n + String(s[2]).replace(/<[^>]*>/g, ' ').split(/\s+/).filter(Boolean).length, 0);
    const mins = Math.max(1, Math.round(words / 200));
    const lead = String(d.lead || '').replace(/\s*Stand: .*?\d{4}\.?\s*$/, '');
    const toc = d.sections.length >= 6 ? `<nav class="lp-toc" aria-label="Inhalt"><b>Inhalt</b><ol>${d.sections.map(([id, h]) => {
      const [n, t] = Consent.splitH(h);
      return `<li><a data-act="lp-go" data-id="lg-${id}"><span class="lp-n">${n ? n.replace(/\.$/, '') : '•'}</span><span class="sp">${t}</span>${icon('chevron-right')}</a></li>`;
    }).join('')}</ol></nav>` : '';
    const others = Consent.list().filter((k) => k !== key).map((k) => `<a class="lp-doc" data-legal="${k}"><span class="lp-doc-ic">${icon(LEGAL_META[k].ic)}</span><span class="sp">${Consent.doc(k).title}</span>${icon('chevron-right')}</a>`).join('');
    return `<div class="lp">
      ${inModal ? `<div class="lp-bar"><button class="tb-btn" data-act="lp-close" aria-label="Zurück">${icon('arrow-left')}</button><div class="lp-bar-t">${d.title}</div></div>` : ''}
      <div class="lp-in">
        <header class="lp-hero">
          <div class="lp-ic">${icon(LEGAL_META[key].ic)}</div>
          <h1>${d.title}</h1>
          ${lead ? `<p class="lp-lead">${lead}</p>` : ''}
          <div class="lp-meta"><span title="Stand">${icon('calendar')}${LEGAL_STAND}</span><span>${icon('clock')}${mins} Min. Lesezeit</span></div>
        </header>
        ${toc}
        <article class="legal-doc">${Consent.sections(d)}</article>
        ${key === 'imprint' ? '' : Consent.contactCard(true)}
        <div class="lp-more"><b>Weitere Rechtstexte</b>${others}</div>
        <button class="lp-top" data-act="lp-top">${icon('chevron-up')}Nach oben</button>
      </div>
    </div>`;
  },
  // Anbieter mit Adresse, E-Mail und Telefon (aus js/legal.js)
  contactCard(head) {
    const tel = SELLER.phone ? SELLER.phone.replace(/[^+\d]/g, '') : '';
    return `<div class="lp-contact">
      ${head ? `<div class="lp-contact-h"><div class="lp-ic sm">${icon('building')}</div><div><b>Anbieter &amp; Kontakt</b><span>Fragen zum Datenschutz oder zu deinen Rechten? Melde dich gern.</span></div></div>` : ''}
      <p>${sellerAddress()}</p>
      <div class="lp-contact-b">${SELLER.email ? `<a class="btn btn-soft btn-sm" href="mailto:${esc(SELLER.email)}">${icon('mail')}${esc(SELLER.email)}</a>` : ''}${tel ? `<a class="btn btn-soft btn-sm" href="tel:${esc(tel)}">${icon('phone')}${esc(SELLER.phone)}</a>` : ''}</div>
    </div>`;
  },
  showDoc(doc) {
    // Ein schon offener Rechtstext wird ersetzt – so stapeln sich keine Seiten
    const top = UI.stack[UI.stack.length - 1];
    if (top && top.el.classList.contains('legal-page')) top.close();
    UI.open({
      cls: 'legal-page', full: true, noHead: true, body: Consent.page(doc, true),
      onMount: (el) => {
        const sb = el.querySelector('.sheet-b');
        const bar = el.querySelector('.lp-bar');
        sb.addEventListener('scroll', () => bar.classList.toggle('scrolled', sb.scrollTop > 8), { passive: true });
      },
    });
  },

  // ------------------------------------------------------------- blockierender Dialog
  gate(mode) {
    if (document.getElementById('consent-gate')) return;
    const el = document.createElement('div');
    el.id = 'consent-gate';
    el.className = 'cg';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    const intro = mode === 'changed'
      ? `Die Nutzungsbedingungen bzw. die Datenschutzerklärung wurden geändert (Fassung vom ${LEGAL_STAND}). Bitte lies die neue Fassung und stimme zu, um Schulplan weiter zu nutzen.`
      : 'Mit diesem Update gibt es Nutzungsbedingungen und eine überarbeitete Datenschutzerklärung. Bitte lies sie und stimme zu, um Schulplan weiter zu nutzen.';
    const main = () => `<div class="cg-card">
        <div class="cg-ic">${icon('shield-check')}</div>
        <h2>Bitte stimme zu</h2>
        <p class="text2">${intro}</p>
        <ul class="cg-list">${(typeof EDITION !== 'undefined' && EDITION === 'kids' ? LEGAL_SUMMARY_KIDS : typeof mxShell === 'function' && mxShell() ? [...LEGAL_SUMMARY, ...LEGAL_SUMMARY_MAX] : LEGAL_SUMMARY).map((t) => `<li>${icon('circle-check')}<span>${esc(t)}</span></li>`).join('')}</ul>
        <label class="cg-check"><input type="checkbox" id="cg-terms"><span>Ich akzeptiere die <a class="lk" data-legal="terms">Nutzungsbedingungen</a>.</span></label>
        <label class="cg-check"><input type="checkbox" id="cg-priv"><span>Ich habe die <a class="lk" data-legal="privacy">Datenschutzerklärung</a> gelesen.</span></label>
        <button class="btn btn-primary btn-block btn-lg" id="cg-ok" disabled>${icon('check')}Zustimmen und weiter</button>
        <button class="btn btn-ghost btn-block" id="cg-no">Ablehnen</button>
        <p class="muted small center">Fassung vom ${LEGAL_STAND} · <a class="lk" data-legal="imprint">Impressum</a></p>
      </div>`;
    const declined = () => `<div class="cg-card">
        <div class="cg-ic warn">${icon('triangle-alert')}</div>
        <h2>Ohne Zustimmung geht es nicht</h2>
        <p class="text2">Schulplan kann nur genutzt werden, wenn du den Nutzungsbedingungen zustimmst. Deine Daten bleiben auf diesem Gerät. Du kannst sie jetzt als Datei sichern und die App danach deinstallieren.</p>
        <button class="btn btn-soft btn-block" id="cg-export">${icon('download')}Meine Daten exportieren</button>
        <button class="btn btn-primary btn-block" id="cg-back">Zurück zur Zustimmung</button>
      </div>`;
    const wire = () => {
      const t = el.querySelector('#cg-terms');
      const p = el.querySelector('#cg-priv');
      const ok = el.querySelector('#cg-ok');
      if (t) {
        const upd = () => { ok.disabled = !(t.checked && p.checked); };
        t.addEventListener('change', upd); p.addEventListener('change', upd);
        ok.addEventListener('click', () => {
          if (!(t.checked && p.checked)) return;
          Consent.set('base');
          el.classList.add('out');
          setTimeout(() => el.remove(), 260);
          UI.toast('Danke! Viel Freude mit Schulplan.');
        });
        el.querySelector('#cg-no').addEventListener('click', () => { el.innerHTML = declined(); wire(); });
      } else {
        el.querySelector('#cg-export').addEventListener('click', () => { if (typeof A['backup-export'] === 'function') A['backup-export'](); });
        el.querySelector('#cg-back').addEventListener('click', () => { el.innerHTML = main(); wire(); });
      }
    };
    el.innerHTML = main();
    wire();
    document.body.appendChild(el);
  },
  // Nach dem Start: wer Schulplan schon nutzt, aber der aktuellen Fassung noch nicht zugestimmt hat
  boot() {
    if (!S.settings.onboarded || Consent.ok('base')) return;
    Consent.gate(Consent.get().base ? 'changed' : 'update');
  },

  // ------------------------------------------------------------- Felder für Formulare (Kollegium, KI)
  fields(scope) {
    const t = CONSENT_SCOPES[scope];
    return [
      { type: 'html', html: `<div class="consent-box">${icon('shield-check')}<div>${esc(t.text)} <a class="lk" data-legal="privacy">Datenschutzerklärung</a> · <a class="lk" data-legal="terms">Nutzungsbedingungen</a></div></div>` },
      { k: 'consent_' + scope, label: t.label, type: 'switch' },
    ];
  },
  check(v, scope) {
    if (!v['consent_' + scope]) { UI.toast(CONSENT_SCOPES[scope].err, { type: 'err', ms: 4000 }); return false; }
    Consent.set(scope);
    return true;
  },

  settingsSection() {
    return `<div class="section-title">Datenschutz &amp; Recht</div><div class="card pad0"><div class="list">
      ${setItem('shield-check', 'Datenschutz & Recht', 'Alle Rechtstexte, Zustimmungen und Kontakt', 'data-nav="/legal"')}
      ${setItem('shield', 'Datenschutzerklärung', 'Was mit deinen Daten passiert', 'data-legal="privacy"')}
      ${setItem('file-text', 'Nutzungsbedingungen', `Fassung vom ${LEGAL_STAND}`, 'data-legal="terms"')}
      ${setItem('building', 'Impressum', 'Anbieter und Kontakt', 'data-legal="imprint"')}
      ${setItem('badge-check', 'Meine Zustimmungen', Consent.ok('base') ? `Zugestimmt am ${fmtD(String(Consent.get().baseAt || '').slice(0, 10))}` : 'Noch nicht zugestimmt', 'data-act="consent-status"')}
    </div></div>`;
  },
};

// Rechtstexte öffnen sich überall (auch über Dialogen und dem Zustimmungsdialog) als eigenes Fenster
document.addEventListener('click', (e) => {
  const a = e.target && e.target.closest ? e.target.closest('[data-legal]') : null;
  if (!a) return;
  e.preventDefault();
  e.stopPropagation();
  Consent.showDoc(a.dataset.legal);
}, true);

const LEGAL_META = {
  terms: { ic: 'file-text', sub: 'Regeln für die Nutzung von Schulplan' },
  privacy: { ic: 'shield-check', sub: 'Was mit deinen Daten passiert' },
  agb: { ic: 'scroll-text', sub: 'Schullizenz für Schulen und Unternehmen' },
  agbpro: { ic: 'gem', sub: 'Abos Schulplan Pro und Schulplan Max, mit Widerrufsbelehrung' },
  imprint: { ic: 'building', sub: 'Anbieter und Kontakt' },
  licenses: { ic: 'package', sub: 'Verwendete Software und Schriften' },
};
const legalTab = () => (typeof EDITION !== 'undefined' && EDITION === 'kids' ? 'kmore' : 'more');

App.def('/legal/:doc', (p) => {
  const d = Consent.doc(p.doc);
  return { title: d.title, tab: legalTab(), icon: 'file-text', back: true, cls: 'lp-route', html: Consent.page(p.doc, false) };
});

// Übersicht: alle Rechtstexte, Zustimmungen und Kontakt an einem Ort
App.def('/legal', () => {
  const c = Consent.get();
  const kids = typeof EDITION !== 'undefined' && EDITION === 'kids';
  const row = (scope, label) => {
    const on = Consent.ok(scope);
    const at = c[scope + 'At'] ? fmtD(String(c[scope + 'At']).slice(0, 10)) : '';
    return `<div class="li"><div class="li-ic ${on ? 'lh-ok' : 'lh-no'}">${icon(on ? 'circle-check' : 'circle')}</div><div class="li-main"><div class="li-t">${label}</div><div class="li-s">${on ? 'Zugestimmt am ' + at : 'Nicht zugestimmt'}</div></div></div>`;
  };
  return {
    title: 'Datenschutz & Recht', tab: legalTab(), icon: 'shield-check', back: true,
    html: `<div class="lh-hero"><div class="lp-ic">${icon('shield-check')}</div><div class="sp"><b>Deine Daten, deine Rechte</b><span>Alle Rechtstexte, deine Zustimmungen und der Kontakt zum Anbieter – an einem Ort.</span></div></div>
      <div class="section-title">Rechtstexte</div>
      <div class="card pad0"><div class="list">${Consent.list().map((k) => `<div class="li" data-legal="${k}"><div class="li-ic">${icon(LEGAL_META[k].ic)}</div><div class="li-main"><div class="li-t">${Consent.doc(k).title}</div><div class="li-s">${LEGAL_META[k].sub}</div></div>${icon('chevron-right', 'chev')}</div>`).join('')}</div></div>
      <div class="section-title">Deine Zustimmungen</div>
      <div class="card pad0"><div class="list">${row('base', 'Nutzungsbedingungen & Datenschutz')}${kids ? '' : row('team', 'Kollegium') + row('leader', 'Schulleitermodus') + row('ai', 'KI-Modus (Übermittlung an Anthropic)')}</div></div>
      ${!kids && Consent.ok('ai') ? `<button class="btn btn-soft btn-block mt" data-act="lh-ai-off">${icon('x')}KI-Einwilligung widerrufen</button>` : ''}
      <p class="muted small lh-note">Zustimmungen werden nur auf diesem Gerät gespeichert (Fassung vom ${LEGAL_STAND}).${kids ? '' : ' Die Einwilligung für das Kollegium widerrufst du, indem du das Team verlässt.'}</p>
      <div class="section-title">Anbieter &amp; Kontakt</div>
      ${Consent.contactCard(false)}`,
  };
});

A['lp-go'] = (el) => {
  const root = el.closest('.lp') || document;
  const s = root.querySelector('#' + el.dataset.id);
  if (!s) return;
  // kurze Wege weich scrollen, lange direkt springen
  const sc = el.closest('.sheet-b') || document.getElementById('view');
  const far = !sc || Math.abs(s.getBoundingClientRect().top - sc.getBoundingClientRect().top) > 2400;
  s.scrollIntoView({ behavior: far ? 'auto' : 'smooth', block: 'start' });
};
A['lp-top'] = (el) => { const sc = el.closest('.sheet-b') || document.getElementById('view'); if (sc) sc.scrollTo({ top: 0, behavior: 'smooth' }); };
A['lp-close'] = () => UI.closeTop();
A['lh-ai-off'] = () => {
  Consent.revoke('ai');
  if (typeof Assist !== 'undefined') { Assist.conf().mode = 'offline'; save(); }
  App.refresh(); UI.toast('Einwilligung widerrufen – der Assistent arbeitet jetzt offline');
};

A['consent-status'] = () => {
  const c = Consent.get();
  const row = (scope, label) => {
    const on = Consent.ok(scope);
    const at = c[scope + 'At'] ? fmtD(String(c[scope + 'At']).slice(0, 10)) : '';
    return `<div class="li"><div class="li-ic" style="${on ? 'background:rgba(22,163,74,.13);color:#16a34a' : ''}">${icon(on ? 'circle-check' : 'circle')}</div><div class="li-main"><div class="li-t">${label}</div><div class="li-s">${on ? 'Zugestimmt am ' + at + ' (Fassung ' + esc(LEGAL_STAND) + ')' : (c[scope + 'Revoked'] ? 'Widerrufen' : 'Nicht erteilt')}</div></div></div>`;
  };
  UI.open({
    title: 'Meine Zustimmungen',
    body: `<p class="text2" style="margin-top:0">Gespeichert nur auf diesem Gerät.</p><div class="card pad0"><div class="list">
      ${row('base', 'Nutzungsbedingungen & Datenschutzerklärung')}${row('team', 'Kollegium')}${row('leader', 'Schulleitermodus')}${row('ai', 'KI-Modus (Übermittlung an Anthropic)')}</div></div>
      <p class="muted small">Die Einwilligung für das Kollegium widerrufst du, indem du das Team verlässt (Kollegium → ⋯).</p>`,
    foot: Consent.ok('ai') ? `<span class="sp"></span><button class="btn btn-soft" data-x="ai">${icon('x')}KI-Einwilligung widerrufen</button>` : '',
    onMount: (el, m) => {
      const b = el.querySelector('[data-x="ai"]');
      if (b) b.addEventListener('click', () => {
        Consent.revoke('ai');
        if (typeof Assist !== 'undefined') { Assist.conf().mode = 'offline'; save(); }
        m.close(); App.refresh(); UI.toast('Einwilligung widerrufen – der Assistent arbeitet jetzt offline');
      });
    },
  });
};
