/* App-Updates: Prüfen, Herunterladen, Installieren, Neuerungen anzeigen */
'use strict';

const UPDATE_URLS = [`https://raw.githubusercontent.com/superali99-tech/Schul-Organisation-App/HEAD/release/${typeof EDITION !== 'undefined' && EDITION !== 'full' ? `version-${EDITION}.json` : 'version.json'}`];

/** Neuerungen je Version (neueste zuerst) */
const CHANGELOG = [
  { v: '4.3.1', items: [
    'Neu: Schulplan lässt sich jetzt auch mit einem eigenen Schulplan-Schlüssel vom Anbieter freischalten – beim Start oder unter Einstellungen → Lizenz. Die bisherigen Schlüssel gelten weiter',
  ] },
  { v: '4.3.0', items: [
    'Neu: das Designstudio – Arbeitsblätter, Wochen- und Arbeitspläne, Stundenpläne, Terminübersichten, Elternbriefe, Urkunden, Plakate, Tischkärtchen und mehr gestalten, drucken oder als PDF speichern. Zu finden unter Mehr → Designstudio, auf der Startseite und in den Einstellungen',
    '32 Vorlagen in vielen Farben, dazu Schriften, Symbole, Formen, Tabellen, Linien und Bilder; Rückgängig und Wiederholen; Platzhalter wie {Name}, {Klasse} und {Datum} werden beim Drucken ausgefüllt',
    'Mit Schulplan Pro und in der Pro-App: 16 zusätzliche Pro-Vorlagen, Arbeitsblatt-Generatoren (Rechenaufgaben, Zahlenmauern, Wortsuche, Lückentext, Buchstabensalat – auf Wunsch mit Lösungsblatt), beliebig viele Seiten, QR-Codes, eigene Vorlagen und Klassensatz (ein Blatt je Kind mit Namen)',
    'Nachricht an Schüler:innen jetzt gut sichtbar: Einstellungen → Erweiterungen, unter Mehr und auf der Startseite („An Kinder“)',
    'Wichtig: Schulplan braucht ab dieser Version einen Lizenzschlüssel – die Schullizenz der Schule, einen Pro-Schlüssel oder den Schlüssel der Pro-App. Deine Daten bleiben erhalten und lassen sich vorher sichern. Schulplan Kids und die Demo bleiben ohne Schlüssel',
    'Neue Fassung der Nutzungsbedingungen, der Datenschutzerklärung und der AGB (Lizenzschlüssel, Designstudio)',
  ] },
  { v: '4.2.0', items: [
    'Schulplan Pro und die Pro-App: 12 neue Pro-Werkzeuge für Klassenleitung und Unterricht – zu finden unter Mehr → Pro-Werkzeuge',
    'Rücklauf-Listen (Zettel, Geld, Einverständnis – wer fehlt noch?), Förderpläne mit Zielen und Überprüfung, Bewertungsbögen mit Kriterien und automatischer Note',
    'Aufgabenanalyse (Punkte je Aufgabe, Lösungsquote, direkt in die Noten), Konferenz-Liste mit Noten, Fehlzeiten und Hinweisen je Schüler:in',
    'Elternsprechtag-Planer mit Zeitfenstern, Einladung und Terminzetteln, Vertretungsmappe auf einem Blatt und Wochenbericht zum Kopieren oder Drucken',
    'Fehlzeiten-Wächter (unentschuldigte Tage, Verspätungen, Montag/Freitag-Muster), Strichliste mit Ampel und Stundenentwurf mit Phasen und Zeitplan',
    'Verschlüsselte Sicherung mit Passwort (AES-256) – wiederherstellen geht immer, auch ohne Pro',
    'Neue Fassung der Datenschutzerklärung und der AGB für Schulplan Pro (Pro-Werkzeuge, Förderpläne, verschlüsselte Sicherung)',
  ] },
  { v: '4.1.0', items: [
    'Schulplan Kids: Neues kommt jetzt automatisch – mit echter Benachrichtigung auf dem Handy der Kinder (neue Hausaufgabe, nächste Stunde mit Thema, Ausfall und Vertretung, Klassenarbeiten, Termine, Nachrichten zur geplanten Uhrzeit, neue Noten ohne die Note selbst)',
    'Lehrkräfte: Schulplan Kids → Automatisch verteilen – einmal eine Datei in der eigenen Cloud anlegen (Google Drive, OneDrive, Dropbox, Nextcloud) und den Freigabe-Link einfügen. Danach landet jede Änderung von selbst bei den Kindern – ohne Server, verschlüsselt',
    'Schulplan Kids: neue Schalter „Neues aus dem Unterricht“ und „Neue Noten“; unter Verbindungen „Automatisch nachsehen“ und „Jetzt nachsehen“. Die Ruhezeit gilt auch hier',
    'Kleinere Verbesserungen: Text im Kids-Kasten der Lehrer-App passt wieder',
    'Datenschutzerklärung und Nutzungsbedingungen ergänzt (automatisches Verteilen über die eigene Cloud)',
  ] },
  { v: '4.0.0', items: [
    'Neu: Anmeldung mit E-Mail-Adresse oder Telefonnummer – der Bestätigungscode erscheint direkt in der App, danach Vorname, Nachname und Schule. Dein Konto bleibt nur auf deinem Gerät',
    'Schulplan Kids: Anmeldung für Schüler:innen und Eltern – mit Vorname, Nachname und freiwillig der Klasse',
    'Einstellungen → Konto: Angaben ändern, E-Mail-Adresse oder Telefonnummer wechseln, abmelden oder das Konto löschen',
    'Neu: die Schulplan Pro-App – eine eigene App mit Lizenzschlüssel, Pro-Zentrale, Arbeitszeit-Erfassung, Klassenarbeiten-Planer, Korrekturen und Auswertungen',
    'Schulplan Pro: übersichtliche Tabelle „Free und Pro im Vergleich“ mit Häkchen',
    'Texte passen jetzt sauber in ihre Kästchen – auch „Gesendete Entschuldigung“ und lange Wörter auf kleinen Handys',
    'Neue Fassung der Nutzungsbedingungen, der Datenschutzerklärung und der AGB für Schulplan Pro (Anmeldung und Pro-App)',
  ] },
  { v: '3.1.0', items: [
    'Neu: Nachrichten an Schulplan Kids – an die ganze Klasse oder an einzelne Kinder, mit Art (Info, Unterricht, Hausaufgabe, Klassenarbeit, Termin, Ausfall), Sendezeit und „gilt bis“',
    'Kinder und Eltern können der Lehrkraft jetzt auch Nachrichten schicken – sofort oder geplant; im Postfach antwortest du mit einem Tipp',
    'Sprechzeiten: Du legst fest, wann du Nachrichten von Kindern bekommen möchtest (Einstellungen → Benachrichtigungen)',
    'Erinnerung, wenn es Neues für die Klasse gibt, das die Kinder noch nicht haben – zur Uhrzeit deiner Wahl',
    'Der Begleittext zum Klassen-Update nennt jetzt, was neu ist (z. B. „2 Hausaufgaben, 1 Klassenarbeit“)',
    'Schulplan Kids: Widgets für den Startbildschirm – Stundenplan, „Jetzt & als Nächstes“, Hausaufgaben und Arbeiten & Termine',
    'Schulplan Kids: Benachrichtigungen selbst einstellen – Nachrichten, Ruhezeit, Hausaufgaben, Klassenarbeiten, Tagesüberblick und vor jeder Stunde',
    'Aufgeräumt: Schulplan Pro, Schulplan Kids und der Schulleitermodus stehen jetzt oben in den Einstellungen unter „Erweiterungen“',
    'Etwas moderneres Design: weichere Ecken, sanfte Tiefe und dezente Formen – weiterhin ohne Farbverläufe',
  ] },
  { v: '3.0.0', items: [
    'Neues, ruhiges Design: alle Farbverläufe, Glas-Effekte und Farbringe sind raus – klare Flächen, feine Linien, gut lesbar in Hell und Dunkel',
    'Neue Navigationsleiste: jede Taste mit Symbol und Name, die aktive Seite ist deutlich markiert; am Computer als feste Seitenleiste',
    'Neue Kopfleiste mit großem Titel auf den Hauptseiten und schlichten runden Knöpfen',
    'Neu: Seite „Datenschutz & Recht“ mit allen Rechtstexten, deinen Zustimmungen und dem Kontakt zum Anbieter (Mehr → Datenschutz & Recht)',
    'Rechtstexte öffnen sich als ganze Seite – mit Inhaltsverzeichnis, Lesezeit und Sprung zu jedem Abschnitt',
    'Anbieterangaben (Anschrift, E-Mail, Telefon) in allen Rechtstexten ergänzt; Hinweis Kleinunternehmer nach § 19 UStG',
    'Schulplan Kids: neue Startseite mit Stunden, Aufgaben und Klassenarbeiten auf einen Blick und „Jetzt / Als Nächstes“',
    'Lautstärke-Ampel: der Balken zeigt jetzt die Ampelfarbe',
    'Die Einstellungen „Farbringe bewegen“ und „Hintergrund: Farbverlauf“ entfallen',
  ] },
  { v: '2.9.0', items: [
    'Neu: Schulplan Kids – die App für Schüler:innen und Eltern: Stundenplan, Vertretungen, Hausaufgaben, Themen, Planung, Klassenarbeiten und die eigenen Noten ansehen',
    'In Schulplan Kids senden Eltern Entschuldigungen direkt an die Lehrkraft – mit Name und Klasse; sie landen im Postfach und lassen sich mit einem Tipp als entschuldigt eintragen',
    'Lehrkräfte verbinden Kinder per QR-Code und teilen Updates verschlüsselt und signiert – ohne Server, du entscheidest je Klasse, was sichtbar ist',
    'Neu: Schulplan Pro (19,99 € pro Monat, 7 Tage kostenlos testen): Schulplan KI ohne API, Vorlagen-Bibliothek, Methoden-Koffer, „Mein Schuljahr“ und Premium-Farbwelten',
    'Abo jederzeit kündbar über „Verträge hier kündigen“, Widerruf über „Vertrag hier widerrufen“',
    'Aktualisierte Nutzungsbedingungen und Datenschutzerklärung, neue AGB für Schulplan Pro – Schulplan bittet einmal um Zustimmung',
  ] },
  { v: '2.8.0', items: [
    'Neu: Nutzungsbedingungen und eine überarbeitete Datenschutzerklärung – nach dem Update bittet Schulplan einmal um deine Zustimmung',
    'Zustimmung auch beim Gründen oder Beitreten im Kollegium, bei der Anmeldung im Schulleitermodus und für den KI-Modus',
    'Einstellungen → Rechtliches: Nutzungsbedingungen, Datenschutzerklärung, AGB, Impressum und „Meine Zustimmungen“ (mit Widerruf für den KI-Modus)',
    'Für Schulen: Schulplan Demo zum Ausprobieren und eine Schullizenz mit Rechnung, Lizenzbescheinigung und Support – die Standardversion bleibt kostenlos',
  ] },
  { v: '2.7.4', items: [
    'Alle Farbringe bewegen sich: an allen Knöpfen, an Dialogen und am Begrüßungskopf',
    'Große Ringe werden sparsam neu gezeichnet – bleibt flüssig',
    '„Farbringe bewegen“ in den Einstellungen hält alle Ringe an',
  ] },
  { v: '2.7.3', items: [
    'Farbringe überall: „Speichern“ und alle Hauptknöpfe mit drehendem Farbring, alle anderen Knöpfe mit feinem Farbrand',
    'Dialoge (z. B. „Neue Klasse“) mit Farbring außen',
    'Der Schalter „Farbringe bewegen“ in den Einstellungen gilt auch für die Knöpfe',
  ] },
  { v: '2.7.2', items: [
    'Der Farbring an der aktiven Taste unten dreht sich jetzt wie beim Plus-Knopf – flüssig, ohne Ruckeln',
    'Neu in den Einstellungen: „Farbringe bewegen“ – ausgeschaltet bleiben die Ringe sichtbar, stehen aber still',
  ] },
  { v: '2.7.1', items: [
    'Flüssiger: Hintergrund und Lichtring laufen nicht mehr dauerhaft – die App ruckelt nicht mehr, besonders auf Tablets',
    'Die aktive Taste in der Leiste unten hat jetzt denselben Farbring wie der Plus-Knopf',
  ] },
  { v: '2.7.0', items: [
    'Glänzende, farbige Symbole wie bei App-Icons – Schnellaktionen, Kacheln, Einstellungen und Kennzahlen',
    'Große Titel und Zahlen mit Farbverlauf',
    'Seiten erscheinen weich aus der Unschärfe',
    'Plus-Knopf mit leuchtendem, umlaufendem Ring',
  ] },
  { v: '2.6.0', items: [
    'Kopfleiste oben: wird beim Scrollen zur schwebenden Glaskapsel – passend zur Leiste unten',
    'Navigationsleiste unten: Glanz auf der aktiven Taste und sanfter Leuchtschein',
  ] },
  { v: '2.5.0', items: [
    'Design 4.0: bewegter Polarlicht-Hintergrund in den Farben deines Themas',
    'Begrüßung mit umlaufendem Lichtring',
    '„Jetzt“ und „Als Nächstes“ als dunkle Karte mit großem Countdown (Minuten bis zur Stunde bzw. bis Stundenende)',
    'Schnellaktionen als Raster – alle auf einen Blick, ohne Wischen',
    'Karten mit feinem Farbverlauf an der Kante, Überschriften mit Farbakzent, schimmernde Knöpfe',
  ] },
  { v: '2.4.0', items: [
    'Neue Navigationsleiste: Der aktive Bereich wird zur farbigen Kapsel mit Symbol und Namen, die anderen zeigen nur ihr Symbol – mehr Platz, klarer Überblick',
    'Die Kapsel gleitet beim Wechseln weich mit, das Symbol federt kurz',
    'Leiste im Glas-Look mit stärkerer Unschärfe und Lichtkante, im hellen und dunklen Design',
  ] },
  { v: '2.3.0', items: [
    'Neu für die Schulleitung: Aufträge erteilen – mit Frist an das ganze Kollegium oder bestimmte Personen, mit Übersicht „3 von 12 erledigt“ und Erinnern-Knopf',
    'Lehrkräfte sehen Aufträge auf der Startseite, werden benachrichtigt und erinnert (Vortag und Frist) und melden mit einem Tipp „erledigt“ – auf Wunsch mit kurzer Rückmeldung',
    'Wischen in Aufgaben- und Hausaufgaben-Listen: nach rechts = erledigt, nach links = neuer Termin',
    'Hausaufgaben teilen: offene Hausaufgaben einer Klasse als Text für Eltern oder Klassen-Chat',
    'Am Computer: Schnellsuche mit Strg+K (Mac: Cmd+K) oder „/“',
  ] },
  { v: '2.2.0', items: [
    '„Nicht geschafft" mit neuem Termin: Datum und Uhrzeit selbst wählen – oder per Schnellwahl (Heute Abend, Morgen, Montag, nächste oder übernächste Stunde, in einer Woche)',
    'Beim Verschieben einer Aufgabe Erinnerung einschalten und eine Notiz dazuschreiben (z. B. „Kopierer war kaputt")',
    'Hausaufgaben können jetzt auch eine Uhrzeit haben',
    'Behoben: Der Schalter „Erinnern" bei einer Aufgabe wirkt jetzt auch, wenn die allgemeinen Aufgaben-Erinnerungen aus sind',
  ] },
  { v: '2.1.0', items: [
    'Abhaken mit Auswahl: Tippst du bei einer Aufgabe oder Hausaufgabe auf den Kreis, erscheint der Haken – danach wählst du Erledigt, Nicht geschafft, Bearbeiten, Löschen oder Haken wieder entfernen',
    '„Nicht geschafft" verschiebt Aufgaben auf den nächsten Tag und Hausaufgaben auf die nächste Stunde der Klasse',
  ] },
  { v: '2.0.0', items: [
    'Neu: Fest-Animationen – trägst du Ferien ein, begrüßt dich kurz eine Sonne (Sommer), Blumen und Schmetterlinge (Frühling), fallende Blätter (Herbst), Kürbisse und Fledermäuse (Halloween) oder ein Weihnachtsbaum mit Schnee',
    'Passt sich dem Titel an („Osterferien", „Halloween-Party") oder der Jahreszeit; antippen beendet die Animation',
    'Abschaltbar unter Einstellungen → Fest-Animationen – mit Vorschau aller Animationen, im Lehrer- und im Schulleitermodus',
    'Ohne Beispieldaten: Du richtest die App von Anfang an selbst ein – mit der Einrichtungs-Hilfe auf der Startseite',
    'Design 3.0 jetzt auch für Mac und Linux',
  ] },
  { v: '1.9.0', items: [
    'Design 3.0: die ganze App im neuen Glas-Look – schwebende Navigation mit gleitender Markierung, leuchtender Hintergrund in der Farbe deines Themas',
    'Große Seitentitel, die beim Scrollen kleiner werden',
    'Startseite neu: Kennzahlen als farbige Kacheln, „Als Nächstes" mit Farbleiste und lebendigem Fortschrittsbalken',
    'Weichere Bewegungen: Seiten gleiten vorwärts und zurück, Knöpfe federn beim Antippen',
    'Einstellungen mit farbigen Symbolen, runde Knöpfe und Eingabefelder, neuer Dunkelmodus',
    'Am Computer: Seitenleiste mit Markierung, schlanke Scrollleisten',
  ] },
  { v: '1.8.0', items: [
    'Neu: Chat im Kollegium – Einzel- und Gruppenchats, Ende-zu-Ende verschlüsselt, mit Emojis, Reaktionen, Fotos und Sprachnachrichten',
    'Storys: Fotos und Grüße für das ganze Kollegium, die nach 24 Stunden verschwinden',
    'Anrufen und Videoanruf direkt aus dem Chat (Videoraum-Link, Dienst wählbar)',
    'Neu: Assistent – „Erinnere mich morgen um 7 an die Kopien", „Was steht morgen an?", Aufgaben, Termine, Hausaufgaben und Notizen anlegen, ändern und löschen',
    'Optionaler KI-Modus mit Claude (eigener API-Schlüssel): beantwortet freie Fragen und erledigt mehrere Aufträge auf einmal – fragt vor dem Löschen nach',
    'Benachrichtigung bei neuen Chat-Nachrichten',
  ] },
  { v: '1.7.0', items: [
    'Design 2.0: acht Farbthemen (Indigo, Ozean, Smaragd, Sonnenuntergang …), Hintergrund wählbar, Tagesring „geschafft" auf der Startseite',
    'Neu: Pausenaufsicht – die Schulleitung plant, du siehst deine Aufsichten auf der Startseite und wirst 5 Minuten vorher erinnert',
    'Neu: Räume buchen – Computerraum, Aula oder Sporthalle für eine Stunde reservieren, mit Wochenübersicht',
    'Neu: Umfragen im Kollegium – abstimmen, Ergebnisse live, auf Wunsch anonym',
    'Schulleitung: Aufsicht vertreten, wenn jemand fehlt, Statistik zu Vertretungen und Abwesenheiten (CSV-Export)',
    'Roter Punkt an „Mehr", wenn im Kollegium etwas auf dich wartet; schnellere Übergänge',
  ] },
  { v: '1.6.0', video: 'sub', items: [
    'Vertretung gezielt zuweisen: Nur die Vertretung bekommt die Meldung „Du vertrittst …" – oder auf Wunsch das ganze Kollegium',
    'Meldung mit einem Tipp versenden (WhatsApp, E-Mail …) – die Stunde landet direkt im Stundenplan der Kollegin oder des Kollegen',
    'Neue Vertretungen erscheinen beim Öffnen groß mit „Alles klar"-Bestätigung und auf der Startseite',
    'Kurzes Anleitungs-Video: Vertretungen → „So geht\'s"',
  ] },
  { v: '1.5.0', items: [
    'Neu: Schulleitermodus – Anmeldung mit eigenen Zugangsdaten (änderbar unter Einstellungen → Schulleitermodus)',
    'Schulleitungs-Cockpit: Abwesenheiten, offene Vertretungen, Lesebestätigungen und nächste Schultermine auf einen Blick',
    'Verbindliche Termine, Pflichttermine, Mitteilungen und Schulvorgaben der Schulleitung – digital unterschrieben, nur die Schulleitung kann sie ändern',
    'Jahresplanung für das ganze Schuljahr, Kollegium verwalten, Schulleitung übergeben',
    'Für Lehrkräfte: Abwesenheit melden – deine betroffenen Stunden gehen automatisch an die Vertretungsplanung',
    'Mitteilungen der Schulleitung auf der Startseite mit „Gelesen"-Bestätigung und Ferien-Countdown',
    'Frischeres Design: sanfte Farbverläufe, feinere Karten, dunkler Modus in Nachtblau',
  ] },
  { v: '1.4.3', items: [
    'Updates am Computer zuverlässiger: Schulplan startet die Installation mehrmals, statt bei „Wird installiert …“ hängen zu bleiben',
    'Ein Update läuft weiter, auch wenn du das Fenster schließt oder Schulplan beendest – danach startet Schulplan von selbst neu',
    'Schulplan gibt es jetzt auch für Linux (.deb und AppImage) – mit Desktop-Widget',
  ] },
  { v: '1.4.2', items: [
    'Windows, Mac und große Bildschirme: Alles steht jetzt sauber in der Mitte – Schnellzugriffe, Knöpfe, Hinweise und die Kopfzeile',
  ] },
  { v: '1.4.1', items: [
    'Einladung annehmen ist jetzt einfacher: Einladungs-Nachricht und PIN in einem Formular',
    'Knopf „Aus der Zwischenablage einfügen" für die kopierte Einladung',
    'Klare Hinweise, wenn nur die PIN eingegeben wurde oder die PIN nicht passt',
  ] },
  { v: '1.4.0', items: [
    'Desktop-Widget für Windows und Mac: nächste Stunde, heutige Stunden, Aufgaben und nächste Prüfung immer im Blick',
    'Web-App: Zahl am App-Symbol für fällige Aufgaben und Hausaufgaben',
    'Bessere Darstellung auf iPhone und iPad (Notch und Home-Leiste)',
    'Web-App als Alternative, wenn Windows die App blockiert (Smart App Control)',
  ] },
  { v: '1.3.2', items: [
    'Schulplan gibt es jetzt auch für den Mac (Apple Silicon und Intel)',
    'Die Suche nach Updates bricht nach spätestens 15 Sekunden ab, statt endlos zu laufen',
  ] },
  { v: '1.3.1', items: [
    'Schulplan gibt es jetzt auch für Windows (Desktop-Version mit Installer)',
    'Zurück-Taste funktioniert wieder richtig (geht zur vorherigen Seite statt die App zu schließen)',
    'Update-Prüfung, Cloud-Abgleich im Kollegium und Speichern-Meldungen repariert',
    'Neue Ansicht für große Bildschirme und Tablets mit Seitenleiste',
  ] },
  { v: '1.3.0', items: [
    'Automatische Updates: Neue Versionen werden in der App angezeigt und mit einem Tipp installiert',
    'Benachrichtigungen für alles: Stundenbeginn und -ende, Termine (Beginn & Ende), Aufgaben, Hausaufgaben, Prüfungen, Geburtstage, Ferien',
    'Morgen-Übersicht: Jeden Schultag eine kurze Zusammenfassung deines Tages',
    'Kein schwarzer Bildschirm mehr beim Start – stattdessen erscheint das Schulplan-Logo',
  ] },
  { v: '1.2.0', items: ['4 Widgets für den Startbildschirm: Stundenplan heute, Nächste Stunde, Aufgaben, Termine & Prüfungen', 'Kein weißes Aufblitzen mehr beim Öffnen'] },
  { v: '1.1.1', items: ['Neuer Name: Schulplan', 'Astrid Lindgren Schule voreingestellt'] },
  { v: '1.1.0', items: ['Kollegium: Kolleg:innen einladen, Schwarzes Brett, Vertretungsplan, geteilte Klassenlisten', 'Komplett neues, modernes Design'] },
];

function cmpVersion(a, b) {
  const pa = String(a).split('.').map(Number), pb = String(b).split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = pa[i] || 0, y = pb[i] || 0;
    if (x !== y) return x < y ? -1 : 1;
  }
  return 0;
}

const Update = {
  info: null,
  state: 'idle', // idle | checking | downloading | installing | permission | error
  pct: 0,
  error: '',
  lastCheck: 0,
  waits: {},
  urls() {
    const u = (S.settings.updateUrl || '').trim();
    return u ? [u, ...UPDATE_URLS] : UPDATE_URLS;
  },
  current() { return Native.has ? Number(Native.call('versionCode')) || 0 : 0; },
  versionName() { return Native.has ? Native.call('appVersion') : 'Web'; },
  check(silent = true) {
    if (!Native.has) { if (!silent) UI.toast('Die Web-App aktualisiert sich beim Öffnen automatisch – du hast immer die neueste Version.'); return Promise.resolve(null); }
    Native.call('setUpdateUrls', JSON.stringify(Update.urls()));
    Update.lastCheck = Date.now();
    if (!silent) { Update.state = 'checking'; Update.redraw(); }
    return new Promise((res) => {
      const id = uid();
      Update.waits[id] = (ok, txt) => {
        if (Update.state === 'checking') Update.state = 'idle';
        if (!ok) {
          if (!silent) { UI.toast('Update-Prüfung nicht möglich: ' + txt, { type: 'err', ms: 5000 }); Update.redraw(); }
          res(null); return;
        }
        let info = null;
        try { info = JSON.parse(txt); } catch (e) { info = null; }
        if (info && Number(info.versionCode) > Update.current()) {
          const isNew = !Update.info || Update.info.versionCode !== info.versionCode;
          Update.info = info;
          if (!silent) Update.sheet();
          else if (isNew && !UI.stack.length && App.path === '/today') App.refresh();
        } else {
          Update.info = null;
          if (!silent) UI.toast(`Du hast die neueste Version (${Update.versionName()}) ✓`);
        }
        Update.redraw();
        res(Update.info);
      };
      Native.call('checkUpdate', id, JSON.stringify(Update.urls()));
      // Nie endlos suchen: nach 15 Sekunden abbrechen
      setTimeout(() => { const f = Update.waits[id]; if (f) { delete Update.waits[id]; f(false, 'keine Antwort vom Server (Internet prüfen)'); } }, 15000);
    });
  },
  start() {
    if (!Update.info) return;
    Update.state = 'downloading'; Update.pct = 0; Update.error = '';
    Update.redraw();
    Native.call('startUpdate', Update.info.apk);
  },
  redraw() {
    const box = $('#upd-box');
    if (box) box.innerHTML = Update.boxHTML();
    if (App.path === '/update' && !UI.stack.length) App.refresh();
  },
  notesHTML(info) {
    const notes = (info && info.notes) || [];
    return notes.length ? `<ul class="upd-notes">${notes.map((n) => `<li>${icon('sparkles')}<span>${esc(n)}</span></li>`).join('')}</ul>` : '';
  },
  boxHTML() {
    const i = Update.info;
    if (Update.state === 'downloading') {
      return `<div class="upd-progress"><div class="progress" style="height:10px"><i style="width:${Update.pct}%"></i></div><p class="center muted small">Wird heruntergeladen … ${Update.pct} %</p></div>`;
    }
    if (Update.state === 'mac-ready') {
      return `<div class="banner ok">${icon('download')}<div><b>Heruntergeladen!</b><br>Die neue Version liegt in deinem Download-Ordner. Doppelklick zum Entpacken, dann „Schulplan" in den Ordner <b>Programme</b> ziehen und ersetzen. Deine Daten bleiben erhalten.</div></div>`;
    }
    if (Update.state === 'installing' && window.SCHULPLAN_DESKTOP) {
      return `<div class="banner ok">${icon('refresh-cw')}<div><b>Wird installiert …</b><br>Schulplan schließt sich kurz und startet dann in der neuen Version. Deine Daten bleiben erhalten. Du kannst das Fenster ruhig schließen – das Update läuft weiter.</div></div>
        <div class="late-hint"><p class="muted small center">Dauert es ungewöhnlich lange? Versuche es noch einmal – oder lade die neue Version von der Website und installiere sie einfach drüber.</p>
        <button class="btn btn-block" data-act="upd-start">${icon('refresh-cw')}Erneut versuchen</button></div>`;
    }
    if (Update.state === 'installing') {
      return `<div class="banner ok">${icon('download')}<div><b>Fast geschafft!</b><br>Bestätige im nächsten Fenster mit <b>„Aktualisieren"</b>. Deine Daten bleiben erhalten.</div></div>
        <button class="btn btn-block" data-act="upd-install">${icon('refresh-cw')}Installation erneut öffnen</button>`;
    }
    if (Update.state === 'permission') {
      return `<div class="banner warn">${icon('shield')}<div><b>Einmalig erlauben:</b> Aktiviere „Apps aus dieser Quelle zulassen" für Schulplan und komm dann zurück.</div></div>
        <button class="btn btn-primary btn-block btn-lg" data-act="upd-install">${icon('download')}Jetzt installieren</button>`;
    }
    if (Update.state === 'error') {
      return `<div class="banner err">${icon('triangle-alert')}<div>${esc(Update.error || 'Fehler beim Update')}</div></div>
        <button class="btn btn-primary btn-block" data-act="upd-start">${icon('refresh-cw')}Erneut versuchen</button>`;
    }
    if (!i) return '';
    return `<button class="btn btn-primary btn-block btn-lg" data-act="upd-start">${icon('download')}Jetzt aktualisieren</button>`;
  },
  sheet() {
    const i = Update.info;
    if (!i) return;
    UI.open({
      title: `Neue Version ${i.versionName || ''}`,
      body: `<div class="upd-hero">${icon('sparkles')}<div><b>Schulplan ${esc(i.versionName || '')} ist da!</b><br><span class="muted small">Du hast ${esc(Update.versionName())}${i.date ? ` · veröffentlicht am ${fmtD(i.date)}` : ''}</span></div></div>
        <div class="f-section">${icon('star')}Das ist neu</div>${Update.notesHTML(i)}
        <div id="upd-box" class="mt">${Update.boxHTML()}</div>
        <p class="muted small center">Deine Daten bleiben beim Aktualisieren erhalten.</p>`,
    });
  },
};
App.onUpdateInfo = (id, ok, txt) => { const f = Update.waits[id]; if (f) { delete Update.waits[id]; f(ok, txt); } };
App.onUpdateProgress = (pct) => { Update.pct = pct; const bar = $('#upd-box .progress i'); if (bar) { bar.style.width = pct + '%'; const t = $('#upd-box p'); if (t) t.textContent = `Wird heruntergeladen … ${pct} %`; } };
App.onUpdateState = (state, msg) => { Update.state = state; Update.error = msg; Update.redraw(); };
A['upd-start'] = () => Update.start();
A['upd-install'] = () => { if (!Native.call('installDownloaded')) Update.start(); };
A['upd-check'] = () => Update.check(false);
A['upd-open'] = () => Update.sheet();
A['upd-source'] = async () => {
  const u = await UI.prompt('Update-Quelle (Fortgeschritten)', { value: S.settings.updateUrl || '', ph: UPDATE_URLS[0], label: 'Adresse einer version.json (https). Leer lassen = Standard.' });
  if (u === null) return;
  S.settings.updateUrl = u.trim(); save(); App.refresh();
};

App.def('/update', () => {
  const i = Update.info;
  setTimeout(() => { if (Update.state === 'idle' && Date.now() - Update.lastCheck > 30000) Update.check(true); }, 50);
  let h = `<div class="upd-hero big">${icon('refresh-cw')}<div><b>Schulplan ${esc(Update.versionName())}</b><br><span class="muted small">${i ? `Neue Version ${esc(i.versionName)} verfügbar` : Update.state === 'checking' ? 'Suche nach Updates …' : 'Du bist auf dem neuesten Stand'}</span></div></div>`;
  if (i) h += `<div class="card"><div class="card-h"><h3>${icon('sparkles')}Neu in ${esc(i.versionName)}</h3></div>${Update.notesHTML(i)}<div id="upd-box">${Update.boxHTML()}</div></div>`;
  else h += `<button class="btn btn-primary btn-block btn-lg" data-act="upd-check" ${Update.state === 'checking' ? 'disabled' : ''}>${icon('refresh-cw')}Nach Updates suchen</button>`;
  h += `<div class="section-title">${icon('history')}Bisherige Neuerungen</div>`;
  h += CHANGELOG.map((c) => `<div class="card"><div class="card-h"><h3>Version ${c.v}</h3>${c.v === Update.versionName() ? '<span class="badge acc">installiert</span>' : ''}</div><ul class="upd-notes">${c.items.map((n) => `<li>${icon('check')}<span>${esc(n)}</span></li>`).join('')}</ul>${c.video ? `<button class="btn btn-sm btn-soft mt" data-act="howto-${c.video}">${icon('play')}Video ansehen</button>` : ''}</div>`).join('');
  h += `<p class="muted small center">Die App prüft automatisch auf neue Versionen und benachrichtigt dich. <a data-act="upd-source">Update-Quelle</a></p>`;
  return { title: 'App-Updates', tab: 'more', html: h };
});

/** Nach einem Update einmalig zeigen, was neu ist */
// Kurze Anleitungs-Videos (über eine Blob-Adresse geladen: funktioniert in Android, Desktop und Browser gleich)
const HOWTO = {
  sub: { src: 'media/vertretung.mp4', webm: 'media/vertretung.webm', poster: 'media/vertretung.jpg', title: 'So geht\'s: Vertretung zuweisen', text: 'Vertretung eintragen → „Nur die Vertretung" → Meldung senden – fertig. Die Kollegin öffnet die Datei, die Stunde steht in ihrem Stundenplan.' },
};
let howtoUrls = [];
function howtoVideoHTML(key, cls = '') {
  const h = HOWTO[key];
  return h ? `<video class="howto-video ${cls}" data-howto="${key}" poster="${h.poster}" muted playsinline loop controls preload="auto"></video>` : '';
}
async function mountHowto(el) {
  for (const v of el.querySelectorAll('video[data-howto]')) {
    const h = HOWTO[v.dataset.howto];
    // MP4 (H.264) für Android, iPhone, Windows, Mac – WebM als Ersatz, wo H.264 fehlt (z. B. Chromium unter Linux)
    const useWebm = h.webm && !v.canPlayType('video/mp4; codecs="avc1.4d401f"') && v.canPlayType('video/webm; codecs="vp9"');
    const src = useWebm ? h.webm : h.src;
    try {
      const b = await (await fetch(src)).blob();
      const url = URL.createObjectURL(new Blob([b], { type: useWebm ? 'video/webm' : 'video/mp4' }));
      howtoUrls.push(url);
      v.src = url;
    } catch (e) { v.src = src; }
    v.play().catch(() => {});
  }
}
function releaseHowto() { howtoUrls.forEach((u) => URL.revokeObjectURL(u)); howtoUrls = []; }
function showHowto(key) {
  const h = HOWTO[key];
  UI.open({
    title: h.title,
    body: `${howtoVideoHTML(key)}<p class="muted small center" style="margin:0">${esc(h.text)}</p>`,
    onMount: (el) => mountHowto(el),
    onClose: () => releaseHowto(),
  });
}
A['howto-sub'] = () => showHowto('sub');

function showWhatsNew() {
  if (!Native.has) return;
  const v = Update.versionName();
  const seen = S.settings.seenVersion;
  if (seen === v) return;
  S.settings.seenVersion = v;
  save();
  if (!S.settings.onboarded) return;
  // Ohne gespeicherte Version (erstes Update mit dieser Funktion) nur die aktuelle Version zeigen
  const items = seen ? CHANGELOG.filter((c) => cmpVersion(c.v, v) <= 0 && cmpVersion(c.v, seen) > 0) : CHANGELOG.filter((c) => c.v === v);
  if (!items.length) return;
  UI.open({
    title: `Neu in Schulplan ${v} 🎉`,
    body: `${items.map((c) => `${c.video ? howtoVideoHTML(c.video, 'sm') : ''}<div class="f-section">${icon('sparkles')}Version ${c.v}</div><ul class="upd-notes">${c.items.map((n) => `<li>${icon('check')}<span>${esc(n)}</span></li>`).join('')}</ul>`).join('')}`,
    foot: '<span class="sp"></span><button class="btn btn-primary" data-x="ok">Super!</button>',
    onMount: (el, m) => { mountHowto(el); el.querySelector('[data-x="ok"]').addEventListener('click', () => m.close()); },
    onClose: () => { releaseHowto(); if (App.path === '/today') App.refresh(); },
  });
}
