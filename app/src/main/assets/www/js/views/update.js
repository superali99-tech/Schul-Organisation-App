/* App-Updates: Prüfen, Herunterladen, Installieren, Neuerungen anzeigen */
'use strict';

const UPDATE_URLS = [`https://raw.githubusercontent.com/superali99-tech/Schul-Organisation-App/HEAD/release/${typeof EDITION !== 'undefined' && EDITION !== 'full' ? `version-${EDITION}.json` : 'version.json'}`];

/** Neuerungen je Version (neueste zuerst) */
const CHANGELOG = [
  { v: '5.1.2', items: [
    'Schnell zweimal auf „Speichern“ getippt: Der Eintrag wird nur noch einmal angelegt',
    'Sind die Daten einmal beschädigt, zum Beispiel weil der Akku beim Speichern leer war, lädt die App die letzte automatische Sicherung, statt leer zu starten',
    'Web-App in zwei Fenstern: Einträge aus dem einen gehen im anderen nicht mehr verloren',
    'Bleibt die App über Nacht offen, gilt um Mitternacht überall der neue Tag',
    'Am PC: Erinnerungen kommen auch nach dem Ruhezustand pünktlich, und das Fenster öffnet sich immer auf einem vorhandenen Bildschirm',
    'Schulplan Kids: Kleine Fehler behoben, die App läuft stabiler',
  ] },
  { v: '5.1.1', items: [
    'Neuer Update-Balken: Er läuft flüssig von 0 auf 100 %, mit geladener Menge und Restzeit',
    'Web-App: Der Balken zeigt den echten Stand. Fehlt das Internet, sagt die App das, statt einfach neu zu starten',
    'Schulplan Kids: Neuer Update-Balken, der flüssig von 0 auf 100 % läuft',
  ] },
  { v: '5.1.0', items: [
    'Neu: Schulplan Max als Abo, in Schulplan und in der Schulplan Pro-App. Alles sieht komplett anders aus, dazu kommen 24 Funktionen, und deine Daten bleiben dieselben',
    '7 Tage kostenlos testen unter „Einstellungen → Schulplan Max“, ohne Zahlungsdaten. Der Test endet von selbst',
    'Zwischen der Max-Ansicht und der normalen Ansicht wechselst du jederzeit',
    'Der Vergleich zeigt jetzt Schulplan, Pro und Max nebeneinander',
    'Ein Max-Schlüssel schaltet auch Schulplan und die Pro-App frei',
    'Schulplan Pro: Die Vorlagen-Bibliothek zeigt wieder alle Vorlagen',
    'Kündigen und Widerrufen: Du wählst den Vertrag jetzt aus einer Liste',
    'Neue Fassung der Nutzungsbedingungen, der Datenschutzerklärung und der AGB für Schulplan Pro und Schulplan Max',
    'Schulplan Kids: Die Seite „Noten“ zeigt wieder alle Noten',
  ] },
  { v: '5.0.0', items: [
    'Schulplan Max: Neues Aussehen: Startseite aus Kacheln, ein Feld für Suche und Befehle, Liste und Details nebeneinander, Stunden-Cockpit und Beamer-Ansicht',
    'Schulplan Max: Zeit sparen: Handy und PC auf gleichem Stand, Automatik, Serienbriefe, Vertretungs-Vorschlag, Fotos und Dateien zu jeder Stunde',
    'Schulplan Max: Noten und Zeugnis: Zeugnis-Assistent, „Was wäre, wenn …“, Noten-Warnung, Schülerakte und Ankreuztests mit der Kamera',
    'Schulplan Max: Unterricht: Jahresplaner, Sitzplan und Gruppen mit Regeln, digitale Tafel und Ausflugs-Planer',
    'Schulplan Max: Eltern und Kinder: Zustimmung mit Unterschrift, Sprechtag, Umfragen, Monatsbericht, Lernkarten und Quiz',
    'Kollegium: In deinem Profil kannst du deine Unterrichtszeiten zeigen. Andere sehen nur Tag, Stunde und Klasse und wissen so, wer eine Vertretung übernehmen kann',
    'Löschst du ein Kind oder eine Klasse, verschwinden auch alle Nachrichten, Briefe, Förderpläne und Zugänge dazu. „Rückgängig“ holt alles zurück',
    'Neue Fassung der Nutzungsbedingungen und der Datenschutzerklärung',
    'Neu als eigene App: Schulplan Max mit 24 zusätzlichen Funktionen. Mehr dazu auf der Website',
    'Schulplan Kids: Fragen deiner Lehrkraft beantworten: zustimmen (auf Wunsch mit Unterschrift), einen Termin für den Sprechtag aussuchen oder bei einer Umfrage mitmachen',
    'Schulplan Kids: Lernkarten von deiner Lehrkraft üben, mit Karten, Quiz und Paaren. Fürs Üben gibt es Abzeichen',
    'Schulplan Kids: neue Fassung der Nutzungsbedingungen und der Datenschutzerklärung',
  ] },
  { v: '4.5.0', items: [
    'Neu: die Schul-Mail – ein eigenes Postfach in Schulplan. Schreib E-Mails an einzelne Kolleg:innen, an das ganze Kollegium, an Klassen, einzelne Kinder oder ihre Eltern und an jede andere E-Mail-Adresse',
    'Schul-Mail ohne Server: E-Mails im Kollegium sind Ende-zu-Ende verschlüsselt und kommen mit dem Team-Abgleich an, Kinder und Eltern erreichst du über Schulplan Kids',
    'Posteingang, Gesendet, Entwürfe und Archiv, dazu Suche, Antworten, Allen antworten, Weiterleiten, Markieren und „Wichtig“. Neue E-Mails zeigt ein roter Zähler oben und in den Einstellungen',
    'Nachrichten und Entschuldigungen von Kindern und Eltern landen direkt in der Schul-Mail – mit Betreff und dem Hinweis, ob ein Kind oder ein Elternteil geschrieben hat. Ein Tippen auf ihren Link öffnet sie in Schulplan',
    'Neu: Dienst-E-Mail für Nachrichten zeigen (Einstellungen → Benachrichtigungen) – Kinder und Eltern können dir dann auch direkt per E-Mail schreiben',
    'Anmelden und Registrieren sind jetzt getrennt: Nach dem Abmelden meldest du dich mit „Anmelden“ einfach wieder an. Abmelden findest du unten in den Einstellungen',
    'Neue Fassung der Datenschutzerklärung und der Nutzungsbedingungen (Schul-Mail, wieder anmelden)',
    'Schulplan Kids: neues Postfach – Nachrichten deiner Lehrkräfte, Gesendet und „Neue Nachricht“ an einem Ort. Auf Nachrichten kannst du direkt antworten',
    'Schulplan Kids: Eltern können jetzt selbst schreiben – mit Betreff, als Elternteil und mit ihrem Namen. Nachrichten an die Eltern sind markiert',
    'Schulplan Kids: Senden geht ohne Code – die Nachricht wird ein Link, den du per E-Mail, WhatsApp & Co. schickst. Hat deine Lehrkraft ihre Dienst-E-Mail freigegeben, geht es mit „Per E-Mail an …“ direkt an sie',
    'Schulplan Kids: Anmelden und Registrieren getrennt, Abmelden in den Einstellungen; neue Fassung der Datenschutzerklärung',
  ] },
  { v: '4.4.1', items: [
    'Nachrichten an Schüler:innen gehen jetzt ganz ohne Datei: Ist „Automatisch verteilen“ eingerichtet, kommen sie nach „Senden“ von selbst an – sonst teilst du einen Link in der Klassen-Gruppe, schickst ihn per E-Mail an die Eltern oder zeigst einen QR-Code',
    'Der Link ist verschlüsselt und von dir unterschrieben: Nur Kinder deiner Klasse können die Nachricht öffnen, persönliche Nachrichten nur das jeweilige Kind. Der Nachrichtentext steht nie im Klartext darin',
    'Bei jeder Nachricht siehst du, ob und wie sie gesendet wurde, und kannst sie jederzeit erneut senden',
    'Neue Fassung der Datenschutzerklärung (Nachrichten als Link)',
    'Schulplan Kids: Nachrichten deiner Lehrkraft öffnen sich mit einem Tippen auf den Link – oder du scannst den QR-Code bzw. fügst den Link unter Nachrichten ein',
    'Schulplan Kids: neue Fassung der Datenschutzerklärung (Nachrichten als Link)',
  ] },
  { v: '4.4.0', items: [
    'Neu: die Design-KI im Designstudio – beschreibe, was du brauchst („Arbeitsblatt über Igel für Klasse 3, grün“, „Einladung zum Elternabend am 12.3. um 19 Uhr“), und sie gestaltet es für dich. Sie läuft offline auf deinem Gerät, ohne Internet und ohne API',
    'Neu: KI-Leiste im Editor – Änderungen einfach sagen („Titel größer“, „mach es bunter“, „füge 2 Aufgaben hinzu“, „Seite kariert“), dazu „Verbessern“, „Verschönern“ und „Noch ein Vorschlag“. Alles lässt sich rückgängig machen, und selbst gestalten geht weiterhin',
    'Neu: kleines Schulplan-Wasserzeichen unten rechts auf Designs – mit Schulplan Pro lässt es sich abschalten',
    'Neu: Seite App-Updates komplett überarbeitet – Update-Suche mit Fortschritt, Neuerungen durchsuchen, automatische Suche ein- und ausschalten, App-Infos kopieren',
    'Designstudio: Texte werden genauer gemessen und eingepasst, Einladung, Urkunde und Aushang gibt es jetzt auch im Querformat',
    'Datenschutzerklärung, Nutzungsbedingungen und AGB Schulplan Pro ergänzt (Design-KI, Wasserzeichen, automatische Update-Suche)',
    'Schulplan Kids: Seite App-Updates überarbeitet – Update-Suche mit Fortschritt, automatische Suche ein- und ausschalten, App-Infos kopieren',
    'Schulplan Kids: neue Fassung der Datenschutzerklärung (automatische Update-Suche)',
  ] },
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

const UPD_SITE = 'https://superali99-tech.github.io/Schul-Organisation-App/';
const updMax = () => typeof edMax === 'function' && edMax();
const UPD_KEY = 'schulplan-upd-' + (typeof EDITION !== 'undefined' ? EDITION : 'full');
function updOpen(url) { if (Native.has) location.href = url; else window.open(url, '_blank', 'noopener'); }
function updApp() { return typeof authAppName === 'function' ? authAppName() : 'Schulplan'; }
/** „gerade eben", „vor 5 Min.", „heute, 14:32", „gestern, 09:10" oder Datum mit Uhrzeit */
function updAgo(t) {
  if (!t) return '';
  const d = new Date(t), m = Math.floor((Date.now() - t) / 60000);
  if (m < 1) return 'gerade eben';
  if (m < 60) return `vor ${m} Min.`;
  const hm = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`, day = iso(d), td = today();
  if (day === td) return `heute, ${hm}`;
  if (day === addDays(td, -1)) return `gestern, ${hm}`;
  return `${fmtD(day)}, ${hm}`;
}
/** Technische Fehlermeldungen (Android, Desktop, Browser) in verständliches Deutsch übersetzen */
function updErrText(s) {
  s = String(s || '').trim();
  if (/resolve host|unknownhost|enotfound|eai_again|getaddrinfo|failed to fetch|networkerror|network|offline|econnrefused|econnreset|enetunreach|timed? ?out|etimedout|failed to connect|keine verbindung|keine antwort|internet|load failed/i.test(s)) return 'Keine Verbindung zum Update-Server. Prüfe dein Internet und versuche es noch einmal.';
  if (/ssl|certificate|handshake|cert_|zertifikat/i.test(s)) return 'Keine sichere Verbindung zum Update-Server möglich. Stimmen Datum und Uhrzeit des Geräts?';
  const m = s.match(/(?:mit|status|fehler|http)\s*(\d{3})/i);
  if (m) return `Der Update-Server antwortet gerade nicht richtig (Fehler ${m[1]}). Versuche es später noch einmal.`;
  if (/versionsdatei|json|unexpected token|nicht lesbar/i.test(s)) return 'Die Versionsdatei ist gerade nicht lesbar. Versuche es später noch einmal.';
  return s ? s.slice(0, 160) : 'Unbekannter Fehler bei der Update-Prüfung.';
}
/** Suchtreffer hervorheben (sicher: jeder Teil wird einzeln maskiert) */
function updMark(s, q) {
  if (!q) return esc(s);
  const re = new RegExp('(' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig');
  return String(s).split(re).map((p, i) => (i % 2 ? `<mark>${esc(p)}</mark>` : esc(p))).join('');
}

/**
 * Update-Balken: Die Füllung läuft weich von 0 auf 100 %, mit bewegter Wellenkante. Die Zahl wechselt genau an der Welle die Farbe.
 * Gezeigt wird immer der echte Stand – die Bewegung glättet nur die Sprünge zwischen zwei Meldungen.
 */
const UpdBar = {
  val: 0, vel: 0, goal: 0, // gezeigter Stand, Tempo (% pro Sekunde), echter Stand
  bytes: 0, total: 0, rate: 0, t0: 0, tb: 0, b0: 0, eta: 0, // für „36 von 77 MB · noch 12 Sek.“
  el: null, w: 0, ph: 0, raf: 0, last: 0, txtAt: 0, n: 0, waits: [],
  calm: typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches,
  reset() { Object.assign(UpdBar, { val: 0, vel: 0, goal: 0, bytes: 0, total: 0, rate: 0, t0: Date.now(), tb: Date.now(), b0: 0, eta: 0, txtAt: 0, waits: [] }); },
  /** Neuer Stand: Prozent, dazu (falls bekannt) geladene und gesamte Bytes. total = 0: Größe unbekannt */
  set(pct, bytes, total) {
    const now = Date.now();
    if (bytes >= 0 && total !== undefined) {
      const dt = (now - UpdBar.tb) / 1000;
      if (dt > .25) { const r = (bytes - UpdBar.b0) / dt; UpdBar.rate = UpdBar.rate ? UpdBar.rate * .8 + r * .2 : r; UpdBar.b0 = bytes; UpdBar.tb = now; }
      UpdBar.bytes = bytes; UpdBar.total = total;
    }
    UpdBar.goal = Math.max(UpdBar.goal, Math.min(100, Number(pct) || 0));
    UpdBar.run();
  },
  /** Bis 100 % laufen lassen; danach (spätestens nach 1,6 Sekunden) geht es weiter */
  full() {
    UpdBar.goal = 100; if (UpdBar.total) UpdBar.bytes = UpdBar.total;
    if (UpdBar.val >= 100) return Promise.resolve();
    return new Promise((ok) => { UpdBar.waits.push(ok); setTimeout(ok, 1600); UpdBar.run(); });
  },
  html(done) {
    const id = 'ub' + (++UpdBar.n), n = Math.floor(UpdBar.val);
    return `<div class="ub${done ? ' done' : ''}" role="progressbar" aria-label="Update" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${n}"><svg aria-hidden="true" focusable="false"><rect class="ub-t" width="100%" height="100%"/><clipPath id="${id}"><path/></clipPath><path class="ub-b"/><text class="ub-n" x="50%" y="50%"></text><path class="ub-f"/><g class="ub-d" clip-path="url(#${id})">${'<circle/>'.repeat(UpdBar.calm ? 0 : 6)}</g><text class="ub-n on" x="50%" y="50%" clip-path="url(#${id})"></text></svg>${done ? `<span class="ub-ok">${icon('check')}</span>` : ''}</div>
      ${done ? '' : '<div class="ub-row"><span class="ub-l"></span><span class="ub-r"></span></div>'}`;
  },
  mb(b) { return fmtNumShort(b / 1e6, b < 1e7 ? 1 : 0); },
  /** Geladene Menge: wechselt immer zusammen mit der Prozentzahl, damit beides zusammenpasst */
  size() {
    const b = UpdBar, l = b.el && b.el.parentNode && b.el.parentNode.querySelector('.ub-l');
    if (l) l.textContent = b.total ? `${b.mb(b.total * b.val / 100)} von ${b.mb(b.total)} MB` : b.bytes ? `${b.mb(b.bytes)} MB geladen` : '';
  },
  text() {
    const b = UpdBar, r = b.el && b.el.parentNode && b.el.parentNode.querySelector('.ub-r');
    b.size();
    if (!r) return;
    let s = b.total && b.rate > 0 ? (b.total - b.bytes) / b.rate : 0;
    if (b.eta && s > b.eta && s - b.eta < Math.max(4, b.eta * .25)) s = b.eta; // kleine Schwankungen nicht hochzählen
    b.eta = s;
    r.textContent = b.goal >= 100 || Date.now() - b.t0 < 1500 || s < 2 ? '' : s > 5400 ? '' : s > 90 ? `noch ${Math.round(s / 60)} Min.` : `noch ${s > 20 ? Math.ceil(s / 5) * 5 : Math.ceil(s)} Sek.`;
  },
  mount() {
    const el = $('.ub'); UpdBar.el = el;
    if (!el) return;
    UpdBar.w = el.clientWidth; UpdBar.draw(); UpdBar.text(); UpdBar.run();
  },
  run() { if (!UpdBar.raf) { UpdBar.last = 0; UpdBar.raf = requestAnimationFrame(UpdBar.tick); } },
  tick(t) {
    const b = UpdBar, dt = Math.min(.05, b.last ? (t - b.last) / 1000 : .016);
    b.last = t; b.raf = 0;
    const free = b.total === 0 && b.bytes > 0 && b.goal < 100; // Größe unbekannt: ruhig hin und her
    if (free) { b.ph += dt * 3; b.val = 0; b.vel = 0; }
    else {
      // gedämpfte Feder: beschleunigt und bremst weich, schießt nie über den echten Stand hinaus
      const k = b.goal >= 100 ? 10 : 8;
      b.vel = Math.max(0, Math.min(170, b.vel + ((b.goal - b.val) * k * k - 2 * k * b.vel) * dt));
      b.val += b.vel * dt;
      if (b.val >= b.goal - .02) { b.val = b.goal; b.vel = 0; }
      b.ph += dt * (2.6 + b.vel * .03);
    }
    if (b.val >= 100) b.waits.splice(0).forEach((f) => f());
    if (!b.el || !b.el.isConnected) { b.el = $('.ub'); b.w = b.el ? b.el.clientWidth : 0; b.txtAt = 0; }
    if (b.el) {
      if (t - b.txtAt > 400) { b.w = b.el.clientWidth; b.text(); b.txtAt = t; }
      b.draw(free);
    }
    if (Update.running() && !(b.val >= 100 && b.goal >= 100)) b.run(); else if (b.el) b.text();
  },
  /** Fläche von links bis zur Wellenkante */
  wave(x, amp, ph, w, h) {
    let d = `M0 0`;
    for (let y = 0; y <= h; y += 4) d += `L${(x + amp * Math.sin((y / h) * 5.4 + ph) + amp * .45 * Math.sin((y / h) * 10.5 - ph * 1.35)).toFixed(1)} ${y}`;
    return d + `L0 ${h}Z`;
  },
  draw(free) {
    const b = UpdBar, el = b.el, w = b.w, h = 84;
    if (!el || !w) return;
    const x = free ? w * (.42 + .16 * Math.sin(b.ph * .5)) : w * b.val / 100;
    const end = Math.max(0, Math.min(1, x / 26, (w - x) / 26)), amp = b.calm ? 0 : (4.5 + Math.min(4.5, b.vel * .12)) * end;
    const f = b.wave(x, amp, b.ph, w, h), p = el.querySelectorAll('path'), n = free ? '…' : `${Math.floor(b.val + 1e-6)} %`;
    p[0].setAttribute('d', f); p[2].setAttribute('d', f);
    // Der Hintergrund beginnt erst kurz vor der Kante: So bleibt am runden Rand kein dunkler Saum
    el.querySelector('.ub-t').setAttribute('x', (x >= w ? w : x > 60 ? x - 24 : 0).toFixed(1));
    p[1].setAttribute('d', b.wave(x + (b.calm ? 0 : 9 * end), amp * 1.25, b.ph * .8 + 2.1, w, h));
    const nr = el.querySelectorAll('text');
    if (nr[0].textContent !== n) { nr.forEach((e) => { e.textContent = n; }); b.size(); }
    if (!free) el.setAttribute('aria-valuenow', Math.floor(b.val));
    // Bläschen steigen in der Füllung nach vorn und werden an der Kante kleiner
    el.querySelectorAll('circle').forEach((c, i) => {
      const s = (b.ph * (.045 + i * .011) + i * .37) % 1, cx = x * s, near = Math.min(1, (x - cx) / 40, cx / 40);
      c.setAttribute('cx', cx.toFixed(1)); c.setAttribute('cy', (h * (.18 + ((i * 47) % 66) / 100) + 4 * Math.sin(b.ph * .7 + i)).toFixed(1)); c.setAttribute('r', Math.max(0, (3 + (i % 3) * 2.2) * near * end).toFixed(1));
    });
  },
};

const Update = {
  info: null,
  state: 'idle', // idle | checking | downloading | installing | permission | error | mac-ready (Mac) | applying (Web-App)
  error: '',
  checkErr: '', // Grund, falls die letzte Prüfung nicht geklappt hat
  lastCheck: 0,
  shownAt: 0,
  busy: null,
  manual: false,
  waits: {},
  q: '', // Suche in den Neuerungen
  all: false, // ältere Versionen ausgeklappt
  last: (() => { try { return JSON.parse(localStorage.getItem(UPD_KEY) || 'null'); } catch (e) { return null; } })(),
  saveLast(o) { Update.last = o; try { localStorage.setItem(UPD_KEY, JSON.stringify(o)); } catch (e) { /* z. B. privater Modus */ } },
  urls() {
    const u = (S.settings.updateUrl || '').trim();
    return u ? [u, ...UPDATE_URLS] : UPDATE_URLS;
  },
  /** Version, die in dieser App steckt (Web-App und iPhone kennen keinen Versionscode) */
  bundled() { return CHANGELOG[0].v; },
  current() { return Native.has ? Number(Native.call('versionCode')) || 0 : 0; },
  versionName() { return (Native.has && Native.call('appVersion')) || Update.bundled(); },
  kind() { return Native.has ? 'native' : location.protocol === 'app:' ? 'ios' : 'web'; },
  platform() {
    if (window.SCHULPLAN_DESKTOP) { const p = `${navigator.platform || ''} ${navigator.userAgent || ''}`; return /Mac/i.test(p) ? 'Mac' : /Linux|X11/i.test(p) ? 'Linux' : 'Windows'; }
    return Native.has ? 'Android' : Update.kind() === 'ios' ? 'iPhone & iPad' : 'Web-App';
  },
  platformIcon() { const p = Update.platform(); return p === 'Android' || p === 'iPhone & iPad' ? 'smartphone' : p === 'Web-App' ? 'globe' : p === 'Mac' ? 'laptop' : 'monitor'; },
  auto() { return S.settings.updAuto !== false; },
  siteUrl() { return UPD_SITE + (updMax() ? 'schulplan-max.html#download' : typeof EDITION !== 'undefined' && EDITION === 'kids' ? '#kids' : Update.kind() === 'ios' ? '#iphone' : '#download'); },
  /** Android prüft auch im Hintergrund: ohne Adressen (automatische Suche aus) bleibt das aus */
  syncNative() { if (Native.has) Native.call('setUpdateUrls', Update.auto() ? JSON.stringify(Update.urls()) : '[]'); },
  fetchInfo() {
    if (Native.has) {
      return new Promise((res) => {
        const id = uid();
        Update.waits[id] = (ok, txt) => {
          if (!ok) { res({ err: String(txt || '') }); return; }
          let info = null;
          try { info = JSON.parse(txt); } catch (e) { info = null; }
          res(info && typeof info === 'object' ? { info } : { err: 'Antwort nicht lesbar' });
        };
        Native.call('checkUpdate', id, JSON.stringify(Update.urls()));
        // Nie endlos suchen: nach 15 Sekunden abbrechen
        setTimeout(() => { const f = Update.waits[id]; if (f) { delete Update.waits[id]; f(false, 'keine Antwort vom Server (Internet prüfen)'); } }, 15000);
      });
    }
    // Web-App und iPhone: dieselbe kleine Versionsdatei direkt laden
    return (async () => {
      if (navigator.onLine === false) return { err: 'offline' };
      let last = 'Keine Update-Adresse';
      for (const u of Update.urls()) {
        if (!/^https:\/\//i.test(u)) continue;
        const ac = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const t = setTimeout(() => { if (ac) ac.abort(); }, 12000);
        try {
          const r = await fetch(u + (u.includes('?') ? '&' : '?') + 't=' + Date.now(), { cache: 'no-store', signal: ac ? ac.signal : undefined });
          if (!r.ok) { last = 'Server antwortet mit ' + r.status; continue; }
          const j = await r.json();
          if (j && j.versionName) return { info: j };
          last = 'Ungültige Versionsdatei';
        } catch (e) {
          last = e && e.name === 'AbortError' ? 'timeout' : String((e && e.message) || 'Failed to fetch');
        } finally { clearTimeout(t); }
      }
      return { err: last };
    })();
  },
  newer(info) {
    if (!info) return false;
    if (Native.has) return Number(info.versionCode) > Update.current();
    return !!info.versionName && cmpVersion(info.versionName, Update.bundled()) > 0;
  },
  /**
   * silent: im Hintergrund (Start, Rückkehr in die App) – nur in der installierten App und nur, wenn die automatische Suche an ist.
   * opts.inline: „Suche …" auf der Update-Seite zeigen, aber ohne Meldungen; opts.force: auch ohne automatische Suche.
   */
  check(silent = true, opts = {}) {
    Update.syncNative();
    if (silent && !opts.force && (Update.kind() === 'web' || !Update.auto())) return Promise.resolve(Update.info);
    if (!silent) Update.manual = true;
    if ((!silent || opts.inline) && Update.state === 'idle') {
      Update.state = 'checking'; Update.shownAt = Date.now(); Update.redraw();
    }
    if (Update.busy) return Update.busy;
    Update.lastCheck = Date.now();
    Update.busy = Update.fetchInfo().catch((e) => ({ err: String((e && e.message) || e || '') })).then(async (r) => {
      // Das Suchen kurz sichtbar lassen, sonst wirkt es, als wäre nichts passiert
      const wait = 750 - (Date.now() - Update.shownAt);
      if (Update.state === 'checking' && wait > 0) await new Promise((ok) => setTimeout(ok, wait));
      const manual = Update.manual, prev = Update.info;
      Update.manual = false; Update.busy = null;
      if (Update.state === 'checking') Update.state = 'idle';
      if (r.err !== undefined) {
        Update.checkErr = r.err || 'Fehler';
        Update.saveLast({ at: Date.now(), ok: false, err: Update.checkErr });
        if (manual && App.path !== '/update') UI.toast('Update-Prüfung nicht möglich: ' + updErrText(Update.checkErr), { type: 'err', ms: 5000 });
      } else {
        Update.checkErr = '';
        Update.info = Update.newer(r.info) ? r.info : null;
        Update.saveLast({ at: Date.now(), ok: true, v: Update.info ? String(Update.info.versionName || '') : '' });
        if (manual && App.path !== '/update') {
          if (Update.info) Update.sheet();
          else UI.toast(`Du hast die neueste Version (${Update.versionName()}) ✓`);
        } else if (Update.info && (!prev || prev.versionName !== Update.info.versionName) && !UI.stack.length && App.path === '/today') App.refresh();
      }
      Update.redraw();
      return Update.info;
    });
    return Update.busy;
  },
  start() {
    if (!Update.info) return;
    const k = Update.kind();
    if (k === 'ios') { updOpen(Update.siteUrl()); return; }
    if (k === 'web') { Update.webApply(); return; }
    Update.state = 'downloading'; Update.error = ''; UpdBar.reset();
    Update.redraw(true);
    Native.call('startUpdate', Update.info.apk);
  },
  /** Web-App: neue Dateien in den Offline-Speicher holen und neu starten */
  async webApply() {
    if (Update.state === 'applying') return;
    if (navigator.onLine === false) { App.onUpdateState('error', updErrText('offline')); return; }
    Update.state = 'applying'; Update.error = ''; UpdBar.reset(); Update.redraw(true);
    let bad = false;
    try { sessionStorage.setItem('schulplan-upd-apply', (Update.info && Update.info.versionName) || ''); } catch (e) { /* egal */ }
    try {
      const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null;
      if (reg) {
        // Auch merken, wenn der neue Offline-Speicher sofort wieder abbricht (dann ist reg.installing schon leer)
        let found = null;
        const note = () => { found = reg.installing || found; };
        reg.addEventListener('updatefound', note);
        await reg.update().catch(() => { bad = true; });
        await new Promise((ok) => setTimeout(ok, 60));
        reg.removeEventListener('updatefound', note);
        const w = found || reg.installing || reg.waiting;
        if (w) {
          // Der Offline-Speicher meldet, wie viel schon geladen ist. Abbruch erst, wenn 20 Sekunden lang nichts mehr kommt
          await new Promise((ok) => {
            let t = setTimeout(ok, 20000);
            const msg = (e) => { const m = e.data; if (m && m.schulplan === 'laden' && m.scope === reg.scope) { clearTimeout(t); t = setTimeout(ok, 20000); UpdBar.set(m.pct, m.done, m.total); } };
            const done = () => { if (w.state === 'activated' || w.state === 'redundant') { clearTimeout(t); navigator.serviceWorker.removeEventListener('message', msg); bad = w.state === 'redundant'; ok(); } };
            navigator.serviceWorker.addEventListener('message', msg);
            w.addEventListener('statechange', done); done();
          });
        }
      }
    } catch (e) { /* trotzdem neu laden */ }
    if (bad) {
      try { sessionStorage.removeItem('schulplan-upd-apply'); } catch (e) { /* egal */ }
      App.onUpdateState('error', 'Die neue Version konnte nicht vollständig geladen werden. Prüfe das Internet und versuche es noch einmal.');
      return;
    }
    await UpdBar.full();
    location.reload();
  },
  /** Läuft gerade ein Update (auch: geladen und wartet auf die Installation)? */
  running() { return ['downloading', 'applying', 'installing', 'permission', 'mac-ready'].includes(Update.state); },
  redraw(show) {
    const top = $('#upd-top'), box = $('#upd-box');
    if (top) { top.innerHTML = Update.topHTML(); if (show) $('#view').scrollTo({ top: 0, behavior: 'smooth' }); }
    else if (box) box.innerHTML = Update.boxHTML();
    UpdBar.mount();
    if (show && !top && UpdBar.el) UpdBar.el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  },
  notesHTML(info) {
    const notes = (info && info.notes) || [];
    return notes.length ? `<ul class="upd-notes">${notes.map((n) => `<li>${icon('sparkles')}<span>${esc(n)}</span></li>`).join('')}</ul>` : '';
  },
  boxHTML() {
    const i = Update.info;
    const run = (title, text, done, more = '') => `<div class="upd-run"><h2>${title}</h2>${UpdBar.html(done)}${text ? `<p>${text}</p>` : ''}${more}</div>`;
    if (Update.state === 'downloading') return run(`Version ${esc((i && i.versionName) || '')} wird geladen`, '');
    if (Update.state === 'applying') return run(`Version ${esc((i && i.versionName) || '')} wird geladen`, `${esc(updApp())} startet danach von selbst neu.`);
    if (Update.state === 'mac-ready') {
      return run('Fertig geladen', 'Die neue Version liegt in deinem Download-Ordner. Doppelklick zum Entpacken, dann „Schulplan“ in den Ordner <b>Programme</b> ziehen und ersetzen.', true);
    }
    if (Update.state === 'installing' && window.SCHULPLAN_DESKTOP) {
      return run('Wird installiert …', 'Schulplan schließt sich kurz und startet dann in der neuen Version. Du kannst das Fenster ruhig schließen, das Update läuft weiter.', true, `<div class="late-hint"><p class="muted small center">Dauert es ungewöhnlich lange? Versuche es noch einmal – oder lade die neue Version von der Website und installiere sie einfach drüber.</p>
        <button class="btn btn-block" data-act="upd-start">${icon('refresh-cw')}Erneut versuchen</button></div>`);
    }
    if (Update.state === 'installing') {
      return run('Fertig geladen', 'Bestätige im nächsten Fenster mit <b>„Aktualisieren“</b>.', true, `<button class="btn btn-block" data-act="upd-install">${icon('refresh-cw')}Installation erneut öffnen</button>`);
    }
    if (Update.state === 'permission') {
      return run('Fertig geladen', '<b>Einmalig erlauben:</b> Aktiviere „Apps aus dieser Quelle zulassen“ für Schulplan und komm dann zurück.', true, `<button class="btn btn-primary btn-block btn-lg" data-act="upd-install">${icon('download')}Jetzt installieren</button>`);
    }
    if (Update.state === 'error') {
      return `<div class="banner err">${icon('triangle-alert')}<div>${esc(Update.error || 'Fehler beim Update')}</div></div>
        <div class="upd-actions"><button class="btn btn-primary btn-lg" data-act="upd-start">${icon('refresh-cw')}Erneut versuchen</button><button class="btn btn-soft btn-lg" data-act="upd-site">${icon('external-link')}Website</button></div>`;
    }
    if (!i) return '';
    if (Update.kind() === 'ios') {
      return `<button class="btn btn-primary btn-block btn-lg" data-act="upd-site">${icon('external-link')}Neue Version auf der Website</button>
        <p class="muted small center upd-tip">Installiere sie wie beim ersten Mal über die alte – deine Daten bleiben erhalten. Die Web-App in Safari ist immer von selbst aktuell.</p>`;
    }
    return `<button class="btn btn-primary btn-block btn-lg" data-act="upd-start">${icon('download')}Jetzt aktualisieren</button>`;
  },
  /** Status oben auf der Seite: sucht, aktuell, neue Version oder Fehler */
  topHTML() {
    const i = Update.info, st = Update.state, l = Update.last, app = updApp(), v = Update.versionName();
    let cls, ic, title, sub;
    if (st === 'checking') { cls = 's-check'; ic = 'refresh-cw'; title = 'Suche nach Updates …'; sub = 'Einen Moment – das dauert nur ein paar Sekunden.'; }
    else if (i) { cls = 's-new'; ic = 'download'; title = `Version ${i.versionName || ''} ist da!`; sub = `Du hast Version ${v}${i.date ? ` · erschienen am ${fmtD(i.date)}` : ''}`; }
    else if (Update.checkErr) { cls = 's-err'; ic = 'triangle-alert'; title = 'Prüfung nicht möglich'; sub = updErrText(Update.checkErr); }
    else if (l && l.ok && (!l.v || cmpVersion(l.v, v) <= 0)) { cls = 's-ok'; ic = 'circle-check'; title = 'Du bist auf dem neuesten Stand'; sub = `${app} ${v} ist die aktuelle Version.`; }
    else { cls = 's-idle'; ic = 'refresh-cw'; title = `${app} ${v}`; sub = Update.kind() === 'web' ? 'Die Web-App lädt neue Versionen von selbst – hier siehst du sofort nach.' : 'Tippe auf „Nach Updates suchen", um nachzusehen.'; }
    const fresh = l && st !== 'checking' && Date.now() - l.at < 2500 ? ' fresh' : '';
    const meta = [
      `<span>${icon(Update.platformIcon())}${esc(Update.platform())}</span>`,
      `<span>${icon('tag')}Version ${esc(v)}</span>`,
      l && st !== 'checking' ? `<span>${icon('clock')}Geprüft ${esc(updAgo(l.at))}</span>` : '',
      (S.settings.updateUrl || '').trim() ? `<span class="warn">${icon('link')}Eigene Quelle</span>` : '',
    ].join('');
    // Während des Updates steht oben nur der Balken, darunter die Neuerungen
    const running = i && Update.running();
    let h = running ? `<div class="card upd-now">${Update.boxHTML()}</div>` : `<div class="upd-status ${cls}${fresh}" role="status" aria-live="polite">
      <div class="upd-orb"><span>${icon(ic)}</span></div>
      <div class="upd-app">${esc(app)}</div>
      <h2>${esc(title)}</h2>
      <p>${esc(sub)}</p>
      <div class="upd-meta">${meta}</div>
      ${st === 'checking' ? '<div class="upd-indet"><i></i></div>' : ''}
    </div>`;
    if (i) {
      h += `<div class="card upd-new"><div class="card-h"><h3>${icon('sparkles')}Das ist neu in ${esc(i.versionName || '')}</h3></div>${Update.notesHTML(i)}${running ? '' : `<div id="upd-box">${Update.boxHTML()}</div>`}
        <p class="muted small center upd-safe">${icon('shield-check')}Deine Daten bleiben beim Aktualisieren erhalten.</p></div>`;
    } else if (st === 'checking') {
      h += `<button class="btn btn-block btn-lg" disabled>${icon('refresh-cw', 'spin')}Suche …</button>`;
    } else if (Update.checkErr) {
      h += `<div class="upd-actions"><button class="btn btn-primary btn-lg" data-act="upd-check">${icon('refresh-cw')}Erneut versuchen</button><button class="btn btn-soft btn-lg" data-act="upd-site">${icon('external-link')}Website</button></div>`;
    } else {
      h += `<button class="btn btn-primary btn-block btn-lg" data-act="upd-check">${icon('refresh-cw')}Nach Updates suchen</button>`;
    }
    return h;
  },
  settingsHTML() {
    const k = Update.kind(), kids = typeof EDITION !== 'undefined' && EDITION === 'kids', own = (S.settings.updateUrl || '').trim();
    const sw = (act, on) => `<input type="checkbox" class="switch" data-change="${act}" ${on ? 'checked' : ''}>`;
    const items = [];
    if (k !== 'web') items.push(setItem('refresh-cw', 'Automatisch suchen', k === 'native' && !window.SCHULPLAN_DESKTOP ? 'Beim Start und 2× täglich' : 'Beim Start und nach Pausen', 'title="Auch im Hintergrund – es werden keine Daten übertragen"', sw('upd-auto', Update.auto())));
    if (k === 'native' && !kids) items.push(setItem('sparkles', 'Neuerungen zeigen', 'Nach jedem Update einmal', '', sw('upd-news', S.settings.updNews !== false)));
    items.push(setItem('globe', 'Downloads', kids ? 'Schulplan Kids auf der Website' : k === 'web' ? (updMax() ? 'Für Android und Windows' : 'Für Android, Windows, Mac, Linux') : 'Selbst laden und installieren', 'data-act="upd-site"', icon('external-link', 'chev')));
    items.push(setItem('copy', 'App-Infos kopieren', 'Version und letzte Prüfung', 'data-act="upd-copy"'));
    if (!kids) items.push(setItem('link', 'Update-Quelle', own ? 'Eigene Adresse aktiv' : 'Standard · Fortgeschritten', 'data-act="upd-source"'));
    return `<div class="section-title">${icon('settings')}Einstellungen</div><div class="card pad0"><div class="list">${items.join('')}</div></div>`;
  },
  /** Neuerungen – in Schulplan Kids nur das, was die Kinder-App betrifft; Zeilen zu Schulplan Max nur dort */
  logList() {
    if (typeof EDITION !== 'undefined' && EDITION === 'kids') {
      return CHANGELOG.map((c) => ({ v: c.v, items: c.items.filter((n) => /^Schulplan Kids: /.test(n)).map((n) => n.replace(/^Schulplan Kids: /, '')) })).filter((c) => c.items.length);
    }
    const own = /^Schulplan Max: /, max = typeof mxShell === 'function' && mxShell();
    return CHANGELOG.map((c) => ({ ...c, items: c.items.filter((n) => max ? !(updMax() && /^Neu( als eigene App)?: Schulplan Max/.test(n)) : !own.test(n)).map((n) => n.replace(own, '')) })).filter((c) => c.items.length);
  },
  logHTML() {
    const raw = Update.q.trim(), q = raw.toLowerCase(), cur = Update.versionName();
    let list = Update.logList();
    if (q) {
      list = list.map((c) => ({ ...c, items: c.v.includes(q) ? c.items : c.items.filter((n) => n.toLowerCase().includes(q)) })).filter((c) => c.items.length);
      if (!list.length) return `<div class="upd-none">${icon('search')}<b>Nichts gefunden</b><span>Kein Eintrag passt zu „${esc(raw)}“.</span></div>`;
    }
    const max = q || Update.all ? list.length : 6;
    const hasCur = list.some((c) => c.v === cur);
    let h = list.slice(0, max).map((c, idx) => {
      const isCur = c.v === cur, open = q || isCur || (!hasCur && idx === 0);
      const badge = isCur ? '<span class="badge acc">Installiert</span>' : cmpVersion(c.v, cur) > 0 ? '<span class="badge green">Neu</span>' : '';
      return `<details class="upd-ver${isCur ? ' cur' : ''}"${open ? ' open' : ''}><summary><span class="upd-v">Version ${updMark(c.v, raw)}</span>${badge}<span class="sp"></span><span class="upd-n">${plural(c.items.length, 'Neuerung', 'Neuerungen')}</span>${icon('chevron-down', 'upd-chev')}</summary>
        <ul class="upd-notes">${c.items.map((n) => `<li>${icon('check')}<span>${updMark(n, raw)}</span></li>`).join('')}</ul>${c.video && !q ? `<button class="btn btn-sm btn-soft" data-act="howto-${c.video}">${icon('play')}Video ansehen</button>` : ''}</details>`;
    }).join('');
    if (list.length > max) h += `<button class="btn btn-block btn-soft upd-more" data-act="upd-all">${icon('history')}Ältere Versionen anzeigen (${list.length - max})</button>`;
    return h;
  },
  logSectionHTML() {
    const n = Update.logList().length;
    return `<div class="section-title">${icon('history')}Neuerungen<span class="sp"></span><span class="upd-count">${plural(n, 'Version', 'Versionen')}</span></div>
      <div class="search upd-search">${icon('search')}<input type="search" placeholder="Neuerungen durchsuchen …" value="${esc(Update.q)}" data-input="upd-q" autocomplete="off" enterkeyhint="search"></div>
      <div id="upd-log" class="upd-log">${Update.logHTML()}</div>`;
  },
  infoText() {
    const l = Update.last, own = (S.settings.updateUrl || '').trim();
    return [
      `${updApp()} ${Update.versionName()}${Native.has && Update.current() ? ` (Build ${Update.current()})` : ''}`,
      `Plattform: ${Update.platform()}`,
      `Letzte Prüfung: ${l ? `${updAgo(l.at)} – ${l.ok ? (l.v && cmpVersion(l.v, Update.versionName()) > 0 ? `Version ${l.v} verfügbar` : 'aktuell') : `nicht möglich (${updErrText(l.err)})`}` : 'noch nie'}`,
      `Automatische Suche: ${Update.kind() === 'web' ? 'Web-App aktualisiert sich selbst' : Update.auto() ? 'an' : 'aus'}`,
      `Update-Quelle: ${own ? 'eigene Adresse' : 'Standard (GitHub)'}`,
    ].join('\n');
  },
  sheet() {
    const i = Update.info;
    if (!i) return;
    UI.open({
      title: `Neue Version ${i.versionName || ''}`,
      body: `<div class="upd-hero">${icon('sparkles')}<div><b>${esc(updApp())} ${esc(i.versionName || '')} ist da!</b><br><span class="muted small">Du hast ${esc(Update.versionName())}${i.date ? ` · veröffentlicht am ${fmtD(i.date)}` : ''}</span></div></div>
        <div class="f-section">${icon('star')}Das ist neu</div>${Update.notesHTML(i)}
        <div id="upd-box" class="mt">${Update.boxHTML()}</div>
        <p class="muted small center">Deine Daten bleiben beim Aktualisieren erhalten.</p>`,
      onMount: () => UpdBar.mount(),
    });
  },
};
App.onUpdateInfo = (id, ok, txt) => { const f = Update.waits[id]; if (f) { delete Update.waits[id]; f(ok, txt); } };
App.onUpdateProgress = (pct, bytes, total) => UpdBar.set(pct, bytes, total);
App.onUpdateState = (state, msg) => {
  const was = Update.state;
  Update.state = state; Update.error = msg;
  // Erst den Balken bis 100 % laufen lassen, dann den nächsten Schritt zeigen
  if (was === 'downloading' && Update.running()) UpdBar.full().then(() => { if (Update.state === state) Update.redraw(); });
  else Update.redraw();
};
A['upd-start'] = () => Update.start();
A['upd-install'] = () => { if (!Native.call('installDownloaded')) Update.start(); };
A['upd-check'] = () => Update.check(false);
A['upd-open'] = () => Update.sheet();
A['upd-site'] = () => updOpen(Update.siteUrl());
A['upd-copy'] = () => Files.copy(Update.infoText());
A['upd-all'] = () => { Update.all = true; const b = $('#upd-log'); if (b) b.innerHTML = Update.logHTML(); };
A['upd-q'] = (el) => { Update.q = el.value; const b = $('#upd-log'); if (b) b.innerHTML = Update.logHTML(); };
A['upd-auto'] = (el) => {
  S.settings.updAuto = !!el.checked; save(); Update.syncNative();
  UI.toast(el.checked ? 'Automatische Suche an' : 'Automatische Suche aus – hier kannst du jederzeit selbst nachsehen');
};
A['upd-news'] = (el) => { S.settings.updNews = !!el.checked; save(); };
A['upd-source'] = async () => {
  const u = await UI.prompt('Update-Quelle (Fortgeschritten)', { value: S.settings.updateUrl || '', ph: UPDATE_URLS[0], label: 'Adresse einer version.json (https). Leer lassen = Standard.' });
  if (u === null) return;
  S.settings.updateUrl = u.trim(); save();
  Update.lastCheck = 0; Update.checkErr = ''; Update.syncNative();
  App.refresh();
};

App.def('/update', () => {
  // Beim Öffnen gleich nachsehen (höchstens alle 30 Sekunden) – mit sichtbarem „Suche …"
  if (Update.state === 'idle' && !Update.busy && Date.now() - Update.lastCheck > 30000 && (Update.kind() === 'web' || Update.auto())) {
    Update.state = 'checking'; Update.shownAt = Date.now();
    setTimeout(() => Update.check(true, { inline: true, force: true }), 30);
  }
  const k = Update.kind();
  const foot = k === 'web' ? 'Die Web-App lädt neue Versionen beim Öffnen von selbst. Für die Suche wird nur eine kleine Versionsdatei von GitHub geladen – ohne persönliche Daten.'
    : 'Für die Suche wird nur eine kleine Versionsdatei von GitHub geladen – ohne persönliche Daten. Deine Einträge bleiben bei jedem Update erhalten.';
  const h = `<div id="upd-top">${Update.topHTML()}</div>${Update.settingsHTML()}${Update.logSectionHTML()}<p class="muted small center upd-foot">${esc(foot)}</p>`;
  return { title: 'App-Updates', tab: 'more', html: h, mount: () => UpdBar.mount() };
});

// Web-App: nach „Jetzt aktualisieren" kurz bestätigen, ob die neue Version angekommen ist
(() => {
  let want = null;
  try { want = sessionStorage.getItem('schulplan-upd-apply'); if (want !== null) sessionStorage.removeItem('schulplan-upd-apply'); } catch (e) { return; }
  if (want === null) return;
  setTimeout(() => {
    if (want && cmpVersion(want, Update.bundled()) > 0) UI.toast(`Version ${want} wird gerade noch bereitgestellt – bitte in ein paar Minuten noch einmal versuchen.`, { ms: 6000 });
    else UI.toast(`Aktualisiert auf Version ${Update.bundled()} ✓`, { ms: 4000 });
  }, 1500);
})();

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
  if (!S.settings.onboarded || S.settings.updNews === false) return;
  // Ohne gespeicherte Version (erstes Update mit dieser Funktion) nur die aktuelle Version zeigen
  const log = Update.logList(), items = seen ? log.filter((c) => cmpVersion(c.v, v) <= 0 && cmpVersion(c.v, seen) > 0) : log.filter((c) => c.v === v);
  if (!items.length) return;
  UI.open({
    title: `Neu in ${updMax() ? 'Schulplan Max' : 'Schulplan'} ${v} 🎉`,
    body: `${items.map((c) => `${c.video ? howtoVideoHTML(c.video, 'sm') : ''}<div class="f-section">${icon('sparkles')}Version ${c.v}</div><ul class="upd-notes">${c.items.map((n) => `<li>${icon('check')}<span>${esc(n)}</span></li>`).join('')}</ul>`).join('')}`,
    foot: '<span class="sp"></span><button class="btn btn-primary" data-x="ok">Super!</button>',
    onMount: (el, m) => { mountHowto(el); el.querySelector('[data-x="ok"]').addEventListener('click', () => m.close()); },
    onClose: () => { releaseHowto(); if (App.path === '/today') App.refresh(); },
  });
}
