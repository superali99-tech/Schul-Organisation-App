/* Rechtstexte von Schulplan – eine Quelle für App und Website:
   Nutzungsbedingungen, Datenschutzerklärung, AGB für die Schullizenz, AGB für Schulplan Pro, Impressum.
   Die Website liest diese Datei beim Bauen (module.exports am Ende). */
'use strict';

// Fassung der Texte. Bei jeder inhaltlichen Änderung neues Datum eintragen –
// dann bittet die App alle Nutzer:innen beim nächsten Start erneut um Zustimmung.
var LEGAL_VERSION = '2026-12-19.1';
var LEGAL_STAND = '19. Dezember 2026';

// ------------------------------------------------------------------------------------------
// ANGABEN DES ANBIETERS – vor dem Verkauf der Schullizenz vollständig ausfüllen.
// Pflicht nach § 5 DDG: Name, ladungsfähige Anschrift (kein Postfach) und E-Mail-Adresse.
// Eine eigene E-Mail-Adresse nur für Schulplan und eine Impressums-Anschrift (Dienstleister)
// sind erlaubt. Solange etwas fehlt, zeigen App und Website „[…]“ und Bestellungen sind gesperrt.
// ------------------------------------------------------------------------------------------
var SELLER = {
  name: 'Chris Bödger', // Vor- und Nachname bzw. Firma
  street: 'Hirschberger Straße 22', // Straße und Hausnummer
  city: '23879 Mölln', // Postleitzahl und Ort
  country: 'Deutschland',
  email: 'chrisboedger@outlook.de', // E-Mail-Adresse für Kontakt und Bestellungen (Pflicht)
  phone: '+49 176 70888183', // Telefon – Pflicht für den Verkauf von Schulplan Pro an Verbraucher (Art. 246a § 1 EGBGB), sonst freiwillig
  vatId: '',         // Umsatzsteuer-Identifikationsnummer, falls vorhanden
  vatMode: 'kleinunternehmer', // 'kleinunternehmer' (§ 19 UStG) oder 'regelbesteuert' (19 % USt.)
  authority: 'Unabhängiges Landeszentrum für Datenschutz Schleswig-Holstein (ULD), Holstenstraße 98, 24103 Kiel', // Datenschutz-Aufsichtsbehörde am Wohn-/Geschäftssitz (z. B. „Landesbeauftragte für Datenschutz und Informationsfreiheit Nordrhein-Westfalen“)
};
// Schullizenz: Preis und Zahlungsziel
var SHOP = { price: 300, payDays: 14, deliveryDays: 5, supportMonths: 12 };
// Schulplan Pro: Monats-Abo für Lehrkräfte (auch Verbraucher). Preis inkl. USt.
// checkoutUrl: optional – Bestellseite eines Zahlungsanbieters (z. B. Stripe Payment Link für das Abo).
// cancelUrl:   optional – Kundenportal des Zahlungsanbieters (Kündigung mit sofortiger Bestätigung).
var PRO_SHOP = { name: 'Schulplan Pro', price: 19.99, period: 'Monat', trialDays: 7, payDays: 14, keyDevices: 5, checkoutUrl: '', cancelUrl: '' };

var GITHUB_REPO = 'https://github.com/superali99-tech/Schul-Organisation-App';

function lgEsc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function lgPh(v, label) { return v ? lgEsc(v) : `<span class="ph">[${label}]</span>`; }
function sellerReady() { return !!(SELLER.name && SELLER.street && SELLER.city && SELLER.email && (SELLER.vatMode === 'kleinunternehmer' || SELLER.vatMode === 'regelbesteuert')); }
function sellerAddress() {
  return `${lgPh(SELLER.name, 'Name des Anbieters')}<br>${lgPh(SELLER.street, 'Straße und Hausnummer')}<br>${lgPh(SELLER.city, 'PLZ und Ort')}<br>${lgEsc(SELLER.country)}`;
}
function sellerMail() { return SELLER.email ? `<a href="mailto:${lgEsc(SELLER.email)}">${lgEsc(SELLER.email)}</a>` : lgPh('', 'E-Mail-Adresse'); }
function sellerContact() { return `E-Mail: ${sellerMail()}${SELLER.phone ? `<br>Telefon: <a href="tel:${lgEsc(SELLER.phone.replace(/[^+\d]/g, ''))}">${lgEsc(SELLER.phone)}</a>` : ''}`; }
function priceText() { return `${SHOP.price} €`; }
function proReady() { return sellerReady() && !!SELLER.phone; }
function proPriceLegal() { return `${PRO_SHOP.price.toFixed(2).replace('.', ',')} € pro ${PRO_SHOP.period}`; }
function vatText(price = SHOP.price) {
  if (SELLER.vatMode === 'kleinunternehmer') return 'Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.';
  if (SELLER.vatMode === 'regelbesteuert') return `Der Preis enthält 19 % Umsatzsteuer (${(price - price / 1.19).toFixed(2).replace('.', ',')} €).`;
  return lgPh('', 'Hinweis zur Umsatzsteuer – vor dem Verkaufsstart ergänzen');
}

/** Alle Texte. ctx = 'app' (Links innerhalb der App) oder 'web' (Links zwischen den Seiten der Website). */
function legalDocs(ctx) {
  const web = { terms: 'nutzungsbedingungen.html', privacy: 'datenschutz.html', agb: 'agb.html', agbpro: 'agb-pro.html', imprint: 'impressum.html', licenses: 'lizenz.html' };
  const L = (doc, text, hash) => (ctx === 'web'
    ? `<a href="${web[doc]}${hash ? '#' + hash : ''}">${text}</a>`
    : `<a class="lk" data-legal="${doc}">${text}</a>`);
  const X = (url, text) => `<a href="${url}" target="_blank" rel="noopener">${text}</a>`;
  const draft = sellerReady() ? '' : '<div class="legal-draft"><b>Entwurf:</b> Die Angaben des Anbieters in eckigen Klammern werden vor dem Verkaufsstart ergänzt.</div>';
  const GH_PRIVACY = 'https://docs.github.com/de/site-policy/privacy-policies/github-general-privacy-statement';

  // =========================================================================================
  const terms = {
    title: 'Nutzungsbedingungen',
    lead: `Die Regeln für die Nutzung von Schulplan. Stand: ${LEGAL_STAND}.`,
    sections: [
      ['geltung', '1. Geltungsbereich und Anbieter', `${draft}
        <p>Diese Nutzungsbedingungen gelten für die App <b>Schulplan</b> (Android, Windows, macOS, Linux und Web-App), für die Demo-Version <b>Schulplan Demo</b>, für die App <b>Schulplan Kids</b> für Schüler:innen und Eltern und für die Website von Schulplan. Anbieter ist:</p>
        <p>${sellerAddress()}<br>${sellerContact()}</p>
        <p>Für den Kauf einer Schullizenz gelten zusätzlich die ${L('agb', 'AGB für die Schullizenz')}, für das Abo Schulplan Pro die ${L('agbpro', 'AGB für Schulplan Pro')}. Wie mit Daten umgegangen wird, steht in der ${L('privacy', 'Datenschutzerklärung')}.</p>
        <p>Mit dem Antippen von „Zustimmen“ in der App erklärst du dich mit diesen Bedingungen einverstanden. Ohne Zustimmung kann die App nicht genutzt werden. Deine bereits eingegebenen Daten bleiben in diesem Fall auf deinem Gerät; du kannst sie jederzeit exportieren.</p>`],
      ['leistung', '2. Was Schulplan ist', `
        <ul>
          <li><b>Schulplan (Vollversion):</b> ohne Werbung, mit allen Funktionen für die Unterrichtsorganisation und dem Designstudio. Seit Version 4.3 brauchst du zur Nutzung einen <b>Lizenzschlüssel</b>: den Schlüssel der Schullizenz deiner Schule, einen Pro-Schlüssel aus dem Abo Schulplan Pro oder einen Lizenzschlüssel der Pro-App. Du meldest dich mit E-Mail-Adresse oder Telefonnummer an; das Konto und alle Daten werden nur auf deinem Gerät gespeichert.</li>
          <li><b>Demo-Version:</b> kostenlos und ohne Lizenzschlüssel zum Ausprobieren, mit eingeschränkten Funktionen. Sie lässt sich mit dem Lizenzschlüssel einer Schullizenz vollständig freischalten.</li>
          <li><b>Schullizenz:</b> kostenpflichtig, nur für Schulen, Schulträger, Fördervereine und Unternehmen – nicht für Verbraucher. Mit ihrem Lizenzschlüssel schalten die Lehrkräfte der Schule Schulplan und die Demo-Version frei. Einzelheiten in den ${L('agb', 'AGB')}.</li>
          <li><b>Schulplan Pro:</b> kostenpflichtiges Monats-Abo (${proPriceLegal()}) mit zusätzlichen Funktionen für Lehrkräfte. Du kannst es vorher ${PRO_SHOP.trialDays} Tage kostenlos testen; die Testphase endet von selbst. Ein gültiger Pro-Schlüssel schaltet auch die Vollversion von Schulplan frei. Einzelheiten, Widerrufsbelehrung und Kündigung stehen in den ${L('agbpro', 'AGB für Schulplan Pro')}.</li>
          <li><b>Schulplan Pro-App:</b> eigene App mit allen Pro-Funktionen und zusätzlich Pro-Zentrale, Arbeitszeit-Erfassung, Klassenarbeiten-Planer, Korrekturen und Auswertungen. Sie wird mit einem Lizenzschlüssel freigeschaltet. Einzelheiten stehen in den ${L('agbpro', 'AGB für Schulplan Pro')}.</li>
          <li><b>Schulplan Kids:</b> kostenlose App für Schüler:innen und Eltern, ohne Lizenzschlüssel. Sie zeigt nur, was Lehrkräfte ausdrücklich freigeben, empfängt Nachrichten von Lehrkräften im Postfach und kann Entschuldigungen und Nachrichten an Lehrkräfte schicken – als Schüler:in oder als Elternteil. In Schulplan Kids kann man nichts anlegen oder ändern, was bei der Lehrkraft gespeichert ist.</li>
        </ul>
        <p>Schulplan ist ein Werkzeug zur persönlichen Unterrichtsorganisation. Es ersetzt keine Systeme, deren Nutzung deine Schule oder dein Dienstherr vorschreibt (z. B. ein amtliches Klassenbuch oder die Schulverwaltung). Ein Anspruch auf bestimmte Funktionen, ständige Verfügbarkeit, Support oder Updates besteht nur nach den AGB für die Schullizenz bzw. für Schulplan Pro, bei der kostenlosen Nutzung (Demo-Version, Schulplan Kids) nicht.</p>
        <p>Mit dem <b>Designstudio</b> gestaltest und druckst du Arbeitsblätter, Pläne, Urkunden, Briefe und Ähnliches. Die mitgelieferten Vorlagen, Symbole und Beispieltexte darfst du für deinen Unterricht und deine Schule frei verwenden, verändern, drucken und weitergeben – auch die damit erstellten Blätter. Für Inhalte, die du selbst einfügst (Texte, Bilder, Logos), bist du verantwortlich.</p>
        <p>Die <b>Design-KI</b> im Designstudio gestaltet und ändert Designs nach deinen Anweisungen. Sie arbeitet ohne API und ohne Internet direkt auf deinem Gerät. Ihre Vorschläge (Aufgaben, Texte, Termine) werden automatisch erzeugt – prüfe sie, bevor du ein Blatt druckst oder verteilst. Du kannst jederzeit alles selbst ändern oder ohne die KI gestalten.</p>
        <p>Ohne Schulplan Pro tragen die Seiten im Designstudio ein kleines <b>Schulplan-Wasserzeichen</b> (Logo und Schriftzug unten rechts), auch im Druck und im PDF. Entferne oder verdecke es nicht auf anderem Weg. Mit Schulplan Pro kannst du es abschalten; endet Pro, erscheint es wieder.</p>
        <p>Der <b>KI-Modus</b> des Assistenten funktioniert nur mit einem eigenen API-Schlüssel bei Anthropic. Dafür schließt du einen eigenen Vertrag mit Anthropic und trägst die Kosten selbst. Die <b>Schulplan KI</b> von Schulplan Pro arbeitet dagegen ohne API und ohne Internet direkt auf deinem Gerät.</p>
        <p>Antworten des Assistenten, der Schulplan KI und der Design-KI werden automatisch erzeugt und können falsch sein. Prüfe wichtige Ergebnisse selbst.</p>`],
      ['lizenz', '3. Nutzungsrecht', `
        <p>Du erhältst das einfache, nicht übertragbare Recht, Schulplan auf eigenen und dienstlichen Geräten zu installieren und <b>mit einem gültigen Lizenzschlüssel</b> für schulische Zwecke zu nutzen. Den Schlüssel einer Schullizenz dürfen die Lehrkräfte und Mitarbeitenden der Schule verwenden, für die sie erworben wurde; Pro-Schlüssel und Lizenzschlüssel der Pro-App sind persönlich. Ohne gültigen Schlüssel – etwa wenn ein befristeter Schlüssel abgelaufen ist – sperrt Schulplan die Nutzung, bis du einen gültigen Schlüssel eingibst. Deine Daten bleiben dabei auf dem Gerät, und du kannst sie jederzeit sichern.</p>
        <p>Schulplan Demo und Schulplan Kids darfst du unentgeltlich und ohne Lizenzschlüssel nutzen. Für die Schullizenz und für Schulplan Pro gelten zusätzlich die ${L('agb', 'AGB für die Schullizenz')} bzw. die ${L('agbpro', 'AGB für Schulplan Pro')}.</p>
        <p><b>Erlaubt</b> ist außerdem, die unveränderten Installationsdateien kostenlos an Kolleg:innen und andere Schulen weiterzugeben (für die Vollversion braucht dort jede Schule bzw. Lehrkraft einen eigenen Lizenzschlüssel) sowie den öffentlich einsehbaren Quellcode zu lesen und für eigene Zwecke anzupassen – ohne dabei die Prüfung der Lizenzschlüssel zu entfernen oder zu umgehen.</p>
        <p><b>Nicht erlaubt</b> ist es,</p>
        <ul>
          <li>Schulplan oder Teile davon zu verkaufen oder gegen Entgelt anzubieten,</li>
          <li>veränderte Versionen unter dem Namen „Schulplan“ oder mit dem Schulplan-Symbol zu verbreiten,</li>
          <li>Urheber- und Lizenzhinweise zu entfernen – auch die der verwendeten Software,</li>
          <li>Lizenzschlüssel an Personen weiterzugeben, die nicht zur Nutzung berechtigt sind (den Schlüssel einer Schullizenz nur innerhalb der eigenen Schule, Pro-Schlüssel und Lizenzschlüssel der Pro-App gar nicht), oder die Prüfung der Schlüssel, die Testphase oder andere Freischaltungen zu umgehen.</li>
        </ul>
        <p>In Schulplan steckt Software anderer Projekte; für sie gelten deren ${L('licenses', 'Lizenzen')}.</p>`],
      ['pflichten', '4. Deine Pflichten – vor allem bei Schülerdaten', `
        <p>Für die Daten, die du in Schulplan einträgst, bist du bzw. deine Schule datenschutzrechtlich verantwortlich. Der Anbieter hat keinen Zugriff auf diese Daten. Du verpflichtest dich,</p>
        <ul>
          <li>vor der Verarbeitung von Schülerdaten auf privaten Geräten die Erlaubnis deiner Schulleitung einzuholen, soweit dein Bundesland oder deine Schule das verlangt,</li>
          <li>im Designstudio nur Bilder, Logos und Texte zu verwenden, an denen du die nötigen Rechte hast, und Fotos von Schüler:innen nur mit der erforderlichen Einwilligung einzufügen,</li>
          <li>nur Daten zu erfassen, die du für Unterricht und Bewertung brauchst, und sie nach Ablauf der Aufbewahrungsfristen zu löschen,</li>
          <li>dein Gerät mit Bildschirmsperre und die App mit der PIN-Sperre zu schützen und exportierte Sicherungen sicher aufzubewahren,</li>
          <li>keine Daten von Personen zu erfassen, für die du dienstlich nicht zuständig bist,</li>
          <li>im Kollegium nur Angehörige deiner Schule einzuladen, am Schwarzen Brett keine Schülerdaten zu veröffentlichen und respektvoll zu schreiben,</li>
          <li>die Schul-Mail nur dienstlich zu nutzen, Daten von Schüler:innen nur an Personen zu schicken, die sie dienstlich brauchen, und für E-Mails an andere Adressen nur ein E-Mail-Konto zu nutzen, das deine Schule erlaubt,</li>
          <li>im KI-Modus Schülerdaten nur zu übermitteln, wenn deine Schule das erlaubt, und keine besonderen Kategorien personenbezogener Daten (z. B. Gesundheitsdaten) zu übermitteln,</li>
          <li>in Schulplan Kids nur Inhalte freizugeben, die du nach den Vorgaben deiner Schule an Schüler:innen und Eltern weitergeben darfst, jedem Kind nur seinen eigenen Verbindungscode zu geben und einen Code sofort zu erneuern, wenn er in falsche Hände geraten ist,</li>
          <li>für das automatische Verteilen an Schulplan Kids nur einen Cloud-Speicher zu nutzen, den deine Schule erlaubt, die Datei nur zum Ansehen freizugeben und den Link nur an deine Klassen weiterzugeben,</li>
          <li>den Schulleitermodus nur zu nutzen, wenn du zur Schulleitung gehörst oder von ihr beauftragt bist, und das voreingestellte Passwort sofort zu ändern.</li>
        </ul>
        <p>Rechtswidrige Inhalte und jede Nutzung, die gegen Gesetze oder Vorgaben deiner Schule verstößt, sind untersagt.</p>`],
      ['kids', '5. Schulplan Kids', `
        <p>Schulplan Kids ist für Schüler:innen und ihre Eltern. <b>Kinder unter 16 Jahren nutzen die App nur mit Erlaubnis ihrer Eltern</b>, am besten gemeinsam mit ihnen.</p>
        <ul>
          <li>Schulplan Kids zeigt nur, was deine Lehrkräfte freigeben. Verbindlich sind immer die Angaben der Schule, zum Beispiel Zeugnis, Vertretungsplan oder Aushang.</li>
          <li>Deinen Verbindungscode bekommst nur du. Gib ihn nicht weiter – mit ihm kann man deine Noten sehen. Ist er in falsche Hände geraten, bitte deine Lehrkraft um einen neuen.</li>
          <li>Entschuldigungen dürfen nur Erziehungsberechtigte oder volljährige Schüler:innen schicken, und nur mit wahren Angaben.</li>
          <li>Eine Entschuldigung über Schulplan Kids ersetzt nicht die Regeln deiner Schule. Verlangt die Schule eine unterschriebene Entschuldigung oder ein ärztliches Attest, gilt das weiterhin.</li>
          <li>Nachrichten an Lehrkräfte schreibst du freundlich und sachlich. Für Notfälle und dringende Fragen gelten die Wege deiner Schule, zum Beispiel Sekretariat oder Telefon.</li>
          <li>Als „Elternteil“ schreiben nur Eltern oder andere Erziehungsberechtigte – mit ihrem richtigen Namen.</li>
          <li>Hat deine Lehrkraft das automatische Verteilen eingerichtet, holt die App Neues selbst ab. Je nach Gerät, Akku-Einstellungen und Internetverbindung kann das eine Weile dauern. Verlass dich bei Wichtigem nicht allein auf Benachrichtigungen.</li>
        </ul>`],
      ['konto', '6. Anmeldung und Konto', `
        <p>Vor der ersten Nutzung meldest du dich in Schulplan, Schulplan Kids und der Schulplan Pro-App mit deiner <b>E-Mail-Adresse oder Telefonnummer</b> an und gibst deinen Namen ein. Das Konto wird <b>nur auf deinem Gerät</b> gespeichert. Es gibt kein Kundenkonto und kein Passwort beim Anbieter.</p>
        <ul>
          <li>Der Bestätigungscode erscheint <b>direkt in der App</b>. Es wird keine E-Mail und keine SMS verschickt. Der Code bestätigt deshalb nicht, dass dir die Adresse oder Nummer gehört. Gib nur deine eigene E-Mail-Adresse oder Telefonnummer und deinen richtigen Namen an.</li>
          <li>Die Anmeldung schützt deine Daten nicht vor fremdem Zugriff. Dafür sind die <b>PIN-Sperre</b> der App und die Bildschirmsperre deines Geräts da. Nutze beide, vor allem bei Schülerdaten.</li>
          <li>Beim Abmelden bleiben deine Daten auf dem Gerät. Meldet sich danach jemand mit einer anderen E-Mail-Adresse oder Telefonnummer an, fragt die App, ob die Daten behalten, vorher gesichert oder gelöscht werden sollen. Gib dein Gerät deshalb nicht ungesperrt weiter.</li>
          <li>Unter <i>Einstellungen → Konto</i> änderst du deine Angaben, meldest dich ab oder löschst das Konto. Beim Löschen werden das Konto und alle Daten der App auf diesem Gerät gelöscht.</li>
          <li>Kinder unter 16 Jahren melden sich in Schulplan Kids nur mit Erlaubnis ihrer Eltern an.</li>
        </ul>`],
      ['sicherung', '7. Datensicherung', `<p>Schulplan speichert alle Daten lokal auf deinem Gerät. Für regelmäßige Sicherungen bist du selbst verantwortlich (<i>Einstellungen → Datensicherung</i>). Beim Löschen der App oder der Browserdaten können Daten ohne Sicherung verloren gehen.</p>`],
      ['aenderungen-app', '8. Updates und Änderungen der App', `<p>Neue Versionen werden über die Update-Funktion angeboten. Funktionen können geändert, ergänzt oder eingestellt werden. Für die Schullizenz und für Schulplan Pro gelten die Zusagen in den jeweiligen AGB.</p>`],
      ['haftung', '9. Gewährleistung und Haftung', `
        <p>Trotz sorgfältiger Entwicklung können Fehler auftreten, etwa bei Durchschnitten oder Notenschlüsseln. Prüfe wichtige Ergebnisse – insbesondere Zeugnisnoten – selbst. Für die kostenlose Nutzung (Schulplan Demo, Schulplan Kids) wird die App so bereitgestellt, wie sie ist.</p>
        <p>Bei der unentgeltlichen Nutzung (Schulplan Demo, Schulplan Kids) haftet der Anbieter nur für Vorsatz und grobe Fahrlässigkeit sowie für arglistig verschwiegene Mängel. Unberührt bleibt die Haftung nach zwingenden gesetzlichen Vorschriften, insbesondere nach dem Produkthaftungsgesetz und für Schäden aus der Verletzung des Lebens, des Körpers oder der Gesundheit. Für die Schullizenz und für Schulplan Pro gelten die Haftungsregeln der jeweiligen AGB (${L('agb', 'Schullizenz')}, ${L('agbpro', 'Schulplan Pro')}).</p>`],
      ['bedingungen', '10. Änderungen dieser Bedingungen', `<p>Diese Bedingungen können geändert werden, etwa wenn neue Funktionen hinzukommen oder sich die Rechtslage ändert. Die App zeigt geänderte Bedingungen beim nächsten Start an und bittet erneut um Zustimmung. Stimmst du nicht zu, kannst du die App nicht weiter nutzen; deine Daten kannst du vorher exportieren.</p>`],
      ['schluss', '11. Schlussbestimmungen', `<p>Es gilt das Recht der Bundesrepublik Deutschland. Bist du Verbraucher:in, gilt diese Rechtswahl nur, soweit dir dadurch nicht der Schutz zwingender Vorschriften des Staates entzogen wird, in dem du deinen gewöhnlichen Aufenthalt hast. Fragen richtest du an ${sellerMail()}.</p>`],
    ],
  };

  // =========================================================================================
  const privacy = {
    title: 'Datenschutzerklärung',
    lead: `Wie Schulplan, Schulplan Demo, Schulplan Kids, Schulplan Pro, die Schulplan Pro-App, die Schullizenz und die Website mit personenbezogenen Daten umgehen. Stand: ${LEGAL_STAND}.`,
    sections: [
      ['kurz', 'Kurz gesagt', `
        <ul class="checklist">
          <li>Alles, was du in Schulplan einträgst, bleibt <b>auf deinem Gerät</b>. Der Anbieter erhält diese Daten nicht.</li>
          <li>Dein <b>Konto</b> (E-Mail-Adresse oder Telefonnummer und Name) wird <b>nur auf deinem Gerät</b> gespeichert. Den Anmeldecode zeigt die App selbst an – es wird keine E-Mail und keine SMS verschickt.</li>
          <li><b>Keine Werbung</b>, <b>kein Tracking</b>, keine Analyse- oder Absturzberichte.</li>
          <li>Die App prüft über GitHub, ob es Updates gibt. Den <b>KI-Modus</b> und <b>Videoanrufe</b> nutzt du nur, wenn du sie selbst einschaltest bzw. startest.</li>
          <li>Im Kollegium und mit <b>Schulplan Kids</b> geteilte Daten sind <b>Ende-zu-Ende verschlüsselt</b>. Es gibt keinen Server – der Anbieter sieht nichts davon. Verteilst du Neues automatisch, liegt es verschlüsselt in <b>deiner eigenen Cloud</b>.</li>
          <li>Auch die <b>Schul-Mail</b> kommt ohne Server aus: E-Mails im Kollegium sind Ende-zu-Ende verschlüsselt, Nachrichten von und an Kinder und Eltern gehen als verschlüsselter Link, den ihr selbst verschickt.</li>
          <li>Die <b>Design-KI</b> im Designstudio und die <b>Schulplan KI</b> von Schulplan Pro arbeiten ohne Internet. Die Testphase braucht keine Daten; erst beim Abo verarbeitet der Anbieter Bestell- und Zahlungsdaten.</li>
          <li>Bestellt eine Schule die Schullizenz, verarbeitet der Anbieter die Bestelldaten, um Rechnung und Lizenzschlüssel zu schicken.</li>
          <li>Die Website setzt <b>keine Cookies</b> und lädt nichts von Drittanbietern.</li>
        </ul>`],
      ['verantwortlich', '1. Verantwortlicher', `${draft}
        <p>Verantwortlich im Sinne der Datenschutz-Grundverordnung (DSGVO) für die Website, für Bestellungen der Schullizenz und für Anfragen an den Anbieter ist:</p>
        <p>${sellerAddress()}<br>${sellerContact()}</p>
        <p>Ein Datenschutzbeauftragter ist nicht benannt, weil dafür keine gesetzliche Pflicht besteht.</p>
        <p><b>Wichtig:</b> Für die Daten, die du in der App verarbeitest (z. B. über Schüler:innen), bist du bzw. deine Schule verantwortlich – nicht der Anbieter. Der Anbieter hat darauf keinen Zugriff; ein Vertrag zur Auftragsverarbeitung (Art. 28 DSGVO) ist deshalb nicht nötig.</p>`],
      ['app', '2. Daten in der App', `
        <p>In Schulplan verwaltest du zum Beispiel deinen Namen, deine Schule, Klassen, Stundenplan, Termine, Aufgaben und Notizen sowie Daten zu Schüler:innen (Namen, Geburtstage, Kontaktdaten der Erziehungsberechtigten, Merkmale, Noten, Fehlzeiten, Beobachtungen, Gesprächsnotizen und – mit Schulplan Pro – Förderpläne, Bewertungen und Rücklauf-Listen).</p>
        <p>Diese Daten werden <b>ausschließlich lokal</b> im geschützten Speicher der App bzw. des Browsers gespeichert und nicht an den Anbieter übertragen. Sie verlassen dein Gerät nur, wenn du es selbst auslöst: beim Export einer Sicherung, als CSV- oder Kalenderdatei, beim Drucken, beim Teilen, im Kollegium oder im KI-Modus.</p>
        <p>Im <b>Designstudio</b> erstellte Designs, eigene Vorlagen und eingefügte Bilder liegen ebenfalls nur auf deinem Gerät und sind Teil deiner Datensicherung. Sie verlassen das Gerät nur, wenn du sie druckst oder als Design-Datei teilst; Platzhalter wie {Name} füllt die App erst beim Drucken mit den Namen aus deiner Klassenliste. Auch die <b>Design-KI</b> arbeitet vollständig auf deinem Gerät: Deine Anweisungen und Designs werden weder an uns noch an Dritte übertragen. Für Fotos von Schüler:innen brauchst du in der Regel eine Einwilligung (bei Kindern die der Eltern); maßgeblich sind die Vorgaben deiner Schule.</p>
        <p>Auch deine <b>Zustimmungen</b> (zu den Nutzungsbedingungen, für das Kollegium, den Schulleitermodus und den KI-Modus – jeweils mit Fassung und Datum) speichert die App nur auf deinem Gerät.</p>`],
      ['konto', '3. Anmeldung und Konto', `
        <p><b>Welche Daten:</b> Für die Anmeldung verarbeitet die App deine E-Mail-Adresse oder Telefonnummer, auf Wunsch eine zweite Kontaktangabe, deinen Vor- und Nachnamen und – je nach App – Anrede und Schule (Schulplan, Schulplan Pro-App) bzw. ob du Schüler:in oder Elternteil bist und freiwillig deine Klasse (Schulplan Kids). Dazu kommen die Zeitpunkte von Anmeldung, Bestätigung und Abmeldung.</p>
        <p><b>Nur auf dem Gerät:</b> Diese Daten werden ausschließlich lokal gespeichert und <b>nicht an den Anbieter oder Dritte übertragen</b>. Der sechsstellige Bestätigungscode wird auf dem Gerät erzeugt und direkt in der App angezeigt; es wird keine E-Mail und keine SMS verschickt. Der Code gilt 10 Minuten und wird nach der Bestätigung verworfen.</p>
        <p><b>Zweck:</b> Die App ordnet sich einer Person zu, spricht dich mit deinem Namen an und übernimmt deine Angaben (z. B. Name und Schule) in dein Profil. Für diese Verarbeitung auf deinem Gerät gilt Abschnitt 1: Der Anbieter hat keinen Zugriff darauf.</p>
        <p><b>Abmelden und wieder anmelden:</b> Beim Abmelden bleiben Konto und Daten auf dem Gerät. Unter „Anmelden“ meldest du dich mit derselben E-Mail-Adresse oder Telefonnummer und einem neuen Code wieder an. Ist auf dem Gerät kein Konto gespeichert, kannst du eine eigene Sicherung laden – sie wird nur auf dem Gerät gelesen.</p>
        <p><b>Löschen:</b> Unter <i>Einstellungen → Konto → Konto löschen</i> löschst du das Konto und alle Daten der App auf dem Gerät, auch die automatischen Sicherungen.</p>`],
      ['updates', '4. Update-Prüfung über GitHub', `
        <p>Die Apps für Android, iPhone und iPad, Windows, Mac und Linux rufen beim Start und nach längeren Pausen – unter Android auch etwa zweimal täglich im Hintergrund – eine kleine Versionsdatei ab und bieten dir eine neue Version auf deinen Wunsch zum Herunterladen an. Die automatische Suche kannst du unter Einstellungen → App-Updates ausschalten; dann prüft die App nur, wenn du selbst auf „Nach Updates suchen“ tippst. Die Web-App ruft die Versionsdatei nur ab, wenn du die Seite App-Updates öffnest oder dort suchst. Trägst du dort eine eigene Update-Quelle ein, ruft die App stattdessen diese Adresse ab. Die Dateien liegen bei <b>GitHub, Inc.</b> (88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, USA) unter raw.githubusercontent.com.</p>
        <p>Dabei werden technisch notwendige Verbindungsdaten an GitHub übermittelt: deine IP-Adresse, Datum und Uhrzeit, die abgerufene Datei und eine Kennung des Programms. Daten aus der App werden <b>nicht</b> übertragen. Rechtsgrundlage ist das berechtigte Interesse, dir eine sichere und aktuelle App bereitzustellen (Art. 6 Abs. 1 lit. f DSGVO). GitHub verarbeitet Daten auch in den USA und gibt an, nach dem EU-US Data Privacy Framework zertifiziert zu sein. Mehr in der ${X(GH_PRIVACY, 'Datenschutzerklärung von GitHub')}.</p>`],
      ['kollegium', '5. Kollegium', `
        <p>Gründest du ein Schulteam oder trittst du einem bei, teilst du mit den Mitgliedern dieses Teams: dein Profil (Name, Anrede, Kürzel, Funktion, Fächer und – falls angegeben – dienstliche E-Mail und Telefon), Beiträge am Schwarzen Brett, gemeinsame Termine, Vertretungen, Abwesenheitsmeldungen, Lesebestätigungen, Umfragen und Stimmen, Aufträge und Rückmeldungen, Raumbuchungen, den Aufsichtsplan, Schulvorgaben, Klassenlisten, die du bewusst teilst, sowie Chat-Nachrichten und Storys. Noten, Fehlzeiten, Beobachtungen, Notizen und dein Klassenbuch werden <b>nicht</b> geteilt.</p>
        <p>Alle Team-Daten sind mit AES-256-GCM verschlüsselt; Chat-Nachrichten zusätzlich je Empfänger. Den Schlüssel erhalten nur eingeladene Personen. Die verschlüsselten Dateien überträgst du über Wege, die du selbst wählst (z. B. Messenger, E-Mail oder einen Cloud-Ordner); diese Dienste können die Inhalte nicht lesen. Nachrichten werden nach 30 Tagen, Storys nach 24 Stunden gelöscht.</p>
        <p><b>Schul-Mail:</b> E-Mails an Kolleg:innen (Betreff, Text, Empfänger und ob sie wichtig sind) verschlüsselt Schulplan auf deinem Gerät für jede Person einzeln. Sie gehen mit dem Team-Abgleich mit; lesen können sie nur die Empfänger und du. Die übrigen Mitglieder des Teams sehen nur, wann du wem geschrieben hast, nicht aber Betreff und Text. Aus der Team-Datei werden E-Mails nach 180 Tagen gelöscht. Was nur dich betrifft – gelesen, markiert, archiviert, gelöscht, Entwürfe und Kopien deiner gesendeten E-Mails –, speichert die App nur auf deinem Gerät. Schreibst du an <b>andere E-Mail-Adressen</b>, öffnet Schulplan dein E-Mail-Programm mit Empfänger, Betreff und Text; gesendet wird erst, wenn du dort auf Senden tippst. Dafür gelten die Datenschutzhinweise deines E-Mail-Anbieters. Für E-Mails an Kinder und Eltern gilt Abschnitt 6.</p>
        <p>Rechtsgrundlage für die Weitergabe deiner eigenen Angaben ist deine Einwilligung beim Gründen bzw. Beitreten (Art. 6 Abs. 1 lit. a DSGVO). Du kannst sie jederzeit widerrufen, indem du das Team verlässt; bereits verteilte Daten bleiben bei den anderen Mitgliedern, bis sie dort gelöscht werden.</p>`],
      ['kidsteilen', '6. Schulplan Kids – Teilen mit Schüler:innen', `
        <p>Lehrkräfte können ausgewählte Inhalte einer Klasse mit der App <b>Schulplan Kids</b> teilen. Was geteilt wird, legst du je Klasse fest. Möglich sind Stundenplan und Vertretungen, Hausaufgaben, Unterrichtsthemen und -inhalte, Unterrichtseinheiten, Prüfungen und Termine (für alle Kinder der Klasse) sowie Noten, Notendurchschnitt, Fehlzeiten und Beobachtungen (jeweils nur für das einzelne Kind). Notizen, Gesprächsnotizen, Merkmale, Kontaktdaten und Daten anderer Kinder werden nie geteilt.</p>
        <p>Jedes Kind bekommt einen eigenen Verbindungscode (QR-Code) mit seinem Namen, der Klasse, deinem Namen, der Schule und den Schlüsseln. Updates verschickst du als verschlüsselte und digital signierte Datei (AES-256-GCM) auf einem Weg, den du wählst – etwa Messenger, E-Mail oder Lernplattform. Die Inhalte der Klasse kann jedes Kind der Klasse entschlüsseln, persönliche Inhalte nur das jeweilige Kind. Der Anbieter und die Übertragungsdienste können die Inhalte nicht lesen.</p>
        <p><b>Automatisch verteilen:</b> Auf Wunsch schreibt Schulplan (Android, Windows, macOS, Linux) die Updates aller verbundenen Klassen in eine Datei in <b>deinem eigenen Cloud-Speicher</b> (z. B. Google Drive, OneDrive, Dropbox oder Nextcloud), sobald du etwas änderst. Du gibst die Datei mit einem Link frei („Jeder mit dem Link“, nur ansehen); die App wandelt ihn in einen direkten Download-Link um und ruft ihn zur Prüfung einmal ab. Der Link steht dann in neuen Verbindungscodes und Updates, damit Schulplan Kids die Datei abrufen kann. Die Inhalte sind wie in der Update-Datei verschlüsselt und signiert. Für Benachrichtigungen enthalten sie zusätzlich kurze Texte zu neuen Einträgen (z. B. „Neue Hausaufgabe – Mathematik“); bei Noten nur den Hinweis, dass es eine neue Note gibt, nicht die Note selbst. <b>Unverschlüsselt</b> enthält die Datei – wie die Update-Datei – deinen Namen, die Namen der Klassen, zufällige Kennungen und die Zeitpunkte von Änderungen. Wer den Link kennt, kann das sehen, die Inhalte aber nicht lesen. Den Cloud-Speicher wählst und verwaltest du selbst; dafür gelten die Bedingungen und Datenschutzhinweise deines Cloud-Anbieters. Bei jedem Abruf erfährt er die IP-Adresse des Geräts und den Zeitpunkt. Nutze nur einen Cloud-Dienst, den deine Schule erlaubt. Der Anbieter von Schulplan erhält nichts davon. Ausschalten kannst du es unter <i>Schulplan Kids → Automatisch verteilen</i>; lösche danach die Datei oder beende die Freigabe in deiner Cloud.</p>
        <p><b>Verantwortlich</b> für diese Weitergabe ist deine Schule bzw. du. Ob und welche Noten, Fehlzeiten und Beobachtungen Schüler:innen und Eltern erhalten dürfen, regeln das Schulrecht deines Landes und die Vorgaben deiner Schule (Art. 6 Abs. 1 lit. c bzw. e DSGVO). Kläre das vorher mit deiner Schulleitung.</p>
        <p><b>Nachrichten an Schüler:innen:</b> Du kannst der ganzen Klasse oder einzelnen Kindern Nachrichten schreiben (Art, Betreff, Text, Sendezeit und „gilt bis“). Beim Senden verschlüsselt und unterschreibt Schulplan sie auf deinem Gerät. Ist „Automatisch verteilen“ eingerichtet, kommen sie darüber bei den Kindern an. Außerdem kannst du sie als <b>Link</b> weitergeben – über einen Messenger, per E-Mail an die Eltern oder als QR-Code – und sie gehen mit dem nächsten Update mit. Beim Weg „E-Mail an die Eltern“ öffnet sich dein E-Mail-Programm mit den Adressen aus der Klassenliste in Bcc; gesendet wird erst, wenn du selbst auf Senden tippst. Die verschlüsselte Nachricht steht im Link hinter dem Zeichen „#“; diesen Teil schicken Browser nicht an den Server. Wer den Link öffnet, ruft eine Seite der Schulplan-Website auf (siehe Abschnitt „Website“); lesen kann die Nachricht nur Schulplan Kids auf den Geräten der Kinder. <b>Unverschlüsselt</b> enthält der Link deinen Namen, die Klasse, zufällige Kennungen und den Zeitpunkt. Der Begleittext zum Link bzw. zum Update nennt außerdem die Art und den Betreff von Nachrichten an die ganze Klasse, die schon sichtbar sind – schreibe in den Betreff deshalb nichts Persönliches. Den Nachrichtentext selbst enthält er nie. Für Messenger und E-Mail-Dienste gelten deren Datenschutzbestimmungen. Nachrichten an die ganze Klasse kann jedes Kind der Klasse lesen, Nachrichten an einzelne Kinder nur diese Kinder. Trägst du Sprechzeiten ein, sehen die Kinder sie mit dem nächsten Update.</p>
        <p><b>Entschuldigungen und Nachrichten</b> aus Schulplan Kids enthalten den Namen des Kindes, die Klasse und den Namen der Person, die schreibt, bei Entschuldigungen außerdem den Zeitraum, freiwillig einen Grund (z. B. „Krankheit“) und eine Nachricht. Sie sind verschlüsselt, nur du kannst sie öffnen, und sie werden nur in deiner App gespeichert. Übernimmst du eine Entschuldigung, trägt die App die Fehlzeit als entschuldigt ein. Lösche Entschuldigungen und Nachrichten, sobald du sie nicht mehr brauchst.</p>
        <p><b>Schul-Mail an Kinder und Eltern:</b> Schreibst du in der Schul-Mail an eine Klasse, an einzelne Kinder oder an ihre Eltern, wird daraus eine Nachricht an Schulplan Kids wie oben beschrieben. Nachrichten „an die Eltern“ sind in Schulplan Kids als „Für deine Eltern“ gekennzeichnet; lesen können sie alle, die Schulplan Kids auf dem Gerät des Kindes nutzen. Nachrichten und Entschuldigungen aus Schulplan Kids zeigt die Schul-Mail in deinem Posteingang, mit dem Hinweis, ob ein Kind oder ein Elternteil geschrieben hat. Öffnest du einen solchen Link, ruft er eine Seite der Schulplan-Website auf (siehe Abschnitt „Website“); der verschlüsselte Teil hinter „#“ wird nicht an den Server geschickt.</p>
        <p><b>Dienst-E-Mail zeigen:</b> Schaltest du unter <i>Einstellungen → Benachrichtigungen → Dienst-E-Mail für Nachrichten zeigen</i> ein, steht die dienstliche E-Mail-Adresse aus deinem Profil verschlüsselt im nächsten Update für deine verbundenen Klassen. Kinder und Eltern können dir dann Nachrichten direkt an diese Adresse schicken. Schaltest du es aus, ist sie ab dem nächsten Update nicht mehr enthalten; Kinder, die sie schon kennen, können sie aber weiter nutzen.</p>`],
      ['ki', '7. KI-Modus des Assistenten', `
        <p>Standardmäßig arbeitet der Assistent offline und überträgt nichts. Schaltest du den <b>KI-Modus</b> ein, hinterlegst einen eigenen API-Schlüssel und willigst ausdrücklich ein, sendet die App deine Fragen direkt von deinem Gerät an die Claude-API von <b>Anthropic</b> (Anthropic, PBC, San Francisco, USA; mit welchem Anthropic-Unternehmen du den API-Vertrag schließt, steht in deinem Vertrag). Übertragen werden: deine Frage, dein Name, deine Schule, Datum und Uhrzeit sowie die Einträge, die der Assistent zur Antwort nachschlägt (z. B. Termine, Aufgaben, Hausaufgaben, Notizen, Stundenplan). Namen und Geburtstage von Schüler:innen nur, wenn du „Schülerdaten freigeben“ einschaltest. Noten, Fehlzeiten und Beobachtungen werden nie übertragen.</p>
        <p>Rechtsgrundlage ist deine Einwilligung (Art. 6 Abs. 1 lit. a DSGVO); die Übermittlung in die USA stützt sich auf deine ausdrückliche Einwilligung (Art. 49 Abs. 1 lit. a DSGVO) und die Bedingungen deines API-Vertrags mit Anthropic. Dabei besteht das Risiko, dass US-Behörden auf Daten zugreifen und dir nicht dieselben Rechtsbehelfe wie in der EU zustehen. Du kannst die Einwilligung jederzeit widerrufen, indem du den KI-Modus ausschaltest. Der API-Schlüssel bleibt nur auf deinem Gerät. Der Anbieter von Schulplan erhält keine dieser Daten.</p>
        <p>Die <b>Schulplan KI</b> von Schulplan Pro ist davon unabhängig: Sie arbeitet ohne API und ohne Internet und überträgt nichts.</p>`],
      ['video', '8. Videoanrufe', `<p>Startest du im Chat einen Videoanruf, öffnet die App einen Link zu einem Videoraum im Browser. Voreingestellt ist der öffentliche Server <b>meet.jit.si</b> (betrieben von 8x8, Inc., USA); du kannst einen anderen Server eintragen. Für den Anruf gelten die Datenschutzbestimmungen des jeweiligen Betreibers. „Anrufen“ öffnet die Telefon-App deines Geräts.</p>`],
      ['demo', '9. Lizenzschlüssel und Demo-Version', `<p>Schulplan braucht seit Version 4.3 einen Lizenzschlüssel; die Demo-Version lässt sich damit vollständig freischalten. Beide verarbeiten deine Daten nur lokal. Gibst du einen Schlüssel ein, prüft die App ihn <b>ohne Internetverbindung</b> anhand einer digitalen Signatur bzw. eines Prüfwerts. Ein Schlüssel der Schullizenz enthält den Namen der Schule, eine Lizenznummer und das Ausstellungsdatum, ein Pro-Schlüssel einen Namen, eine Nummer und das Ablaufdatum. Gespeichert wird – nur auf deinem Gerät – der Schlüssel bzw. die Angabe, dass und seit wann die App freigeschaltet ist. Der Anbieter erfährt nicht, wer welchen Schlüssel eingibt.</p>`],
      ['bestellung', '10. Bestellung der Schullizenz', `
        <p>Bestellt eine Schule die Schullizenz, schickt sie dem Anbieter eine E-Mail (die App bereitet sie im E-Mail-Programm vor). Dabei verarbeitet der Anbieter: Name und Rechnungsanschrift der Schule bzw. des Schulträgers, Name der Ansprechperson, dienstliche E-Mail-Adresse, freiwillig Telefonnummer und Bestellzeichen, sowie den Zahlungseingang.</p>
        <p><b>Zwecke:</b> Bearbeitung der Bestellung, Rechnung, Zusendung des Lizenzschlüssels und Support. <b>Rechtsgrundlagen:</b> Vertrag bzw. vorvertragliche Maßnahmen (Art. 6 Abs. 1 lit. b DSGVO) und gesetzliche Aufbewahrungspflichten (Art. 6 Abs. 1 lit. c DSGVO in Verbindung mit § 147 AO und § 14b UStG). Ist die Bestellperson nicht selbst Vertragspartner, stützt sich die Verarbeitung ihrer Kontaktdaten auf das berechtigte Interesse an der Vertragsabwicklung (Art. 6 Abs. 1 lit. f DSGVO).</p>
        <p><b>Empfänger:</b> das Kreditinstitut des Anbieters (Zahlungseingang), gegebenenfalls Steuerberatung und Finanzbehörden sowie der E-Mail-Anbieter des Anbieters als Auftragsverarbeiter.</p>
        <p><b>Speicherdauer:</b> Rechnungen und Buchungsbelege 8 Jahre, sonstige geschäftliche Korrespondenz 6 Jahre, jeweils ab Ende des Kalenderjahres; übrige Daten werden gelöscht, sobald sie für die Vertragsabwicklung und Gewährleistung nicht mehr nötig sind. Ohne diese Angaben kann keine Lizenz verkauft werden.</p>`],
      ['pro', '11. Schulplan Pro', `
        <p><b>Testphase:</b> Die ${PRO_SHOP.trialDays}-tägige Testphase startet und endet nur auf deinem Gerät. Dabei werden keine Daten an den Anbieter übertragen und keine Zahlungsdaten abgefragt.</p>
        <p><b>Abo:</b> Schließt du das Abo ab, verarbeitet der Anbieter deinen Namen, deine E-Mail-Adresse, deine Rechnungsanschrift, Bestell- und Zahlungsdaten (Rechnungen, Zahlungseingang) sowie deine Erklärungen mit Datum und Uhrzeit – etwa die Zustimmung zum sofortigen Beginn, eine Kündigung oder einen Widerruf.</p>
        <p><b>Zwecke:</b> Vertragsschluss und -abwicklung, Rechnung, Zusendung des Pro-Schlüssels, Bearbeitung von Kündigung und Widerruf, Support. <b>Rechtsgrundlagen:</b> Vertrag (Art. 6 Abs. 1 lit. b DSGVO) und gesetzliche Aufbewahrungspflichten (Art. 6 Abs. 1 lit. c DSGVO in Verbindung mit § 147 AO und § 14b UStG).</p>
        <p><b>Empfänger:</b> das Kreditinstitut des Anbieters, gegebenenfalls ein Zahlungsdienstleister, über den du bezahlst (dafür gelten zusätzlich dessen Datenschutzhinweise), Steuerberatung und Finanzbehörden sowie der E-Mail-Anbieter des Anbieters als Auftragsverarbeiter.</p>
        <p><b>Speicherdauer:</b> Rechnungen und Buchungsbelege 8 Jahre, Geschäftsbriefe 6 Jahre, jeweils ab Ende des Kalenderjahres; übrige Daten bis zum Ende des Vertrags und der Gewährleistung.</p>
        <p><b>Pro-Schlüssel:</b> Er enthält deinen Namen, eine Nummer und das Ablaufdatum und wird ohne Internetverbindung anhand einer digitalen Signatur geprüft.</p>
        <p><b>Schulplan Pro-App:</b> Den Lizenzschlüssel prüft die App ohne Internetverbindung. Gespeichert wird nur, dass und seit wann die App freigeschaltet ist, bei befristeten Schlüsseln außerdem der Schlüssel mit Name, Nummer und Ablaufdatum. Die Pro-App speichert ihre Daten getrennt von Schulplan. Arbeitszeiten, Korrekturfristen, Planungsregeln und Auswertungen bleiben auf deinem Gerät und verlassen es nur, wenn du sie selbst exportierst, zum Beispiel als CSV-Datei.</p>
        <p><b>Schulplan KI:</b> Sie arbeitet vollständig auf deinem Gerät. Wenn du ihr zeigst, was du gemeint hast, lernt sie daraus; diese Beispiele bleiben in der App.</p>
        <p><b>Pro-Werkzeuge:</b> Rücklauf-Listen, Förderpläne, Bewertungsbögen, Punkte der Aufgabenanalyse, Notizen der Konferenz-Liste, Sprechtag-Termine, Hinweise der Vertretungsmappe, Stundenentwürfe und die Einstellungen von Fehlzeiten-Wächter und Strichliste werden wie alle anderen Daten <b>nur auf deinem Gerät</b> gespeichert und nicht an den Anbieter übertragen. Sie verlassen das Gerät nur, wenn du sie selbst druckst, teilst, kopierst oder exportierst, zum Beispiel als CSV-Datei, Elternbrief oder Wochenbericht.</p>
        <p><b>Förderpläne</b> können besonders schutzwürdige Angaben enthalten, etwa zu Lernschwierigkeiten oder zum Förderbedarf, unter Umständen auch Gesundheitsdaten (Art. 9 DSGVO). Trage nur ein, was du für die Förderung brauchst, und beachte die Vorgaben deines Landes und deiner Schule. Verantwortlich für diese Daten bist du bzw. deine Schule (siehe Abschnitt 1).</p>
        <p><b>Verschlüsselte Sicherung:</b> Die App verschlüsselt die Sicherung auf deinem Gerät mit AES-256-GCM; der Schlüssel wird mit PBKDF2-SHA-256 aus deinem Passwort abgeleitet. Das Passwort wird weder gespeichert noch übertragen. Ohne Passwort kann niemand die Datei öffnen – auch der Anbieter nicht. Wo du die Datei ablegst (z. B. in deiner Cloud oder auf einem USB-Stick), entscheidest du selbst.</p>`],
      ['kidsapp', '12. Schulplan Kids – die App für Schüler:innen und Eltern', `
        <p><b>Für Kinder in einfachen Worten:</b> Schulplan Kids speichert alles nur auf deinem Handy oder Tablet. Deine Noten und Pläne kommen verschlüsselt von deinen Lehrkräften. Niemand sonst kann sie lesen – auch wir nicht. Wenn du jünger als 16 bist, nutze die App zusammen mit deinen Eltern.</p>
        <p>Schulplan Kids verarbeitet deine Anmeldedaten (siehe Abschnitt 3), den Vornamen, der in der App angezeigt wird, die Verbindungen zu deinen Lehrkräften (Name des Kindes, Klasse, Name der Lehrkraft, Schule, Schlüssel), die Inhalte und Nachrichten, die deine Lehrkräfte schicken (und ob du sie gelesen hast), gesendete und geplante Entschuldigungen und Nachrichten sowie deine Einstellungen, auch die für Benachrichtigungen. Alles wird <b>nur auf dem Gerät</b> gespeichert; der Anbieter erhält nichts davon. Benachrichtigungen plant die App auf dem Gerät, dabei wird nichts übertragen. Für die Update-Prüfung gilt Abschnitt 4.</p>
        <p>Updates bekommst du als Datei oder Code von deiner Lehrkraft, Nachrichten auch als Link oder QR-Code. Öffnest du einen Nachrichten-Link im Browser, ruft er eine Seite der Schulplan-Website auf (siehe Abschnitt „Website“). Die verschlüsselte Nachricht steht hinter dem Zeichen „#“ und wird nicht an den Server geschickt; entschlüsselt wird sie nur in Schulplan Kids auf deinem Gerät. Entschuldigungen und Nachrichten verschickst du selbst über einen Weg, den du auswählst, etwa Messenger oder E-Mail. Für diese Dienste gelten deren Datenschutzbestimmungen. Den verschlüsselten Teil können sie nicht lesen, den Begleittext mit Name, Klasse und Zeitraum bzw. dem Betreff und Text deiner Nachricht aber schon.</p>
        <p><b>Postfach:</b> Im Postfach siehst du die Nachrichten deiner Lehrkräfte und was du gesendet hast. Eine neue Nachricht schreibst du mit Betreff und Text als Schüler:in oder als Elternteil; als Elternteil steht dein Name dabei. Schulplan Kids verschlüsselt sie auf deinem Gerät nur für die ausgewählten Lehrkräfte und macht daraus einen Link. Hat deine Lehrkraft ihre dienstliche E-Mail-Adresse freigegeben, öffnet „Per E-Mail an …“ dein E-Mail-Programm mit dieser Adresse – gesendet wird erst, wenn du dort auf Senden tippst. Gesendete Nachrichten und Entschuldigungen (Text, Empfänger, Zeitpunkt und Link) speichert die App nur auf deinem Gerät, damit du sie noch einmal senden kannst; im Postfach kannst du sie löschen.</p>
        <p><b>Neues automatisch:</b> Hat deine Lehrkraft das eingerichtet, ruft Schulplan Kids die verschlüsselte Datei der Lehrkraft über deren Freigabe-Link ab – in der Android-App etwa alle 15 Minuten auch im Hintergrund (nicht in der Ruhezeit), sonst beim Öffnen der App. Solange sich für deine Klasse nichts geändert hat, lädt die App nur den Anfang der Datei. Dabei erfährt der Cloud-Anbieter der Lehrkraft (z. B. Google, Microsoft, Dropbox oder der Betreiber einer Nextcloud) deine IP-Adresse, Datum und Uhrzeit und dass die Anfrage von Schulplan Kids kommt; die Inhalte kann er nicht lesen. Diesen Weg hat deine Schule bzw. Lehrkraft gewählt; für den Cloud-Dienst gelten dessen Datenschutzhinweise. Die App entschlüsselt alles auf deinem Gerät und zeigt Neues als Benachrichtigung. Unter <i>Mehr → Verbindungen</i> kannst du „Automatisch nachsehen“ ausschalten; dann kommt Neues nur noch, wenn du eine Update-Datei öffnest. Der Anbieter von Schulplan erhält nichts davon.</p>
        <p>Kinder unter 16 Jahren nutzen Schulplan Kids mit Einwilligung ihrer Eltern. Unter <i>Mehr</i> kannst du einzelne Verbindungen oder alle Daten löschen; beim Deinstallieren werden alle Daten gelöscht.</p>`],
      ['kontakt', '13. Kontakt per E-Mail', `<p>Schreibst du dem Anbieter, werden deine E-Mail-Adresse, dein Name und der Inhalt der Nachricht verarbeitet, um die Anfrage zu beantworten (Art. 6 Abs. 1 lit. b bzw. f DSGVO). Die Daten werden gelöscht, wenn die Anfrage erledigt ist und keine Aufbewahrungspflicht besteht.</p>`],
      ['website', '14. Website und Web-App', `
        <p>Die Website und die Web-App werden über <b>GitHub Pages</b> (GitHub, Inc.) ausgeliefert. Beim Aufruf verarbeitet GitHub technisch notwendige Daten – insbesondere IP-Adresse, Datum und Uhrzeit, die aufgerufene Seite und Browserangaben –, um die Seite auszuliefern und vor Angriffen zu schützen (Art. 6 Abs. 1 lit. f DSGVO). Siehe ${X(GH_PRIVACY, 'Datenschutzerklärung von GitHub')}. Das gilt auch für die Seite, die Nachrichten-Links öffnet – von Lehrkräften an Schulplan Kids und von Kindern und Eltern an Lehrkräfte: Sie liest den Code nur in deinem Browser aus und gibt ihn an die App weiter. Der Teil des Links hinter „#“ mit der verschlüsselten Nachricht wird nicht an GitHub übertragen.</p>
        <p>Die Website setzt keine Cookies und nutzt keine Analyse- oder Werbedienste; Schriften und Bilder liegen auf der Website selbst. Ein kleines Skript erkennt im Browser dein Betriebssystem, um den passenden Download hervorzuheben – dabei wird nichts gespeichert oder übertragen.</p>
        <p>Die <b>Web-App</b> speichert deine Eingaben nur im Speicher deines Browsers (Local Storage und Offline-Speicher). Das ist für die von dir gewünschte Funktion unbedingt erforderlich (§ 25 Abs. 2 Nr. 2 TDDDG). Löschst du die Website-Daten im Browser, werden auch diese Daten gelöscht.</p>`],
      ['berechtigungen', '15. Berechtigungen der App', `
        <ul>
          <li><b>Internet:</b> Update-Prüfung und Download; KI-Modus nur, wenn du ihn einschaltest; Prüfung des Freigabe-Links beim automatischen Verteilen; in Schulplan Kids der Abruf von Neuem aus der Cloud deiner Lehrkraft.</li>
          <li><b>Benachrichtigungen, Wecker &amp; Erinnerungen, Autostart:</b> pünktliche Erinnerungen, auch nach einem Neustart; in Schulplan Kids außerdem das Nachsehen nach Neuem etwa alle 15 Minuten.</li>
          <li><b>Kamera:</b> nur zum Scannen von QR-Codes (Einladungen ins Kollegium, Verbindungscodes für Schulplan Kids); es werden keine Bilder gespeichert.</li>
          <li><b>Mikrofon:</b> Lautstärke-Ampel (nichts wird aufgenommen) und Sprachnachrichten im Chat (nur während du aufnimmst).</li>
          <li><b>Apps installieren:</b> nur, um ein heruntergeladenes Update zu installieren.</li>
        </ul>
        <p>Kamera und Mikrofon werden erst angefragt, wenn du die Funktion nutzt. Du kannst jede Berechtigung in den Geräte-Einstellungen widerrufen.</p>`],
      ['speicherdauer', '16. Speicherung und Löschung in der App', `
        <ul>
          <li>Daten bleiben gespeichert, bis du sie löschst (z. B. <i>Einstellungen → Alle Daten löschen</i> oder beim Schuljahreswechsel).</li>
          <li>Die App legt täglich eine Sicherung auf dem Gerät an und behält die letzten 14 Tage.</li>
          <li>Beim Abmelden bleiben die Daten auf dem Gerät. <i>Einstellungen → Konto → Konto löschen</i> löscht das Konto und alle Daten der App einschließlich der Sicherungen auf dem Gerät.</li>
          <li>Unter Android werden beim Deinstallieren alle App-Daten gelöscht; unter Windows, macOS und Linux bleibt der Datenordner erhalten, bis du ihn löschst.</li>
          <li>Die App ist von der automatischen Cloud-Sicherung von Android ausgeschlossen.</li>
        </ul>`],
      ['rechte', '17. Deine Rechte', `
        <p>Du hast das Recht auf Auskunft (Art. 15 DSGVO), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18), Datenübertragbarkeit (Art. 20) und Widerspruch gegen Verarbeitungen auf Grundlage berechtigter Interessen (Art. 21). Einwilligungen kannst du jederzeit mit Wirkung für die Zukunft widerrufen (Art. 7 Abs. 3). Für Daten in der App übst du diese Rechte direkt auf deinem Gerät aus (ansehen, ändern, exportieren, löschen); im Übrigen genügt eine E-Mail an ${sellerMail()}.</p>
        <p>Du kannst dich bei einer Datenschutz-Aufsichtsbehörde beschweren (Art. 77 DSGVO), insbesondere in dem Bundesland, in dem du wohnst oder arbeitest. Zuständig für den Anbieter ist: ${lgPh(SELLER.authority, 'Aufsichtsbehörde am Sitz des Anbieters')}.</p>
        <p>Es findet keine automatisierte Entscheidungsfindung und kein Profiling statt. Schulplan richtet sich an Lehrkräfte und Schulen. Schulplan Kids richtet sich an Schüler:innen und Eltern; Kinder unter 16 Jahren nutzen es mit Einwilligung ihrer Eltern.</p>`],
      ['aenderungen', '18. Änderungen', `<p>Ändern sich Funktionen oder die Rechtslage, wird diese Erklärung angepasst. Die App zeigt die neue Fassung beim nächsten Start an. Stand: ${LEGAL_STAND}.</p>`],
    ],
  };

  // =========================================================================================
  const agb = {
    title: 'AGB für die Schullizenz',
    lead: `Allgemeine Geschäftsbedingungen für den Kauf der Schulplan-Schullizenz. Stand: ${LEGAL_STAND}.`,
    sections: [
      ['p1', '§ 1 Geltungsbereich, nur für Schulen und Unternehmen', `${draft}
        <p>(1) Diese AGB gelten für alle Verträge über die Schulplan-Schullizenz zwischen ${lgPh(SELLER.name, 'Name des Anbieters')}, ${lgPh(SELLER.street, 'Straße')}, ${lgPh(SELLER.city, 'PLZ und Ort')} („Anbieter“) und dem Kunden.</p>
        <p>(2) Das Angebot richtet sich <b>ausschließlich</b> an Unternehmer im Sinne des § 14 BGB, juristische Personen des öffentlichen Rechts und öffentlich-rechtliche Sondervermögen – insbesondere Schulen, Schulträger und Fördervereine. <b>Verbraucher (§ 13 BGB) können keine Schullizenz erwerben.</b> Ein Widerrufsrecht für Verbraucher besteht daher nicht.</p>
        <p>(3) Abweichende Bedingungen des Kunden gelten nur, wenn der Anbieter ihnen in Textform zustimmt.</p>`],
      ['p2', '§ 2 Vertragsgegenstand', `
        <p>(1) Gegenstand ist das Recht, <b>Schulplan</b> (Vollversion) mit einem Lizenzschlüssel an der ganzen Schule zu nutzen und die Demo-Version „Schulplan Demo“ damit vollständig freizuschalten (Schullizenz), sowie die in Absatz 3 genannten Leistungen.</p>
        <p>(2) <b>Hinweis:</b> Seit Version 4.3 braucht die Vollversion von Schulplan einen Lizenzschlüssel. Einzelne Lehrkräfte können ihn auch über das Abo Schulplan Pro erhalten (${L('agbpro', 'AGB für Schulplan Pro')}). Schulplan Kids und Schulplan Demo bleiben ohne Lizenzschlüssel nutzbar.</p>
        <p>(3) Die Schullizenz umfasst: (a) einen Lizenzschlüssel, der Schulplan und die Demo-Version auf den Geräten der Lehrkräfte und Mitarbeitenden der Schule ohne Neuinstallation und ohne Datenverlust freischaltet und den Namen der Schule anzeigt, (b) eine Rechnung für den Schulhaushalt, (c) eine Lizenzbescheinigung als PDF und (d) Unterstützung per E-Mail bei Einrichtung und Nutzung für ${SHOP.supportMonths} Monate ab Lieferung (§ 9).</p>
        <p>(4) Der Funktionsumfang ergibt sich aus der Beschreibung in der App und auf der Website zum Zeitpunkt der Bestellung.</p>`],
      ['p3', '§ 3 Vertragsschluss', `
        <p>(1) Die Darstellung in der App und auf der Website ist kein bindendes Angebot. Mit dem Absenden der Bestellung (E-Mail an ${sellerMail()}, von der App vorbereitet) gibt der Kunde ein Angebot auf Abschluss des Vertrags ab.</p>
        <p>(2) Der Vertrag kommt zustande, wenn der Anbieter die Bestellung in Textform bestätigt oder die Rechnung schickt, spätestens mit Zusendung des Lizenzschlüssels. Der Anbieter kann Bestellungen ablehnen, insbesondere wenn nicht erkennbar ist, dass der Kunde Unternehmer oder öffentliche Einrichtung ist.</p>
        <p>(3) Die Vertragssprache ist Deutsch. Der Vertragstext wird nicht gesondert gespeichert; der Kunde erhält die Bestellbestätigung bzw. Rechnung mit diesen AGB in Textform.</p>`],
      ['p4', '§ 4 Preis und Zahlung', `
        <p>(1) Die Schullizenz kostet <b>${priceText()} je Schule</b>, einmalig. ${vatText()}</p>
        <p>(2) Die Zahlung erfolgt per Überweisung nach Rechnung, zahlbar innerhalb von ${SHOP.payDays} Tagen ohne Abzug. Es gelten die gesetzlichen Regeln zum Zahlungsverzug (§§ 286, 288 BGB).</p>`],
      ['p5', '§ 5 Lieferung', `<p>Der Lizenzschlüssel und die Lizenzbescheinigung werden per E-Mail an die angegebene Adresse geschickt, in der Regel innerhalb von ${SHOP.deliveryDays} Werktagen nach Zahlungseingang; bei Schulen und Schulträgern auf Wunsch schon nach Vertragsschluss. Der Kunde prüft die Funktion des Schlüssels unverzüglich und meldet Probleme per E-Mail.</p>`],
      ['p6', '§ 6 Nutzungsrechte', `
        <p>(1) Der Kunde erhält ein einfaches, zeitlich unbefristetes, nicht übertragbares Recht, den Lizenzschlüssel für Lehrkräfte und Mitarbeitende <b>einer Schule</b> zu nutzen. Eine Schule ist eine organisatorisch selbständige Schule mit eigener Schul- bzw. Dienststellennummer, einschließlich ihrer Außenstellen.</p>
        <p>(2) Die Weitergabe des Lizenzschlüssels an andere Schulen oder Dritte ist nicht erlaubt. Der Schlüssel schaltet auch künftige Versionen von Schulplan und der Demo-Version frei, solange der Anbieter sie bereitstellt; ein Anspruch auf Weiterentwicklung oder bestimmte Updates besteht nicht.</p>
        <p>(3) Im Übrigen gelten die ${L('terms', 'Nutzungsbedingungen')}.</p>`],
      ['p7', '§ 7 Pflichten des Kunden', `<p>Der Kunde sorgt für geeignete Geräte (aktuelles Android, Windows, macOS, Linux oder einen aktuellen Browser), für regelmäßige Datensicherungen und dafür, dass die Nutzung mit den Datenschutzvorgaben der Schule und des Landes vereinbar ist. Der Anbieter erhält keinen Zugriff auf die in der App gespeicherten Daten; ein Vertrag zur Auftragsverarbeitung ist nicht erforderlich.</p>`],
      ['p8', '§ 8 Mängel', `
        <p>(1) Es gelten die gesetzlichen Mängelrechte mit folgender Maßgabe: Der Anbieter beseitigt Mängel nach seiner Wahl durch Fehlerbehebung, eine neue Programmversion oder einen neuen Lizenzschlüssel. Schlägt dies fehl, kann der Kunde vom Vertrag zurücktreten oder den Preis mindern.</p>
        <p>(2) Mängelansprüche verjähren in zwölf Monaten ab Lieferung des Lizenzschlüssels. Das gilt nicht bei Vorsatz, grober Fahrlässigkeit, Arglist, Übernahme einer Garantie und für Schadensersatz wegen Verletzung des Lebens, des Körpers oder der Gesundheit.</p>`],
      ['p9', '§ 9 Support', `<p>Unterstützung erfolgt per E-Mail an ${sellerMail()} für ${SHOP.supportMonths} Monate ab Lieferung. Anfragen werden in angemessener Frist beantwortet; bestimmte Reaktionszeiten werden nicht zugesagt.</p>`],
      ['p10', '§ 10 Haftung', `
        <p>(1) Der Anbieter haftet unbeschränkt bei Vorsatz und grober Fahrlässigkeit, bei Verletzung des Lebens, des Körpers oder der Gesundheit, nach dem Produkthaftungsgesetz und im Umfang einer übernommenen Garantie.</p>
        <p>(2) Bei leichter Fahrlässigkeit haftet der Anbieter nur bei Verletzung einer wesentlichen Vertragspflicht (einer Pflicht, deren Erfüllung die ordnungsgemäße Durchführung des Vertrags erst ermöglicht und auf deren Einhaltung der Kunde regelmäßig vertrauen darf), begrenzt auf den vertragstypischen, vorhersehbaren Schaden.</p>
        <p>(3) Für Datenverlust haftet der Anbieter nur in Höhe des Aufwands, der bei ordnungsgemäßer und regelmäßiger Datensicherung durch den Kunden zur Wiederherstellung nötig gewesen wäre.</p>`],
      ['p11', '§ 11 Datenschutz', `<p>Wie der Anbieter Bestelldaten verarbeitet, steht in der ${L('privacy', 'Datenschutzerklärung', 'bestellung')}.</p>`],
      ['p12', '§ 12 Schlussbestimmungen', `<p>(1) Es gilt das Recht der Bundesrepublik Deutschland unter Ausschluss des UN-Kaufrechts. (2) Ist der Kunde Kaufmann, juristische Person des öffentlichen Rechts oder öffentlich-rechtliches Sondervermögen, ist Gerichtsstand der Sitz des Anbieters. (3) Sollte eine Bestimmung unwirksam sein, bleibt der Vertrag im Übrigen wirksam (§ 306 BGB).</p>`],
    ],
  };

  // =========================================================================================
  const tel = lgPh(SELLER.phone, 'Telefonnummer');
  const agbpro = {
    title: 'AGB für Schulplan Pro',
    lead: `Allgemeine Geschäftsbedingungen für das Abo Schulplan Pro und die Schulplan Pro-App, mit Widerrufsbelehrung und Muster-Widerrufsformular. Stand: ${LEGAL_STAND}.`,
    sections: [
      ['q1', '§ 1 Geltungsbereich und Anbieter', `${draft}
        <p>(1) Diese AGB gelten für alle Verträge über das Abo <b>Schulplan Pro</b> und über Lizenzschlüssel für die <b>Schulplan Pro-App</b> zwischen ${lgPh(SELLER.name, 'Name des Anbieters')}, ${lgPh(SELLER.street, 'Straße und Hausnummer')}, ${lgPh(SELLER.city, 'PLZ und Ort')}, Telefon: ${tel}, E-Mail: ${sellerMail()} („Anbieter“, „wir“) und dir. Schulplan Pro können Verbraucher:innen (§ 13 BGB) und Unternehmer:innen (§ 14 BGB) abschließen, zum Beispiel Lehrkräfte für sich selbst.</p>
        <p>(2) Ergänzend gelten die ${L('terms', 'Nutzungsbedingungen')}. Wie wir mit Daten umgehen, steht in der ${L('privacy', 'Datenschutzerklärung', 'pro')}.</p>`],
      ['q2', '§ 2 Leistung', `
        <p>(1) Schulplan Pro schaltet in der Vollversion von Schulplan zusätzliche Funktionen frei: die <b>Schulplan KI</b> (ein Assistent, der ohne API und ohne Internet direkt auf deinem Gerät arbeitet), die <b>Vorlagen-Bibliothek</b> (Elternbriefe, Checklisten, Rückmeldungen), den <b>Methoden-Koffer</b>, die Auswertung <b>Mein Schuljahr</b>, <b>Premium-Farbwelten</b> sowie <b>12 Pro-Werkzeuge</b> für Klassenleitung und Unterricht: Rücklauf-Listen, Förderpläne, Bewertungsbögen, Aufgabenanalyse, Konferenz-Liste, Elternsprechtag-Planer, Vertretungsmappe, Wochenbericht, Fehlzeiten-Wächter, Strichliste mit Ampel, Stundenentwurf und verschlüsselte Sicherung, außerdem im <b>Designstudio</b> 16 Pro-Vorlagen, Generatoren für Rechenblätter und Rätsel, den Klassensatz mit Namen, QR-Codes, eigene Vorlagen, Designs mit mehr als zwei Seiten und Drucken ohne Schulplan-Wasserzeichen; die Design-KI nutzt mit Pro auch die Pro-Vorlagen und Generatoren. Maßgeblich ist die Beschreibung in der App zum Zeitpunkt der Bestellung.</p>
        <p>(1a) Die Pro-Werkzeuge sind Hilfen zur eigenen Organisation. Sie rechnen Punkte, Noten und Fehlzeiten nach deinen Eingaben und Einstellungen zusammen und schlagen Texte vor. Prüfe die Ergebnisse, bevor du sie verwendest; pädagogische Entscheidungen, Zeugnisnoten und Förderpläne verantwortest du bzw. deine Schule, und maßgeblich sind die Vorgaben deines Landes und deiner Schule. Bei der <b>verschlüsselten Sicherung</b> wird dein Passwort weder gespeichert noch übertragen. Ohne das Passwort kann niemand die Sicherung öffnen – auch wir nicht; ein vergessenes Passwort können wir nicht wiederherstellen.</p>
        <p>(2) Ein gültiger Pro-Schlüssel gilt zugleich als Lizenzschlüssel für die Vollversion von Schulplan; eine Schullizenz brauchst du dafür nicht. Endet dein Abo und hast du keinen anderen gültigen Lizenzschlüssel (z. B. die Schullizenz deiner Schule), sperrt Schulplan die Nutzung, bis du einen gültigen Schlüssel eingibst; deine Daten bleiben auf deinem Gerät und lassen sich jederzeit sichern. Schulplan Pro ist ein digitales Produkt (digitale Inhalte). Es wird mit einem persönlichen Pro-Schlüssel freigeschaltet, den die App ohne Internetverbindung anhand einer digitalen Signatur prüft. Alle Pro-Funktionen arbeiten lokal auf deinem Gerät; wir erhalten keine Daten aus der App.</p>
        <p>(3) <b>Voraussetzungen und Kompatibilität:</b> Schulplan (Vollversion) ab Version 2.9 unter Android ab Version 7, Windows 10 oder 11, macOS, Linux oder als Web-App in einem aktuellen Browser. In Schulplan Demo und Schulplan Kids ist Pro nicht verfügbar.</p>
        <p>(4) Die Antworten der Schulplan KI werden automatisch erzeugt und können unvollständig oder falsch sein. Prüfe wichtige Ergebnisse – etwa Noten, Fristen und Briefe – selbst.</p>
        <p>(5) Die <b>Schulplan Pro-App</b> ist eine eigene App für Android und als Web-App. Sie enthält alle Funktionen von Schulplan und von Schulplan Pro – einschließlich der 12 Pro-Werkzeuge und des Designstudios mit allen Pro-Vorlagen – und zusätzlich die Pro-Zentrale, eine Arbeitszeit-Erfassung, einen Klassenarbeiten-Planer, eine Übersicht der Korrekturen und Auswertungen je Klasse. Sie wird mit einem Lizenzschlüssel freigeschaltet, den die App ohne Internetverbindung prüft. Auch ein gültiger Pro-Schlüssel aus dem Abo schaltet die Pro-App frei, solange er gilt. Arbeitszeiten und Auswertungen sind Hilfen zur eigenen Organisation; maßgeblich sind die Vorgaben deines Dienstherrn bzw. deiner Schule.</p>`],
      ['q3', '§ 3 Kostenlose Testphase', `
        <p>(1) Du kannst Schulplan Pro einmal ${PRO_SHOP.trialDays} Tage kostenlos testen. Die Testphase startest du in der App; sie braucht keine Bestellung und keine Zahlungsdaten.</p>
        <p>(2) Die Testphase <b>endet automatisch</b>. Sie verlängert sich nicht und geht nicht in ein kostenpflichtiges Abo über – kündigen musst du nichts. Du kannst sie jederzeit vorzeitig beenden.</p>`],
      ['q4', '§ 4 Vertragsschluss', `
        <p>(1) Die Darstellung von Schulplan Pro in der App und auf der Website ist noch kein bindendes Angebot.</p>
        <p>(2) In der App gibst du unter <i>Einstellungen → Schulplan Pro → abonnieren</i> deine Daten ein, wählst, ob die Leistung sofort beginnen soll, und siehst vor dem Absenden eine Übersicht mit Leistung, Gesamtpreis, Laufzeit, Kündigung und Zahlung. Bis dahin kannst du deine Eingaben jederzeit korrigieren oder den Vorgang abbrechen. Mit dem Button <b>„Zahlungspflichtig abonnieren“</b> bereitet die App deine Bestellung als E-Mail vor; mit dem Absenden dieser E-Mail gibst du ein verbindliches Angebot ab. Verweist die App auf die Bestellseite eines Zahlungsdienstleisters, gibst du dein Angebot dort über den entsprechend beschrifteten Bestellbutton ab.</p>
        <p>(3) Der Vertrag kommt zustande, wenn wir deine Bestellung per E-Mail bestätigen, spätestens mit Zusendung des Pro-Schlüssels. Die Bestätigung enthält den Vertragsinhalt, diese AGB und die Widerrufsbelehrung (§ 312f BGB).</p>
        <p>(4) Vertragssprache ist Deutsch. Wir speichern den Vertragstext und schicken ihn dir mit der Bestätigung. Die aktuellen AGB kannst du jederzeit in der App und auf der Website abrufen.</p>`],
      ['q5', '§ 5 Preis und Zahlung', `
        <p>(1) Schulplan Pro kostet <b>${proPriceLegal()}</b>. Das ist der Gesamtpreis. ${vatText(PRO_SHOP.price)} Weitere Kosten fallen nicht an.</p>
        <p>(2) Der Preis ist monatlich im Voraus fällig. Du zahlst per Überweisung nach Rechnung innerhalb von ${PRO_SHOP.payDays} Tagen oder über einen Zahlungsdienstleister, wenn die App ihn anbietet.</p>
        <p>(3) Nach jedem Zahlungseingang erhältst du einen Pro-Schlüssel, der bis zum Ende des bezahlten Zeitraums gilt. Zahlst du trotz Mahnung nicht, dürfen wir die Verlängerung des Pro-Schlüssels aussetzen, bis die Zahlung eingeht.</p>
        <p>(4) Lizenzschlüssel für die Pro-App gibt der Anbieter aus. Ist dafür ein Entgelt vereinbart, gelten Preis und Laufzeit aus dem Angebot bzw. der Rechnung des Anbieters; im Übrigen gelten diese AGB entsprechend. Für einen gültigen Pro-Schlüssel aus dem Abo kostet die Pro-App nichts extra.</p>`],
      ['q6', '§ 6 Laufzeit und Kündigung', `
        <p>(1) Das Abo läuft zunächst einen Monat ab Beginn der Leistung (Zusendung des Pro-Schlüssels) und verlängert sich danach jeweils um einen weiteren Monat, wenn du nicht kündigst.</p>
        <p>(2) Du kannst <b>jederzeit ohne Frist zum Ende des laufenden Monats</b> kündigen – am einfachsten in der App über <b>„Verträge hier kündigen“</b> (<i>Einstellungen → Schulplan Pro</i> oder <i>Einstellungen → Verträge</i>) oder auf der Website. Eine Kündigung per E-Mail an ${sellerMail()} oder per Brief ist ebenfalls möglich. Wir bestätigen dir den Eingang und das Vertragsende unverzüglich per E-Mail.</p>
        <p>(3) Wir können mit einer Frist von einem Monat zum Monatsende kündigen. Das Recht beider Seiten zur außerordentlichen Kündigung aus wichtigem Grund bleibt unberührt.</p>
        <p>(4) Nach Vertragsende sind die Pro-Funktionen gesperrt. Deine Daten bleiben unverändert auf deinem Gerät; Texte aus Vorlagen, die du übernommen hast, kannst du weiter nutzen.</p>`],
      ['q7', '§ 7 Pro-Schlüssel und Nutzungsrecht', `
        <p>(1) Du erhältst für die Dauer des Abos das einfache, nicht übertragbare Recht, die Pro-Funktionen auf bis zu ${PRO_SHOP.keyDevices} eigenen Geräten zu nutzen.</p>
        <p>(2) Der Pro-Schlüssel ist persönlich. Du darfst ihn nicht an andere weitergeben oder veröffentlichen. Er enthält deinen Namen, eine Nummer und das Ablaufdatum.</p>
        <p>(3) Für Lizenzschlüssel der Pro-App gilt Absatz 2 entsprechend. Ein unbefristeter Lizenzschlüssel gilt ohne Ablaufdatum, ein befristeter bis zu dem Datum, das er enthält. Ohne gültigen Schlüssel sperrt die Pro-App ihre Funktionen, bis du einen gültigen Schlüssel eingibst. Deine Daten bleiben auf dem Gerät; über <i>Daten sichern</i> kannst du sie auch ohne gültigen Schlüssel jederzeit exportieren.</p>`],
      ['widerruf', '§ 8 Widerrufsbelehrung', `
        <p class="muted small">Verbraucher:innen haben das folgende Widerrufsrecht. Die Belehrung steht im gesetzlichen Wortlaut.</p>
        <h4>Widerrufsrecht</h4>
        <p>Sie haben das Recht, binnen vierzehn Tagen ohne Angabe von Gründen diesen Vertrag zu widerrufen.</p>
        <p>Die Widerrufsfrist beträgt vierzehn Tage ab dem Tag des Vertragsabschlusses.</p>
        <p>Um Ihr Widerrufsrecht auszuüben, müssen Sie uns (${lgPh(SELLER.name, 'Name')}, ${lgPh(SELLER.street, 'Straße und Hausnummer')}, ${lgPh(SELLER.city, 'PLZ und Ort')}, Telefon: ${tel}, E-Mail: ${sellerMail()}) mittels einer eindeutigen Erklärung (z. B. ein mit der Post versandter Brief oder E-Mail) über Ihren Entschluss, diesen Vertrag zu widerrufen, informieren. Sie können dafür das beigefügte Muster-Widerrufsformular verwenden, das jedoch nicht vorgeschrieben ist. Sie können das Muster-Widerrufsformular oder eine andere eindeutige Erklärung auch in der App Schulplan über die Funktion „Vertrag hier widerrufen“ (<i>Einstellungen → Verträge</i>) elektronisch ausfüllen und übermitteln. Machen Sie von dieser Möglichkeit Gebrauch, so werden wir Ihnen unverzüglich (z. B. per E-Mail) eine Bestätigung über den Eingang eines solchen Widerrufs übermitteln.</p>
        <p>Zur Wahrung der Widerrufsfrist reicht es aus, dass Sie die Mitteilung über die Ausübung des Widerrufsrechts vor Ablauf der Widerrufsfrist absenden.</p>
        <h4>Folgen des Widerrufs</h4>
        <p>Wenn Sie diesen Vertrag widerrufen, haben wir Ihnen alle Zahlungen, die wir von Ihnen erhalten haben, einschließlich der Lieferkosten (mit Ausnahme der zusätzlichen Kosten, die sich daraus ergeben, dass Sie eine andere Art der Lieferung als die von uns angebotene, günstigste Standardlieferung gewählt haben), unverzüglich und spätestens binnen vierzehn Tagen ab dem Tag zurückzuzahlen, an dem die Mitteilung über Ihren Widerruf dieses Vertrags bei uns eingegangen ist. Für diese Rückzahlung verwenden wir dasselbe Zahlungsmittel, das Sie bei der ursprünglichen Transaktion eingesetzt haben, es sei denn, mit Ihnen wurde ausdrücklich etwas anderes vereinbart; in keinem Fall werden Ihnen wegen dieser Rückzahlung Entgelte berechnet.</p>
        <h4>Vorzeitiges Erlöschen des Widerrufsrechts</h4>
        <p>Das Widerrufsrecht erlischt bei einem Vertrag über die Bereitstellung von nicht auf einem körperlichen Datenträger befindlichen digitalen Inhalten, wenn wir mit der Vertragserfüllung begonnen haben, nachdem Sie ausdrücklich zugestimmt haben, dass wir mit der Vertragserfüllung vor Ablauf der Widerrufsfrist beginnen, Ihre Kenntnis davon bestätigt haben, dass Sie durch Ihre Zustimmung mit Beginn der Vertragserfüllung Ihr Widerrufsrecht verlieren, und wir Ihnen eine Bestätigung des Vertrags (§ 312f BGB) zur Verfügung gestellt haben.</p>
        <p class="muted small">– Ende der Widerrufsbelehrung –</p>
        <p>Stimmst du dem sofortigen Beginn nicht zu, schicken wir den Pro-Schlüssel nach Ablauf der Widerrufsfrist; der erste Abo-Monat beginnt dann mit der Zusendung.</p>`],
      ['formular', '§ 9 Muster-Widerrufsformular', `
        <div class="legal-form">
        <p class="muted small">(Wenn Sie den Vertrag widerrufen wollen, dann füllen Sie bitte dieses Formular aus und senden Sie es zurück.)</p>
        <p>– An ${lgPh(SELLER.name, 'Name')}, ${lgPh(SELLER.street, 'Straße und Hausnummer')}, ${lgPh(SELLER.city, 'PLZ und Ort')}, E-Mail: ${SELLER.email ? lgEsc(SELLER.email) : lgPh('', 'E-Mail-Adresse')}:</p>
        <p>– Hiermit widerrufe(n) ich/wir (*) den von mir/uns (*) abgeschlossenen Vertrag über den Kauf der folgenden Waren (*)/die Erbringung der folgenden Dienstleistung (*)</p>
        <p>– Bestellt am (*)/erhalten am (*)</p>
        <p>– Name des/der Verbraucher(s)</p>
        <p>– Anschrift des/der Verbraucher(s)</p>
        <p>– Unterschrift des/der Verbraucher(s) (nur bei Mitteilung auf Papier)</p>
        <p>– Datum</p>
        <p class="muted small">(*) Unzutreffendes streichen.</p></div>`],
      ['q10', '§ 10 Mängel, Aktualisierungen und Änderungen', `
        <p>(1) Es gelten die gesetzlichen Mängelrechte; für Verbraucher:innen insbesondere die Vorschriften über digitale Produkte (§§ 327 ff. BGB).</p>
        <p>(2) Während der Laufzeit stellen wir die Aktualisierungen bereit, die für den Erhalt der Vertragsmäßigkeit erforderlich sind, einschließlich Sicherheitsaktualisierungen, und informieren dich darüber über die Update-Funktion der App (§ 327f BGB).</p>
        <p>(3) Darüber hinaus dürfen wir Schulplan Pro während der Laufzeit ändern, wenn es dafür einen triftigen Grund gibt – etwa die Anpassung an neue technische Umgebungen oder eine geänderte Rechtslage, mehr Sicherheit oder neue Funktionen. Dir entstehen dadurch keine zusätzlichen Kosten, und wir informieren dich klar und verständlich über die Änderung. Beeinträchtigt eine Änderung deinen Zugang oder die Nutzung mehr als nur unerheblich, informieren wir dich rechtzeitig vorher per E-Mail über ihre Merkmale und ihren Zeitpunkt. Du kannst den Vertrag dann innerhalb von 30 Tagen unentgeltlich beenden; die Frist beginnt mit dem Zugang der Information, bei einer späteren Änderung mit der Änderung (§ 327r BGB).</p>`],
      ['q11', '§ 11 Haftung', `
        <p>(1) Wir haften unbeschränkt bei Vorsatz und grober Fahrlässigkeit, bei Verletzung des Lebens, des Körpers oder der Gesundheit, nach dem Produkthaftungsgesetz und im Umfang einer übernommenen Garantie.</p>
        <p>(2) Bei leichter Fahrlässigkeit haften wir nur bei Verletzung einer wesentlichen Vertragspflicht (einer Pflicht, deren Erfüllung die ordnungsgemäße Durchführung des Vertrags erst ermöglicht und auf deren Einhaltung du regelmäßig vertrauen darfst), begrenzt auf den vertragstypischen, vorhersehbaren Schaden.</p>
        <p>(3) Die gesetzlichen Rechte bei Mängeln digitaler Produkte (§§ 327 ff. BGB) bleiben unberührt.</p>`],
      ['q12', '§ 12 Streitbeilegung', '<p>Wir sind nicht bereit und nicht verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.</p>'],
      ['q13', '§ 13 Schlussbestimmungen', `<p>(1) Es gilt das Recht der Bundesrepublik Deutschland unter Ausschluss des UN-Kaufrechts. Bist du Verbraucher:in, gilt diese Rechtswahl nur, soweit dir dadurch nicht der Schutz zwingender Vorschriften des Staates entzogen wird, in dem du deinen gewöhnlichen Aufenthalt hast.</p><p>(2) Sollte eine Bestimmung unwirksam sein, bleibt der Vertrag im Übrigen wirksam (§ 306 BGB).</p>`],
    ],
  };

  // =========================================================================================
  const imprint = {
    title: 'Impressum',
    lead: 'Angaben nach § 5 Digitale-Dienste-Gesetz (DDG).',
    sections: [
      ['anbieter', 'Anbieter', `${draft}<p>${sellerAddress()}</p>`],
      ['kontakt', 'Kontakt', `<p>${sellerContact()}</p>`],
      ['steuer', 'Umsatzsteuer', `<p>${SELLER.vatId ? `Umsatzsteuer-Identifikationsnummer nach § 27a UStG: ${lgEsc(SELLER.vatId)}` : (SELLER.vatMode === 'kleinunternehmer' ? 'Kleinunternehmer nach § 19 UStG.' : lgPh('', 'USt-IdNr., falls vorhanden – sonst entfällt dieser Abschnitt'))}</p>`],
      ['streit', 'Verbraucherstreitbeilegung', '<p>Der Anbieter ist nicht bereit und nicht verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.</p>'],
      ['quellcode', 'Quellcode', `<p>Der Quellcode von Schulplan ist öffentlich einsehbar: ${X(GITHUB_REPO, 'github.com/superali99-tech/Schul-Organisation-App')}.</p>`],
    ],
  };

  return { terms, privacy, agb, agbpro, imprint };
}

// Kurzfassung für den Zustimmungsdialog
var LEGAL_SUMMARY = [
  'Deine Daten und dein Konto bleiben auf deinem Gerät – keine Werbung, kein Tracking.',
  'Den Anmeldecode zeigt die App selbst an. Er bestätigt nicht, dass dir die E-Mail-Adresse oder Nummer gehört – gib nur deine eigene an.',
  'Die App prüft über GitHub, ob es Updates gibt; dabei wird nur deine IP-Adresse übertragen.',
  'Für Schülerdaten bist du bzw. deine Schule verantwortlich – kläre die Nutzung mit deiner Schulleitung.',
  'KI-Modus, Kollegium und Videoanrufe nutzt du nur, wenn du sie selbst einschaltest – dafür fragen wir dich gesondert.',
  'Die Schul-Mail braucht keinen Server: E-Mails im Kollegium sind Ende-zu-Ende verschlüsselt, Kinder und Eltern erreichst du über verschlüsselte Links.',
  'Verteilst du Neues an Schulplan Kids automatisch, liegt es verschlüsselt in deiner eigenen Cloud – nutze nur einen Dienst, den deine Schule erlaubt.',
];
// Kurzfassung für Schulplan Kids
var LEGAL_SUMMARY_KIDS = [
  'Alles bleibt auf deinem Gerät – auch deine Anmeldung. Keine Werbung, kein Tracking.',
  'Deine Noten und Pläne kommen verschlüsselt von deinen Lehrkräften. Niemand sonst kann sie lesen – auch wir nicht.',
  'Bist du jünger als 16? Dann nutze Schulplan Kids zusammen mit deinen Eltern.',
  'Entschuldigungen schicken nur Eltern oder volljährige Schüler:innen – mit wahren Angaben.',
  'Nachrichten an Lehrkräfte schreibst du im Postfach. Sie werden verschlüsselt und nur auf deinem Gerät gespeichert – verschicken tust du sie selbst.',
  'Neues und Nachrichten deiner Lehrkräfte kommen verschlüsselt – als Update-Datei, als Link oder, wenn deine Lehrkraft das eingerichtet hat, automatisch aus ihrer Cloud. Wann dich die App benachrichtigt, stellst du selbst ein.',
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { LEGAL_VERSION, LEGAL_STAND, SELLER, SHOP, PRO_SHOP, legalDocs, sellerReady, proReady, priceText, proPriceLegal, vatText, LEGAL_SUMMARY, LEGAL_SUMMARY_KIDS };
}
