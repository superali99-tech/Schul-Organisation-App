/* Rechtstexte von Schulplan – eine Quelle für App und Website:
   Nutzungsbedingungen, Datenschutzerklärung, AGB für die Schullizenz, Impressum.
   Die Website liest diese Datei beim Bauen (module.exports am Ende). */
'use strict';

// Fassung der Texte. Bei jeder inhaltlichen Änderung neues Datum eintragen –
// dann bittet die App alle Nutzer:innen beim nächsten Start erneut um Zustimmung.
var LEGAL_VERSION = '2026-12-17';
var LEGAL_STAND = '17. Dezember 2026';

// ------------------------------------------------------------------------------------------
// ANGABEN DES ANBIETERS – vor dem Verkauf der Schullizenz vollständig ausfüllen.
// Pflicht nach § 5 DDG: Name, ladungsfähige Anschrift (kein Postfach) und E-Mail-Adresse.
// Eine eigene E-Mail-Adresse nur für Schulplan und eine Impressums-Anschrift (Dienstleister)
// sind erlaubt. Solange etwas fehlt, zeigen App und Website „[…]“ und Bestellungen sind gesperrt.
// ------------------------------------------------------------------------------------------
var SELLER = {
  name: '',          // Vor- und Nachname bzw. Firma (z. B. „Max Mustermann – Schulplan“)
  street: '',        // Straße und Hausnummer
  city: '',          // Postleitzahl und Ort
  country: 'Deutschland',
  email: '',         // E-Mail-Adresse für Kontakt und Bestellungen (Pflicht)
  phone: '',         // Telefon (freiwillig)
  vatId: '',         // Umsatzsteuer-Identifikationsnummer, falls vorhanden
  vatMode: '',       // 'kleinunternehmer' (§ 19 UStG) oder 'regelbesteuert' (19 % USt.)
  authority: '',     // Datenschutz-Aufsichtsbehörde am Wohn-/Geschäftssitz (z. B. „Landesbeauftragte für Datenschutz und Informationsfreiheit Nordrhein-Westfalen“)
};
// Schullizenz: Preis und Zahlungsziel
var SHOP = { price: 300, payDays: 14, deliveryDays: 5, supportMonths: 12 };

var GITHUB_REPO = 'https://github.com/superali99-tech/Schul-Organisation-App';

function lgEsc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function lgPh(v, label) { return v ? lgEsc(v) : `<span class="ph">[${label}]</span>`; }
function sellerReady() { return !!(SELLER.name && SELLER.street && SELLER.city && SELLER.email && (SELLER.vatMode === 'kleinunternehmer' || SELLER.vatMode === 'regelbesteuert')); }
function sellerAddress() {
  return `${lgPh(SELLER.name, 'Name des Anbieters')}<br>${lgPh(SELLER.street, 'Straße und Hausnummer')}<br>${lgPh(SELLER.city, 'PLZ und Ort')}<br>${lgEsc(SELLER.country)}`;
}
function sellerMail() { return SELLER.email ? `<a href="mailto:${lgEsc(SELLER.email)}">${lgEsc(SELLER.email)}</a>` : lgPh('', 'E-Mail-Adresse'); }
function priceText() { return `${SHOP.price} €`; }
function vatText() {
  if (SELLER.vatMode === 'kleinunternehmer') return 'Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.';
  if (SELLER.vatMode === 'regelbesteuert') return `Der Preis enthält 19 % Umsatzsteuer (${(SHOP.price - SHOP.price / 1.19).toFixed(2).replace('.', ',')} €).`;
  return lgPh('', 'Hinweis zur Umsatzsteuer – vor dem Verkaufsstart ergänzen');
}

/** Alle Texte. ctx = 'app' (Links innerhalb der App) oder 'web' (Links zwischen den Seiten der Website). */
function legalDocs(ctx) {
  const web = { terms: 'nutzungsbedingungen.html', privacy: 'datenschutz.html', agb: 'agb.html', imprint: 'impressum.html', licenses: 'lizenz.html' };
  const L = (doc, text, hash) => (ctx === 'web'
    ? `<a href="${web[doc]}${hash ? '#' + hash : ''}">${text}</a>`
    : `<a class="lk" data-legal="${doc}">${text}</a>`);
  const X = (url, text) => `<a href="${url}" target="_blank" rel="noopener">${text}</a>`;
  const draft = sellerReady() ? '' : '<div class="legal-draft"><b>Entwurf:</b> Die Angaben des Anbieters in eckigen Klammern werden vor dem Verkaufsstart der Schullizenz ergänzt.</div>';
  const GH_PRIVACY = 'https://docs.github.com/de/site-policy/privacy-policies/github-general-privacy-statement';

  // =========================================================================================
  const terms = {
    title: 'Nutzungsbedingungen',
    lead: `Die Regeln für die Nutzung von Schulplan. Stand: ${LEGAL_STAND}.`,
    sections: [
      ['geltung', '1. Geltungsbereich und Anbieter', `${draft}
        <p>Diese Nutzungsbedingungen gelten für die App <b>Schulplan</b> (Android, Windows, macOS, Linux und Web-App), für die Demo-Version <b>Schulplan Demo</b> und für die Website von Schulplan. Anbieter ist:</p>
        <p>${sellerAddress()}<br>E-Mail: ${sellerMail()}</p>
        <p>Für den Kauf einer Schullizenz gelten zusätzlich die ${L('agb', 'AGB für die Schullizenz')}. Wie mit Daten umgegangen wird, steht in der ${L('privacy', 'Datenschutzerklärung')}.</p>
        <p>Mit dem Antippen von „Zustimmen“ in der App erklärst du dich mit diesen Bedingungen einverstanden. Ohne Zustimmung kann die App nicht genutzt werden. Deine bereits eingegebenen Daten bleiben in diesem Fall auf deinem Gerät; du kannst sie jederzeit exportieren.</p>`],
      ['leistung', '2. Was Schulplan ist', `
        <ul>
          <li><b>Standardversion:</b> kostenlos, ohne Konto, ohne Werbung. Alle Daten werden auf deinem Gerät gespeichert.</li>
          <li><b>Demo-Version:</b> kostenlos zum Ausprobieren, mit eingeschränkten Funktionen. Sie lässt sich mit dem Lizenzschlüssel einer Schullizenz vollständig freischalten.</li>
          <li><b>Schullizenz:</b> kostenpflichtig, nur für Schulen, Schulträger, Fördervereine und Unternehmen – nicht für Verbraucher. Einzelheiten in den ${L('agb', 'AGB')}.</li>
        </ul>
        <p>Schulplan ist ein Werkzeug zur persönlichen Unterrichtsorganisation. Es ersetzt keine Systeme, deren Nutzung deine Schule oder dein Dienstherr vorschreibt (z. B. ein amtliches Klassenbuch oder die Schulverwaltung). Ein Anspruch auf bestimmte Funktionen, ständige Verfügbarkeit, Support oder Updates besteht bei der kostenlosen Nutzung nicht.</p>
        <p>Der <b>KI-Modus</b> des Assistenten funktioniert nur mit einem eigenen API-Schlüssel bei Anthropic. Dafür schließt du einen eigenen Vertrag mit Anthropic und trägst die Kosten selbst.</p>`],
      ['lizenz', '3. Nutzungsrecht', `
        <p>Du erhältst das einfache, nicht übertragbare und unentgeltliche Recht, Schulplan auf eigenen und dienstlichen Geräten zu installieren und für schulische Zwecke zu nutzen – auch an der ganzen Schule.</p>
        <p><b>Erlaubt</b> ist außerdem, die unveränderten Installationsdateien kostenlos an Kolleg:innen und andere Schulen weiterzugeben sowie den öffentlich einsehbaren Quellcode zu lesen und für eigene Zwecke anzupassen.</p>
        <p><b>Nicht erlaubt</b> ist es,</p>
        <ul>
          <li>Schulplan oder Teile davon zu verkaufen oder gegen Entgelt anzubieten,</li>
          <li>veränderte Versionen unter dem Namen „Schulplan“ oder mit dem Schulplan-Symbol zu verbreiten,</li>
          <li>Urheber- und Lizenzhinweise zu entfernen – auch die der verwendeten Software,</li>
          <li>Lizenzschlüssel an andere Schulen weiterzugeben oder die Lizenzprüfung zu umgehen.</li>
        </ul>
        <p>In Schulplan steckt Software anderer Projekte; für sie gelten deren ${L('licenses', 'Lizenzen')}.</p>`],
      ['pflichten', '4. Deine Pflichten – vor allem bei Schülerdaten', `
        <p>Für die Daten, die du in Schulplan einträgst, bist du bzw. deine Schule datenschutzrechtlich verantwortlich. Der Anbieter hat keinen Zugriff auf diese Daten. Du verpflichtest dich,</p>
        <ul>
          <li>vor der Verarbeitung von Schülerdaten auf privaten Geräten die Erlaubnis deiner Schulleitung einzuholen, soweit dein Bundesland oder deine Schule das verlangt,</li>
          <li>nur Daten zu erfassen, die du für Unterricht und Bewertung brauchst, und sie nach Ablauf der Aufbewahrungsfristen zu löschen,</li>
          <li>dein Gerät mit Bildschirmsperre und die App mit der PIN-Sperre zu schützen und exportierte Sicherungen sicher aufzubewahren,</li>
          <li>keine Daten von Personen zu erfassen, für die du dienstlich nicht zuständig bist,</li>
          <li>im Kollegium nur Angehörige deiner Schule einzuladen, am Schwarzen Brett keine Schülerdaten zu veröffentlichen und respektvoll zu schreiben,</li>
          <li>im KI-Modus Schülerdaten nur zu übermitteln, wenn deine Schule das erlaubt, und keine besonderen Kategorien personenbezogener Daten (z. B. Gesundheitsdaten) zu übermitteln,</li>
          <li>den Schulleitermodus nur zu nutzen, wenn du zur Schulleitung gehörst oder von ihr beauftragt bist, und das voreingestellte Passwort sofort zu ändern.</li>
        </ul>
        <p>Rechtswidrige Inhalte und jede Nutzung, die gegen Gesetze oder Vorgaben deiner Schule verstößt, sind untersagt.</p>`],
      ['sicherung', '5. Datensicherung', `<p>Schulplan speichert alle Daten lokal auf deinem Gerät. Für regelmäßige Sicherungen bist du selbst verantwortlich (<i>Einstellungen → Datensicherung</i>). Beim Löschen der App oder der Browserdaten können Daten ohne Sicherung verloren gehen.</p>`],
      ['aenderungen-app', '6. Updates und Änderungen der App', `<p>Neue Versionen werden über die Update-Funktion angeboten. Funktionen können geändert, ergänzt oder eingestellt werden. Für die Schullizenz gelten die Zusagen in den ${L('agb', 'AGB')}.</p>`],
      ['haftung', '7. Gewährleistung und Haftung', `
        <p>Schulplan wird für die kostenlose Nutzung so bereitgestellt, wie es ist. Trotz sorgfältiger Entwicklung können Fehler auftreten, etwa bei Durchschnitten oder Notenschlüsseln. Prüfe wichtige Ergebnisse – insbesondere Zeugnisnoten – selbst.</p>
        <p>Bei der unentgeltlichen Nutzung haftet der Anbieter nur für Vorsatz und grobe Fahrlässigkeit sowie für arglistig verschwiegene Mängel. Unberührt bleibt die Haftung nach zwingenden gesetzlichen Vorschriften, insbesondere nach dem Produkthaftungsgesetz und für Schäden aus der Verletzung des Lebens, des Körpers oder der Gesundheit. Für die Schullizenz gelten die Haftungsregeln der ${L('agb', 'AGB')}.</p>`],
      ['bedingungen', '8. Änderungen dieser Bedingungen', `<p>Diese Bedingungen können geändert werden, etwa wenn neue Funktionen hinzukommen oder sich die Rechtslage ändert. Die App zeigt geänderte Bedingungen beim nächsten Start an und bittet erneut um Zustimmung. Stimmst du nicht zu, kannst du die App nicht weiter nutzen; deine Daten kannst du vorher exportieren.</p>`],
      ['schluss', '9. Schlussbestimmungen', `<p>Es gilt das Recht der Bundesrepublik Deutschland. Bist du Verbraucher:in, gilt diese Rechtswahl nur, soweit dir dadurch nicht der Schutz zwingender Vorschriften des Staates entzogen wird, in dem du deinen gewöhnlichen Aufenthalt hast. Fragen richtest du an ${sellerMail()}.</p>`],
    ],
  };

  // =========================================================================================
  const privacy = {
    title: 'Datenschutzerklärung',
    lead: `Wie Schulplan, die Demo-Version, die Schullizenz und die Website mit personenbezogenen Daten umgehen. Stand: ${LEGAL_STAND}.`,
    sections: [
      ['kurz', 'Kurz gesagt', `
        <ul class="checklist">
          <li>Alles, was du in Schulplan einträgst, bleibt <b>auf deinem Gerät</b>. Der Anbieter erhält diese Daten nicht.</li>
          <li><b>Kein Konto</b>, <b>keine Werbung</b>, <b>kein Tracking</b>, keine Analyse- oder Absturzberichte.</li>
          <li>Die App prüft über GitHub, ob es Updates gibt. Den <b>KI-Modus</b> und <b>Videoanrufe</b> nutzt du nur, wenn du sie selbst einschaltest bzw. startest.</li>
          <li>Im Kollegium geteilte Daten sind <b>Ende-zu-Ende verschlüsselt</b>.</li>
          <li>Bestellt eine Schule die Schullizenz, verarbeitet der Anbieter die Bestelldaten, um Rechnung und Lizenzschlüssel zu schicken.</li>
          <li>Die Website setzt <b>keine Cookies</b> und lädt nichts von Drittanbietern.</li>
        </ul>`],
      ['verantwortlich', '1. Verantwortlicher', `${draft}
        <p>Verantwortlich im Sinne der Datenschutz-Grundverordnung (DSGVO) für die Website, für Bestellungen der Schullizenz und für Anfragen an den Anbieter ist:</p>
        <p>${sellerAddress()}<br>E-Mail: ${sellerMail()}</p>
        <p>Ein Datenschutzbeauftragter ist nicht benannt, weil dafür keine gesetzliche Pflicht besteht.</p>
        <p><b>Wichtig:</b> Für die Daten, die du in der App verarbeitest (z. B. über Schüler:innen), bist du bzw. deine Schule verantwortlich – nicht der Anbieter. Der Anbieter hat darauf keinen Zugriff; ein Vertrag zur Auftragsverarbeitung (Art. 28 DSGVO) ist deshalb nicht nötig.</p>`],
      ['app', '2. Daten in der App', `
        <p>In Schulplan verwaltest du zum Beispiel deinen Namen, deine Schule, Klassen, Stundenplan, Termine, Aufgaben und Notizen sowie Daten zu Schüler:innen (Namen, Geburtstage, Kontaktdaten der Erziehungsberechtigten, Merkmale, Noten, Fehlzeiten, Beobachtungen, Gesprächsnotizen).</p>
        <p>Diese Daten werden <b>ausschließlich lokal</b> im geschützten Speicher der App bzw. des Browsers gespeichert und nicht an den Anbieter übertragen. Sie verlassen dein Gerät nur, wenn du es selbst auslöst: beim Export einer Sicherung, als CSV- oder Kalenderdatei, beim Drucken, beim Teilen, im Kollegium oder im KI-Modus.</p>
        <p>Auch deine <b>Zustimmungen</b> (zu den Nutzungsbedingungen, für das Kollegium, den Schulleitermodus und den KI-Modus – jeweils mit Fassung und Datum) speichert die App nur auf deinem Gerät.</p>`],
      ['updates', '3. Update-Prüfung über GitHub', `
        <p>Die App ruft beim Start, nach längeren Pausen und etwa zweimal täglich eine kleine Versionsdatei ab und lädt auf deinen Wunsch eine neue Version herunter. Die Dateien liegen bei <b>GitHub, Inc.</b> (88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, USA) unter raw.githubusercontent.com.</p>
        <p>Dabei werden technisch notwendige Verbindungsdaten an GitHub übermittelt: deine IP-Adresse, Datum und Uhrzeit, die abgerufene Datei und eine Kennung des Programms. Daten aus der App werden <b>nicht</b> übertragen. Rechtsgrundlage ist das berechtigte Interesse, dir eine sichere und aktuelle App bereitzustellen (Art. 6 Abs. 1 lit. f DSGVO). GitHub verarbeitet Daten auch in den USA und gibt an, nach dem EU-US Data Privacy Framework zertifiziert zu sein. Mehr in der ${X(GH_PRIVACY, 'Datenschutzerklärung von GitHub')}.</p>`],
      ['kollegium', '4. Kollegium', `
        <p>Gründest du ein Schulteam oder trittst du einem bei, teilst du mit den Mitgliedern dieses Teams: dein Profil (Name, Anrede, Kürzel, Funktion, Fächer und – falls angegeben – dienstliche E-Mail und Telefon), Beiträge am Schwarzen Brett, gemeinsame Termine, Vertretungen, Abwesenheitsmeldungen, Lesebestätigungen, Umfragen und Stimmen, Aufträge und Rückmeldungen, Raumbuchungen, den Aufsichtsplan, Schulvorgaben, Klassenlisten, die du bewusst teilst, sowie Chat-Nachrichten und Storys. Noten, Fehlzeiten, Beobachtungen, Notizen und dein Klassenbuch werden <b>nicht</b> geteilt.</p>
        <p>Alle Team-Daten sind mit AES-256-GCM verschlüsselt; Chat-Nachrichten zusätzlich je Empfänger. Den Schlüssel erhalten nur eingeladene Personen. Die verschlüsselten Dateien überträgst du über Wege, die du selbst wählst (z. B. Messenger, E-Mail oder einen Cloud-Ordner); diese Dienste können die Inhalte nicht lesen. Nachrichten werden nach 30 Tagen, Storys nach 24 Stunden gelöscht.</p>
        <p>Rechtsgrundlage für die Weitergabe deiner eigenen Angaben ist deine Einwilligung beim Gründen bzw. Beitreten (Art. 6 Abs. 1 lit. a DSGVO). Du kannst sie jederzeit widerrufen, indem du das Team verlässt; bereits verteilte Daten bleiben bei den anderen Mitgliedern, bis sie dort gelöscht werden.</p>`],
      ['ki', '5. KI-Modus des Assistenten', `
        <p>Standardmäßig arbeitet der Assistent offline und überträgt nichts. Schaltest du den <b>KI-Modus</b> ein, hinterlegst einen eigenen API-Schlüssel und willigst ausdrücklich ein, sendet die App deine Fragen direkt von deinem Gerät an die Claude-API von <b>Anthropic</b> (Anthropic, PBC, San Francisco, USA; mit welchem Anthropic-Unternehmen du den API-Vertrag schließt, steht in deinem Vertrag). Übertragen werden: deine Frage, dein Name, deine Schule, Datum und Uhrzeit sowie die Einträge, die der Assistent zur Antwort nachschlägt (z. B. Termine, Aufgaben, Hausaufgaben, Notizen, Stundenplan). Namen und Geburtstage von Schüler:innen nur, wenn du „Schülerdaten freigeben“ einschaltest. Noten, Fehlzeiten und Beobachtungen werden nie übertragen.</p>
        <p>Rechtsgrundlage ist deine Einwilligung (Art. 6 Abs. 1 lit. a DSGVO); die Übermittlung in die USA stützt sich auf deine ausdrückliche Einwilligung (Art. 49 Abs. 1 lit. a DSGVO) und die Bedingungen deines API-Vertrags mit Anthropic. Dabei besteht das Risiko, dass US-Behörden auf Daten zugreifen und dir nicht dieselben Rechtsbehelfe wie in der EU zustehen. Du kannst die Einwilligung jederzeit widerrufen, indem du den KI-Modus ausschaltest. Der API-Schlüssel bleibt nur auf deinem Gerät. Der Anbieter von Schulplan erhält keine dieser Daten.</p>`],
      ['video', '6. Videoanrufe', `<p>Startest du im Chat einen Videoanruf, öffnet die App einen Link zu einem Videoraum im Browser. Voreingestellt ist der öffentliche Server <b>meet.jit.si</b> (betrieben von 8x8, Inc., USA); du kannst einen anderen Server eintragen. Für den Anruf gelten die Datenschutzbestimmungen des jeweiligen Betreibers. „Anrufen“ öffnet die Telefon-App deines Geräts.</p>`],
      ['demo', '7. Demo-Version und Lizenzschlüssel', `<p>Die Demo-Version verarbeitet Daten wie die Standardversion – nur lokal. Gibst du einen Lizenzschlüssel ein, prüft die App ihn <b>ohne Internetverbindung</b> anhand einer digitalen Signatur. Der Schlüssel enthält den Namen der Schule, eine Lizenznummer und das Ausstellungsdatum und wird nur auf deinem Gerät gespeichert.</p>`],
      ['bestellung', '8. Bestellung der Schullizenz', `
        <p>Bestellt eine Schule die Schullizenz, schickt sie dem Anbieter eine E-Mail (die App bereitet sie im E-Mail-Programm vor). Dabei verarbeitet der Anbieter: Name und Rechnungsanschrift der Schule bzw. des Schulträgers, Name der Ansprechperson, dienstliche E-Mail-Adresse, freiwillig Telefonnummer und Bestellzeichen, sowie den Zahlungseingang.</p>
        <p><b>Zwecke:</b> Bearbeitung der Bestellung, Rechnung, Zusendung des Lizenzschlüssels und Support. <b>Rechtsgrundlagen:</b> Vertrag bzw. vorvertragliche Maßnahmen (Art. 6 Abs. 1 lit. b DSGVO) und gesetzliche Aufbewahrungspflichten (Art. 6 Abs. 1 lit. c DSGVO in Verbindung mit § 147 AO und § 14b UStG). Ist die Bestellperson nicht selbst Vertragspartner, stützt sich die Verarbeitung ihrer Kontaktdaten auf das berechtigte Interesse an der Vertragsabwicklung (Art. 6 Abs. 1 lit. f DSGVO).</p>
        <p><b>Empfänger:</b> das Kreditinstitut des Anbieters (Zahlungseingang), gegebenenfalls Steuerberatung und Finanzbehörden sowie der E-Mail-Anbieter des Anbieters als Auftragsverarbeiter.</p>
        <p><b>Speicherdauer:</b> Rechnungen und Buchungsbelege 8 Jahre, sonstige geschäftliche Korrespondenz 6 Jahre, jeweils ab Ende des Kalenderjahres; übrige Daten werden gelöscht, sobald sie für die Vertragsabwicklung und Gewährleistung nicht mehr nötig sind. Ohne diese Angaben kann keine Lizenz verkauft werden.</p>`],
      ['kontakt', '9. Kontakt per E-Mail', `<p>Schreibst du dem Anbieter, werden deine E-Mail-Adresse, dein Name und der Inhalt der Nachricht verarbeitet, um die Anfrage zu beantworten (Art. 6 Abs. 1 lit. b bzw. f DSGVO). Die Daten werden gelöscht, wenn die Anfrage erledigt ist und keine Aufbewahrungspflicht besteht.</p>`],
      ['website', '10. Website und Web-App', `
        <p>Die Website und die Web-App werden über <b>GitHub Pages</b> (GitHub, Inc.) ausgeliefert. Beim Aufruf verarbeitet GitHub technisch notwendige Daten – insbesondere IP-Adresse, Datum und Uhrzeit, die aufgerufene Seite und Browserangaben –, um die Seite auszuliefern und vor Angriffen zu schützen (Art. 6 Abs. 1 lit. f DSGVO). Siehe ${X(GH_PRIVACY, 'Datenschutzerklärung von GitHub')}.</p>
        <p>Die Website setzt keine Cookies und nutzt keine Analyse- oder Werbedienste; Schriften und Bilder liegen auf der Website selbst. Ein kleines Skript erkennt im Browser dein Betriebssystem, um den passenden Download hervorzuheben – dabei wird nichts gespeichert oder übertragen.</p>
        <p>Die <b>Web-App</b> speichert deine Eingaben nur im Speicher deines Browsers (Local Storage und Offline-Speicher). Das ist für die von dir gewünschte Funktion unbedingt erforderlich (§ 25 Abs. 2 Nr. 2 TDDDG). Löschst du die Website-Daten im Browser, werden auch diese Daten gelöscht.</p>`],
      ['berechtigungen', '11. Berechtigungen der App', `
        <ul>
          <li><b>Internet:</b> Update-Prüfung und Download; KI-Modus nur, wenn du ihn einschaltest.</li>
          <li><b>Benachrichtigungen, Wecker &amp; Erinnerungen, Autostart:</b> pünktliche Erinnerungen, auch nach einem Neustart.</li>
          <li><b>Kamera:</b> nur zum Scannen von Einladungs-QR-Codes; es werden keine Bilder gespeichert.</li>
          <li><b>Mikrofon:</b> Lautstärke-Ampel (nichts wird aufgenommen) und Sprachnachrichten im Chat (nur während du aufnimmst).</li>
          <li><b>Apps installieren:</b> nur, um ein heruntergeladenes Update zu installieren.</li>
        </ul>
        <p>Kamera und Mikrofon werden erst angefragt, wenn du die Funktion nutzt. Du kannst jede Berechtigung in den Geräte-Einstellungen widerrufen.</p>`],
      ['speicherdauer', '12. Speicherung und Löschung in der App', `
        <ul>
          <li>Daten bleiben gespeichert, bis du sie löschst (z. B. <i>Einstellungen → Alle Daten löschen</i> oder beim Schuljahreswechsel).</li>
          <li>Die App legt täglich eine Sicherung auf dem Gerät an und behält die letzten 14 Tage.</li>
          <li>Unter Android werden beim Deinstallieren alle App-Daten gelöscht; unter Windows, macOS und Linux bleibt der Datenordner erhalten, bis du ihn löschst.</li>
          <li>Die App ist von der automatischen Cloud-Sicherung von Android ausgeschlossen.</li>
        </ul>`],
      ['rechte', '13. Deine Rechte', `
        <p>Du hast das Recht auf Auskunft (Art. 15 DSGVO), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18), Datenübertragbarkeit (Art. 20) und Widerspruch gegen Verarbeitungen auf Grundlage berechtigter Interessen (Art. 21). Einwilligungen kannst du jederzeit mit Wirkung für die Zukunft widerrufen (Art. 7 Abs. 3). Für Daten in der App übst du diese Rechte direkt auf deinem Gerät aus (ansehen, ändern, exportieren, löschen); im Übrigen genügt eine E-Mail an ${sellerMail()}.</p>
        <p>Du kannst dich bei einer Datenschutz-Aufsichtsbehörde beschweren (Art. 77 DSGVO), insbesondere in dem Bundesland, in dem du wohnst oder arbeitest. Zuständig für den Anbieter ist: ${lgPh(SELLER.authority, 'Aufsichtsbehörde am Sitz des Anbieters')}.</p>
        <p>Es findet keine automatisierte Entscheidungsfindung und kein Profiling statt. Schulplan richtet sich an Lehrkräfte und Schulen, nicht an Kinder.</p>`],
      ['aenderungen', '14. Änderungen', `<p>Ändern sich Funktionen oder die Rechtslage, wird diese Erklärung angepasst. Die App zeigt die neue Fassung beim nächsten Start an. Stand: ${LEGAL_STAND}.</p>`],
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
        <p>(1) Gegenstand ist das Recht, die Demo-Version „Schulplan Demo“ mit einem Lizenzschlüssel für die ganze Schule vollständig freizuschalten (Schullizenz), sowie die in Absatz 3 genannten Leistungen.</p>
        <p>(2) <b>Hinweis:</b> Schulplan ist zusätzlich als <b>kostenlose Standardversion</b> erhältlich, die bereits alle Funktionen enthält. Die Schullizenz ist für Schulen gedacht, die Schulplan offiziell einführen und die Leistungen nach Absatz 3 nutzen möchten.</p>
        <p>(3) Die Schullizenz umfasst: (a) einen Lizenzschlüssel, der die Demo-Version auf allen Geräten der Schule ohne Neuinstallation und ohne Datenverlust freischaltet und den Namen der Schule anzeigt, (b) eine Rechnung für den Schulhaushalt, (c) eine Lizenzbescheinigung als PDF und (d) Unterstützung per E-Mail bei Einrichtung und Nutzung für ${SHOP.supportMonths} Monate ab Lieferung (§ 9).</p>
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
        <p>(2) Die Weitergabe des Lizenzschlüssels an andere Schulen oder Dritte ist nicht erlaubt. Der Schlüssel schaltet auch künftige Versionen der Demo-Version frei, solange der Anbieter sie bereitstellt; ein Anspruch auf Weiterentwicklung oder bestimmte Updates besteht nicht.</p>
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
  const imprint = {
    title: 'Impressum',
    lead: 'Angaben nach § 5 Digitale-Dienste-Gesetz (DDG).',
    sections: [
      ['anbieter', 'Anbieter', `${draft}<p>${sellerAddress()}</p>`],
      ['kontakt', 'Kontakt', `<p>E-Mail: ${sellerMail()}${SELLER.phone ? `<br>Telefon: ${lgEsc(SELLER.phone)}` : ''}</p>`],
      ['steuer', 'Umsatzsteuer', `<p>${SELLER.vatId ? `Umsatzsteuer-Identifikationsnummer nach § 27a UStG: ${lgEsc(SELLER.vatId)}` : (SELLER.vatMode === 'kleinunternehmer' ? 'Kleinunternehmer nach § 19 UStG.' : lgPh('', 'USt-IdNr., falls vorhanden – sonst entfällt dieser Abschnitt'))}</p>`],
      ['streit', 'Verbraucherstreitbeilegung', '<p>Der Anbieter ist nicht bereit und nicht verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.</p>'],
      ['quellcode', 'Quellcode', `<p>Der Quellcode von Schulplan ist öffentlich einsehbar: ${X(GITHUB_REPO, 'github.com/superali99-tech/Schul-Organisation-App')}.</p>`],
    ],
  };

  return { terms, privacy, agb, imprint };
}

// Kurzfassung für den Zustimmungsdialog
var LEGAL_SUMMARY = [
  'Deine Daten bleiben auf deinem Gerät – kein Konto, keine Werbung, kein Tracking.',
  'Die App prüft über GitHub, ob es Updates gibt; dabei wird nur deine IP-Adresse übertragen.',
  'Für Schülerdaten bist du bzw. deine Schule verantwortlich – kläre die Nutzung mit deiner Schulleitung.',
  'KI-Modus, Kollegium und Videoanrufe nutzt du nur, wenn du sie selbst einschaltest – dafür fragen wir dich gesondert.',
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { LEGAL_VERSION, LEGAL_STAND, SELLER, SHOP, legalDocs, sellerReady, priceText, vatText, LEGAL_SUMMARY };
}
