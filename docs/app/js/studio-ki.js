/* Designstudio: Design-KI.
   Versteht Anweisungen in normaler Sprache („Arbeitsblatt über Igel für Klasse 3, grün“) und baut daraus ein fertiges
   Design. Im Editor setzt sie Befehle um („Titel größer“, „füge 2 Aufgaben hinzu“, „mach es druckfreundlich“), sie kann
   Designs verbessern (Text passt ins Feld, Ränder, Kontrast) und verschönern (Akzente, Farbband, Deko).
   Läuft komplett offline auf dem Gerät: Regeln, Wortlisten und Layout-Bausteine – es werden keine Daten übertragen. */
'use strict';

// ------------------------------------------------------------------ Hilfen
function stKiRng(seed) {
  let a = (Math.abs(Math.floor(+seed || 0)) % 4294967296) || 7;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const stKiPick = (rnd, a) => a[Math.min(a.length - 1, Math.floor(rnd() * a.length))];
function stKiMix(rnd, a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
const stKiLow = (s) => String(s || '').toLowerCase().replace(/[‚‘’´`]/g, "'").replace(/\s+/g, ' ').trim();
const STK_LT = 'a-zäöüß';
// Wortgrenzen, die auch Umlaute kennen
const stKiW = (alts) => new RegExp(`(?:^|[^${STK_LT}])(?:${alts})(?![${STK_LT}])`);
const stKiClamp = (v, a, b) => Math.max(a, Math.min(b, v));
const stKiRM = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
const STK_SMALL = new Set(['und', 'oder', 'im', 'in', 'am', 'an', 'von', 'vom', 'zu', 'zum', 'zur', 'mit', 'auf', 'für', 'der', 'die', 'das', 'den', 'dem', 'des', 'bei', 'beim', 'aus', 'nach', 'über', 'unter', 'and', 'the', 'of']);
function stKiTitleCase(s) {
  return String(s || '').trim().split(/\s+/).map((w, i) => (i && STK_SMALL.has(w.toLowerCase()) ? w.toLowerCase() : w ? w[0].toUpperCase() + w.slice(1) : w)).join(' ');
}
const STK_IC_FIX = { flask: 'flask-conical', paw: 'paw-print', tree: 'tree-pine', party: 'party-popper', dice: 'dice-5', gamepad: 'gamepad-2', rain: 'cloud-rain', thumbs: 'thumbs-up', snow: 'snowflake', 'ice-cream': 'ice-cream-cone', sticky: 'sticky-note', alarm: 'alarm-clock', traffic: 'traffic-cone', arrow: 'arrow-right', train: 'train-front' };
function stKiIc(n) {
  const has = (x) => !!(x && ((typeof STUDIO_SYM !== 'undefined' && STUDIO_SYM[x]) || (typeof ICONS !== 'undefined' && ICONS[x])));
  if (has(n)) return n;
  if (has(STK_IC_FIX[n])) return STK_IC_FIX[n];
  return '';
}

// ------------------------------------------------------------------ Wissen: Zahlen, Arten, Fächer, Farben, Anlässe
const STK_NUMW = { ein: 1, eine: 1, einen: 1, einem: 1, eins: 1, zwei: 2, drei: 3, vier: 4, 'fünf': 5, fuenf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, 'zwölf': 12, zwoelf: 12, dreizehn: 13, vierzehn: 14, 'fünfzehn': 15, fuenfzehn: 15, sechzehn: 16, achtzehn: 18, zwanzig: 20, 'dreißig': 30, dreissig: 30, vierzig: 40, 'fünfzig': 50, fuenfzig: 50 };
const STK_NUM = `(\\d{1,3}|${Object.keys(STK_NUMW).sort((a, b) => b.length - a.length).join('|')})`;
const stKiNum = (s) => (/^\d+$/.test(s) ? +s : STK_NUMW[s] || 0);
function stKiCount(low, units) {
  const m = low.match(new RegExp(`(?:^|[^${STK_LT}\\d])${STK_NUM}\\s+(?:[${STK_LT}-]+\\s+){0,2}?(?:${units})(?![${STK_LT}])`));
  return m ? stKiNum(m[1]) : 0;
}

// Was soll entstehen? Reihenfolge: genaue Arten vor allgemeinen
const STK_KINDS = [
  { id: 'mauer', re: /zahlenmauer/, l: 'Zahlenmauern', gen: 'mauer' },
  { id: 'wortsuche', re: /wort-?such|wörtersuch|woertersuch|suchsel|buchstabengitter|buchstabenrätsel/, l: 'Wortsuchrätsel', gen: 'wortsuche' },
  { id: 'luecke', re: /lücken-?text|luecken-?text|lückentext/, l: 'Lückentext', gen: 'luecke' },
  { id: 'salat', re: /buchstabensalat|wortsalat|wörtersalat/, l: 'Buchstabensalat', gen: 'salat' },
  { id: 'rechnen', re: /rechen(?:blatt|aufgaben|päckchen|paeckchen|training|übungen|uebungen)|einmaleins|1\s?[x×·*]\s?1|kopfrechn|plus-?aufgaben|minus-?aufgaben|mal-?aufgaben|geteilt-?aufgaben|addition|subtraktion|multiplikation|division|rechnen bis|zahlenraum/, l: 'Rechenblatt', gen: 'rechnen' },
  { id: 'pro-stationen', re: /stationen|lernzirkel|laufzettel/, l: 'Stationenlernen', tpl: 'pro-stationen' },
  { id: 'pro-exit', re: /exit-?ticket|exit-?karte|ausgangskarte|ausstiegskarte/, l: 'Exit-Ticket', tpl: 'pro-exit' },
  { id: 'pro-bingo', re: /bingo/, l: 'Bingo', tpl: 'pro-bingo' },
  { id: 'pro-raster', re: /bewertungsraster|kompetenzraster|bewertungsbogen/, l: 'Bewertungsraster', tpl: 'pro-raster' },
  { id: 'pro-lerntagebuch', re: /lerntagebuch/, l: 'Lerntagebuch', tpl: 'pro-lerntagebuch' },
  { id: 'pro-reflexion', re: /reflexion/, l: 'Reflexion', tpl: 'pro-reflexion' },
  { id: 'pro-leseprotokoll', re: /leseprotokoll|lesetagebuch|lesepass/, l: 'Leseprotokoll', tpl: 'pro-leseprotokoll' },
  { id: 'pro-projekt', re: /projektplan|projektarbeit/, l: 'Projektplan', tpl: 'pro-projekt' },
  { id: 'pro-lernlandkarte', re: /lernlandkarte|lernlandschaft/, l: 'Lernlandkarte', tpl: 'pro-lernlandkarte' },
  { id: 'pro-rueckblick', re: /rückblick|rueckblick/, l: 'Rückblick', tpl: 'pro-rueckblick' },
  { id: 'pro-verlauf', re: /stundenverlauf|verlaufsplan|unterrichtsverlauf|stundenentwurf/, l: 'Stundenverlauf', tpl: 'pro-verlauf' },
  { id: 'pro-portfolio', re: /portfolio/, l: 'Portfolio', tpl: 'pro-portfolio' },
  { id: 'pro-gespraech', re: /gesprächsprotokoll|gespraechsprotokoll|gesprächsnotiz/, l: 'Gesprächsprotokoll', tpl: 'pro-gespraech' },
  { id: 'pro-jahresplan', re: /jahresplan|jahresplanung|stoffverteilung/, l: 'Jahresplan', tpl: 'pro-jahresplan' },
  { id: 'stundenplan', re: /stundenplan/, l: 'Stundenplan', tpl: 'plan-stundenplan' },
  { id: 'einladung', re: /einladung|lade[n]? (?:\S+ ){0,6}ein(?![a-zäöüß])|eingeladen/, l: 'Einladung' },
  { id: 'elternbrief', re: /elternbrief|elterninfo|elternmitteilung|brief an (?:die )?eltern|mitteilung an (?:die )?eltern|elternschreiben|infobrief|rundbrief/, l: 'Elternbrief' },
  { id: 'urkunde', re: /urkunde|zertifikat|auszeichnung|diplom/, l: 'Urkunde' },
  { id: 'geburtstag', re: /geburtstagskalender|geburtstagsliste|geburtstage/, l: 'Geburtstage', tpl: 'klasse-geburtstage' },
  { id: 'hausaufgaben', re: /hausaufgaben(?:plan|heft|liste|übersicht|uebersicht)/, l: 'Hausaufgaben', tpl: 'plan-hausaufgaben' },
  { id: 'arbeitsplan', re: /arbeitsplan|lernplan|lernbüro|lernbuero|freiarbeit/, l: 'Arbeitsplan', tpl: 'plan-arbeitsplan' },
  { id: 'wochenplan', re: /wochenplan|wochenplaner|wochenübersicht|wochenuebersicht/, l: 'Wochenplan', tpl: 'plan-woche' },
  { id: 'monat', re: /monatsplan|monatskalender|monatsübersicht|kalender/, l: 'Monatsplan', tpl: 'plan-monat' },
  { id: 'termine', re: /termin/, l: 'Termine', tpl: 'plan-termine' },
  { id: 'regeln', re: /klassenregeln|gesprächsregeln|gespraechsregeln|pausenregeln|unsere regeln|regeln für|regeln der klasse/, l: 'Klassenregeln', tpl: 'klasse-regeln' },
  { id: 'dienste', re: /klassendienst|dienstplan|dienste|ämter|aemter/, l: 'Klassendienste', tpl: 'klasse-dienste' },
  { id: 'sitzplan', re: /sitzplan|sitzordnung/, l: 'Sitzplan', tpl: 'klasse-sitzplan' },
  { id: 'namen', re: /tischkärtchen|tischkaertchen|namensschild|namenskärtchen|namenskaertchen|tischschild/, l: 'Namenskärtchen', tpl: 'klasse-namen' },
  { id: 'tuerschild', re: /türschild|tuerschild|tür-schild|raumschild|klassenschild/, l: 'Türschild', tpl: 'karte-tuerschild' },
  { id: 'lob', re: /(?:^|[^a-zäöüß])lob(?:karte|karten|kärtchen|kaertchen|zettel)?(?![a-zäöüß])|belohnung|motivationskarte|super gemacht|toll gemacht/, l: 'Lobkarten' },
  { id: 'packliste', re: /packliste|checkliste|mitbringliste|einkaufsliste|materialliste|was muss ich mitnehmen/, l: 'Packliste' },
  { id: 'aushang', re: /aushang|ankündigung|ankuendigung|hinweisschild|hinweiszettel|infoblatt|info-zettel|infozettel|flyer|(?:^|[^a-zäöüß])schild(?![a-zäöüß])/, l: 'Aushang' },
  { id: 'plakat', re: /plakat|poster|anschauungsblatt|merkblatt|infografik/, l: 'Lernplakat' },
  { id: 'vokabeln', re: /vokabel|wortschatz-?test|wortliste/, l: 'Vokabeltest' },
  { id: 'test', re: /klassenarbeit|lernkontrolle|lernzielkontrolle|probearbeit|klausur|leistungsnachweis|test(?![a-zäöüß])/, l: 'Klassenarbeit' },
  { id: 'quiz', re: /quiz|multiple.?choice|ankreuz|ratespiel/, l: 'Quiz' },
  { id: 'lesetext', re: /lesetext|leseblatt|lesetraining|textverständnis|textverstaendnis|leseverstehen/, l: 'Lesetext', tpl: 'ab-lesetext' },
  { id: 'steckbrief', re: /steckbrief|über mich|ueber mich/, l: 'Steckbrief', tpl: 'ab-steckbrief' },
  { id: 'mindmap', re: /mind-?map|gedankenkarte|ideensammlung|brainstorming/, l: 'Mindmap', tpl: 'ab-mindmap' },
  { id: 'zeitstrahl', re: /zeitstrahl|zeitleiste|zeitlinie/, l: 'Zeitstrahl', tpl: 'ab-zeitstrahl' },
  { id: 'schreiben', re: /schreibblatt|schreibübung|schreibuebung|schönschrift|schoenschrift/, l: 'Schreibblatt', tpl: 'ab-grundschule' },
  { id: 'arbeitsblatt', re: /arbeitsblatt|arbeitsbogen|übungsblatt|uebungsblatt|aufgabenblatt|übung|uebung|aufgaben/, l: 'Arbeitsblatt' },
  // Anlässe ohne genaue Art werden zur Einladung
  { id: 'einladung', re: /elternabend|sommerfest|schulfest|klassenfest|weihnachtsfeier|abschlussfeier|abschiedsfeier|(?:^|[^a-zäöüß])feier(?![a-zäöüß])|(?:^|[^a-zäöüß])party(?![a-zäöüß])|grillfest|laternenumzug|basar/, l: 'Einladung' },
];
const stKiKind = (low) => STK_KINDS.find((k) => k.re.test(low)) || null;

const STK_SUBJ = [
  { re: /mathe|mathematik|geometrie|bruchrechn|(?:^|[^a-zäöüß])rechnen/, l: 'Mathe', ic: 'calculator', k: 'mathe' },
  { re: /englisch|english/, l: 'Englisch', ic: 'languages', k: 'en' },
  { re: /französisch|franzoesisch|french/, l: 'Französisch', ic: 'languages', k: 'fr' },
  { re: /spanisch/, l: 'Spanisch', ic: 'languages', k: 'es' },
  { re: /latein/, l: 'Latein', ic: 'landmark', k: 'lat' },
  { re: /deutsch|rechtschreibung|grammatik|wortarten|aufsatz/, l: 'Deutsch', ic: 'book-open', k: 'de' },
  { re: /sachunterricht|sachkunde|(?:^|[^a-zäöüß])hsu(?![a-zäöüß])|nawi/, l: 'Sachunterricht', ic: 'sprout', k: 'su' },
  { re: /biologie|(?:^|[^a-zäöüß])bio(?![a-zäöüß])/, l: 'Biologie', ic: 'microscope', k: 'su' },
  { re: /geschichte/, l: 'Geschichte', ic: 'landmark', k: 'su' },
  { re: /erdkunde|geographie|geografie/, l: 'Erdkunde', ic: 'globe', k: 'su' },
  { re: /physik/, l: 'Physik', ic: 'atom', k: 'su' },
  { re: /chemie/, l: 'Chemie', ic: 'flask-conical', k: 'su' },
  { re: /informatik/, l: 'Informatik', ic: 'laptop', k: 'su' },
  { re: /politik|sozialkunde|wirtschaft/, l: 'Politik', ic: 'landmark', k: 'su' },
  { re: /ethik/, l: 'Ethik', ic: 'heart-handshake', k: 'su' },
  { re: /religion/, l: 'Religion', ic: 'heart-handshake', k: 'su' },
  { re: /musik/, l: 'Musik', ic: 'music', k: 'mu' },
  { re: /(?:^|[^a-zäöüß])kunst(?![a-zäöüß])|kunstunterricht/, l: 'Kunst', ic: 'palette', k: 'ku' },
  { re: /(?:^|[^a-zäöüß])sport(?:unterricht)?(?![a-zäöüß])/, l: 'Sport', ic: 'volleyball', k: 'sp' },
];
const STK_SUBJ_TH = { mathe: 'himmel', de: 'indigo', en: 'koralle', fr: 'beere', es: 'sonne', lat: 'herbst', su: 'wald', mu: 'beere', ku: 'pastell', sp: 'ozean' };
const stKiSubj = (low) => STK_SUBJ.find((s) => s.re.test(low)) || null;

const STK_COL = [
  ['sw', 'schwarz-?\\s?wei(?:ß|ss)|schwarzwei(?:ß|ss)|druckfreundlich|tinte sparen|tintensparend|kopierfreundlich|ohne farben?|farblos|graustufen'],
  ['ozean', 'dunkelblau(?:e|en|er|es)?|marineblau(?:e|en)?|navy|ozean'],
  ['mint', 'türkis(?:e|en)?|tuerkis|petrol|mint(?:grün)?'],
  ['himmel', 'hellblau(?:e|en|er|es)?|blau(?:e|en|er|es|em)?|blue|himmelblau'],
  ['wald', 'dunkelgrün(?:e|en)?|grün(?:e|en|er|es|em)?|gruen(?:e|en|er|es)?|green'],
  ['sonne', 'gelb(?:e|en|er|es|em)?|orange(?:n)?|yellow|golden(?:e|en)?|gold'],
  ['koralle', 'rot(?:e|en|er|es|em)?|red|koralle'],
  ['beere', 'lila|violett(?:e|en)?|purple|beere|pink'],
  ['pastell', 'rosa|pastell(?:farben|töne|ig)?'],
  ['herbst', 'braun(?:e|en|er|es)?|herbstfarben|erdfarben'],
  ['schiefer', 'grau(?:e|en|er|es)?|schiefer|anthrazit'],
  ['indigo', 'indigo'],
];
const STK_COL_RE = STK_COL.map(([id, a]) => [id, stKiW(a)]);
const stKiColor = (low) => { const h = STK_COL_RE.find(([, re]) => re.test(low)); return h ? h[0] : ''; };
const stKiThemeL = (id) => (ST_THEMES.find((t) => t.id === id) || ST_THEMES[0]).l;

const STK_OCC = [
  { re: /weihnacht|advent|nikolaus/, l: 'Weihnachten', adj: 'Weihnachtliche', th: 'koralle', ic: ['tree-pine', 'star', 'gift', 'snowflake'] },
  { re: /ostern|osterhase|österlich|oesterlich/, l: 'Ostern', adj: 'Österliche', th: 'pastell', ic: ['egg', 'rabbit', 'flower', 'sprout'] },
  { re: /halloween|grusel/, l: 'Halloween', adj: 'Gruselige', th: 'sonne', ic: ['ghost', 'moon', 'star'] },
  { re: /fasching|karneval|fasnacht|fastnacht/, l: 'Fasching', adj: 'Bunte', th: 'beere', ic: ['party-popper', 'star', 'sparkles'] },
  { re: /herbst/, l: 'Herbst', adj: 'Herbstliche', th: 'herbst', ic: ['leaf', 'tree-deciduous', 'cloud-rain'] },
  { re: /winter|schnee/, l: 'Winter', adj: 'Winterliche', th: 'himmel', ic: ['snowflake', 'cloud-snow', 'mountain-snow'] },
  { re: /frühling|fruehling|frühjahr|fruehjahr/, l: 'Frühling', adj: 'Frühlingshafte', th: 'mint', ic: ['flower', 'sprout', 'bird', 'sun'] },
  { re: /sommerfest|schulfest|klassenfest|feier|party/, l: 'Fest', adj: 'Festliche', th: 'sonne', ic: ['party-popper', 'cake', 'music'] },
  { re: /sommer|ferien|urlaub|strand/, l: 'Sommer', adj: 'Sommerliche', th: 'sonne', ic: ['sun', 'sailboat', 'ice-cream-cone', 'shell'] },
  { re: /geburtstag/, l: 'Geburtstag', adj: 'Geburtstags-', th: 'koralle', ic: ['cake', 'gift', 'party-popper'] },
  { re: /einschulung|schulanfang|erster schultag|schultüte|schultuete/, l: 'Einschulung', adj: 'Fröhliche', th: 'himmel', ic: ['school', 'backpack', 'pencil', 'star'] },
  { re: /sportfest|bundesjugendspiele|sponsorenlauf|turnier|wettkampf|staffellauf|sporttag/, l: 'Sportfest', adj: 'Sportliche', th: 'ozean', ic: ['trophy', 'medal', 'volleyball'] },
  { re: /abschied|abschluss|zeugnis|entlassfeier/, l: 'Abschied', adj: 'Festliche', th: 'indigo', ic: ['graduation-cap', 'star', 'heart'] },
  { re: /muttertag|vatertag|valentin/, l: 'Herz', adj: 'Herzliche', th: 'koralle', ic: ['heart', 'flower'] },
  { re: /elternabend|elternsprechtag/, l: 'Elternabend', adj: 'Passende', th: 'ozean', ic: ['users', 'school'] },
  { re: /wandertag|ausflug|exkursion/, l: 'Ausflug', adj: 'Passende', th: 'wald', ic: ['footprints', 'map', 'trees', 'bus'] },
  { re: /klassenfahrt/, l: 'Klassenfahrt', adj: 'Passende', th: 'mint', ic: ['bus', 'backpack', 'tent', 'map'] },
];
const STK_TOPIC_IC = [
  [/igel/, 'paw-print'], [/fuchs|wolf|hund/, 'dog'], [/katze/, 'cat'], [/vogel|vögel|voegel|meise|amsel|specht|eule/, 'bird'], [/fisch|meer|ozean|wal(?![a-zäöüß])/, 'fish'],
  [/hase|kaninchen/, 'rabbit'], [/schildkröte|schildkroete/, 'turtle'], [/insekt|käfer|kaefer|ameise/, 'bug'], [/schnecke/, 'snail'], [/eichhörnchen|eichhoernchen/, 'squirrel'],
  [/schmetterling|raupe|biene/, 'flower'], [/tier|zoo|bauernhof/, 'paw-print'], [/wald|bäume|baeume|baum|pflanze/, 'trees'], [/blume|blüte|bluete|frühblüher/, 'flower-2'],
  [/wasser|kreislauf|fluss|regen/, 'droplet'], [/wetter/, 'cloud-sun'], [/sonnensystem|planet|weltall|weltraum|astronaut|rakete/, 'rocket'], [/mond|stern/, 'moon'],
  [/erde|kontinent|länder|laender|europa|deutschland/, 'earth'], [/karte|kompass/, 'compass'], [/körper|koerper|skelett|organ|sinne/, 'person-standing'],
  [/ernährung|ernaehrung|essen|obst|gemüse|gemuese|frühstück/, 'apple'], [/verkehr|fahrrad|straße|strasse/, 'bike'], [/einmaleins|rechn|plus|minus|mathe|zahl/, 'calculator'],
  [/uhr|zeit/, 'clock'], [/geld|euro|einkauf/, 'store'], [/geometrie|dreieck|kreis|winkel/, 'ruler'], [/buch|lesen|märchen|maerchen/, 'book-open'],
  [/gedicht|lied|musik|instrument/, 'music'], [/kunst|farbe|malen/, 'palette'], [/strom|energie|elektr/, 'zap'], [/magnet|experiment|versuch|chemie/, 'flask-conical'],
  [/computer|internet|medien/, 'laptop'], [/ritter|burg|mittelalter/, 'castle'], [/römer|roemer|antike|ägypt|aegypt/, 'landmark'], [/steinzeit|berg/, 'mountain'],
  [/freund|gefühl|gefuehl|streit|klassenrat/, 'heart-handshake'], [/sport|ball|spiel/, 'volleyball'], [/feuer|brand/, 'flame'], [/zahn|zähne|zaehne/, 'smile'],
  [/müll|muell|umwelt|recycl|klima/, 'leaf'], [/schule|klasse/, 'school'], [/sonne/, 'sun'], [/schnee|winter/, 'snowflake'], [/herbst|blatt/, 'leaf'],
];
const STK_KIND_IC = { arbeitsblatt: 'pencil', quiz: 'circle-help', vokabeln: 'languages', test: 'file-text', plakat: 'lightbulb', aushang: 'megaphone', einladung: 'party-popper', elternbrief: 'file-text', urkunde: 'trophy', lob: 'thumbs-up', packliste: 'backpack' };

// Aufgaben je Fach ({T} = Thema)
const STK_TASKS = {
  allg: [
    ['Was weißt du schon zum Thema {T}? Schreibe auf.', 'lines'],
    ['Lies den Text und markiere die wichtigsten Wörter.', 'lines'],
    ['Beantworte die Fragen in ganzen Sätzen.', 'lines'],
    ['Erkläre mit eigenen Worten.', 'lines'],
    ['Zeichne und beschrifte.', 'draw'],
    ['Richtig oder falsch? Kreuze an.', 'check'],
    ['Ordne die Begriffe richtig zu.', 'match'],
    ['Schreibe drei Fragen zum Thema {T} auf.', 'lines'],
    ['Fasse das Wichtigste in drei Sätzen zusammen.', 'lines'],
    ['Was hast du heute gelernt? Schreibe auf.', 'lines'],
  ],
  mathe: [
    ['Rechne aus.', 'grid'],
    ['Löse die Textaufgabe. Schreibe Frage, Rechnung und Antwort.', 'grid'],
    ['Schätze zuerst, dann rechne genau.', 'grid'],
    ['Setze die Zahlenfolge fort.', 'lines'],
    ['Finde den Fehler und rechne richtig.', 'grid'],
    ['Erkläre deinen Rechenweg.', 'lines'],
    ['Zeichne eine Skizze zur Aufgabe.', 'draw'],
    ['Richtig oder falsch? Kreuze an.', 'check'],
  ],
  de: [
    ['Lies den Text genau.', 'lines'],
    ['Unterstreiche alle Nomen rot und alle Verben blau.', 'lines'],
    ['Beantworte die Fragen zum Text in ganzen Sätzen.', 'lines'],
    ['Bilde Sätze mit den Wörtern.', 'lines'],
    ['Schreibe die Wörter richtig ab.', 'lines'],
    ['Schreibe eine eigene Geschichte zum Thema {T}.', 'lines'],
    ['Setze die fehlenden Buchstaben ein.', 'lines'],
    ['Male ein Bild zu deiner Geschichte.', 'draw'],
    ['Ordne die Wörter richtig zu.', 'match'],
  ],
  en: [
    ['Read the text about {T}.', 'lines'],
    ['Match the words.', 'match'],
    ['Write the words in English.', 'lines'],
    ['Answer the questions.', 'lines'],
    ['Fill in the gaps.', 'lines'],
    ['Write three sentences about {T}.', 'lines'],
    ['Draw and label.', 'draw'],
    ['True or false? Tick the box.', 'check'],
  ],
  ku: [
    ['Gestalte ein Bild zum Thema {T}.', 'draw'],
    ['Welche Farben hast du verwendet? Warum?', 'lines'],
    ['Skizziere deine Idee.', 'draw'],
    ['Beschreibe dein Kunstwerk.', 'lines'],
  ],
  mu: [
    ['Höre genau hin und beschreibe, was du hörst.', 'lines'],
    ['Welche Instrumente erkennst du? Kreuze an.', 'check'],
    ['Male, wie die Musik klingt.', 'draw'],
    ['Schreibe eine eigene Strophe.', 'lines'],
  ],
};
// Wortlisten nach Thema (für Wortsuche, Buchstabensalat, Vokabeln, Zuordnen, Packlisten)
const STK_WORDS = [
  [/igel|wald|waldtiere/, ['Igel', 'Fuchs', 'Hase', 'Eule', 'Reh', 'Dachs', 'Specht', 'Maus']],
  [/herbst/, ['Blatt', 'Kastanie', 'Drachen', 'Nebel', 'Apfel', 'Kürbis', 'Wind', 'Igel']],
  [/winter|schnee/, ['Schnee', 'Mütze', 'Schal', 'Eis', 'Schlitten', 'Flocke', 'Handschuh', 'Kälte']],
  [/weihnacht|advent/, ['Kerze', 'Stern', 'Engel', 'Geschenk', 'Tanne', 'Plätzchen', 'Krippe', 'Schnee']],
  [/ostern/, ['Hase', 'Ei', 'Nest', 'Küken', 'Korb', 'Tulpe', 'Lamm', 'Frühling']],
  [/frühling|fruehling/, ['Blume', 'Tulpe', 'Vogel', 'Nest', 'Sonne', 'Biene', 'Knospe', 'Regen']],
  [/sommer|ferien/, ['Sonne', 'Eis', 'Strand', 'Ferien', 'Sand', 'Wasser', 'Hitze', 'Urlaub']],
  [/körper|koerper/, ['Kopf', 'Arm', 'Bein', 'Hand', 'Fuß', 'Auge', 'Ohr', 'Nase']],
  [/obst|gemüse|gemuese|ernährung|ernaehrung|essen/, ['Apfel', 'Birne', 'Banane', 'Möhre', 'Gurke', 'Tomate', 'Kirsche', 'Traube']],
  [/farbe/, ['Rot', 'Blau', 'Gelb', 'Grün', 'Lila', 'Orange', 'Braun', 'Weiß']],
  [/wetter/, ['Sonne', 'Regen', 'Wind', 'Wolke', 'Gewitter', 'Schnee', 'Nebel', 'Hagel']],
  [/verkehr/, ['Ampel', 'Auto', 'Fahrrad', 'Bus', 'Helm', 'Zebrastreifen', 'Straße', 'Schild']],
  [/tier|zoo/, ['Hund', 'Katze', 'Pferd', 'Maus', 'Vogel', 'Fisch', 'Kuh', 'Schwein']],
  [/schule|klasse/, ['Schule', 'Freunde', 'Pause', 'Tafel', 'Rucksack', 'Lineal', 'Füller', 'Heft']],
];
const STK_PACK = [
  [/klassenfahrt|übernacht|uebernacht|jugendherberge|fahrt/, ['Bettwäsche oder Schlafsack', 'Handtuch', 'Zahnbürste und Zahnpasta', 'Duschgel und Shampoo', 'Schlafanzug', 'Wechselkleidung', 'Regenjacke', 'Feste Schuhe', 'Hausschuhe', 'Taschenlampe', 'Trinkflasche', 'Kuscheltier', 'Kopie der Krankenkassenkarte', 'Etwas Taschengeld']],
  [/schwimm/, ['Badesachen', 'Handtuch', 'Duschgel', 'Haarbürste', 'Badekappe', 'Schwimmbrille', 'Mütze (im Winter)', 'Getränk']],
  [/wandertag|ausflug|exkursion|wanderung/, ['Rucksack', 'Trinkflasche', 'Frühstück', 'Regenjacke', 'Feste Schuhe', 'Sonnenschutz', 'Kappe', 'Etwas Taschengeld']],
  [/sport/, ['Sportschuhe mit heller Sohle', 'Sporthose', 'T-Shirt', 'Trinkflasche', 'Haargummi', 'Handtuch']],
  [/./, ['Ranzen', 'Federmäppchen', 'Bleistifte', 'Buntstifte', 'Radiergummi', 'Anspitzer', 'Lineal', 'Schere', 'Kleber', 'Hefte', 'Hausschuhe', 'Sportbeutel']],
];
const STK_GAPS = [
  [/igel/, 'Der *Igel* ist ein kleines *Säugetier*. Auf seinem Rücken trägt er viele *Stacheln*. Igel sind *nachtaktiv* und schlafen tagsüber in einem Versteck aus *Laub*. Im Winter hält der Igel *Winterschlaf*.'],
  [/herbst/, 'Im *Herbst* werden die Tage kürzer und die Nächte *länger*. Die Blätter der Bäume färben sich *bunt* und fallen ab. Viele Vögel fliegen in den *Süden*. Das Eichhörnchen sammelt *Nüsse* für den Winter.'],
  [/wasser|kreislauf|regen/, 'Die *Sonne* erwärmt das Wasser in Meeren, Seen und Flüssen. Das Wasser *verdunstet* und steigt nach oben. Dort kühlt es ab und es bilden sich *Wolken*. Wenn die Tropfen zu schwer werden, fällt *Regen* auf die Erde. Das Wasser fließt in Bäche und *Flüsse* und zurück ins *Meer*.'],
  [/weihnacht|advent/, 'Im *Dezember* beginnt die *Adventszeit*. Jeden Sonntag zünden wir eine *Kerze* am Adventskranz an. Am 6. Dezember kommt der *Nikolaus*. An *Heiligabend* schmücken viele Familien einen *Tannenbaum*.'],
  [/frühling|fruehling/, 'Im *Frühling* wird es wieder *wärmer*. Die ersten *Blumen* blühen. Die *Vögel* kehren aus dem Süden zurück und bauen ihre *Nester*.'],
  [/./, 'In der *Pause* spielen wir auf dem *Schulhof*. Danach gehen wir zurück in die *Klasse*. Unsere Lehrerin schreibt an die *Tafel*. Wir holen unsere *Hefte* heraus und *schreiben* alles ab.'],
];
const STK_EX = ['Arbeitsblatt über Igel für Klasse 3, grün', 'Einladung zum Elternabend am 12.3. um 19 Uhr in der Aula', 'Urkunde für das Sportfest', 'Lernplakat zum Wasserkreislauf', 'Vokabeltest Englisch mit 12 Wörtern', 'Packliste für die Klassenfahrt', 'Quiz über Planeten, Klasse 4', 'Lobkarten, kindlich', 'Rechenblatt Plus und Minus bis 20'];
const STK_DEF = {
  arbeitsblatt: { l: 'Arbeitsblatt' }, quiz: { l: 'Quiz', th: 'beere' }, vokabeln: { l: 'Vokabeltest', th: 'koralle' }, test: { l: 'Klassenarbeit', th: 'schiefer' },
  plakat: { l: 'Lernplakat' }, aushang: { l: 'Aushang', th: 'ozean' }, einladung: { l: 'Einladung', th: 'koralle' }, elternbrief: { l: 'Elternbrief', th: 'indigo' },
  urkunde: { l: 'Urkunde', th: 'sonne' }, lob: { l: 'Lobkarten', th: 'sonne' }, packliste: { l: 'Packliste', th: 'mint' }, tpl: { l: 'Design' },
};

// ------------------------------------------------------------------ Anweisung verstehen
function stKiWords(raw) {
  const m1 = raw.match(/(?:wörter(?:n)?|woerter(?:n)?|begriffe(?:n)?|vokabeln|liste|sachen|dinge(?:n)?|gegenstände(?:n)?)\s*(?:wie|:)\s*(.+)$/i);
  const m3 = raw.match(/(?:mit(?: den (?:wörtern|woertern|begriffen))?|:)\s+((?:[A-Za-zÄÖÜäöüß-]+\s*,\s*)+[A-Za-zÄÖÜäöüß-]+(?:\s+(?:und|&)\s+[A-Za-zÄÖÜäöüß-]+)?)/);
  const m2 = raw.match(/:\s*([^:]+)$/);
  const s = (m1 && m1[1]) || (m3 && m3[1]) || (m2 && /,/.test(m2[1]) && m2[1]) || '';
  if (!s) return [];
  return [...new Set(s.split(/\s*(?:,|;|\sund\s|&|\n|\s-\s|\/)\s*/).map((w) => w.split(/\s+(?:in|für|fuer|mit|als|bitte|klasse)\s+/i)[0].replace(/[.!?„“"”]+/g, '').trim()).filter((w) => w.length >= 2 && w.length <= 30 && !/^\d+$/.test(w)))].slice(0, 24);
}
const STK_STOP = new Set(['für', 'fuer', 'mit', 'ohne', 'in', 'im', 'als', 'auf', 'klasse', 'klassen', 'klassenstufe', 'stufe', 'jahrgang', 'jahrgangsstufe', 'am', 'um', 'bis', 'ab', 'quer', 'querformat', 'hochformat', 'hoch', 'a4', 'a5', 'bitte', 'und', 'sowie', 'farbe', 'farben', 'farbwelt', 'thema', 'design', 'seite', 'seiten', 'blatt', 'vorlage', 'layout', 'kindlich', 'schlicht', 'modern', 'bunt', 'bunte', 'elegant', 'lustig', 'einfach', 'schön', 'schöne', 'schoen', 'groß', 'große', 'gross', 'kurz', 'kurze', 'neu', 'neues', 'druckfreundlich', 'verspielt', 'fröhlich', 'mal', 'dazu', 'wo', 'wann', 'damit', 'damit', 'machen', 'mach', 'erstellen', 'erstelle', 'gestalten']);
const STK_ART = /^(?:der|die|das|den|dem|des|ein|eine|einen|einem|einer|unsere?[nmrs]?|meine?[nmrs]?|unser)$/i;
// Wörter am Anfang, die nie das Thema sind („zum Thema …“, „über …“)
const STK_LEAD = /^(?:zum|zur|zu|über|ueber|von|vom|beim|rund|thema|themen)$/;
// Reine Fachnamen sind kein Thema – „Bruchrechnen“ oder „Grammatik“ schon
const STK_SUBJ_WORD = /^(?:mathe|mathematik|englisch|english|französisch|franzoesisch|french|spanisch|latein|deutsch|sachunterricht|sachkunde|hsu|nawi|biologie|bio|geschichte|erdkunde|geographie|geografie|physik|chemie|informatik|politik|sozialkunde|wirtschaft|ethik|religion|musik|kunst|sport)(?:unterricht)?$/;
function stKiCleanTopic(s, I) {
  const words = String(s || '').replace(/[„“"”«»]/g, '').trim().split(/\s+/);
  let out = [];
  for (const w0 of words) {
    const w = w0.replace(/[.,;:!?]+$/, '');
    const lw = w.toLowerCase();
    if (!out.length && w && (STK_ART.test(w) || STK_LEAD.test(lw))) continue;
    if (!w || STK_STOP.has(lw) || /^\d/.test(w) || stKiColor(lw) || STK_NUMW[lw]) break;
    out.push(w);
    if (out.length >= 5 || /[.,;:!?]$/.test(w0)) break;
  }
  // „Mathe Bruchrechnen“ → „Bruchrechnen“
  while (out.length > 1 && STK_SUBJ_WORD.test(out[0].toLowerCase())) out = out.slice(1);
  const t = out.join(' ');
  if (!t || t.length < 2) return '';
  const generic = (w) => STK_SUBJ_WORD.test(w) || STK_KINDS.some((k) => k.re.test(w));
  if (t.toLowerCase().split(' ').every(generic)) return '';
  return stKiTitleCase(t);
}
function stKiTopic(raw, low, I) {
  const res = [/(?:zum|zur)\s+thema\s+([^,.;:!?„“"”]+)/gi, /thema\s*[:=]?\s*[„"']?([^,.;:!?„“"”]+)/gi, /(?:^|\s)(?:über|ueber|rund um|zu den|zu der|zu dem|zum|zur|zu|beim|bei der|für die|für den|für das|fuer die|fuer den|fuer das)\s+([^,.;:!?„“"”]+)/gi];
  for (const re of res) {
    let m;
    while ((m = re.exec(raw))) { const t = stKiCleanTopic(m[1], I); if (t) return t; }
  }
  // ohne Verhältniswort: „Lernplakat Wasserkreislauf“
  if (I.kind) {
    const km = low.match(I.kind.re);
    if (km) {
      let i = km.index + km[0].length;
      while (i < raw.length && /[A-Za-zÄÖÜäöüß-]/.test(raw[i])) i++;
      const t = stKiCleanTopic(raw.slice(i).replace(/^[\s:–-]+/, ''), I);
      if (t) return t;
    }
  }
  return '';
}
function stKiParse(text) {
  // „AB“ (groß geschrieben) ist unter Lehrkräften das Arbeitsblatt – „ab“ klein bleibt „ab 8 Uhr“
  const raw = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 600).replace(/(^|[\s(])AB(?=$|[\s,.:;!?)])/g, '$1Arbeitsblatt');
  const low = stKiLow(raw);
  const I = { raw, low, opts: {}, style: {}, words: [] };
  const q = raw.match(/[„“"«»]([^„“"”«»]{2,80})[“”"«»]/) || raw.match(/(?:^|\s)'([^']{2,80})'/);
  I.title = q ? q[1].trim() : '';
  if (!I.title) { const tm = raw.match(/(?:titel|überschrift|ueberschrift)\s*(?::|=|soll|lautet|heißt|heisst)\s*(?:sein\s+|lauten\s+|heißen\s+|heissen\s+)?([^,.;!?]{2,60})/i); if (tm) I.title = tm[1].trim(); }
  I.explicit = stKiKind(low);
  I.kind = I.explicit || STK_KINDS.find((k) => k.id === 'arbeitsblatt');
  I.subject = stKiSubj(low);
  let m = low.match(/(?:klassenstufe|klasse|jahrgangsstufe|jahrgang|stufe|jg\.?)\s*(\d{1,2})\s*([a-f])?(?![a-zäöüß\d])/) || low.match(/(\d{1,2})\.\s*(?:klasse|schuljahr)/);
  if (m) { I.grade = +m[1]; if (m[2]) I.cls = m[1] + m[2]; }
  if (!I.grade) { m = low.match(/(?:^|[^a-zäöüß\d.:])(\d{1,2})([a-f])(?![a-zäöüß\d])/); if (m && +m[1] >= 1 && +m[1] <= 13) { I.grade = +m[1]; I.cls = m[1] + m[2]; } }
  if (!I.grade) { const w = { 'erstkläss': 1, 'zweitkläss': 2, 'drittkläss': 3, 'viertkläss': 4, 'fünftkläss': 5 }; Object.keys(w).forEach((k) => { if (low.includes(k)) I.grade = w[k]; }); }
  if (!I.grade && /grundschul/.test(low)) I.grade = 3;
  if (!(I.grade >= 1 && I.grade <= 13)) I.grade = 0;
  if (/querformat|(?:^|[^a-zäöüß])quer(?![a-zäöüß])|landscape/.test(low)) I.land = true;
  else if (/hochformat/.test(low)) I.land = false;
  I.a5 = /(?:^|[^a-z0-9])a5(?![0-9])/.test(low);
  const fw = low.match(/farbwelt\s+([a-zäöü-]+)/);
  const ft = fw && ST_THEMES.find((t) => t.id === fw[1] || t.l.toLowerCase() === fw[1]);
  I.th = ft ? ft.id : stKiColor(low);
  I.style.kids = /kindlich|verspielt|lustig|kindgerecht|für kinder|fuer kinder|niedlich|süß|suess/.test(low);
  I.style.plain = /schlicht|minimal|einfach gehalten|seriös|serioes|sachlich|dezent|ruhig|nüchtern|nuechtern/.test(low);
  I.style.modern = /modern|stylisch|cool/.test(low);
  I.style.serif = /elegant|edel|festlich|vornehm|klassisch/.test(low);
  I.style.hand = /handschrift|handgeschrieben|schreibschrift/.test(low);
  I.style.display = /plakativ|auffällig|auffaellig|knallig|riesig/.test(low);
  I.style.bunt = /bunt|farbenfroh|fröhlich|froehlich/.test(low);
  I.occ = STK_OCC.find((o) => o.re.test(low)) || null;
  const o = I.opts;
  if (/ohne nam|keine namen|kein name/.test(low)) o.name = false; else if (/nam(?:e|ens|en)\s*(?:zeile|feld)|namenszeile|mit name/.test(low)) o.name = true;
  if (/ohne (?:punkte|bewertung|note)/.test(low)) o.points = false; else if (/punkte(?!raster)|bewertung|benotung|(?:^|[^a-zäöüß])noten?(?![a-zäöüß])/.test(low)) o.points = true;
  if (/ohne smiley/.test(low)) o.smileys = false; else if (/smiley|selbsteinschätzung|selbsteinschaetzung|wie gut (?:kannst|konntest|kann)/.test(low)) o.smileys = true;
  if (/malfeld|zeichenfeld|zum malen|zum zeichnen|bild malen|(?:^|\s)malen(?![a-zäöüß])|zeichne/.test(low)) o.draw = true;
  if (/kariert|(?:^|[^a-zäöüß])karo|rechenkästchen|rechenkaestchen/.test(low)) o.area = 'grid'; else if (/lineatur|schreibschrift|schönschrift|schoenschrift/.test(low)) o.area = 'school'; else if (/linien|liniert/.test(low)) o.area = 'lines';
  if (/ohne lösung|ohne loesung/.test(low)) o.sol = false; else if (/lösung|loesung/.test(low)) o.sol = true;
  if (/klassensatz|\{name\}|platzhalter|für jedes kind|fuer jedes kind|namen der kinder|mit den namen/.test(low)) o.ph = true;
  I.n = stKiCount(low, 'aufgaben?|fragen?|übungen|uebungen|rechenaufgaben|wörtern?|woertern?|vokabeln|begriffe|karten|kärtchen|kaertchen|lobkarten|stationen|mauern|zahlenmauern|sätzen?|saetzen?|sachen|dinge|gegenstände|teile');
  I.words = stKiWords(raw);
  // Datum, Uhrzeit, Ort, Person
  const MON = 'januar|februar|märz|maerz|april|mai|juni|juli|august|september|oktober|november|dezember';
  const WD = 'montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag';
  let dm = raw.match(new RegExp(`(?:(${WD}),?\\s*)?(?:den\\s+)?(\\d{1,2})\\.\\s?(\\d{1,2})\\.(\\d{4}|\\d{2}(?!\\d))?`, 'i'));
  if (dm && +dm[3] <= 12 && +dm[2] <= 31) I.date = `${dm[1] ? stKiTitleCase(dm[1]) + ', ' : ''}${dm[2].padStart(2, '0')}.${dm[3].padStart(2, '0')}.${dm[4] ? (dm[4].length === 2 ? '20' + dm[4] : dm[4]) : ''}`;
  else {
    dm = raw.match(new RegExp(`(?:(${WD}),?\\s*)?(?:den\\s+)?(\\d{1,2})\\.?\\s+(${MON})(?:\\s+(\\d{4}))?`, 'i'));
    if (dm) I.date = `${dm[1] ? stKiTitleCase(dm[1]) + ', ' : ''}${+dm[2]}. ${stKiTitleCase(dm[3].replace('maerz', 'märz'))}${dm[4] ? ' ' + dm[4] : ''}`;
    else { const wd = raw.match(new RegExp(`(${WD})`, 'i')); if (wd) I.date = stKiTitleCase(wd[1]); }
  }
  const tmm = low.match(/(\d{1,2})(?:[:.](\d{2}))?\s*uhr/) || low.match(/um\s+(\d{1,2})[:.](\d{2})/);
  if (tmm && +tmm[1] < 24) I.time = `${tmm[1].padStart(2, '0')}:${tmm[2] || '00'} Uhr`;
  const pl = raw.match(/(?:\bin der|\bin dem|\bim|\bin|\bauf dem|\bort:?)\s+((?:aula|turnhalle|sporthalle|mensa|schulhof|bibliothek|bücherei|buecherei|klassenraum|klassenzimmer|raum\s*[A-Za-z0-9.-]+|musikraum|forum|cafeteria|schulgarten|stadtpark|park|museum|kino|theater|zoo|schwimmbad|hallenbad|freibad|gemeindehaus|jugendherberge)(?:\s+\d[\w.-]*)?)/i);
  if (pl) I.place = stKiTitleCase(pl[1]);
  const NOUN = /(?:ung|heit|keit|schaft|tion|nis|tum|lauf|fest|spiel|spiele|arbeit|leistung|platz|woche|tag|nahme|einsatz|hilfe|fleiß|fleiss|engagement|klasse|eltern|kinder|schüler|schueler|team|gruppe|mathe|deutsch|englisch|sport|musik|kunst|schule|lesen|rechnen)$/i;
  const pm = raw.match(/(?:für|fuer|an)\s+([A-ZÄÖÜ][a-zäöüß]+(?:\s+[A-ZÄÖÜ][a-zäöüß]+)?)/);
  if (pm && !NOUN.test(pm[1].split(' ')[0]) && !stKiSubj(pm[1].toLowerCase()) && !STK_KINDS.some((k) => k.re.test(pm[1].toLowerCase()))) I.who = pm[1];
  const rm = raw.match(/(?:für|fuer)\s+((?:den|die|das|eine?n?|tolle|super|besondere|hervorragende|großartige|erfolgreiche|seine|ihre|deine|sehr gute|gute|fleißige|fleissige|tollen|besonderen|großartigen)\s[^.!?;]+)/i);
  if (rm && (/leistung|einsatz|mitarbeit|engagement|hilfe|fleiß|fleiss|teilnahme|sieg|platz|erfolg|lesen|rechnen|schreiben|verhalten|arbeit|idee|mut|fortschritt|ordnung|pünktlich|freundlich|ergebnis|durchhalte|zusammenarbeit/i.test(rm[1]) || rm[1].trim().split(/\s+/).length >= 4)) I.reason = 'für ' + rm[1].split(/\s+(?:in|mit)\s+(?:blau|grün|rot|gelb|lila|orange|rosa|grau|schwarz|gold|farbe|einem|einer)/i)[0].replace(/[,]\s.*$/, '').trim();
  I.topic = stKiTopic(raw, low, I);
  // Kurze Eingabe ohne Art („Igel“, „Wasserkreislauf Klasse 4“): der Text selbst ist das Thema
  if (!I.topic && !I.explicit && raw.split(/\s+/).length <= 5) I.topic = stKiCleanTopic(raw.replace(/[„“"”']/g, ''), I);
  return I;
}
function stKiWordList(I) {
  const s = stKiLow((I.topic || '') + ' ' + (I.occ ? I.occ.l : ''));
  const hit = STK_WORDS.find(([re]) => re.test(s));
  return hit ? hit[1].slice() : [];
}
function stKiTopicIcon(I, kid) {
  const s = stKiLow(I.topic || '');
  const t = s && STK_TOPIC_IC.find(([re]) => re.test(s));
  return stKiIc(t ? t[1] : '') || (I.occ ? stKiIc(I.occ.ic[0]) : '') || (I.subject ? stKiIc(I.subject.ic) : '') || stKiIc(STK_KIND_IC[kid] || '') || 'sparkles';
}

// ------------------------------------------------------------------ Bausteine für Layouts
function stKiCtx(I, seed, kid, fmtO) {
  const rnd = stKiRng(seed);
  const def = STK_DEF[kid] || STK_DEF.arbeitsblatt;
  const land = I.land === true || (I.land !== false && !!def.land);
  const fmt = ST_FMT[fmtO] ? fmtO : (I.a5 ? 'a5' : 'a4') + (land ? 'l' : 'p');
  const f = ST_FMT[fmt];
  const M = f.w < 160 ? 10 : 15;
  const k = f.w < 160 ? 0.84 : 1;
  const young = I.grade > 0 && I.grade <= 2;
  const kids = I.style.kids || young;
  let th = I.th || (I.occ && I.occ.th) || '';
  if (!th && I.subject && rnd() < 0.65) th = STK_SUBJ_TH[I.subject.k];
  if (!th && def.th && rnd() < 0.7) th = def.th;
  if (!th) th = stKiPick(rnd, I.style.plain ? ['schiefer', 'indigo', 'ozean'] : ['indigo', 'ozean', 'wald', 'himmel', 'mint', 'beere', 'koralle']);
  if (I.style.bunt && !I.th && ['schiefer', 'sw'].includes(th)) th = 'koralle';
  const variant = I.style.modern ? 'band' : I.style.plain ? stKiPick(rnd, ['classic', 'center']) : I.style.serif ? 'center' : kids ? stKiPick(rnd, ['card', 'card', 'band']) : stKiPick(rnd, ['classic', 'band', 'card', 'center']);
  const titleFF = I.style.hand ? 'hand' : I.style.serif ? 'serif' : I.style.display ? 'display' : kids || (I.grade > 0 && I.grade <= 4) ? 'round' : 'sans';
  const bodyFF = kids ? 'round' : 'sans';
  const topic = I.topic || '';
  const title = I.title || topic || def.l;
  const chip = [I.subject ? I.subject.l : '', I.cls ? 'Klasse ' + I.cls : I.grade ? 'Klasse ' + I.grade : ''].filter(Boolean).join(' · ');
  return { I, rnd, seed, kid, fmt, f, M, W: f.w - 2 * M, k, young, kids, th, variant, titleFF, bodyFF, topic, title, chip, ic: stKiTopicIcon(I, kid), notes: [], done: [] };
}
// Geschätzte Höhe eines Textes in mm (wird danach genau nachgemessen)
function stKiEst(tx, fs, w, lh = 1.3) {
  const cpl = Math.max(8, w / (fs * 0.19));
  const lines = String(tx).split('\n').reduce((n, p) => n + Math.max(1, Math.ceil(p.length / cpl)), 0);
  return stR(lines * fs * 0.3528 * lh + 1.2);
}
function stKiNameRow(c, y, ph, parts) {
  const els = ttName(c.M, y, c.W, { fs: 10 * c.k, parts });
  if (ph && els[1] && els[1].t === 'line') els.push(TT.t(els[1].x1 + 1, y - 0.6, els[1].x2 - els[1].x1 - 2, 6, '{Name}', { fs: 11 * c.k, fw: 650, c: '@a' }));
  return els;
}
// Kopfbereich in vier Stilen
function stKiHead(c, o = {}) {
  const { f, M, W, k } = c;
  const title = o.title || c.title;
  const tl = title.length;
  const fsT = Math.round((o.fs || (tl > 30 ? 18 : tl > 22 ? 21 : 25)) * k * 2) / 2;
  const ff = o.ff || c.titleFF;
  const fw = ff === 'display' ? 900 : ff === 'hand' ? 700 : 800;
  const chip = o.chip != null ? o.chip : c.chip;
  const sub = o.sub || '';
  const v = o.variant || c.variant;
  const els = [];
  let y;
  if (v === 'band') {
    const H = stR((sub && chip ? 34 : 30) * k);
    els.push(TT.rect(0, 0, f.w, H));
    els.push(TT.t(M, 7.5 * k, W - 26 * k, 13 * k, title, { fs: fsT, fw, ff, c: '@w', lh: 1.1 }));
    const l2 = [chip, sub].filter(Boolean).join(' · ');
    if (l2) els.push(TT.t(M, 21 * k, W - 26 * k, 6.5 * k, l2, { fs: 10.5 * k, c: '@w', o: 0.92 }));
    els.push(TT.ic(c.ic, f.w - M - 19 * k, (H - 19 * k) / 2, 19 * k, { c: '@w', sw: 1.6 }));
    y = H + 7;
  } else if (v === 'card') {
    const H = stR(27 * k);
    els.push(TT.box(M, 9, W, H, { fill: '@as', rad: 5 }));
    els.push(TT.circ(M + 5 * k, 9 + (H - 17 * k) / 2, 17 * k, { fill: '@a' }));
    els.push(TT.ic(c.ic, M + 8.5 * k, 9 + (H - 17 * k) / 2 + 3.5 * k, 10 * k, { c: '@w', sw: 2 }));
    const tx = M + 27 * k, tw = W - 27 * k - 5;
    const l2 = [chip, sub].filter(Boolean).join(' · ');
    els.push(TT.t(tx, 9 + (l2 ? 4.5 : 8) * k, tw, 11 * k, title, { fs: Math.min(fsT, 22 * k), fw, ff, c: '@i', lh: 1.1 }));
    if (l2) els.push(TT.t(tx, 9 + 16.5 * k, tw, 6 * k, l2, { fs: 10 * k, c: '@a', fw: 650 }));
    y = 9 + H + 6;
  } else if (v === 'center') {
    els.push(TT.t(M, 12, W, 13 * k, title, { fs: fsT, fw, ff, al: 'center', c: '@i', lh: 1.1 }));
    els.push(TT.rect(f.w / 2 - 15, 12 + 15 * k, 30, 1.5, { sh: 'round', rad: 0.75 }));
    const l2 = [chip, sub].filter(Boolean).join(' · ');
    y = 12 + 19 * k;
    if (l2) { els.push(TT.t(M, y, W, 6 * k, l2, { fs: 10.5 * k, c: '@m', al: 'center' })); y += 8 * k; }
    y += 3;
  } else {
    const cw = chip ? stR(Math.min(64, Math.max(30, chip.length * 2.05 + 9)) * k) : 0;
    els.push(TT.t(M, 12, W - (cw ? cw + 4 : 0), 13 * k, title, { fs: fsT, fw, ff, c: '@i', lh: 1.1 }));
    if (cw) els.push(TT.sh('round', M + W - cw, 14, cw, 9 * k, { fill: '@as', tx: chip, fs: 9.5 * k, fw: 700, c: '@a', pad: 1, rad: 4.5 }));
    els.push(TT.rect(M, 12 + 15 * k, 26, 1.6, { sh: 'round', rad: 0.8 }));
    y = 12 + 21 * k;
    if (sub) { els.push(TT.t(M, y - 1.5, W, 6 * k, sub, { fs: 10.5 * k, c: '@m' })); y += 8 * k; }
  }
  if (o.name !== false) { els.push(...stKiNameRow(c, y, o.ph, o.nameParts)); y += 12; }
  return { els, y: stR(y) };
}
// Fußzeile: Smileys oder „Viel Erfolg!“, rechts Punkte – unten bleibt Platz für das Wasserzeichen
function stKiFoot(c, o = {}) {
  const { f, M, W, I, k } = c;
  const smile = I.opts.smileys === true || (I.opts.smileys !== false && o.smileys !== false && c.young);
  const points = I.opts.points === true || (I.opts.points !== false && !!o.points);
  const h = 18;
  const y = f.h - 14 - h;
  const els = [];
  if (smile) els.push(TT.t(M, y + 1, 62, 6, 'So gut konnte ich das:', { fs: 10 * k, fw: 650, c: '@m' }), ...ttFaces(M, y + 7.5, 9 * k));
  else if (!I.style.plain && o.wish !== false) els.push(TT.ic(c.kids ? 'clover' : 'sparkles', M, y + 7, 8 * k, { c: '@b', sw: 1.8 }), TT.t(M + 10 * k, y + 7.5, 70, 8, I.subject && I.subject.k === 'en' ? 'Good luck!' : 'Viel Erfolg!', { fs: 13 * k, ff: 'hand', c: '@a' }));
  if (points) els.push(TT.t(M + W - 58 * k, y + 1, 58 * k, 16, o.pointsTx || 'Punkte: ____ / ____\nNote: ____', { fs: 10 * k, fw: 600, bg: '@s', pad: 3, rad: 2, lh: 1.5 }));
  return { els, h: els.length ? h + 4 : 0, smile, points };
}
// Antwortfelder
function stKiArea(c, type, x, y, w, h) {
  const k = c.k;
  switch (type) {
    case 'grid': return [{ t: 'ruled', x, y, w, h, kind: 'grid', gap: 5, c: '#b9c4d6', sw: 0.2, bw: 0.4, bc: '@l' }];
    case 'draw': return [TT.box(x, y, w, h, { fill: '', stroke: '@l', sw: 0.5, dash: 'dash', rad: 4 })];
    case 'school': return [TT.ru(x, y, w, h, { kind: 'school', gap: c.young ? 4.5 : 3.6 })];
    case 'check': {
      const rows = stKiClamp(Math.floor(h / 9) - 1, 2, 5);
      const rh = Math.min(9, h / (rows + 1));
      return [TT.tb(x, y, w, stR(rh * (rows + 1)), [['Aussage', 'richtig', 'falsch'], ...TT.rows(rows, 3)], { cw: [5, 1, 1], fs: 10 * k, ca: ['left', 'center', 'center'], zebra: true })];
    }
    case 'match': {
      const rows = stKiClamp(Math.floor((h + 3) / 11), 2, 5);
      const bw = stR(w * 0.36), rh = 8;
      const g = Math.min(5, Math.max(2, (h - rows * rh) / Math.max(1, rows - 1)));
      const words = c.words || [];
      const out = [];
      for (let i = 0; i < rows; i++) {
        const yy = stR(y + i * (rh + g));
        out.push(TT.box(x, yy, bw, rh, { fill: '@w', stroke: '@l', sw: 0.4, rad: 2, tx: words[i] || '', fs: 10.5 * k, c: '@i', pad: 1 }));
        out.push(TT.circ(x + bw + 2, yy + rh / 2 - 1.2, 2.4, { fill: '@a' }));
        out.push(TT.circ(x + w - bw - 4.4, yy + rh / 2 - 1.2, 2.4, { fill: '@a' }));
        out.push(TT.box(x + w - bw, yy, bw, rh, { fill: '@w', stroke: '@l', sw: 0.4, rad: 2 }));
      }
      return out;
    }
    default: return [TT.ru(x, y, w, h, { gap: c.young ? 11 : c.kids ? 10 : 9 })];
  }
}
function stKiMaxPages() { return Studio.pro() ? 8 : ST_FREE_PAGES; }

// ------------------------------------------------------------------ Layouts
const STK_BUILD = {};
STK_BUILD.arbeitsblatt = (c, o = {}) => {
  const { I, f, M, W, k } = c;
  const sk = I.subject && STK_TASKS[I.subject.k] ? I.subject.k : 'allg';
  const pool = STK_TASKS[sk].filter(([t]) => c.topic || !t.includes('{T}'));
  const n = stKiClamp(I.n || (o.test ? 5 : c.young ? 3 : 4), 1, 16);
  let order = stKiMix(c.rnd, pool);
  if (I.opts.draw) order = [...order.filter((x) => x[1] === 'draw'), ...order.filter((x) => x[1] !== 'draw')];
  let list = order.slice();
  while (list.length < n) list = list.concat(stKiMix(c.rnd, pool));
  c.words = I.words.length ? I.words : stKiWordList(I);
  const tasks = list.slice(0, n).map(([t, ty], j) => {
    let typ = ty;
    if (typ === 'lines' && (I.opts.area || c.young)) typ = I.opts.area || 'school';
    if (o.test && typ === 'draw') typ = 'lines';
    return { n: j + 1, tx: t.replace(/\{T\}/g, c.topic), ty: typ };
  });
  const title = I.title || (o.test ? (c.topic ? `Klassenarbeit: ${c.topic}` : 'Klassenarbeit') : c.title);
  const head = stKiHead(c, { title, name: I.opts.name !== false, ph: I.opts.ph });
  let foot;
  if (o.test) {
    const cells = [['Aufgabe', ...tasks.map((t) => String(t.n)), 'Gesamt'], ['Punkte', ...tasks.map(() => ''), '']];
    const y0 = f.h - 14 - 30;
    foot = { h: 34, els: [TT.tb(M, y0, W, 14, cells, { cw: [2, ...tasks.map(() => 1), 1.6], fs: 9.5 * k, ca: ['left', ...tasks.map(() => 'center'), 'center'] }),
      TT.t(M, y0 + 18, 50, 7, 'Note: ________', { fs: 11 * k, fw: 700 }), TT.ln(M + W - 92, y0 + 24, M + W, y0 + 24, { c: '@i' }), TT.t(M + W - 92, y0 + 25, 92, 5, 'Unterschrift Erziehungsberechtigte', { fs: 8 * k, c: '@m' })] };
  } else foot = stKiFoot(c, { points: false });
  const tfs = (c.young ? 14 : 12) * k;
  const pw = o.test ? 22 : 0;
  const tw = W - 12 * k - pw;
  const gap = 6, minA = c.young ? 26 : 20;
  const pages = [];
  let i = 0;
  while (i < tasks.length && pages.length < stKiMaxPages()) {
    const first = !pages.length;
    const top = first ? head.y + 3 : 15;
    const bottom = f.h - 14 - foot.h;
    let m = 0, used = 0;
    for (let j = i; j < tasks.length; j++) { const hh = stKiEst(tasks[j].tx, tfs, tw) + 3 + minA + gap; if (used + hh > bottom - top + gap) break; used += hh; m++; }
    m = Math.max(1, m);
    const part = tasks.slice(i, i + m);
    const th = part.map((t) => stKiEst(t.tx, tfs, tw));
    const free = bottom - top + gap - th.reduce((a, b) => a + b + 3 + gap, 0);
    const per = stKiClamp(free / part.length, minA, c.young ? 120 : 95);
    const els = first ? head.els.slice() : [];
    let y = top;
    part.forEach((t, j) => {
      els.push(TT.num(M, y, t.n, { w: 9 * k, h: 9 * k, fs: 12 * k, kt: t.n }), TT.t(M + 12 * k, y + 0.9, tw, th[j], t.tx, { fs: tfs, fw: 600, ff: c.bodyFF, kt: t.n }));
      if (o.test) els.push(TT.t(M + W - pw, y + 1.4, pw, 6, '___ / 4 P.', { fs: 9 * k, c: '@m', al: 'right', kt: t.n }));
      stKiArea(c, t.ty, M + 12 * k, stR(y + th[j] + 3), W - 12 * k, stR(per)).forEach((e) => { e.kt = t.n; els.push(e); });
      y += th[j] + 3 + per + gap;
    });
    pages.push({ els });
    i += m;
  }
  if (i < tasks.length) c.notes.push(`Es passen nicht alle ${tasks.length} Aufgaben auf ${plural(pages.length, 'Seite', 'Seiten')}${Studio.pro() ? '' : ' – mit Schulplan Pro kannst du mehr Seiten nutzen'}.`);
  pages[pages.length - 1].els.push(...foot.els);
  c.done.push(`${o.test ? 'Klassenarbeit' : 'Arbeitsblatt'} „${title}“ mit ${plural(Math.min(i, tasks.length), 'Aufgabe', 'Aufgaben')}`);
  if (tasks.some((t) => t.ty === 'draw')) c.done.push('Malfeld');
  if (foot.smile) c.done.push('Smileys zur Selbsteinschätzung');
  if (o.test) c.done.push('Punktetabelle, Note und Unterschrift');
  return { name: title, pages };
};
STK_BUILD.test = (c) => STK_BUILD.arbeitsblatt(c, { test: true });
STK_BUILD.quiz = (c) => {
  const { I, f, M, W, k } = c;
  const n = stKiClamp(I.n || 6, 2, 16);
  const title = I.title || (c.topic ? `Quiz: ${c.topic}` : 'Quiz');
  const head = stKiHead(c, { title, sub: 'Kreuze die richtige Antwort an.', name: I.opts.name !== false, ph: I.opts.ph });
  const fy = f.h - 14 - 16;
  const foot = [TT.ic('trophy', M, fy, 8 * k, { c: '@b', sw: 1.8 }), TT.t(M + 10 * k, fy + 1, 100, 7, `Richtige Antworten: ____ von ${n}`, { fs: 11 * k, fw: 650, c: '@a' })];
  const cols = f.w > f.h || n > 6 ? 2 : 1;
  const colW = (W - (cols - 1) * 8) / cols;
  const bh = (9 + 3 * 6.4 + 7) * k;
  const pages = [];
  let q = 0;
  while (q < n && pages.length < stKiMaxPages()) {
    const top = pages.length ? 15 : head.y + 3, bottom = fy - 4;
    const rows = Math.max(1, Math.floor((bottom - top) / bh));
    const els = pages.length ? [] : head.els.slice();
    for (let j = 0; j < rows * cols && q < n; j++, q++) {
      const col = Math.floor(j / rows), row = j % rows;
      const x = M + col * (colW + 8), y = top + row * bh;
      els.push(TT.num(x, y, q + 1, { w: 8 * k, h: 8 * k, fs: 11 * k, kt: q + 1 }));
      els.push(TT.t(x + 11 * k, y + 0.6, colW - 11 * k, 7 * k, `Frage ${q + 1}: Hier steht deine Frage.`, { fs: 11 * k, fw: 650, ff: c.bodyFF, kt: q + 1 }));
      els.push(TT.t(x + 11 * k, y + 9 * k, colW - 11 * k, 3 * 6.4 * k, 'Antwort A\nAntwort B\nAntwort C', { fs: 10.5 * k, ls: 'check', lh: 1.6, ff: c.bodyFF, kt: q + 1 }));
    }
    pages.push({ els });
  }
  pages[pages.length - 1].els.push(...foot);
  c.done.push(`Quiz „${title}“ mit ${plural(q, 'Frage', 'Fragen')} zum Ankreuzen`);
  return { name: title, pages };
};
STK_BUILD.vokabeln = (c) => {
  const { I, f, M, W, k } = c;
  const L = { en: 'Englisch', fr: 'Französisch', es: 'Spanisch', lat: 'Latein' }[I.subject && I.subject.k] || 'Englisch';
  const title = I.title || (c.topic ? `Vokabeltest: ${c.topic}` : 'Vokabeltest');
  const chip = [L, I.cls ? 'Klasse ' + I.cls : I.grade ? 'Klasse ' + I.grade : ''].filter(Boolean).join(' · ');
  const head = stKiHead(c, { title, chip, sub: 'Übersetze die Wörter.', name: I.opts.name !== false, ph: I.opts.ph });
  const top = head.y + 3, bottom = f.h - 14 - 24;
  let n = stKiClamp(I.n || 12, 4, 30);
  const rowsFit = Math.floor((bottom - top) / 7.6) - 1;
  if (n > rowsFit) { c.notes.push(`Auf eine Seite passen ${rowsFit} Wörter – ich habe die Liste gekürzt.`); n = rowsFit; }
  const rh = Math.min(10.5, (bottom - top) / (n + 1));
  const words = I.words.length ? I.words : stKiWordList(I);
  const lat = L === 'Latein';
  const cells = [[lat ? 'Latein' : 'Deutsch', lat ? 'Deutsch' : L, '✓'], ...Array.from({ length: n }, (_, i) => [words[i] || '', '', ''])];
  const els = [...head.els, TT.tb(M, top, W, stR(rh * (n + 1)), cells, { cw: [3, 3, 0.6], fs: 11 * k, zebra: true, ca: ['left', 'left', 'center'] })];
  els.push(TT.t(M + W - 58 * k, f.h - 14 - 18, 58 * k, 16, `Richtig: ____ / ${n}\nNote: ____`, { fs: 10 * k, fw: 600, bg: '@s', pad: 3, rad: 2, lh: 1.5 }));
  if (I.opts.smileys) els.push(TT.t(M, f.h - 14 - 17, 62, 6, 'So gut konnte ich das:', { fs: 10 * k, fw: 650, c: '@m' }), ...ttFaces(M, f.h - 14 - 10.5, 9 * k));
  c.done.push(`Vokabeltest „${title}“ mit ${n} Zeilen (${lat ? 'Latein – Deutsch' : 'Deutsch – ' + L})`);
  if (words.length) c.done.push('Erste Wörter schon eingetragen');
  return { name: title, pages: [{ els }] };
};
STK_BUILD.plakat = (c) => {
  const { I, f, M, W, k } = c;
  const title = I.title || c.topic || 'Lernplakat';
  const H = stR(54 * k);
  const tl = title.length;
  const ff = I.style.hand ? 'hand' : I.style.serif ? 'serif' : c.kids ? 'round' : 'display';
  const els = [TT.rect(0, 0, f.w, H)];
  els.push(TT.t(M, 11 * k, W - 44 * k, 26 * k, title, { fs: (tl > 24 ? 28 : tl > 14 ? 36 : 46) * k, ff, fw: 900, c: '@w', lh: 1.05 }));
  els.push(TT.t(M, H - 14 * k, W - 44 * k, 7 * k, ['Lernplakat', I.subject && I.subject.l, I.cls ? 'Klasse ' + I.cls : I.grade ? 'Klasse ' + I.grade : ''].filter(Boolean).join(' · '), { fs: 12 * k, c: '@w', o: 0.92, fw: 600 }));
  const d = stR(40 * k);
  els.push(TT.circ(f.w - M - d, H - d * 0.6, d, { fill: '@b', stroke: '@w', sw: 1.4 }));
  els.push(TT.ic(c.ic, f.w - M - d + d * 0.22, H - d * 0.6 + d * 0.22, d * 0.56, { c: '@w', sw: 1.8 }));
  const words = I.words.length ? I.words : stKiWordList(I);
  const T = c.topic;
  const boxes = [
    ['Darum geht es', T ? `Hier steht in zwei, drei Sätzen, worum es beim Thema „${T}“ geht.` : 'Hier steht in zwei, drei Sätzen, worum es geht.', 'none'],
    ['Wusstest du?', 'Ein spannender Fakt, der alle staunen lässt.', 'none'],
    ['Wichtige Wörter', (words.length ? words.slice(0, 5) : ['Begriff 1', 'Begriff 2', 'Begriff 3', 'Begriff 4']).join('\n'), 'dot'],
    ['Merke', 'Das Wichtigste in einem Satz.', 'none'],
  ];
  const top = stR(H + d * 0.4 + 8), bottom = f.h - 16;
  const cols = 2, rows = 2;
  const bw = (W - 8) / cols, bh = (bottom - top - 8) / rows;
  boxes.forEach(([hd, tx, ls], i) => {
    const x = stR(M + (i % cols) * (bw + 8)), y = stR(top + Math.floor(i / cols) * (bh + 8));
    els.push(TT.box(x, y, stR(bw), stR(bh), { fill: i === 0 || i === 3 ? '@as' : '@bs', rad: 5 }));
    els.push(TT.t(x + 6, y + 6, bw - 12, 9 * k, hd, { fs: 15 * k, fw: 800, c: '@a', ff: c.titleFF === 'sans' ? 'sans' : c.titleFF }));
    els.push(TT.t(x + 6, y + 17 * k, bw - 12, bh - 22 * k, tx, { fs: 12.5 * k, lh: 1.5, ls, ff: c.bodyFF }));
  });
  c.done.push(`Lernplakat „${title}“ mit vier Infokästen`);
  return { name: title, pages: [{ els }] };
};
STK_BUILD.aushang = (c) => {
  const { I, f, M, W, k } = c;
  const title = I.title || (c.topic ? stKiTitleCase(c.topic) : I.occ ? I.occ.l : 'Wichtige Info');
  const els = [TT.rect(0, 0, f.w, 12 * k), TT.t(M, 3.2 * k, W, 6 * k, (I.occ ? I.occ.l : 'Aushang').toUpperCase(), { fs: 10 * k, fw: 800, c: '@w' })];
  const tl = title.length;
  els.push(TT.ic(c.ic, f.w / 2 - 11 * k, 22 * k, 22 * k, { c: '@a', sw: 1.8 }));
  els.push(TT.t(M, 48 * k, W, 36 * k, title, { fs: (tl > 26 ? 30 : tl > 14 ? 38 : 48) * k, ff: I.style.hand ? 'hand' : c.kids ? 'round' : 'display', fw: 900, al: 'center', c: '@a', lh: 1.05 }));
  els.push(TT.t(M, 88 * k, W, 9 * k, 'Bitte beachten!', { fs: 15 * k, al: 'center', c: '@m', fw: 600 }));
  const cards = [['calendar', 'Wann', [I.date, I.time].filter(Boolean).join(' · ') || '__________'], ['map-pin', 'Wo', I.place || '__________'], ['users', 'Wer', I.cls ? 'Klasse ' + I.cls : I.grade ? 'Klasse ' + I.grade : 'Alle']];
  const cw = (W - 12) / 3, cy = 104 * k;
  cards.forEach(([ic, l, v], i) => {
    const x = stR(M + i * (cw + 6));
    els.push(TT.box(x, cy, stR(cw), 36 * k, { fill: '@as', rad: 4 }), TT.ic(ic, x + cw / 2 - 5, cy + 5 * k, 10, { c: '@a', sw: 2 }),
      TT.t(x + 3, cy + 17 * k, cw - 6, 5 * k, l, { fs: 9 * k, fw: 700, c: '@m', al: 'center' }), TT.t(x + 3, cy + 23 * k, cw - 6, 9 * k, v, { fs: 12 * k, fw: 800, al: 'center' }));
  });
  els.push(TT.box(M, 150 * k, W, 96 * k, { fill: '', stroke: '@l', sw: 0.5, rad: 5 }));
  els.push(TT.t(M + 8, 158 * k, W - 16, 80 * k, 'Hier stehen alle wichtigen Informationen.\n\nTippe zweimal auf den Text, um ihn zu ändern.', { fs: 14 * k, lh: 1.5, ff: c.bodyFF }));
  els.push(TT.t(M, f.h - 14 - 8, W, 6, '{Lehrkraft} · {Schule}', { fs: 10 * k, c: '@m', al: 'center' }));
  c.done.push(`Aushang „${title}“ mit Wann, Wo und Wer`);
  return { name: title, pages: [{ els }] };
};
function stKiOccLine(I) {
  const m = I.raw.match(/einladung\s+((?:zu[mr]?|für)\s+[^,.!?]+)/i) || I.raw.match(/(?:^|\s)((?:zu[mr])\s+[^,.!?]+)/i);
  if (m) return m[1].split(/\s+(?:am|um|in der|im|ab|bis|mit|für die klasse|klasse)\s+/i)[0].replace(/\s+\d.*$/, '').trim();
  return I.topic ? I.topic : I.occ ? I.occ.l : '';
}
STK_BUILD.einladung = (c) => {
  const { I, f, M, W, k } = c;
  const formal = /eltern/.test(I.low);
  const occ = stKiOccLine(I);
  const els = [];
  els.push(TT.circ(f.w / 2 - 14, 20, 28, { fill: '@as' }), TT.ic(c.ic, f.w / 2 - 8.5, 25.5, 17, { c: '@a', sw: 1.8 }));
  els.push(TT.t(M, 52, W, 22, 'Einladung', { fs: 48, ff: I.style.serif ? 'serif' : 'hand', fw: 700, al: 'center', c: '@a', lh: 1 }));
  if (occ) els.push(TT.t(M, 76, W, 12, occ, { fs: 21, fw: 800, al: 'center', ff: c.titleFF === 'hand' ? 'sans' : c.titleFF, lh: 1.15 }));
  const body = formal ? 'Liebe Eltern,\nhiermit lade ich Sie herzlich ein. Ich freue mich auf das Gespräch und den Austausch mit Ihnen.' : 'Liebe Kinder, liebe Eltern,\nwir laden euch herzlich ein und freuen uns auf eine schöne gemeinsame Zeit!';
  els.push(TT.t(M + 12, 94, W - 24, 22, body, { fs: 12.5, lh: 1.5, al: 'center', ff: c.bodyFF }));
  const bx = M + 22, bw = W - 44, by = 122;
  els.push(TT.box(bx, by, bw, 40, { fill: '@as', rad: 5 }));
  [['calendar', 'Wann: ' + (I.date || '______________')], ['clock', 'Uhrzeit: ' + (I.time || '________ Uhr')], ['map-pin', 'Wo: ' + (I.place || '______________')]].forEach(([ic, tx], i) => {
    els.push(TT.ic(ic, bx + 10, by + 6.5 + i * 10.5, 7, { c: '@a', sw: 2 }), TT.t(bx + 20, by + 6.8 + i * 10.5, bw - 26, 7, tx, { fs: 12.5, fw: 650 }));
  });
  els.push(TT.t(M, 170, W, 16, (formal ? 'Ich freue mich auf Ihr Kommen!' : 'Wir freuen uns auf euch!') + '\n{Lehrkraft}', { fs: 13, al: 'center', lh: 1.5, ff: c.bodyFF }));
  const cy = 212;
  els.push(TT.ln(M + 8, cy + 4, M + W, cy + 4, { c: '@m', sw: 0.35, dash: 'dash' }), TT.ic('scissors', M, cy + 0.5, 7, { c: '@m', sw: 2 }));
  els.push(TT.t(M, cy + 12, W, 7, 'Rückmeldung bis zum ______________', { fs: 11.5, fw: 700, c: '@a' }));
  els.push(TT.t(M, cy + 21, W, 15, 'Ja, wir kommen mit ____ Personen.\nLeider können wir nicht kommen.', { fs: 11.5, ls: 'check', lh: 1.7 }));
  els.push(...ttName(M, cy + 42, W, { fs: 10, parts: [['Name des Kindes:', 0.58], ['Unterschrift:', 0.42]] }));
  c.done.push(`Einladung${occ ? ' „' + occ + '“' : ''} mit Wann, Uhrzeit und Ort`, 'Rückmeldeabschnitt zum Abschneiden');
  return { name: 'Einladung' + (occ ? ' ' + occ : ''), pages: [{ fr: 'round', fc: '@a', fm: 7, els }] };
};
STK_BUILD.elternbrief = (c) => {
  const { I, f, M, W } = c;
  const subj = I.title || (c.topic ? stKiTitleCase(c.topic) : 'Elternbrief');
  const els = [TT.t(M, 14, 120, 7, '**{Schule}**', { fs: 12 }), TT.t(M, 21, 120, 6, '{Lehrkraft}', { fs: 10, c: '@m' }), TT.t(M + W - 60, 14, 60, 6, '{Datum}', { fs: 10, al: 'right', c: '@m' }),
    TT.rect(M, 30, W, 0.7, { fill: '@a' }), TT.ic(c.ic, M + W - 11, 19, 9, { c: '@a', sw: 1.8 }), TT.t(M, 39, W, 9, subj, { fs: 16, fw: 800, c: '@a' })];
  const det = [I.date && `Datum: ${I.date}`, I.time && `Uhrzeit: ${I.time}`, I.place && `Ort: ${I.place}`].filter(Boolean);
  const body = `Liebe Eltern${I.cls ? ' der Klasse ' + I.cls : ''},\n\n${c.topic ? `hiermit möchte ich Sie über folgendes Thema informieren: ${c.topic}.` : 'hiermit möchte ich Sie über Folgendes informieren:'}\n\n${det.length ? det.join('\n') + '\n\n' : ''}Bitte geben Sie den unteren Abschnitt bis zum ______________ unterschrieben zurück.\n\nBei Fragen erreichen Sie mich gerne.`;
  els.push(TT.t(M, 53, W, 92, body, { fs: 11.5, lh: 1.55 }));
  els.push(TT.t(M, 150, W, 16, 'Mit freundlichen Grüßen\n{Lehrkraft}', { fs: 11.5, lh: 1.6 }));
  const cy = 192;
  els.push(TT.ln(M + 8, cy + 4, M + W, cy + 4, { c: '@m', sw: 0.35, dash: 'dash' }), TT.ic('scissors', M, cy + 0.5, 7, { c: '@m', sw: 2 }));
  els.push(TT.t(M, cy + 12, W, 8, 'Rückmeldung' + (c.topic ? ': ' + c.topic : ''), { fs: 12, fw: 800, c: '@a' }));
  els.push(TT.t(M, cy + 22, W, 16, 'Ich habe den Elternbrief erhalten und gelesen.\nMein Kind darf teilnehmen.', { fs: 11, ls: 'check', lh: 1.7 }));
  els.push(...ttName(M, cy + 44, W, { fs: 10, parts: [['Name des Kindes:', 0.6], ['Klasse:', 0.4]] }), ...ttName(M, cy + 58, W, { fs: 10, parts: [['Datum:', 0.35], ['Unterschrift:', 0.65]] }));
  c.done.push(`Elternbrief „${subj}“ mit Briefkopf (Schule, Lehrkraft, Datum)`, 'Rückmeldeabschnitt zum Abschneiden');
  return { name: 'Elternbrief ' + subj, pages: [{ els }] };
};
STK_BUILD.urkunde = (c) => {
  const { I, f, M, W } = c;
  const ic = I.occ ? stKiIc(I.occ.ic[0]) || 'trophy' : 'trophy';
  const els = [TT.sh('burst', f.w / 2 - 22, 22, 44, 44, { fill: '@b' }), TT.ic(ic, f.w / 2 - 12, 32, 24, { c: '@w', sw: 1.8 }),
    TT.ic('star', f.w / 2 - 46, 38, 9, { c: '@b', fill: '@b' }), TT.ic('star', f.w / 2 + 37, 38, 9, { c: '@b', fill: '@b' }),
    TT.t(M, 74, W, 24, (I.title || 'Urkunde').toUpperCase(), { fs: (I.title && I.title.length > 12 ? 36 : 54), ff: I.style.serif ? 'serif' : 'display', fw: 900, al: 'center', c: '@a', lh: 1 }),
    TT.t(M, 104, W, 8, 'für', { fs: 15, al: 'center', c: '@m' }),
    TT.t(M + 15, 115, W - 30, 17, I.who || '{Name}', { fs: 32, ff: 'hand', fw: 700, al: 'center', c: '@i', lh: 1.1 }), TT.ln(M + 25, 134, f.w - M - 25, 134, { c: '@l', sw: 0.5 })];
  const reason = I.reason || (I.occ && I.occ.l === 'Sportfest' ? 'für die tolle Leistung beim Sportfest' : c.topic ? `für besondere Leistungen: ${c.topic}` : 'für hervorragende Leistungen und tollen Einsatz');
  els.push(TT.t(M + 10, 143, W - 20, 26, reason, { fs: 16, al: 'center', lh: 1.45, ff: I.style.serif ? 'serif' : 'sans' }));
  els.push(TT.t(M + 10, 176, W - 20, 14, 'Herzlichen Glückwunsch!', { fs: 22, ff: 'hand', fw: 700, al: 'center', c: '@a' }));
  [[M + 5, '{Schule}, {Datum}', 'Ort, Datum'], [f.w - M - 75, '{Lehrkraft}', 'Unterschrift']].forEach(([x, top, lbl]) => {
    els.push(TT.t(x, 236, 70, 6, top, { fs: 10, al: 'center' }), TT.ln(x, 244, x + 70, 244, { c: '@i', sw: 0.4 }), TT.t(x, 245.5, 70, 5, lbl, { fs: 8.5, c: '@m', al: 'center' }));
  });
  c.done.push(`Urkunde ${I.who ? 'für ' + I.who : 'mit Namensfeld {Name}'}`, `Text: „${reason}“`);
  if (!I.who) c.notes.push('Mit dem Klassensatz (Schulplan Pro) steht auf jeder Urkunde automatisch ein Name.');
  return { name: 'Urkunde' + (I.who ? ' ' + I.who : c.topic ? ' ' + c.topic : ''), pages: [{ fr: 'double', fc: '@b', fm: 9, els }] };
};
STK_BUILD.lob = (c) => {
  const { I, f, M, W } = c;
  let n = I.n ? stKiClamp(I.n + (I.n % 2), 2, 8) : 4;
  const rows = n / 2, cw = W / 2, top = 12, ch = (f.h - 28 - top + 12) / rows;
  const phrases = stKiMix(c.rnd, ['Super gemacht!', 'Weiter so!', 'Klasse Leistung!', 'Du bist ein Star!', 'Prima gearbeitet!', 'Spitze!', 'Großartig!', 'Toll gelesen!']);
  const icons = stKiMix(c.rnd, ['star', 'thumbs-up', 'trophy', 'heart', 'crown', 'rocket', 'medal', 'sparkles']);
  const els = [];
  for (let i = 0; i < n; i++) {
    const x0 = M + (i % 2) * cw, y0 = top + Math.floor(i / 2) * ch;
    const d = Math.min(ch * 0.36, 30);
    els.push(TT.box(x0 + 3, y0 + 3, cw - 6, ch - 6, { fill: '@as', rad: 5 }));
    els.push(TT.sh('burst', x0 + cw / 2 - d / 2, y0 + 7, d, d, { fill: '@b' }), TT.ic(icons[i % icons.length], x0 + cw / 2 - d * 0.27, y0 + 7 + d * 0.23, d * 0.54, { c: '@w', sw: 2 }));
    const py = y0 + 9 + d;
    els.push(TT.t(x0 + 6, py, cw - 12, 11, phrases[i % phrases.length], { fs: ch < 70 ? 17 : 21, ff: I.style.serif ? 'serif' : c.kids || !I.style.plain ? 'round' : 'sans', fw: 800, al: 'center', c: '@a', lh: 1.1 }));
    els.push(TT.t(x0 + 12, py + 14, cw - 24, 7, '{Name}', { fs: 13, fw: 650, al: 'center' }), TT.ln(x0 + 14, py + 21.5, x0 + cw - 14, py + 21.5, { c: '@l' }));
    if (ch > 62) els.push(TT.t(x0 + 6, y0 + ch - 14, cw - 12, 6, 'Ich bin stolz auf dich!', { fs: 9.5, al: 'center', c: '@m' }));
  }
  els.push(TT.ln(f.w / 2, top + 2, f.w / 2, top + rows * ch - 2, { c: '@m', sw: 0.3, dash: 'dash' }));
  for (let r = 1; r < rows; r++) els.push(TT.ln(M + 2, top + r * ch, f.w - M - 2, top + r * ch, { c: '@m', sw: 0.3, dash: 'dash' }));
  els.push(TT.ic('scissors', f.w / 2 - 3.5, top - 6, 7, { c: '@m', sw: 2 }));
  c.done.push(`${n} Lobkarten zum Ausschneiden`, 'Namensfeld {Name} auf jeder Karte');
  return { name: 'Lobkarten', pages: [{ els }] };
};
STK_BUILD.packliste = (c) => {
  const { I, f, M, W, k } = c;
  const low = stKiLow((c.topic || '') + ' ' + I.low);
  const items = I.words.length ? I.words : (STK_PACK.find(([re]) => re.test(low)) || STK_PACK[STK_PACK.length - 1])[1];
  const title = I.title || (c.topic ? `Packliste: ${c.topic}` : 'Packliste');
  const head = stKiHead(c, { title, sub: 'Hake ab, was du eingepackt hast.', name: I.opts.name !== false, ph: I.opts.ph });
  const cols = items.length > 11 ? 2 : 1, per = Math.ceil(items.length / cols);
  const fs = (items.length > 20 ? 11.5 : 13.5) * k, lh = 1.9;
  const els = head.els.slice();
  for (let i = 0; i < cols; i++) {
    const part = items.slice(i * per, (i + 1) * per);
    if (part.length) els.push(TT.t(M + i * (W / cols), head.y + 4, W / cols - 4, stR(part.length * fs * 0.3528 * lh + 3), part.join('\n'), { fs, ls: 'check', lh, ff: c.bodyFF }));
  }
  const by = f.h - 14 - 24;
  els.push(TT.box(M, by, W, 20, { fill: '@as', rad: 5 }), TT.ic('backpack', M + 6, by + 5, 10, { c: '@a', sw: 2 }), TT.t(M + 20, by + 6.5, W - 26, 8, 'Bitte alles mit Namen beschriften!', { fs: 12 * k, fw: 700, c: '@a' }));
  c.done.push(`Packliste „${title}“ mit ${items.length} Dingen zum Abhaken`);
  return { name: title, pages: [{ els }] };
};

// Feste Layouts (in A4 gebaut). Querformat bekommt ein eigenes Layout.
const STK_FIXED = new Set(['einladung', 'elternbrief', 'urkunde', 'aushang']);
const STK_BUILD_Q = {};
STK_BUILD_Q.einladung = (c) => {
  const { I, f, M, W } = c;
  const formal = /eltern/.test(I.low);
  const occ = stKiOccLine(I);
  const els = [];
  const L = M, LW = 120, R = 150, RW = f.w - M - R;
  els.push(TT.circ(L + LW / 2 - 15, 20, 30, { fill: '@as' }), TT.ic(c.ic, L + LW / 2 - 9, 26, 18, { c: '@a', sw: 1.8 }));
  els.push(TT.t(L, 55, LW, 21, 'Einladung', { fs: 46, ff: I.style.serif ? 'serif' : 'hand', fw: 700, al: 'center', c: '@a', lh: 1 }));
  if (occ) els.push(TT.t(L, 78, LW, 18, occ, { fs: 19, fw: 800, al: 'center', ff: c.titleFF === 'hand' ? 'sans' : c.titleFF, lh: 1.15 }));
  els.push(TT.ln(R - 7.5, 24, R - 7.5, 96, { c: '@l', sw: 0.35 }));
  const body = formal ? 'Liebe Eltern,\nhiermit lade ich Sie herzlich ein. Ich freue mich auf das Gespräch und den Austausch mit Ihnen.' : 'Liebe Kinder, liebe Eltern,\nwir laden euch herzlich ein und freuen uns auf eine schöne gemeinsame Zeit!';
  els.push(TT.t(R, 20, RW, 28, body, { fs: 12, lh: 1.5, ff: c.bodyFF }));
  const by = 54;
  els.push(TT.box(R, by, RW, 40, { fill: '@as', rad: 5 }));
  [['calendar', 'Wann: ' + (I.date || '______________')], ['clock', 'Uhrzeit: ' + (I.time || '________ Uhr')], ['map-pin', 'Wo: ' + (I.place || '______________')]].forEach(([ic, tx], i) => {
    els.push(TT.ic(ic, R + 8, by + 6.5 + i * 10.5, 7, { c: '@a', sw: 2 }), TT.t(R + 18, by + 6.8 + i * 10.5, RW - 24, 7, tx, { fs: 12.5, fw: 650 }));
  });
  els.push(TT.t(M, 103, W, 15, (formal ? 'Ich freue mich auf Ihr Kommen!' : 'Wir freuen uns auf euch!') + '\n{Lehrkraft}', { fs: 13, al: 'center', lh: 1.45, ff: c.bodyFF }));
  const cy = 128;
  els.push(TT.ln(M + 8, cy + 4, M + W, cy + 4, { c: '@m', sw: 0.35, dash: 'dash' }), TT.ic('scissors', M, cy + 0.5, 7, { c: '@m', sw: 2 }));
  els.push(TT.t(M, cy + 11, W, 7, 'Rückmeldung bis zum ______________', { fs: 11.5, fw: 700, c: '@a' }));
  els.push(TT.t(M, cy + 20, W, 15, 'Ja, wir kommen mit ____ Personen.\nLeider können wir nicht kommen.', { fs: 11.5, ls: 'check', lh: 1.7 }));
  els.push(...ttName(M, cy + 40, W, { fs: 10, parts: [['Name des Kindes:', 0.58], ['Unterschrift:', 0.42]] }));
  c.done.push(`Einladung${occ ? ' „' + occ + '“' : ''} im Querformat mit Wann, Uhrzeit und Ort`, 'Rückmeldeabschnitt zum Abschneiden');
  return { name: 'Einladung' + (occ ? ' ' + occ : ''), pages: [{ fr: 'round', fc: '@a', fm: 7, els }] };
};
STK_BUILD_Q.urkunde = (c) => {
  const { I, f, M, W } = c;
  const ic = I.occ ? stKiIc(I.occ.ic[0]) || 'trophy' : 'trophy';
  const cx = f.w / 2;
  const els = [TT.sh('burst', cx - 18, 17, 36, 36, { fill: '@b' }), TT.ic(ic, cx - 10, 25, 20, { c: '@w', sw: 1.8 }),
    TT.ic('star', cx - 40, 30, 9, { c: '@b', fill: '@b' }), TT.ic('star', cx + 31, 30, 9, { c: '@b', fill: '@b' }),
    TT.t(M, 57, W, 22, (I.title || 'Urkunde').toUpperCase(), { fs: (I.title && I.title.length > 12 ? 34 : 50), ff: I.style.serif ? 'serif' : 'display', fw: 900, al: 'center', c: '@a', lh: 1 }),
    TT.t(M, 82, W, 7, 'für', { fs: 14, al: 'center', c: '@m' }),
    TT.t(M + 40, 90, W - 80, 15, I.who || '{Name}', { fs: 30, ff: 'hand', fw: 700, al: 'center', c: '@i', lh: 1.1 }), TT.ln(M + 55, 107, f.w - M - 55, 107, { c: '@l', sw: 0.5 })];
  const reason = I.reason || (I.occ && I.occ.l === 'Sportfest' ? 'für die tolle Leistung beim Sportfest' : c.topic ? `für besondere Leistungen: ${c.topic}` : 'für hervorragende Leistungen und tollen Einsatz');
  els.push(TT.t(M + 25, 113, W - 50, 18, reason, { fs: 15, al: 'center', lh: 1.4, ff: I.style.serif ? 'serif' : 'sans' }));
  els.push(TT.t(M + 10, 134, W - 20, 12, 'Herzlichen Glückwunsch!', { fs: 20, ff: 'hand', fw: 700, al: 'center', c: '@a' }));
  [[M + 12, '{Schule}, {Datum}', 'Ort, Datum'], [f.w - M - 12 - 75, '{Lehrkraft}', 'Unterschrift']].forEach(([x, top, lbl]) => {
    els.push(TT.t(x, 160, 75, 6, top, { fs: 10, al: 'center' }), TT.ln(x, 168, x + 75, 168, { c: '@i', sw: 0.4 }), TT.t(x, 169.5, 75, 5, lbl, { fs: 8.5, c: '@m', al: 'center' }));
  });
  c.done.push(`Urkunde im Querformat ${I.who ? 'für ' + I.who : 'mit Namensfeld {Name}'}`, `Text: „${reason}“`);
  if (!I.who) c.notes.push('Mit dem Klassensatz (Schulplan Pro) steht auf jeder Urkunde automatisch ein Name.');
  return { name: 'Urkunde' + (I.who ? ' ' + I.who : c.topic ? ' ' + c.topic : ''), pages: [{ fr: 'double', fc: '@b', fm: 9, els }] };
};
STK_BUILD_Q.aushang = (c) => {
  const { I, f, M, W } = c;
  const title = I.title || (c.topic ? stKiTitleCase(c.topic) : I.occ ? I.occ.l : 'Wichtige Info');
  const tl = title.length;
  const els = [TT.rect(0, 0, f.w, 12), TT.t(M, 3.2, W, 6, (I.occ ? I.occ.l : 'Aushang').toUpperCase(), { fs: 10, fw: 800, c: '@w' })];
  els.push(TT.circ(M, 22, 30, { fill: '@as' }), TT.ic(c.ic, M + 7, 29, 16, { c: '@a', sw: 1.8 }));
  els.push(TT.t(M + 38, 20, W - 38, 26, title, { fs: tl > 30 ? 26 : tl > 16 ? 32 : 40, ff: I.style.hand ? 'hand' : c.kids ? 'round' : 'display', fw: 900, c: '@a', lh: 1.05, va: 'middle' }));
  els.push(TT.t(M + 38, 46, W - 38, 7, 'Bitte beachten!', { fs: 13, c: '@m', fw: 600 }));
  const cards = [['calendar', 'Wann', [I.date, I.time].filter(Boolean).join(' · ') || '__________'], ['map-pin', 'Wo', I.place || '__________'], ['users', 'Wer', I.cls ? 'Klasse ' + I.cls : I.grade ? 'Klasse ' + I.grade : 'Alle']];
  const cw = (W - 12) / 3, cy = 62;
  cards.forEach(([ic, l, v], i) => {
    const x = stR(M + i * (cw + 6));
    els.push(TT.box(x, cy, stR(cw), 24, { fill: '@as', rad: 4 }), TT.ic(ic, x + 6, cy + 7, 10, { c: '@a', sw: 2 }),
      TT.t(x + 20, cy + 4.5, cw - 24, 5, l, { fs: 9, fw: 700, c: '@m' }), TT.t(x + 20, cy + 10.5, cw - 24, 9, v, { fs: 12, fw: 800 }));
  });
  els.push(TT.box(M, 94, W, 82, { fill: '', stroke: '@l', sw: 0.5, rad: 5 }));
  els.push(TT.t(M + 8, 101, W - 16, 68, 'Hier stehen alle wichtigen Informationen.\n\nTippe zweimal auf den Text, um ihn zu ändern.', { fs: 14, lh: 1.5, ff: c.bodyFF }));
  els.push(TT.t(M, 182, W - 40, 6, '{Lehrkraft} · {Schule}', { fs: 10, c: '@m' }));
  c.done.push(`Aushang „${title}“ im Querformat mit Wann, Wo und Wer`);
  return { name: title, pages: [{ els }] };
};

// Vorlage aus der Galerie anpassen (Titel, Thema, Klasse, Farbwelt, Schrift)
function stKiTitleEl(pg, f) {
  const cand = ((pg && pg.els) || []).filter((e) => e.t === 'text' && !e.hide && String(e.tx || '').trim() && stN(e.fs, 11) >= 14 && e.y < f.h * 0.3);
  if (!cand.length) return null;
  return cand.sort((a, b) => stN(b.fs, 11) - stN(a.fs, 11) || a.y - b.y)[0];
}
function stKiScale(pages, from, to) {
  const o = ST_FMT[from] || ST_FMT.a4p, n = ST_FMT[to] || ST_FMT.a4p;
  if (o === n) return;
  // Senkrecht so skalieren, dass der Bereich über dem Wasserzeichen (unten rechts) frei bleibt
  const sx = n.w / o.w, sy = (n.h - 12.5) / (o.h - 12.5), s = Math.min(sx, n.h / o.h);
  pages.forEach((pg) => (pg.els || []).forEach((el) => {
    if (el.t === 'line') { el.x1 = stR(el.x1 * sx); el.x2 = stR(el.x2 * sx); el.y1 = stR(el.y1 * sy); el.y2 = stR(el.y2 * sy); return; }
    const sq = el.t === 'icon' || el.t === 'image' || el.t === 'qr' || (el.t === 'shape' && ['ellipse', 'burst', 'star', 'star8', 'heart'].includes(el.sh) && Math.abs(el.w - el.h) < 0.5);
    const w0 = el.w, h0 = el.h;
    // Was bis an die Unterkante reicht (Farbband), bleibt unten angeheftet
    const sv = el.y + h0 >= o.h - 0.5 ? n.h / o.h : sy;
    el.x = stR(el.x * sx); el.y = stR(sv === sy ? el.y * sy : n.h - (o.h - el.y) * sv);
    el.w = stR(w0 * (sq ? s : sx)); el.h = stR(h0 * (sq ? s : sv));
    if (sq) { el.x = stR(el.x + (w0 * sx - el.w) / 2); el.y = stR(el.y + (h0 * sv - el.h) / 2); }
    if (el.fs) el.fs = Math.max(Math.min(stN(el.fs, 11), 7), Math.round(el.fs * Math.max(s, 0.75) * 2) / 2);
  }));
}
function stKiTplBuild(t, I, seed) {
  const r = t.build();
  const c = stKiCtx(I, seed, 'tpl');
  const res = { name: t.l, fmt: r.fmt || t.fmt || 'a4p', th: r.th || t.th || 'indigo', pages: stClone(r.pages), done: [], notes: [] };
  const f = ST_FMT[res.fmt] || ST_FMT.a4p;
  const cls = I.cls ? 'Klasse ' + I.cls : I.grade ? 'Klasse ' + I.grade : '';
  const chipTx = [I.subject ? I.subject.l : '', cls].filter(Boolean).join(' · ');
  const pg = res.pages[0];
  const title = stKiTitleEl(pg, f);
  let chipSet = false, topicSet = false;
  res.pages.forEach((p) => {
    const add = [];
    p.els.forEach((e) => {
      const tx = String(e.tx || '').trim();
      if (c.topic && e.t === 'text' && /^(thema|thema der stunde|unser thema|mein thema)$/i.test(tx)) { e.tx = c.topic; topicSet = true; return; }
      if (c.topic && (e.t === 'text' || e.t === 'shape') && /^thema:\s*_{3,}$/i.test(tx)) { e.tx = 'Thema: ' + c.topic; topicSet = true; return; }
      if (c.topic && e.t === 'text' && /^thema:$/i.test(tx)) {
        // Feld „Thema:“ mit Linie dahinter: das Thema steht auf der Linie
        const ln = p.els.find((l) => l.t === 'line' && Math.abs(l.y1 - l.y2) < 0.3 && Math.abs(l.y1 - (e.y + 5.2)) < 1.6 && l.x1 >= e.x + 3 && l.x1 <= e.x + e.w + 4);
        if (ln) { add.push(TT.t(stR(ln.x1 + 1.5), e.y, stR(Math.max(20, ln.x2 - ln.x1 - 3)), e.h, c.topic, { fs: stN(e.fs, 10) + 1, fw: 650, c: '@i' })); topicSet = true; }
        return;
      }
      if (chipTx && e.t === 'shape' && e.fill === '@as' && e.y < 40 && tx && e.h <= 12 && !chipSet) { e.tx = chipTx; chipSet = true; }
    });
    p.els.push(...add);
  });
  if (title) {
    if (I.title) title.tx = I.title;
    else if (c.topic && !topicSet && !/^(plan|klasse)-/.test(t.id)) title.tx = `${I.kind.l}: ${c.topic}`;
    else if (cls && !chipSet && title.tx.length < 22) title.tx = `${title.tx} · ${cls}`;
    res.name = title.tx;
  }
  if (I.style.kids || I.style.hand || I.style.serif) {
    res.pages.forEach((p) => p.els.forEach((e) => {
      if (e.t !== 'text' && !(e.t === 'shape' && e.tx)) return;
      if (e === title && (I.style.hand || I.style.serif)) { e.ff = I.style.hand ? 'hand' : 'serif'; if (e.fw >= 900) e.fw = 700; return; }
      if (I.style.kids && (!e.ff || e.ff === 'sans')) e.ff = 'round';
    }));
  }
  // Größe wie gewünscht (A5 wird gleichmäßig verkleinert), Ausrichtung bleibt wie in der Vorlage
  const natL = res.fmt.endsWith('l');
  if ((I.land === true && !natL) || (I.land === false && natL)) res.notes.push(`Die Vorlage „${t.l}“ ist fürs ${natL ? 'Querformat' : 'Hochformat'} gemacht – so bleibt alles gut lesbar.`);
  const wantFmt = (I.a5 ? 'a5' : res.fmt.slice(0, 2)) + res.fmt.slice(2);
  if (ST_FMT[wantFmt] && wantFmt !== res.fmt) { stKiScale(res.pages, res.fmt, wantFmt); res.fmt = wantFmt; }
  if (I.th || I.occ) res.th = I.th || I.occ.th;
  res.done.push(`Vorlage „${t.l}“${c.topic ? ' zum Thema ' + c.topic : ''}${cls ? ' für ' + cls : ''}`);
  return res;
}
// Generatoren (Pro) mit Werten aus der Anweisung füttern
function stKiGenBuild(id, I) {
  const g = ST_GEN.find((x) => x.id === id);
  const v = stClone(g.def);
  const low = I.low;
  const mx = low.match(/(?:bis|zahlenraum(?:\s+bis)?)\s*(1\.?000|1000|100|20|10|tausend|hundert|zwanzig|zehn)(?![\d])/);
  const max = mx ? ({ tausend: '1000', hundert: '100', zwanzig: '20', zehn: '10' }[mx[1]] || mx[1].replace('.', '')) : '';
  if (id === 'rechnen') {
    const ops = [];
    if (/plus|addi|\+|zusammenzähl|zusammenzaehl/.test(low)) ops.push('+');
    if (/minus|subtra|abzieh|(?:^|\s)-(?:\s|$)/.test(low)) ops.push('-');
    if (/\d\s*mal\s*\d|mal-?aufgaben|malaufgaben|malrechn|einmaleins|1\s?[x×·*]\s?1|multipli|(?:plus|minus|geteilt|und|,)\s+mal(?![a-zäöüß])/.test(low)) ops.push('·');
    if (/geteilt|divi|teilen|(?:^|\s):(?:\s|$)/.test(low)) ops.push(':');
    if (ops.length) v.ops = ops;
    v.max = max || (/einmaleins|1\s?[x×·*]\s?1/.test(low) ? '100' : I.grade === 1 ? '20' : I.grade === 2 ? '100' : I.grade >= 3 ? '1000' : v.max);
    if (!['10', '20', '100', '1000'].includes(String(v.max))) v.max = '20';
    if (I.n) v.n = stKiClamp(I.n, 6, 60);
  } else if (id === 'mauer') {
    if (/4 reihen|vier reihen|4er|große mauern|grosse mauern/.test(low)) v.rows = '4';
    if (['20', '100', '1000'].includes(max)) v.max = max; else if (I.grade >= 3) v.max = '100';
    if (I.n) v.n = stKiClamp(I.n, 2, 8);
    if (/gemischt|schwer/.test(low)) v.mode = 'mix';
  } else if (id === 'wortsuche' || id === 'salat') {
    const words = I.words.length ? I.words : stKiWordList(I);
    if (words.length) v.words = words.join('\n');
    if (I.title) v.title = I.title; else if (I.topic) v.title = `${id === 'wortsuche' ? 'Wortsuche' : 'Buchstabensalat'}: ${I.topic}`;
    if (id === 'wortsuche') {
      const lw = Math.max(...v.words.split('\n').map((w) => w.length));
      v.size = lw > 11 ? '15' : lw > 9 || v.words.split('\n').length > 10 ? '12' : v.size;
      v.level = /schwer/.test(low) ? 'schwer' : /mittel/.test(low) ? 'mittel' : /leicht|einfach/.test(low) ? 'leicht' : I.grade >= 5 ? 'mittel' : 'leicht';
    } else v.hint = I.grade > 0 && I.grade <= 2;
  } else if (id === 'luecke') {
    const s = stKiLow(I.topic || I.low);
    v.text = (STK_GAPS.find(([re]) => re.test(s)) || STK_GAPS[STK_GAPS.length - 1])[1];
    if (I.title) v.title = I.title; else if (I.topic) v.title = `Lückentext: ${I.topic}`;
  }
  v.sol = I.opts.sol !== false;
  const r = g.make(v);
  const res = { name: r.name || g.l, fmt: r.fmt || 'a4p', th: I.th || (I.occ && I.occ.th) || r.th || 'indigo', pages: r.pages, notes: r.note ? [r.note] : [], done: [] };
  if (I.title) { const t = stKiTitleEl(res.pages[0], ST_FMT[res.fmt]); if (t) t.tx = I.title; res.name = I.title; }
  const det = id === 'rechnen' ? `${v.n} Aufgaben (${v.ops.join(' ')}) bis ${v.max}` : id === 'mauer' ? `${v.n} Mauern mit ${v.rows} Reihen bis ${v.max}` : id === 'luecke' ? 'Lückentext mit Wörterkasten' : `${v.words.split('\n').length} Wörter`;
  res.done.push(`${g.l}: ${det}`);
  if (v.sol) res.done.push('Lösungsblatt angehängt');
  return res;
}

// ------------------------------------------------------------------ Text passt ins Feld (wird genau gemessen)
let stKiMeasureBox = null;
function stKiNeed(el, th) {
  if (!document.body) return el.h;
  if (!stKiMeasureBox || !stKiMeasureBox.isConnected) {
    stKiMeasureBox = document.createElement('div');
    stKiMeasureBox.setAttribute('aria-hidden', 'true');
    stKiMeasureBox.style.cssText = 'position:fixed;left:-30000px;top:0;visibility:hidden;pointer-events:none;';
    document.body.appendChild(stKiMeasureBox);
  }
  // Hoher Kasten, Text oben: so wird nichts gestaucht und die echte Texthöhe gemessen
  stKiMeasureBox.innerHTML = `<div class="sp-page" style="width:${Math.max(10, stN(el.w, 10)) + 4}mm;height:420mm">${stElHTML({ ...el, x: 0, y: 0, r: 0, h: 400, va: 'top' }, th, {})}</div>`;
  const tx = stKiMeasureBox.querySelector('.se-tx'), inn = stKiMeasureBox.querySelector('.se-in');
  if (!tx || !inn) return el.h;
  const cs = getComputedStyle(tx);
  const px = Math.max(inn.offsetHeight, inn.scrollHeight) + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth);
  return px / ST_MM;
}
function stKiFitEl(el, els, f, th) {
  let need = stKiNeed(el, th);
  if (need <= el.h + 0.4) return 0;
  const others = els.filter((e) => e !== el && !e.hide && !e.kid);
  const below = others.map(stBox).filter((b) => b.y >= el.y + el.h - 0.6 && b.x < el.x + el.w - 0.5 && b.x + b.w > el.x + 0.5).map((b) => b.y);
  // Text in einem Kasten (Form mit Füllung oder Rand) bleibt im Kasten
  const boxes = others.filter((e) => e.t === 'shape' && (e.fill || stN(e.sw) > 0) && !e.tx && e.x <= el.x + 0.5 && e.x + e.w >= el.x + el.w - 0.5 && e.y <= el.y + 0.5 && e.y + e.h > el.y + el.h * 0.5 && e.h < f.h * 0.9).map((e) => e.y + e.h - 1.5);
  // Unten rechts bleibt die Ecke fürs Schulplan-Wasserzeichen frei
  const lim = Math.min(el.x + el.w > f.w - 31 ? f.h - 12.6 : f.h - 5, ...below, ...boxes) - 0.8;
  if (el.y + need <= lim) { el.h = stR(need + 0.3); return 1; }
  const min = stN(el.fs, 11) >= 18 ? 13 : 7.5;
  let fs = stN(el.fs, 11);
  const room = Math.max(el.h, lim - el.y);
  while (fs > min && need > room) {
    fs = Math.max(min, Math.round((fs - (fs > 16 ? 1 : 0.5)) * 2) / 2);
    el.fs = fs;
    need = stKiNeed(el, th);
  }
  // Immer noch zu wenig Platz: nach oben rücken, wenn dort frei ist
  if (need > room + 0.2) {
    const dy = need + 0.3 - room;
    const busy = others.some((e) => { const b = stBox(e); return b.x < el.x + el.w - 0.5 && b.x + b.w > el.x + 0.5 && b.y < el.y && b.y + b.h > el.y - dy; });
    if (!busy && el.y - dy >= 5) { el.y = stR(el.y - dy); el.h = stR(need + 0.3); return 2; }
  }
  el.h = stR(Math.max(el.h, Math.min(need + 0.3, room)));
  return 2;
}
function stKiFitAll(r) {
  const th = stTheme({ th: r.th }), f = ST_FMT[r.fmt] || ST_FMT.a4p;
  r.pages.forEach((pg) => (pg.els || []).forEach((el) => { if (el.t === 'text' && String(el.tx || '').trim()) stKiFitEl(el, pg.els, f, th); }));
}

// ------------------------------------------------------------------ Design aus Anweisung bauen
Studio.kiBuild = (text, seed = Date.now()) => {
  const I = stKiParse(text);
  const pro = Studio.pro();
  const kd = I.kind;
  const notes = [];
  let r = null;
  if (kd.gen) {
    if (pro) { try { r = stKiGenBuild(kd.gen, I); } catch (e) { notes.push(e.message || 'Der Generator hat nicht geklappt.'); } }
    else notes.push(`Automatisch erzeugte ${kd.l} gibt es mit Schulplan Pro. Ich habe dir ein passendes Arbeitsblatt gebaut, das du selbst füllen kannst.`);
  } else if (kd.tpl) {
    const t = typeof ST_TPL !== 'undefined' ? ST_TPL.find((x) => x.id === kd.tpl) : null;
    if (t && t.pro && !pro) notes.push(`„${t.l}“ ist eine Pro-Vorlage. Hier ist eine freie Variante – mit Schulplan Pro bekommst du die volle Vorlage.`);
    else if (t) { try { r = stKiTplBuild(t, I, seed); } catch (e) { console.error(e); } }
  }
  if (!r) {
    const id = STK_BUILD[kd.id] ? kd.id : 'arbeitsblatt';
    if (!STK_BUILD[kd.id]) {
      if (!I.subject && (kd.gen === 'rechnen' || kd.gen === 'mauer')) I.subject = STK_SUBJ[0];
      if (!I.subject && (kd.gen === 'wortsuche' || kd.gen === 'salat' || kd.gen === 'luecke')) I.subject = STK_SUBJ.find((s) => s.k === 'de');
      if (!I.title && !I.topic) I.title = kd.l;
    }
    let c = stKiCtx(I, seed, id);
    let b;
    if (STK_FIXED.has(id)) {
      // Feste Layouts: in A4 bauen (quer mit eigenem Layout), dann gleichmäßig auf A5 verkleinern
      const want = c.fmt, land = want.endsWith('l');
      const qb = land ? STK_BUILD_Q[id] : null;
      c = stKiCtx(I, seed, id, qb ? 'a4l' : 'a4p');
      b = (qb || STK_BUILD[id])(c);
      r = { name: b.name, fmt: c.fmt, th: c.th, pages: b.pages, done: c.done, notes: c.notes };
      const to = land && !qb ? want.slice(0, 2) + 'p' : want;
      if (land && !qb) r.notes.push(`Den ${(STK_DEF[id] || STK_DEF.tpl).l} habe ich im Hochformat gestaltet – so steht alles gut lesbar auf dem Blatt.`);
      if (to !== r.fmt) { stKiScale(r.pages, r.fmt, to); r.fmt = to; }
    } else {
      b = STK_BUILD[id](c);
      r = { name: b.name, fmt: c.fmt, th: c.th, pages: b.pages, done: c.done, notes: c.notes };
    }
    if (c.variant && ['arbeitsblatt', 'test', 'quiz', 'vokabeln', 'packliste'].includes(id)) r.done.push(`Kopf im Stil „${{ classic: 'Klassisch', band: 'Farbband', card: 'Karte', center: 'Zentriert' }[c.variant]}“`);
  }
  if (I.th && r.th !== I.th) r.th = I.th;
  stKiFitAll(r);
  const done = (r.done || []).slice();
  const det = [I.subject ? 'Fach ' + I.subject.l : '', I.cls ? 'Klasse ' + I.cls : I.grade ? 'Klasse ' + I.grade : ''].filter(Boolean).join(' · ');
  if (det) done.push(det);
  done.push(`Farbwelt „${stKiThemeL(r.th)}“`);
  if (r.fmt !== 'a4p') done.push(`Format ${(ST_FMT[r.fmt] || ST_FMT.a4p).l}`);
  return { name: String(r.name || kd.l).slice(0, 80), fmt: r.fmt, th: r.th, pages: r.pages, kind: kd.id, done, notes: [...notes, ...(r.notes || [])], intent: I };
};

// ------------------------------------------------------------------ Antworten der KI
function stKiReplyHTML(done, notes, created) {
  let h = created ? '<b>Fertig! Das habe ich gestaltet:</b>' : '';
  if (done && done.length) h += `<ul class="stk-done">${done.map((x) => `<li>${icon('check')}<span>${esc(x)}</span></li>`).join('')}</ul>`;
  if (notes && notes.length) h += notes.map((x) => `<p class="stk-note">${icon('info')}<span>${esc(x)}</span></p>`).join('');
  if (created) h += '<p class="stk-tip">Sag mir, was ich ändern soll – oder bearbeite alles selbst.</p>';
  return h || 'Erledigt.';
}
function stKiHelpHTML(empty) {
  const ex = empty
    ? ['„Arbeitsblatt über Igel für Klasse 3“', '„Einladung zum Elternabend am 12.3. um 19 Uhr“', '„Urkunde für das Sportfest“', '„Lernplakat zum Wasserkreislauf“', '„Packliste für die Klassenfahrt“']
    : ['„Titel größer und fett“', '„Mach es bunter“ oder „druckfreundlich“', '„Füge 2 Aufgaben hinzu“', '„Namenszeile und Smileys hinzufügen“', '„Rahmen gestrichelt“ · „Seite kariert“', '„Drei Sterne einfügen“', '„Verbessern“ · „Verschönern“'];
  return `<b>Das habe ich nicht ganz verstanden.</b><p>Versuch es zum Beispiel so:</p><ul class="stk-ex-list">${ex.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
}

// ------------------------------------------------------------------ Galerie: Design-KI oben
Studio.kiDraft = '';
Studio.kiHeroHTML = () => `<div class="stk-card" id="stk-card">
    <div class="stk-h"><span class="stk-ic">${icon('sparkles')}</span><div class="stk-ht"><b>Design-KI</b><small>Beschreibe, was du brauchst – die KI gestaltet es für dich. Danach kannst du alles ändern oder selbst weiterbauen.</small></div></div>
    <div class="stk-body">
      <textarea id="stk-in" class="inp stk-in" rows="2" maxlength="600" placeholder="z. B. Arbeitsblatt über Igel für Klasse 3 mit 4 Aufgaben, grün" data-input="stk-draft" aria-label="Was soll die Design-KI gestalten?">${esc(Studio.kiDraft || '')}</textarea>
      <div class="stk-ex">${STK_EX.map((e) => `<button class="chip" data-act="stk-ex" data-v="${esc(e)}">${esc(e)}</button>`).join('')}</div>
      <div class="stk-row"><button class="btn btn-primary" data-act="stk-go">${icon('wand-sparkles')}Design erstellen</button><span class="stk-off">${icon('shield-check')}Läuft offline auf deinem Gerät</span></div>
    </div></div>`;
Studio.kiMount = () => {
  const ta = document.getElementById('stk-in');
  if (ta && !ta.dataset.kb) {
    ta.dataset.kb = '1';
    ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); A['stk-go'](); } });
  }
};
A['stk-draft'] = (el) => { Studio.kiDraft = el.value; };
A['stk-ex'] = (el) => {
  Studio.kiDraft = el.dataset.v;
  const ta = document.getElementById('stk-in');
  if (ta) { ta.value = el.dataset.v; ta.focus(); try { ta.setSelectionRange(ta.value.length, ta.value.length); } catch (x) { /* egal */ } }
};
A['stk-go'] = () => {
  const ta = document.getElementById('stk-in');
  const text = String((ta && ta.value) || Studio.kiDraft || '').trim();
  if (!text) { UI.toast('Beschreibe kurz, was du brauchst – zum Beispiel „Arbeitsblatt über Igel für Klasse 3“.', { ms: 4000 }); if (ta) ta.focus(); return; }
  Studio.kiCreate(text);
};
Studio.kiCreate = (text) => {
  if (!Studio.avail()) return;
  const card = document.getElementById('stk-card');
  const seed = Math.floor(Math.random() * 1e9);
  let r;
  try { r = Studio.kiBuild(text, seed); } catch (e) { console.error(e); UI.toast('Das hat leider nicht geklappt – versuch es bitte etwas anders.', { type: 'err' }); return; }
  const open = () => {
    const d = Studio.newDoc({ name: r.name, fmt: r.fmt, th: r.th, pages: r.pages, tpl: 'ki' });
    d.ki = { q: text, seed, kind: r.kind };
    save();
    Studio.kiDraft = '';
    Studio.kiLogs = Studio.kiLogs || {};
    Studio.kiLogs[d.id] = { draft: '', log: [{ me: true, html: esc(text) }, { html: stKiReplyHTML(r.done, r.notes, true) }] };
    Studio.edit(d.id);
    if (!Studio.wide()) UI.toast('Fertig! Tippe unten auf „KI“, um Änderungen zu wünschen.', { ms: 4500 });
  };
  if (!card || stKiRM()) { open(); return; }
  const steps = ['Anweisung verstehen', 'Layout wählen', 'Farben & Schriften', 'Inhalte einsetzen', 'Feinschliff'];
  const body = card.querySelector('.stk-body');
  card.classList.add('busy');
  body.innerHTML = `<div class="stk-work" role="status" aria-live="polite"><div class="stk-orb">${icon('sparkles')}</div><ol class="stk-steps">${steps.map((s) => `<li><i>${icon('check')}</i><span>${s}</span></li>`).join('')}</ol></div>`;
  const lis = [...body.querySelectorAll('li')];
  const tok = (Studio.kiTok = (Studio.kiTok || 0) + 1);
  const ms = 320;
  lis.forEach((li, i) => setTimeout(() => { if (tok !== Studio.kiTok) return; if (i) lis[i - 1].className = 'done'; li.className = 'on'; }, i * ms));
  setTimeout(() => {
    if (tok !== Studio.kiTok || !card.isConnected) return;
    lis[lis.length - 1].className = 'done';
    setTimeout(() => { if (card.isConnected) open(); }, 280);
  }, steps.length * ms);
};

// ------------------------------------------------------------------ Editor: Platz finden, Bausteine einsetzen
const stKiM = (f) => (f.w < 160 ? 10 : 15);
function stKiGap(pg, f, h, from = 12) {
  const bottom = f.h - 13;
  const iv = (pg.els || []).filter((e) => !e.hide && !e.kid).map(stBox).filter((b) => !(b.w >= f.w * 0.95 && b.h >= f.h * 0.6)).map((b) => [b.y - 2.5, b.y + b.h + 2.5]).sort((a, b) => a[0] - b[0]);
  let y = from;
  for (const [a, b] of iv) { if (b <= y) continue; if (a - y >= h) return stR(y); y = Math.max(y, b); }
  return bottom - y >= h ? stR(y) : null;
}
function stKiFree(pg, x, y, w, h) {
  return !(pg.els || []).some((e) => { if (e.hide || e.kid) return false; const b = stBox(e); return b.x < x + w && b.x + b.w > x && b.y < y + h && b.y + b.h > y; });
}
// Aufgaben einer Seite erkennen: Nummernkreis + Aufgabentext + Antwortfeld darunter (KI-Aufgaben zusätzlich über kt)
const stKiGroupEls = (g) => [g.circle, g.text, ...g.extras, ...g.area].filter(Boolean);
function stKiTasks(pg) {
  const els = pg.els || [];
  const circles = els.filter((e) => e.t === 'shape' && /^\d{1,2}$/.test(String(e.tx || '').trim()) && e.w <= 14 && e.h <= 14 && !e.kid && !e.hide).sort((a, b) => a.y - b.y || a.x - b.x);
  const used = new Set(circles);
  const gs = circles.map((cc) => {
    const g = { n: +String(cc.tx).trim(), circle: cc, text: null, extras: [], area: [] };
    if (cc.kt != null) {
      els.forEach((e) => {
        if (e === cc || e.kt !== cc.kt) return;
        used.add(e);
        const row = Math.abs(stBox(e).y - cc.y) <= 3.5;
        if (row && e.t === 'text' && !g.text && e.x > cc.x && !/^_+\s*\/\s*\d+\s*P\.?$/.test(String(e.tx || '').trim())) g.text = e;
        else if (row) g.extras.push(e);
        else g.area.push(e);
      });
    } else {
      g.text = els.find((e) => e.t === 'text' && !used.has(e) && Math.abs(e.y - cc.y) <= 3.5 && e.x > cc.x && e.x - (cc.x + cc.w) < 8) || null;
      if (g.text) used.add(g.text);
    }
    return g;
  });
  gs.forEach((g, i) => {
    if (g.circle.kt != null) return;
    const tb = g.text ? g.text.y + g.text.h : g.circle.y + g.circle.h;
    const next = gs[i + 1] ? gs[i + 1].circle.y : Infinity;
    const colX = g.text ? g.text.x : g.circle.x + g.circle.w;
    const cand = els.filter((e) => !used.has(e) && !e.kid && !e.hide && ['ruled', 'shape', 'table', 'text'].includes(e.t)).filter((e) => { const b = stBox(e); return b.y >= tb - 1.5 && b.y < next - 1 && b.y - tb < 14 && b.x <= colX + 4 && b.x + b.w > colX; }).sort((a, b) => a.y - b.y);
    if (cand[0]) { g.area = [cand[0]]; used.add(cand[0]); }
  });
  gs.forEach((g) => { const bs = stKiGroupEls(g).map(stBox); g.top = Math.min(...bs.map((b) => b.y)); g.bottom = Math.max(...bs.map((b) => b.y + b.h)); });
  return gs;
}
// Aufgaben untereinander neu verteilen (Antwortfelder wachsen oder schrumpfen), damit neue Aufgaben oder Bausteine passen
function stKiRelayout(pg, f, groups, fresh, o = {}) {
  if (!groups.length) return false;
  if (groups.some((g) => Math.abs(g.circle.x - groups[0].circle.x) > 8)) return false; // mehrspaltig: nicht anfassen
  const all = new Set(groups.flatMap(stKiGroupEls));
  const lastB = groups[groups.length - 1].bottom;
  const others = (pg.els || []).filter((e) => !all.has(e) && !e.kid && !e.hide).map(stBox).filter((b) => !(b.w >= f.w * 0.95 && b.h >= f.h * 0.6));
  if (others.some((b) => b.y + b.h > groups[0].top + 0.5 && b.y < lastB - 0.5)) return false; // fremde Elemente zwischen den Aufgaben
  const top = o.top != null ? o.top : groups[0].top;
  const below = others.filter((b) => b.y >= lastB - 0.5).map((b) => b.y);
  const bottom = Math.min(f.h - 14, ...below) - 4 - (o.shrink || 0);
  const gap = 6;
  const flex = (g) => g.area.length === 1 && ['ruled', 'shape', 'table'].includes(g.area[0].t);
  const head = new Map(groups.map((g) => [g, Math.max(...[g.circle, g.text, ...g.extras].filter(Boolean).map((e) => { const b = stBox(e); return b.y + b.h; })) - g.top]));
  let fixed = 0;
  groups.forEach((g) => { fixed += flex(g) ? head.get(g) + 3 + gap : g.bottom - g.top + gap; });
  fresh.forEach((x) => { fixed += x.textH + 3 + gap; });
  const nflex = groups.filter(flex).length + fresh.length;
  if (!nflex) return false;
  const per = Math.min(95, (bottom - top - fixed + gap) / nflex);
  if (per < 18) return false;
  let y = top;
  groups.forEach((g) => {
    const dy = y - g.top;
    stKiGroupEls(g).forEach((e) => stMoveBy(e, 0, dy));
    if (flex(g)) {
      const a = g.area[0];
      a.y = stR(g.top + dy + head.get(g) + 3);
      a.h = stR(per);
      y = a.y + a.h + gap;
    } else y = g.bottom + dy + gap;
  });
  fresh.forEach((x) => { x.place(stR(y), stR(per)); y += x.textH + 3 + per + gap; });
  return true;
}
// Elemente (y ab 0) in die erste freie Lücke unter dem Titel setzen – sonst Antwortfelder etwas verkleinern, sonst neue Seite
function stKiPut(els, h, o = {}) {
  const d = Studio.doc, f = Studio.fmt();
  let pi = Studio.pi, pg = d.pages[pi];
  const t = stKiTitleEl(pg, f);
  const from = o.from != null ? o.from : t ? t.y + t.h + 2 : 10;
  let y = stKiGap(pg, f, h, from);
  if (y == null && o.squeeze !== false) {
    const gs = stKiTasks(pg);
    if (gs.length) {
      const before = JSON.stringify(pg.els);
      if (stKiRelayout(pg, f, gs, [], { shrink: h + 4 })) y = stKiGap(pg, f, h, from);
      if (y == null) pg.els = JSON.parse(before);
    }
  }
  let fresh = false;
  if (y == null) {
    const ni = pi + 1;
    if (ni < d.pages.length) { const yy = stKiGap(d.pages[ni], f, h, 12); if (yy != null) { y = yy; pi = ni; pg = d.pages[ni]; } }
    if (y == null) {
      if (d.pages.length >= ST_FREE_PAGES && !Studio.pro()) return { err: 'pro' };
      if (d.pages.length >= 40) return { err: 'max' };
      d.pages.splice(pi + 1, 0, { bg: pg.bg || '@w', fr: pg.fr, fc: pg.fc, els: [] });
      pi += 1; pg = d.pages[pi]; y = 15; fresh = true;
    }
    Studio.pi = pi;
  }
  els.forEach((e) => { stMoveBy(e, 0, y); e.id = uid(); pg.els.push(e); });
  return { pi, y, fresh };
}
function stKiPutMsg(r, what) {
  if (r.err === 'pro') return [null, `Für ${what} ist auf der Seite kein Platz mehr. Mit Schulplan Pro kannst du weitere Seiten anlegen – oder mach etwas kleiner.`];
  if (r.err === 'max') return [null, 'Das Design hat schon 40 Seiten.'];
  return [r.fresh ? `${what} auf einer neuen Seite ${r.pi + 1}` : `${what} eingefügt`, null];
}
// Unten im Fußbereich (über dem Wasserzeichen): links Smileys, rechts Punkte. „Viel Erfolg!“ macht dafür Platz.
function stKiFootPut(els, w, h, side) {
  const pg = Studio.page(), f = Studio.fmt();
  const M = stKiM(f);
  const x = side === 'right' ? f.w - M - w : M, y = f.h - 14 - h;
  const wish = pg.els.filter((e) => !e.kid && ((e.t === 'text' && /^(Viel Erfolg!|Good luck!)$/.test(String(e.tx || '').trim())) || (e.t === 'icon' && ['clover', 'sparkles'].includes(e.ic) && e.y > f.h - 40)));
  const blocked = (skip) => pg.els.some((e) => { if (e.hide || e.kid || skip.includes(e)) return false; const b = stBox(e); return b.x < x + w && b.x + b.w > x && b.y < y + h && b.y + b.h > y; });
  if (blocked([])) {
    if (side === 'left' && wish.length && !blocked(wish)) pg.els = pg.els.filter((e) => !wish.includes(e));
    else return false;
  }
  els.forEach((e) => { stMoveBy(e, x, y); e.id = uid(); pg.els.push(e); });
  return true;
}
function stKiDocIntent(d) {
  try { return d && d.ki && d.ki.q ? stKiParse(d.ki.q) : null; } catch (e) { return null; }
}
// Punktetabelle einer Klassenarbeit an die Aufgaben anpassen
function stKiSyncPoints(d) {
  const nums = [...new Set(d.pages.flatMap((p) => stKiTasks(p).map((g) => g.n)))].sort((a, b) => a - b);
  d.pages.forEach((p) => p.els.forEach((e) => {
    if (e.t !== 'table' || !Array.isArray(e.cells) || e.cells.length !== 2 || e.cells[0][0] !== 'Aufgabe' || e.cells[1][0] !== 'Punkte') return;
    e.cells = [['Aufgabe', ...nums.map(String), 'Gesamt'], ['Punkte', ...nums.map(() => ''), '']];
    e.cw = [2, ...nums.map(() => 1), 1.6];
    e.ca = ['left', ...nums.map(() => 'center'), 'center'];
  }));
}
function stKiAddTasks(n) {
  const d = Studio.doc, f = Studio.fmt();
  const M = stKiM(f);
  let pi = Studio.pi;
  let groups = stKiTasks(d.pages[pi]);
  if (!groups.length) for (let i = d.pages.length - 1; i >= 0; i--) { const g = stKiTasks(d.pages[i]); if (g.length) { groups = g; pi = i; break; } }
  const maxN = Math.max(0, ...d.pages.flatMap((p) => stKiTasks(p).map((g) => g.n)));
  const I = stKiDocIntent(d);
  const quiz = !!(d.ki && d.ki.kind === 'quiz');
  const sk = I && I.subject && STK_TASKS[I.subject.k] ? I.subject.k : 'allg';
  const topic = (I && I.topic) || '';
  const have = new Set(d.pages.flatMap((p) => p.els.map((e) => String(e.tx || ''))));
  const pool = STK_TASKS[sk].filter(([t]) => topic || !t.includes('{T}')).map(([t, ty]) => [t.replace(/\{T\}/g, topic), ty]).filter(([t]) => !have.has(t));
  const last = groups[groups.length - 1];
  const cc = last ? last.circle : TT.num(M, 0, 1);
  const tt = last && last.text ? last.text : { x: stR(cc.x + 12), w: stR(f.w - M - cc.x - 12), fs: 12, fw: 600 };
  const a0 = last && last.area.length === 1 && last.area[0].t === 'ruled' ? last.area[0] : null;
  const mk = (i) => {
    const num = maxN + 1 + i;
    const [tx, ty] = quiz ? [`Frage ${num}: Hier steht deine Frage.`, 'quiz'] : pool[i] || ['Aufgabe: Was ist zu tun?', 'lines'];
    const fs = stN(tt.fs, 12);
    const textH = Math.max(6, stKiEst(tx, fs, tt.w));
    const kt = 'k' + uid();
    const build = (y, per) => {
      const c = { ...stClone(cc), id: uid(), tx: String(num), y: stR(y), kt };
      delete c.lock; delete c.kid;
      const t = { t: 'text', x: tt.x, y: stR(y + 0.9), w: tt.w, h: textH, tx, fs, fw: stN(tt.fw, 600), kt, id: uid() };
      if (tt.ff) t.ff = tt.ff;
      if (tt.c) t.c = tt.c;
      let area;
      if (ty === 'quiz') area = { t: 'text', x: tt.x, y: stR(y + textH + 2), w: tt.w, h: 20, tx: 'Antwort A\nAntwort B\nAntwort C', fs: Math.max(9, fs - 0.5), ls: 'check', lh: 1.6, kt, id: uid(), ...(tt.ff ? { ff: tt.ff } : {}) };
      else if (a0 && (ty === 'lines' || ty === 'school')) { area = { ...stClone(a0), id: uid(), x: tt.x, w: tt.w, y: stR(y + textH + 3), h: per, kt }; delete area.lock; }
      else area = { ...stKiArea({ k: 1, young: false, kids: false, words: [] }, ty === 'match' || ty === 'check' ? 'lines' : ty, tt.x, stR(y + textH + 3), tt.w, per)[0], id: uid(), kt };
      return [c, t, area];
    };
    return { textH, build, place: (y, per) => build(y, per).forEach((e) => d.pages[pi].els.push(e)) };
  };
  const fresh = Array.from({ length: n }, (_, i) => mk(i));
  if (!quiz && groups.length && stKiRelayout(d.pages[pi], f, groups, fresh)) {
    Studio.pi = pi;
    stKiSyncPoints(d);
    return [`${plural(n, 'Aufgabe', 'Aufgaben')} hinzugefügt – die Antwortfelder habe ich neu verteilt`, null];
  }
  let ok = 0, msg = null;
  for (const x of fresh) {
    const els = x.build(0, 36);
    const h = Math.max(...els.map((e) => { const b = stBox(e); return b.y + b.h; }));
    const r = stKiPut(els, h);
    if (r.err) { msg = stKiPutMsg(r, quiz ? 'weitere Fragen' : 'weitere Aufgaben')[1]; break; }
    ok++;
  }
  if (ok) stKiSyncPoints(d);
  return [ok ? `${plural(ok, quiz ? 'Frage' : 'Aufgabe', quiz ? 'Fragen' : 'Aufgaben')} hinzugefügt` : null, msg];
}
function stKiRemoveTask() {
  const d = Studio.doc, f = Studio.fmt();
  for (let i = d.pages.length - 1; i >= 0; i--) {
    const pg = d.pages[i];
    const gs = stKiTasks(pg);
    if (!gs.length) continue;
    const g = gs.slice().sort((a, b) => a.n - b.n || a.top - b.top)[gs.length - 1];
    const rm = new Set(stKiGroupEls(g));
    pg.els = pg.els.filter((e) => !rm.has(e));
    const rest = stKiTasks(pg);
    if (rest.length) stKiRelayout(pg, f, rest, []);
    stKiSyncPoints(d);
    return `Aufgabe ${g.n} entfernt`;
  }
  return null;
}
// Namenszeile, Smileys und Punkte erkennen
const stKiIsName = (e) => e.t === 'text' && /^(Name|Datum|Klasse|Name des Kindes|Unterschrift)\s*:$/.test(String(e.tx || '').trim());
function stKiNameEls(pg) {
  const labels = (pg.els || []).filter(stKiIsName);
  const out = new Set(labels);
  labels.forEach((l) => (pg.els || []).forEach((e) => {
    if (e.t === 'line' && Math.abs(Math.min(e.y1, e.y2) - (l.y + 5.2)) < 1.6 && Math.min(e.x1, e.x2) >= l.x && Math.min(e.x1, e.x2) - l.x < 45) out.add(e);
    if (e.t === 'text' && e.tx === '{Name}' && Math.abs(e.y - l.y) < 2.5) out.add(e);
  }));
  return [...out];
}
const stKiIsFace = (e) => (e.t === 'icon' && ['smile', 'meh', 'frown'].includes(e.ic)) || (e.t === 'text' && /^So gut konnte ich das/.test(String(e.tx || '')));
const stKiIsPoints = (e) => e.t === 'text' && /^(Punkte|Richtig):.*(\n|Note)/.test(String(e.tx || ''));
function stKiAddNameRow(ph) {
  const f = Studio.fmt(), pg = Studio.page();
  const M = stKiM(f), W = f.w - 2 * M;
  const ex = stKiNameEls(pg);
  if (ex.length) {
    if (ph && !ex.some((e) => e.tx === '{Name}')) {
      const lb = ex.find((e) => e.t === 'text' && /^Name/.test(e.tx));
      const ln = lb && ex.find((e) => e.t === 'line' && Math.abs(Math.min(e.y1, e.y2) - (lb.y + 5.2)) < 1.6 && Math.min(e.x1, e.x2) - lb.x < 45);
      if (ln) { pg.els.push({ t: 'text', id: uid(), x: stR(Math.min(ln.x1, ln.x2) + 1), y: stR(lb.y - 0.6), w: stR(Math.abs(ln.x2 - ln.x1) - 2), h: 6, tx: '{Name}', fs: 11, fw: 650, c: '@a' }); return ['Platzhalter {Name} in die Namenszeile gesetzt', null]; }
    }
    return [null, 'Eine Namenszeile gibt es auf dieser Seite schon.'];
  }
  const els = stKiNameRow({ M, W, k: f.w < 160 ? 0.84 : 1 }, 0, ph);
  const t = stKiTitleEl(pg, f);
  const from = t ? t.y + t.h + 2 : 8;
  let y = stKiGap(pg, f, 9, from);
  if (y == null || y > from + 30) {
    const gs = stKiTasks(pg);
    let done = false;
    // 1. Aufgaben etwas nach unten rücken (Antwortfelder werden kleiner)
    if (gs.length && gs[0].top >= from - 0.5) {
      const before = JSON.stringify(pg.els);
      if (stKiRelayout(pg, f, gs, [], { top: gs[0].top + 12 })) { const yy = stKiGap(pg, f, 9, from); if (yy != null && yy <= from + 30) { y = yy; done = true; } }
      if (!done) pg.els = JSON.parse(before);
    }
    // 2. Alles darunter verschieben, wenn unten noch Platz ist
    if (!done) {
      const bottom = Math.max(0, ...(pg.els || []).filter((e) => !e.kid && !e.hide).map((e) => { const b = stBox(e); return b.y + b.h; }));
      if (bottom + 12 <= f.h - 13) { (pg.els || []).forEach((e) => { if (!e.kid && stBox(e).y >= from - 0.5) stMoveBy(e, 0, 12); }); y = stR(from + 1); done = true; }
    }
    if (!done && y == null) return [null, 'Für die Namenszeile ist auf der Seite kein Platz mehr.'];
  }
  els.forEach((e) => { stMoveBy(e, 0, y); e.id = uid(); pg.els.push(e); });
  return [ph ? 'Namenszeile mit Platzhalter {Name}' : 'Namenszeile (Name, Datum, Klasse)', null];
}
// Deko für Anlässe: kleine Symbole in freie Ecken
function stKiOccDecor(occ) {
  const pg = Studio.page(), f = Studio.fmt();
  const M = stKiM(f);
  const spots = [[f.w - M - 11, 3.5], [f.w - M - 24, 3.5], [M, 3.5], [M, f.h - 27], [f.w / 2 - 5, f.h - 27], [f.w - M - 40, f.h - 27]];
  let n = 0;
  for (const [x, y] of spots) {
    if (n >= 3) break;
    if (!stKiFree(pg, x - 1, y - 1, 12, 12)) continue;
    const ic = stKiIc(occ.ic[n % occ.ic.length]) || 'star';
    pg.els.push({ t: 'icon', id: uid(), ic, x: stR(x), y: stR(y), w: 10, h: 10, c: n % 2 ? '@a' : '@b', sw: 1.8 });
    n++;
  }
  return n;
}

// ------------------------------------------------------------------ Verbessern
function stKiLum(hex) { const [r, g, b] = stRGB(hex).map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }
function stKiContrast(a, b) { const x = stKiLum(a), y = stKiLum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
function stKiImprove(d) {
  const f = ST_FMT[d.fmt] || ST_FMT.a4p, th = stTheme(d);
  const cnt = { grow: 0, shrink: 0, inside: 0, align: 0, contrast: 0, fonts: 0, empty: 0, min: 0, overlap: 0 };
  d.pages.forEach((pg) => {
    const n0 = pg.els.length;
    pg.els = pg.els.filter((e) => !(e.t === 'text' && !String(e.tx || '').trim() && !e.bg && !stN(e.bw)));
    cnt.empty += n0 - pg.els.length;
    pg.els.forEach((e) => {
      if (e.t === 'line' || e.kid || e.lock) return;
      const bleed = (e.t === 'shape' || e.t === 'image' || e.t === 'icon') && (e.w >= f.w * 0.9 || e.h >= f.h * 0.9 || e.x <= 0.5 || e.y <= 0.5 || e.x + e.w >= f.w - 0.5 || e.y + e.h >= f.h - 0.5);
      if (bleed) return;
      const m = e.t === 'text' || e.t === 'table' ? 6 : 3;
      let ch = false;
      if (e.w > f.w - 2 * m) { e.w = stR(f.w - 2 * m); ch = true; }
      if (e.x < m) { e.x = m; ch = true; }
      if (e.x + e.w > f.w - m) { e.x = stR(f.w - m - e.w); ch = true; }
      if (e.h < f.h - 2 * m) {
        if (e.y < m) { e.y = m; ch = true; }
        if (e.y + e.h > f.h - m) { e.y = stR(Math.max(m, f.h - m - e.h)); ch = true; }
      }
      if (ch) cnt.inside++;
    });
    pg.els.forEach((e) => { if ((e.t === 'text' || e.t === 'table') && stN(e.fs, 11) < 7) { e.fs = 7.5; cnt.min++; } });
    pg.els.forEach((e) => { if (e.t === 'text' && String(e.tx || '').trim() && !e.lock) { const r = stKiFitEl(e, pg.els, f, th); if (r === 1) cnt.grow++; if (r === 2) cnt.shrink++; } });
    const col = pg.els.filter((e) => ['text', 'table', 'ruled'].includes(e.t) && !e.lock && !e.kid && e.w < f.w * 0.95);
    col.forEach((e) => {
      if (e.al === 'center' || e.al === 'right') return;
      const near = col.filter((o) => Math.abs(o.x - e.x) <= 2.2).map((o) => stR(o.x));
      if (near.length < 3) return;
      const freq = {};
      near.forEach((x) => { freq[x] = (freq[x] || 0) + 1; });
      const best = +Object.entries(freq).sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0];
      if (freq[best] >= 2 && Math.abs(best - e.x) > 0.25) { e.x = best; cnt.align++; }
    });
    pg.els.forEach((e, i) => {
      if (e.t !== 'text' && !(e.t === 'shape' && e.tx)) return;
      if (!String(e.tx || '').trim()) return;
      const fg = stCol(e.c || '@i', th);
      let bg = e.t === 'shape' ? (e.fill ? stCol(e.fill, th) : null) : e.bg ? stCol(e.bg, th) : null;
      if (!bg || bg === 'transparent') {
        const cx = e.x + e.w / 2, cy = e.y + Math.min(e.h, 8) / 2;
        const under = pg.els.slice(0, i).reverse().find((s) => s.t === 'shape' && s.fill && !s.hide && cx >= s.x && cx <= s.x + s.w && cy >= s.y && cy <= s.y + s.h);
        bg = under ? stCol(under.fill, th) : stCol(pg.bg || '@w', th);
      }
      if (fg === 'transparent' || bg === 'transparent') return;
      if (stKiContrast(fg, bg) < 2.6) { e.c = stKiContrast('#ffffff', bg) >= stKiContrast(stCol('@i', th), bg) ? '@w' : '@i'; cnt.contrast++; }
    });
    const tx = pg.els.filter((e) => e.t === 'text' && !e.hide && String(e.tx || '').trim() && !e.kid);
    for (let a = 0; a < tx.length; a++) for (let b = a + 1; b < tx.length; b++) {
      const A = tx[a], B = tx[b];
      const ox = Math.min(A.x + A.w, B.x + B.w) - Math.max(A.x, B.x), oy = Math.min(A.y + A.h, B.y + B.h) - Math.max(A.y, B.y);
      if (ox > 2 && oy > 1.5 && !A.bg && !B.bg) cnt.overlap++;
    }
  });
  const all = d.pages.flatMap((p) => p.els.filter((e) => e.t === 'text' || (e.t === 'shape' && e.tx)));
  const fams = {};
  all.forEach((e) => { const k = e.ff || 'sans'; fams[k] = (fams[k] || 0) + 1; });
  const keys = Object.keys(fams).sort((a, b) => fams[b] - fams[a]);
  if (keys.length > 3) { const keep = new Set(keys.slice(0, 2)); all.forEach((e) => { if (!keep.has(e.ff || 'sans')) { e.ff = keys[0]; cnt.fonts++; } }); }
  const out = [];
  if (cnt.grow) out.push(`${plural(cnt.grow, 'Textfeld', 'Textfelder')} vergrößert, damit der ganze Text zu sehen ist`);
  if (cnt.shrink) out.push(`${plural(cnt.shrink, 'Text', 'Texte')} etwas kleiner geschrieben, damit ${cnt.shrink > 1 ? 'sie' : 'er'} ins Feld ${cnt.shrink > 1 ? 'passen' : 'passt'}`);
  if (cnt.inside) out.push(`${plural(cnt.inside, 'Element', 'Elemente')} vom Rand auf die Seite geholt (druckbar)`);
  if (cnt.min) out.push(`${plural(cnt.min, 'Text', 'Texte')} auf lesbare Mindestgröße gesetzt`);
  if (cnt.align) out.push(`${plural(cnt.align, 'Element', 'Elemente')} sauber links ausgerichtet`);
  if (cnt.contrast) out.push(`Kontrast bei ${plural(cnt.contrast, 'Text', 'Texten')} verbessert`);
  if (cnt.fonts) out.push('Schriftarten vereinheitlicht (höchstens zwei)');
  if (cnt.empty) out.push(`${plural(cnt.empty, 'leeres Textfeld', 'leere Textfelder')} entfernt`);
  return { done: out.length ? out : ['Alles geprüft: Texte passen, Ränder, Abstände und Kontraste sind gut'], notes: cnt.overlap ? [`Achtung: ${cnt.overlap === 1 ? 'Zwei Texte überlappen' : cnt.overlap + '-mal überlappen Texte'} – schau es dir kurz an.`] : [] };
}

// ------------------------------------------------------------------ Verschönern (vier Stile im Wechsel)
const STK_LIVELY = ['indigo', 'koralle', 'mint', 'sonne', 'beere', 'himmel', 'wald', 'ozean'];
function stKiBeautify(d) {
  const f = ST_FMT[d.fmt] || ST_FMT.a4p;
  const M = stKiM(f);
  const step = (d.kiB = ((d.kiB || 0) % 4) + 1);
  // Änderungen des letzten Stils zurücknehmen
  d.pages.forEach((pg) => {
    pg.els = pg.els.filter((e) => !e.kid);
    if (pg.kiFr0 !== undefined) { pg.fr = pg.kiFr0 || 'none'; if (pg.kiFbh0 != null) pg.fbh = pg.kiFbh0; else delete pg.fbh; delete pg.kiFr0; delete pg.kiFbh0; }
    pg.els.forEach((e) => {
      if (e.kiC0 !== undefined) { if (e.kiC0) e.c = e.kiC0; else delete e.c; delete e.kiC0; }
      if (e.kiF0 !== undefined) { if (e.kiF0) e.ff = e.kiF0; else delete e.ff; delete e.kiF0; }
      if (e.t === 'text' && /^#(000|000000|111|111111|111827)$/i.test(e.c || '')) e.c = '@i';
    });
  });
  if (step === 1 && d.kiTh0) { d.th = d.kiTh0; delete d.kiTh0; }
  const I = stKiDocIntent(d);
  const ic = I ? stKiTopicIcon(I, I.kind && I.kind.id) : 'sparkles';
  const setFr = (pg, fr, fbh) => { pg.kiFr0 = pg.fr || ''; if (pg.fbh != null) pg.kiFbh0 = pg.fbh; pg.fr = fr; if (fbh != null) pg.fbh = fbh; };
  const accentTitle = (pg) => { const t = stKiTitleEl(pg, f); if (t && t.c !== '@w' && stDark(t.c || '@i', stTheme(d))) { t.kiC0 = t.c || ''; t.c = '@a'; } return t; };
  let label = '';
  d.pages.forEach((pg, pi) => {
    const bandTop = (pg.els || []).some((e) => e.t === 'shape' && e.y <= 0.5 && e.w >= f.w * 0.9 && e.h >= 15);
    if (step === 1) {
      label = 'Akzente: Titel in Akzentfarbe, abgerundeter Rahmen und ein passendes Symbol';
      if (!bandTop) setFr(pg, 'round');
      const t = bandTop ? null : accentTitle(pg);
      if (t && pi === 0) {
        if (stKiFree(pg, t.x, t.y + t.h + 0.8, 26, 2.2)) pg.els.push({ t: 'shape', sh: 'round', id: uid(), x: t.x, y: stR(t.y + t.h + 1), w: 26, h: 1.6, rad: 0.8, fill: '@b', kid: 1 });
        const x = f.w - M - 13, y = Math.max(6, t.y);
        if (stKiFree(pg, x - 1, y - 1, 14, 14)) pg.els.push({ t: 'icon', id: uid(), ic, x, y, w: 12, h: 12, c: '@a', sw: 1.8, kid: 1 });
      }
    } else if (step === 2) {
      label = 'Farbband oben und unten';
      if (!bandTop) { setFr(pg, 'band', 7); accentTitle(pg); } else setFr(pg, 'corner');
    } else if (step === 3) {
      label = 'Verspielt: Farbkreise, Sterne und runde Schrift';
      pg.els.unshift({ t: 'shape', sh: 'ellipse', id: uid(), x: stR(f.w - 34), y: -20, w: 56, h: 56, fill: '@as', o: 0.8, kid: 1 }, { t: 'shape', sh: 'ellipse', id: uid(), x: -22, y: stR(f.h - 36), w: 50, h: 50, fill: '@bs', o: 0.8, kid: 1 });
      const t = stKiTitleEl(pg, f);
      if (t && (!t.ff || t.ff === 'sans')) { t.kiF0 = t.ff || ''; t.ff = 'round'; }
      [[f.w - M - 30, 6], [f.w - M - 6, 26], [M - 2, f.h - 46]].forEach(([x, y], i) => { if (stKiFree(pg, x, y, 7, 7)) pg.els.push({ t: 'icon', id: uid(), ic: i === 1 ? 'sparkle' : 'star', x: stR(x), y: stR(y), w: 6, h: 6, c: i % 2 ? '@a' : '@b', fill: i % 2 ? '' : '@b', sw: 1.6, kid: 1 }); });
    } else {
      if (pi === 0) {
        if (!d.kiTh0) d.kiTh0 = d.th;
        const i = STK_LIVELY.indexOf(d.th);
        d.th = STK_LIVELY[(i + 1 + STK_LIVELY.length) % STK_LIVELY.length];
      }
      label = `Neue Farbwelt „${stKiThemeL(d.th)}“ mit Eckrahmen`;
      if (!bandTop) setFr(pg, 'corner');
    }
  });
  return { done: [label], notes: ['Noch einmal „Verschönern“ zeigt den nächsten Stil. „Rückgängig“ holt den vorherigen zurück.'] };
}

// ------------------------------------------------------------------ Editor: Befehle verstehen und ausführen
function stKiReplace(r, q, seed) {
  const d = Studio.doc;
  Studio.stopEdit();
  d.pages = r.pages.map((p) => ({ ...stClone(p), els: (p.els || []).map((e) => ({ ...stClone(e), id: uid() })) }));
  d.fmt = r.fmt; d.th = r.th;
  if (!d.name || d.name === 'Neues Design' || d.ki) d.name = r.name;
  d.ki = { q, seed, kind: r.kind };
  delete d.kiB; delete d.kiTh0;
  Studio.pi = 0; Studio.sel = null; Studio.propsOpen = false;
  Studio.renderPages(); Studio.commit(); Studio.renderTop();
  requestAnimationFrame(() => { if (Studio.root) Studio.zoomFit(); });
}
const STK_CMD = /titel|überschrift|ueberschrift|größer|groesser|kleiner|fett|kursiv|zentrier|mittig|schrift|farbe|bunter|druckfreundlich|rahmen|hintergrund|kariert|karo|liniert|muster|aufgabe|frage|namen|smiley|punkte|linien|malfeld|zeichenfeld|rechenkasten|merk|info|tabelle|seite|schneide|unterschrift|symbol|stern|herz|wasserzeichen|verbesser|verschöner|verschoener|schöner|schoener|lösch|loesch|entfern|rückgängig|rueckgaengig|quer|hochformat|deko|weihnacht|ostern|herbst|winter|sommer|frühling|kindlich|kinderfreundlich|bunt|kreis|rechteck|dreieck|sprechblase/;
function stKiTargets(kind) {
  const d = Studio.doc;
  if (kind === 'sel') { const e = Studio.selEl(); return e ? [e] : []; }
  if (kind === 'all') return d.pages.flatMap((p) => p.els.filter((e) => e.t === 'text' || (e.t === 'shape' && e.tx)));
  const t = stKiTitleEl(Studio.page(), Studio.fmt()) || stKiTitleEl(d.pages[0], Studio.fmt());
  return t ? [t] : [];
}
const STK_FONTS = [[/handschrift|schreibschrift|handgeschrieben/, 'hand', 'Handschrift'], [/kindlich|(?:^|\s)rund|verspielt|kinderschrift/, 'round', 'Rund'], [/serif|elegant|zeitung|klassisch/, 'serif', 'Serif'], [/schreibmaschine/, 'mono', 'Schreibmaschine'], [/plakat|plakativ/, 'display', 'Plakat'], [/normale schrift|standardschrift|standard-schrift|moderne schrift|schlichte schrift/, 'sans', 'Inter']];
const STK_TCOL = { schwarz: '#111111', 'weiß': '#ffffff', weiss: '#ffffff' };
const STK_NOSYM = /^(?:smileys?|gesicht(?:er)?|selbsteinschätzung|punkte?|noten?|namen?s?|namenszeile|aufgaben?|fragen?|linien|zeilen|tabellen?|kreis(?:e|en)?|rechtecke?n?|kasten|kästen|dreiecke?n?|sprechblasen?|rauten?|siegel|banner|rahmen|seiten?|titel|überschrift|schrift|farben?|muster|hintergrund|deko|merke|merkkasten|info|infokasten|malfeld|zeichenfeld|rechenkasten|unterschrift|wasserzeichen)$/;
const STK_SHAPES = { kreis: ['ellipse', 'Kreis'], rechteck: ['round', 'Rechteck'], kasten: ['round', 'Kasten'], dreieck: ['triangle', 'Dreieck'], sprechblase: ['speech', 'Sprechblase'], raute: ['diamond', 'Raute'], siegel: ['burst', 'Siegel'], banner: ['banner', 'Banner'] };
Studio.kiApply = (text) => {
  const d = Studio.doc;
  const raw = String(text || '').trim().slice(0, 600);
  const low = stKiLow(raw);
  const done = [], notes = [];
  const R = () => ({ html: stKiReplyHTML(done, notes, false) });
  const empty = d.pages.every((p) => !p.els.length);
  if (/^(?:bitte )?(?:rückgängig|rueckgaengig|undo|zurück|mach (?:das|es) rückgängig)/.test(low)) {
    if (!Studio.past.length && Studio.json() === Studio.snap) { notes.push('Es gibt nichts zum Rückgängigmachen.'); return R(); }
    Studio.undo(); done.push('Letzte Änderung zurückgenommen'); return R();
  }
  if (/^(?:hilfe|help|was kannst du|\?)/.test(low)) return { html: stKiHelpHTML(empty) };
  // Neues Design aus einer Beschreibung
  const kind = stKiKind(low);
  const docKind = kind && !(kind.id === 'arbeitsblatt' && !/arbeitsblatt|arbeitsbogen|übungsblatt|uebungsblatt|aufgabenblatt/.test(low));
  const create = /^(?:bitte )?(?:erstell|mach mir|mache mir|mach ein|mach eine|mache ein|mache eine|bau|gestalt|entwirf|entwerfe|ich brauch|ich möcht|ich moecht|ich hätte gern|ich haette gern|generier|neu(?:es|e|en)?(?![a-zäöüß])|design für)/.test(low);
  const adding = /füg|fueg|hinzu|dazu|ergänz|ergaenz|einfüg|einfueg|(?:^|\s)noch\s|mehr\s|weitere|zusätzlich|zusaetzlich/.test(low);
  if ((kind && empty && !adding) || (docKind && create && !adding) || (empty && !adding && !STK_CMD.test(low))) {
    const seed = Math.floor(Math.random() * 1e9);
    const r = Studio.kiBuild(raw, seed);
    stKiReplace(r, raw, seed);
    return { html: stKiReplyHTML(r.done, r.notes, true) };
  }
  // „Titel: Igel im Herbst“ / „Der Titel soll Igel im Herbst heißen“ → wie in Anführungszeichen
  let rawT = raw;
  if (!/[„“"«»]/.test(raw)) {
    const tm = raw.match(/(?:titel|überschrift|ueberschrift)\s*[:=]\s*([^,;!?\n]{2,80}?)(?=\s*(?:[,;!?\n]|\.(?:\s|$)|\s+und\s+|$))/i)
      || raw.match(/(?:titel|überschrift|ueberschrift)\s+(?:soll|muss)\s+(?:jetzt\s+)?([^,;!?\n]{2,80}?)\s+(?:heißen|heissen|lauten)(?=\s*(?:[,;.!?\n]|$))/i)
      || raw.match(/(?:titel|überschrift|ueberschrift)\s+(?:heißt|heisst|lautet)\s+([^,;!?\n]{2,80}?)(?=\s*(?:[,;!?\n]|\.(?:\s|$)|\s+und\s+|$))/i)
      || raw.match(/(?:ändere|aendere|änder|aender|setze|setz|nenne|nenn)\s+(?:den\s+|die\s+)?(?:titel|überschrift|ueberschrift)\s+(?:in|zu|auf)\s+([^,;!?\n]{2,80}?)(?=\s*(?:[,;!?\n]|\.(?:\s|$)|\s+und\s+|$))/i);
    if (tm && !stKiColor(stKiLow(tm[1])) && !/größer|groesser|kleiner|fett|kursiv|mitte|zentr|schrift|farbe|bunt/i.test(tm[1])) rawT = raw.slice(0, tm.index) + `Titel „${tm[1].trim()}“` + raw.slice(tm.index + tm[0].length);
  }
  const before = new Set(d.pages.flatMap((p) => p.els));
  let refit = false;
  const quotes = [];
  const masked = rawT.replace(/[„“"«»]([^„“"”«»]{1,120})[“”"«»]/g, (m, s) => { quotes.push(s.trim()); return ` §${quotes.length - 1}§ `; });
  const lw = stKiLow(masked)
    .replace(/name,?\s*(?:und\s*)?(?:datum|klasse)(?:\s*(?:,|und)\s*(?:datum|klasse))*/g, 'namenszeile')
    .replace(/schwarz[\s-]?(?:und[\s-])?wei(?:ß|ss)/g, 'schwarzweiß');
  const clauses = lw.split(/[.;!?\n]+|,|\s+(?:und|dann|danach|außerdem|ausserdem|sowie|plus)\s+/).map((s) => s.trim()).filter(Boolean);
  const f0 = Studio.fmt();
  let target = Studio.selEl() ? 'sel' : null;
  const flags = { improve: false, beautify: false };
  let selDeleted = false;
  const unknown = [];
  for (const c of clauses) {
    const rm = /lösch|loesch|entfern|(?:^|\s)weg(?:\s|$)|(?:^|\s)raus(?:\s|$)|(?:^|\s)ohne\s|(?:^|\s)keine?n?\s|nicht mehr|ausblend|verstecken/.test(c);
    const del = /lösch|loesch|entfern|(?:^|\s)weg(?:\s|$)|(?:^|\s)raus(?:\s|$)/.test(c);
    const tg = /titel|überschrift|ueberschrift|headline/.test(c) ? 'title' : /(?:^|\s)(?:alle[ns]?|ganze[ns]?|gesamte[ns]?|überall|ueberall)(?:\s|$)|(?:^|\s)texte?(?:\s|$)/.test(c) ? 'all' : /auswahl|markiert|ausgewählt|ausgewaehlt|dieses element|das element/.test(c) ? 'sel' : null;
    if (tg) target = tg;
    const qi = (c.match(/§(\d+)§/) || [])[1];
    const qtext = qi != null ? quotes[+qi] : '';
    let hit = false;
    const pg = Studio.page();
    const f = Studio.fmt();
    const fM = stKiM(f), fW = f.w - 2 * fM;
    const put = (els, h, what) => { const r = stKiPut(els, h); const [ok, err] = stKiPutMsg(r, what); if (ok) done.push(ok); if (err) notes.push(err); hit = true; };
    // Wasserzeichen
    if (/wasserzeichen|schulplan-?logo/.test(c)) {
      const off = rm || /(?:^|\s)aus(?:\s|$)|abschalt/.test(c);
      if (off && !Studio.pro()) notes.push('Das Schulplan-Wasserzeichen entfernen kannst du mit Schulplan Pro.');
      else { Studio.st().noWm = off; save(); done.push(off ? 'Wasserzeichen entfernt – deine Designs werden ohne Logo gedruckt' : 'Wasserzeichen ist wieder an'); }
      continue;
    }
    if (/verbesser|optimier|aufräum|aufraeum|korrigier|ausricht|überprüf|ueberpruef|(?:^|\s)prüf|(?:^|\s)pruef|ordentlich/.test(c)) { flags.improve = true; hit = true; }
    if (/verschöner|verschoener|schöner|schoener|hübsch|huebsch|peppig|dekorier|(?:^|\s)deko(?:\s|$)|aufwert|mach es schön/.test(c)) { flags.beautify = true; hit = true; }
    if (hit) continue;
    // Seite leeren
    if (/(?:alles|alle elemente)\s+(?:löschen|loeschen|entfernen|weg)|(?:lösch\w*|loesch\w*|entfern\w*)\s+(?:alles|alle elemente)|von vorne|neu anfangen/.test(c)) {
      d.pages = [{ ...d.pages[0], els: [] }]; Studio.pi = 0; Studio.sel = null; done.push('Alles gelöscht – mit „Rückgängig“ kommt alles zurück');
      continue;
    }
    if (/seite\s+(?:leeren|leer machen)|leere die seite|mach die seite leer/.test(c)) {
      pg.els = []; Studio.sel = null; done.push('Seite geleert – mit „Rückgängig“ kommt alles zurück');
      continue;
    }
    // Format
    if (/querformat|(?:^|\s)quer(?:\s|$)/.test(c)) { const nf = d.fmt.startsWith('a5') ? 'a5l' : 'a4l'; if (d.fmt !== nf) { stKiScale(d.pages, d.fmt, nf); d.fmt = nf; refit = true; done.push('Querformat'); } else notes.push('Das Design ist schon im Querformat.'); hit = true; }
    else if (/hochformat/.test(c)) { const nf = d.fmt.startsWith('a5') ? 'a5p' : 'a4p'; if (d.fmt !== nf) { stKiScale(d.pages, d.fmt, nf); d.fmt = nf; refit = true; done.push('Hochformat'); } else notes.push('Das Design ist schon im Hochformat.'); hit = true; }
    if (/(?:^|\s)a5(?:\s|$)/.test(c) && !d.fmt.startsWith('a5')) { const nf = 'a5' + d.fmt.slice(2); stKiScale(d.pages, d.fmt, nf); d.fmt = nf; refit = true; done.push('Format A5'); hit = true; }
    else if (/(?:^|\s)a4(?:\s|$)/.test(c) && !d.fmt.startsWith('a4')) { const nf = 'a4' + d.fmt.slice(2); stKiScale(d.pages, d.fmt, nf); d.fmt = nf; refit = true; done.push('Format A4'); hit = true; }
    // Rahmen
    if (/rahmen|umrandung|(?:^|\s)rand(?:\s|$)/.test(c)) {
      hit = true;
      if (rm) { d.pages.forEach((p) => { p.fr = 'none'; }); done.push('Rahmen entfernt'); }
      else {
        const map = [['doppel', 'double'], ['gestrichelt', 'dash'], ['strich', 'dash'], ['abgerundet', 'round'], ['rund', 'round'], ['gepunktet', 'dots'], ['punkt', 'dots'], ['dick', 'thick'], ['breit', 'thick'], ['ecke', 'corner'], ['kopfband', 'band'], ['band', 'band'], ['streifen', 'stripe'], ['schlicht', 'line'], ['dünn', 'line'], ['einfach', 'line']];
        const k = (map.find(([w]) => c.includes(w)) || [0, 'round'])[1];
        const col = stKiColor(c);
        d.pages.forEach((p) => { p.fr = k; if (col && col !== 'sw') p.fc = ST_THEMES.find((t) => t.id === col).a; });
        done.push(`Rahmen „${(ST_FRAMES.find((x) => x[0] === k) || [0, k])[1]}“${d.pages.length > 1 ? ' auf allen Seiten' : ''}`);
      }
    }
    // Muster der Seite
    const pat = /kariert|karopapier|kästchenpapier|kaestchenpapier|(?:^|\s)karos?(?:\s|$)/.test(c) ? 'grid' : /liniert|linienpapier/.test(c) ? 'lines' : /punktraster|punkteraster|gepunktetes papier/.test(c) ? 'dots' : '';
    const pnum = (c.match(/seite\s*(\d+)/) || [])[1];
    const tps = pnum ? [d.pages[+pnum - 1]].filter(Boolean) : d.pages;
    const onP = pnum ? ` (Seite ${pnum})` : d.pages.length > 1 ? ' (alle Seiten)' : '';
    if ((pat || /muster/.test(c)) && !/rechen|feld|kasten/.test(c)) {
      hit = true;
      if (rm || !pat) { tps.forEach((p) => { p.pat = 'none'; }); done.push('Muster entfernt' + onP); } else { tps.forEach((p) => { p.pat = pat; p.pg = pat === 'lines' ? 9 : 5; }); done.push(`Seite ${pat === 'grid' ? 'kariert (5 mm)' : pat === 'lines' ? 'liniert' : 'mit Punktraster'}${onP}`); }
    }
    // Hintergrund
    if (/hintergrund/.test(c) && !pat) {
      hit = true;
      const col = stKiColor(c);
      if (rm || /wei(?:ß|ss)|ohne farbe|normal/.test(c)) { tps.forEach((p) => { p.bg = '@w'; }); done.push('Hintergrund weiß' + onP); }
      else if (col && col !== 'sw') { tps.forEach((p) => { p.bg = stMix(ST_THEMES.find((t) => t.id === col).a, '#ffffff', 0.88); }); done.push(`Hintergrund in hellem ${stKiThemeL(col)}${onP}`); }
      else { tps.forEach((p) => { p.bg = '@s'; }); done.push('Hintergrund in heller Akzentfarbe' + onP); }
    }
    // Farbwelt
    const fw = c.match(/farbwelt\s+([a-zäöü-]+)/);
    let thId = fw ? (ST_THEMES.find((t) => t.id === fw[1] || t.l.toLowerCase() === fw[1]) || {}).id : '';
    const col = stKiColor(c);
    const textCtx = tg === 'title' || tg === 'sel' || /schrift|textfarbe|(?:^|\s)texte?(?:\s|$)/.test(c);
    if (!thId && col && !textCtx && !/hintergrund|rahmen/.test(c)) thId = col;
    if (!thId && /bunter|farbiger|fröhlicher|froehlicher|mehr farbe|lebendiger|knalliger|(?:^|\s)bunt(?:\s|$)/.test(c)) { const i = STK_LIVELY.indexOf(d.th); thId = ['sw', 'schiefer'].includes(d.th) ? 'koralle' : STK_LIVELY[(i + 3) % STK_LIVELY.length]; }
    if (thId) {
      hit = true;
      d.th = thId;
      if (thId === 'sw') {
        // druckfreundlich: große Farbflächen hell, weiße Schrift darauf dunkel, Bänder als Linie
        d.pages.forEach((p) => {
          if (p.bg && p.bg !== '@w') p.bg = '@w';
          if (p.fr === 'band' || p.fr === 'stripe') p.fr = 'line';
          const big = p.els.filter((e) => e.t === 'shape' && ['@a', '@b'].includes(e.fill) && e.w * e.h > 1500);
          big.forEach((e) => { e.fill = '@s'; });
          p.els.forEach((e) => { if (e.c === '@w' && (e.t === 'text' || e.t === 'icon' || e.t === 'shape')) { const cx = e.x + e.w / 2, cy = e.y + e.h / 2; if (big.some((s) => cx >= s.x && cx <= s.x + s.w && cy >= s.y && cy <= s.y + s.h)) e.c = '@i'; } });
        });
        done.push('Druckfreundlich: Schwarz-Weiß, große Farbflächen hell');
      } else done.push(`Farbwelt „${stKiThemeL(thId)}“`);
    }
    // Titeltext
    if (qtext && (tg === 'title' || /heißen|heissen|nenn|titel/.test(c))) {
      hit = true;
      const tp = stKiTitleEl(pg, f) ? pg : d.pages[0];
      const t = stKiTitleEl(tp, f);
      if (t) { t.tx = qtext; stKiFitEl(t, tp.els, f, stTheme(d)); } else {
        const r = stKiPut([{ t: 'text', x: fM, y: 0, w: fW, h: 13, tx: qtext, fs: 24, fw: 800, c: '@i' }], 14, { from: 8, squeeze: false });
        if (r.err) notes.push(stKiPutMsg(r, 'den Titel')[1]);
      }
      if (!d.name || d.name === 'Neues Design' || d.ki) d.name = qtext.slice(0, 80);
      done.push(`Titel „${qtext}“`);
      quotes[+qi] = '';
    }
    // Schrift und Stil
    const defT = Studio.selEl() ? 'sel' : /schrift|(?:^|\s)texte?(?:\s|$)/.test(c) ? 'all' : 'title';
    const tgts = () => stKiTargets(target || defT);
    const up = /größer|groesser|vergrößer|vergroesser|riesig|(?:^|\s)gro(?:ß|ss)(?:\s|$)/.test(c) && !/linien|feld|kasten|abstand|platz/.test(c);
    const dn = /kleiner|verkleiner|(?:^|\s)klein(?:\s|$)/.test(c) && !/linien|feld|kasten|abstand|platz/.test(c);
    if (up || dn) {
      const els = tgts();
      if (els.length) {
        hit = true;
        const title = stKiTitleEl(pg, f) || stKiTitleEl(d.pages[0], f);
        els.forEach((e) => {
          if (e.t === 'text' || (e.t === 'shape' && e.tx) || e.t === 'table') {
            const fs = stN(e.fs, 11);
            e.fs = Math.round(stKiClamp(up ? Math.max(fs + 1, fs * 1.2) : Math.min(fs - 1, fs * 0.85), 6, 120) * 2) / 2;
            if (e.t === 'text') { const p = d.pages.find((x) => x.els.includes(e)); stKiFitEl(e, p.els, f, stTheme(d)); }
          } else if (e.t !== 'line') {
            const s = up ? 1.2 : 1 / 1.2, cx = e.x + e.w / 2, cy = e.y + e.h / 2;
            e.w = stR(e.w * s); e.h = stR(e.h * s); e.x = stR(cx - e.w / 2); e.y = stR(cy - e.h / 2);
          }
        });
        done.push(`${els.length > 1 ? 'Alle Texte' : els[0] === title ? 'Titel' : 'Auswahl'} ${up ? 'größer' : 'kleiner'}`);
      } else notes.push('Ich habe keinen Titel gefunden. Wähle ein Element aus und sag dann „größer“.');
    }
    if (/fett|(?:^|\s)dick(?:\s|$)|kräftig|kraeftig/.test(c) && !/rahmen|linie/.test(c)) {
      const els = tgts();
      const off = /nicht (?:mehr )?fett|dünn|duenn/.test(c);
      els.forEach((e) => { e.fw = off ? 400 : (e.ff === 'display' ? 900 : 800); });
      if (els.length) { hit = true; done.push(off ? 'Normale Schriftstärke' : 'Fett'); }
    }
    if (/kursiv|schräg|schraeg/.test(c)) { const els = tgts(); const off = /nicht kursiv/.test(c); els.forEach((e) => { if (off) delete e.it; else e.it = true; }); if (els.length) { hit = true; done.push(off ? 'Nicht mehr kursiv' : 'Kursiv'); } }
    if (/unterstrich/.test(c)) { const els = tgts(); els.forEach((e) => { if (rm) delete e.ul; else e.ul = true; }); if (els.length) { hit = true; done.push(rm ? 'Unterstreichung entfernt' : 'Unterstrichen'); } }
    const al = /zentrier|mittig|in die mitte|(?:^|\s)mitte(?:\s|$)/.test(c) ? 'center' : /linksbündig|linksbuendig|nach links/.test(c) ? 'left' : /rechtsbündig|rechtsbuendig|nach rechts/.test(c) ? 'right' : '';
    if (al) { const els = tgts().filter((e) => e.t === 'text' || e.t === 'shape'); els.forEach((e) => { e.al = al; }); if (els.length) { hit = true; done.push({ center: 'Zentriert', left: 'Linksbündig', right: 'Rechtsbündig' }[al]); } }
    const font = /schrift|font|(?:^|\s)texte?(?:\s|$)|titel|überschrift|ueberschrift/.test(c) ? STK_FONTS.find(([re]) => re.test(c)) : null;
    if (font) {
      const els = stKiTargets(target || (Studio.selEl() ? 'sel' : 'all'));
      els.forEach((e) => { e.ff = font[1]; if (font[1] === 'display') e.fw = 900; else if (stN(e.fw) >= 900) e.fw = 800; });
      if (els.length) { hit = true; done.push(`Schrift „${font[2]}“`); }
    }
    const tcol = textCtx && !thId ? (col || Object.keys(STK_TCOL).find((k) => c.includes(k))) : '';
    if (tcol && !/hintergrund|rahmen/.test(c)) {
      const els = tgts();
      const hex = STK_TCOL[tcol] || (tcol === 'sw' ? '#111111' : (ST_THEMES.find((t) => t.id === tcol) || {}).a);
      if (hex && els.length) { els.forEach((e) => { e.c = hex; }); hit = true; done.push('Schriftfarbe geändert'); }
    }
    // Bausteine
    if (/aufgabe|(?:^|\s)fragen?(?:\s|$)/.test(c) && !/aufgabenblatt/.test(c)) {
      hit = true;
      if (rm) { const n = Math.max(1, stKiCount(c, 'aufgaben?|fragen?') || 1); for (let i = 0; i < n; i++) { const m = stKiRemoveTask(); if (m) done.push(m); else { if (!i) notes.push('Ich habe keine nummerierte Aufgabe gefunden.'); break; } } }
      else { const n = stKiClamp(stKiCount(c, 'aufgaben?|übungen|uebungen|fragen?') || 1, 1, 8); const [ok, err] = stKiAddTasks(n); if (ok) done.push(ok); if (err) notes.push(err); }
    }
    if (/namenszeile|namensfeld|nam(?:e|en)\s*(?:zeile|feld)|(?:^|\s)namen?(?:\s|$)/.test(c) && !/\{name\}|platzhalter/.test(c)) {
      hit = true;
      if (rm) { const ex = new Set(stKiNameEls(pg)); if (ex.size) { pg.els = pg.els.filter((e) => !ex.has(e)); done.push('Namenszeile entfernt'); } else notes.push('Auf dieser Seite gibt es keine Namenszeile.'); }
      else { const [ok, err] = stKiAddNameRow(false); if (ok) done.push(ok); if (err) notes.push(err); }
    }
    if (/\{name\}|klassensatz|platzhalter|namen der kinder|jedes kind/.test(c)) { hit = true; const [ok, err] = stKiAddNameRow(true); if (ok) done.push(ok); if (err) notes.push(err); if (ok && !Studio.pro()) notes.push('Mit dem Klassensatz (Schulplan Pro) steht beim Drucken auf jedem Blatt ein Name.'); }
    if (/smiley|selbsteinschätzung|selbsteinschaetzung|gesichter/.test(c)) {
      hit = true;
      if (rm) { const n0 = pg.els.length; pg.els = pg.els.filter((e) => !stKiIsFace(e)); if (pg.els.length < n0) done.push('Smileys entfernt'); else notes.push('Auf dieser Seite gibt es keine Smileys.'); }
      else if (pg.els.some(stKiIsFace)) notes.push('Smileys gibt es auf dieser Seite schon.');
      else {
        const els = () => [TT.t(0, 0, 62, 6, 'So gut konnte ich das:', { fs: 10, fw: 650, c: '@m' }), ...ttFaces(0, 6.5, 9)];
        if (stKiFootPut(els(), 62, 16, 'left')) done.push('Smileys zur Selbsteinschätzung unten eingefügt');
        else put(els(), 16, 'Smileys zur Selbsteinschätzung');
      }
    }
    if (/punkte(?!raster)|bewertung|(?:^|\s)noten?(?:\s|$)|benotung/.test(c)) {
      hit = true;
      if (rm) { const n0 = pg.els.length; pg.els = pg.els.filter((e) => !stKiIsPoints(e)); if (pg.els.length < n0) done.push('Punkte & Note entfernt'); else notes.push('Auf dieser Seite gibt es kein Punktefeld.'); }
      else if (pg.els.some(stKiIsPoints)) notes.push('Punkte & Note gibt es auf dieser Seite schon.');
      else {
        const els = () => [TT.t(0, 0, 58, 16, 'Punkte: ____ / ____\nNote: ____', { fs: 10, fw: 600, bg: '@s', pad: 3, rad: 2, lh: 1.5 })];
        if (stKiFootPut(els(), 58, 16, 'right')) done.push('Punkte & Note unten rechts eingefügt');
        else put(els(), 17, 'Punkte & Note');
      }
    }
    if (/schreiblinien|linien zum schreiben|platz zum schreiben|antwortlinien|(?:^|\s)linien(?:\s|$)|(?:^|\s)zeilen(?:\s|$)/.test(c) && !rm && !/tabelle/.test(c)) {
      const nl = stKiCount(c, 'linien|zeilen');
      const h = nl ? stKiClamp(nl, 2, 20) * 9 : 40;
      put([TT.ru(fM, 0, fW, h, { gap: 9 })], h, 'Schreiblinien');
    }
    if (/malfeld|zeichenfeld|platz zum (?:malen|zeichnen)|zum malen|zum zeichnen|malkasten/.test(c) && !rm) put([TT.box(fM, 0, fW, 60, { fill: '', stroke: '@l', sw: 0.5, dash: 'dash', rad: 4, tx: 'Zeichne hier:', fs: 9, c: '@m', va: 'top', al: 'left', pad: 3 })], 60, 'Malfeld');
    if (/rechenkasten|rechenfeld|karofeld|karokasten|kästchen zum rechnen|kaestchen zum rechnen|platz zum rechnen/.test(c) && !rm) put([{ t: 'ruled', x: fM, y: 0, w: fW, h: 45, kind: 'grid', gap: 5, c: '#b9c4d6', sw: 0.2, bw: 0.4, bc: '@l' }], 45, 'Rechenkasten (Karo)');
    if (/merkkasten|(?:^|\s)merke(?:\s|$)|infokasten|info-?box|tippkasten|tipp-kasten|hinweiskasten/.test(c) && !rm) {
      const merke = /merk/.test(c);
      const tx = qtext || (merke ? '**Merke:** Hier steht die Regel, die alle kennen sollen.' : '**Info:** Hier steht eine wichtige Information.');
      const h = Math.max(22, stKiEst(tx, 12, fW - 10) + 11);
      put([{ t: 'text', x: fM, y: 0, w: fW, h, tx, fs: 12, bg: merke ? '@bs' : '@as', pad: 5, rad: 3, ...(merke ? { bw: 0.6, bc: '@b' } : {}) }], h, merke ? 'Merkkasten' : 'Infokasten');
      if (qtext) quotes[+qi] = '';
    }
    if (/tabelle/.test(c) && !rm) {
      const mm = c.match(/(\d+)\s*(?:x|×|mal)\s*(\d+)/);
      const rows = stKiClamp(mm ? +mm[1] : stKiCount(c, 'zeilen|reihen') || 4, 1, 30), cols = stKiClamp(mm ? +mm[2] : stKiCount(c, 'spalten') || 3, 1, 12);
      const h = Math.min(f.h - 60, rows * 9);
      put([TT.tb(fM, 0, fW, h, TT.rows(rows, cols), { zebra: true })], h, `Tabelle ${rows} × ${cols}`);
    }
    const shp = !rm && (c.match(/(?:^|\s)(kreis|rechteck|kasten|dreieck|sprechblase|raute|siegel|banner)(?:e|en|n|s)?(?:\s|$)/) || [])[1];
    if (shp) {
      const [sh, l] = STK_SHAPES[shp];
      const sp = sh === 'speech', box = sh === 'round';
      const w = sp ? 70 : box ? 80 : sh === 'banner' ? 90 : 36, hh = sp ? 46 : box ? 40 : sh === 'banner' ? 22 : 36;
      const el = { t: 'shape', sh, x: stR(fM + (fW - w) / 2), y: 0, w, h: hh, fill: sp ? '@w' : box ? '@as' : '@a', fs: 14, fw: 700, c: sp || box ? '@i' : '@w' };
      if (sp) { el.stroke = '@i'; el.sw = 0.6; el.tx = qtext || 'Hallo!'; if (qtext) quotes[+qi] = ''; }
      if (box) el.rad = 5;
      put([el], hh, l);
    }
    if (/(?:neue|weitere|zweite|dritte|noch eine|leere)\s+seite|seite\s+(?:hinzufügen|hinzufuegen|dazu|anhängen|anhaengen|einfügen|einfuegen)/.test(c) && !rm) {
      hit = true;
      if (d.pages.length >= ST_FREE_PAGES && !Studio.pro()) notes.push(`Mehr als ${ST_FREE_PAGES} Seiten gibt es mit Schulplan Pro.`);
      else if (d.pages.length >= 40) notes.push('Höchstens 40 Seiten.');
      else { const p = Studio.page(); d.pages.splice(Studio.pi + 1, 0, { bg: p.bg || '@w', fr: p.fr, fc: p.fc, els: [] }); Studio.pi += 1; done.push(`Neue Seite ${Studio.pi + 1}`); }
    } else if (del && /(?:^|\s)seite(?:\s|$)|seite\s*\d/.test(c) && !/hintergrund|muster|rahmen/.test(c)) {
      hit = true;
      const m = c.match(/seite\s*(\d+)/);
      const i = m ? +m[1] - 1 : Studio.pi;
      if (!d.pages[i]) notes.push(`Eine Seite ${i + 1} gibt es nicht.`);
      else if (d.pages.length < 2) { d.pages[0].els = []; Studio.sel = null; done.push('Seite geleert – ein Design braucht mindestens eine Seite'); }
      else { d.pages.splice(i, 1); Studio.pi = Math.max(0, Math.min(Studio.pi, d.pages.length - 1)); Studio.sel = null; done.push(`Seite ${i + 1} gelöscht`); }
    }
    if (/schneidelinie|schnittlinie|zum ausschneiden/.test(c) && !rm) put([TT.ln(fM + 8, 4, fM + fW, 4, { c: '@m', sw: 0.35, dash: 'dash' }), TT.ic('scissors', fM, 0.5, 7, { c: '@m', sw: 2 })], 8, 'Schneidelinie');
    if (/unterschrift/.test(c) && !rm) put(Studio.blockEls('sign').map((e) => { const x = stClone(e); stMoveBy(x, fM, 0); return x; }), 17, 'Unterschriftenzeilen');
    // Symbole
    if (!hit || /symbol|icon|sticker|füg|fueg|hinzu|dazu|einfüg|einfueg/.test(c)) {
      const toks = c.split(/[^a-zäöüß-]+/).filter((tk) => tk && !STK_NOSYM.test(tk));
      const hitIc = [];
      toks.forEach((tk) => {
        for (const cand of [tk, tk.slice(0, -1), tk.slice(0, -2), tk.slice(0, -3)]) {
          if (cand.length < 3) break;
          const ic = stKiIc(ST_SYN[cand] || '') || (cand.length > 3 && stKiIc(cand));
          if (ic && !['user', 'users', 'check', 'x'].includes(ic) && !hitIc.includes(ic)) { hitIc.push(ic); break; }
        }
      });
      if (rm && /symbol|icon|sticker/.test(c)) { const n0 = pg.els.length; pg.els = pg.els.filter((e) => e.t !== 'icon' || stKiIsFace(e)); if (pg.els.length < n0) { done.push('Symbole entfernt'); hit = true; } }
      else if (hitIc.length && !rm) {
        const n = stKiClamp(stKiCount(c, '[a-zäöüß-]+') || 1, 1, 8);
        const s = n > 3 ? 12 : 16;
        const els = [];
        for (let i = 0; i < n; i++) els.push({ t: 'icon', ic: hitIc[i % hitIc.length], x: stR(fM + fW - n * (s + 3) + 3 + i * (s + 3)), y: 0, w: s, h: s, c: i % 2 ? '@b' : '@a', sw: 2 });
        const t = stKiTitleEl(pg, f);
        const x0 = els[0].x;
        if (t && n <= 3 && stKiFree(pg, x0 - 1, Math.max(4, t.y) - 1, fM + fW - x0 + 2, s + 2)) { els.forEach((e) => { e.y = stR(Math.max(4, t.y)); e.id = uid(); pg.els.push(e); }); done.push(`${n > 1 ? n + ' Symbole' : 'Symbol'} oben rechts eingefügt`); hit = true; }
        else put(els, s, n > 1 ? `${n} Symbole` : 'Symbol');
      } else if (/symbol|icon|sticker/.test(c) && !rm) { put([{ t: 'icon', ic: 'star', x: stR(fM + fW / 2 - 8), y: 0, w: 16, h: 16, c: '@a', sw: 2 }], 16, 'Symbol (Stern)'); notes.push('Unter „Symbole“ findest du viele weitere – oder sag mir eins, z. B. „Herz einfügen“.'); }
      if (/(?:^|\s)(?:bild|foto)(?:\s|$)/.test(c) && !rm && !hitIc.length) { hit = true; notes.push('Eigene Bilder und Fotos fügst du links unter „Bilder“ ein.'); }
    }
    // Text in Anführungszeichen einfügen
    if (qtext && quotes[+qi]) {
      const h = stKiEst(qtext, 14, fW);
      put([{ t: 'text', x: fM, y: 0, w: fW, h, tx: qtext, fs: 14, fw: 600 }], h, 'Text');
    }
    // Anlass-Deko
    const occ = /weihnacht|österlich|oesterlich|ostern|herbstlich|herbst|winterlich|winter|frühling|fruehling|sommerlich|sommer|halloween|fasching|karneval|geburtstag/.test(c) ? STK_OCC.find((o) => o.re.test(c.replace(/herbstlich/, 'herbst').replace(/winterlich/, 'winter').replace(/sommerlich/, 'sommer').replace(/frühlingshaft/, 'frühling'))) : null;
    if (occ && !rm) {
      hit = true;
      const n = stKiOccDecor(occ);
      if (!thId && !clauses.some((x) => stKiColor(x))) d.th = occ.th;
      done.push(n ? `${occ.adj} Deko (${n} Symbole) und Farbwelt „${stKiThemeL(d.th)}“` : `Farbwelt „${stKiThemeL(d.th)}“ – für Deko ist in den Ecken kein Platz frei`);
    }
    // Kinderfreundlich
    if (/kinderfreundlich|kindgerecht|kindlich(?:er)?|verspielt(?:er)?|für kinder|fuer kinder|grundschulgerecht/.test(c) && !(font && font[1] === 'round')) {
      hit = true;
      d.pages.forEach((p) => p.els.forEach((e) => { if ((e.t === 'text' || (e.t === 'shape' && e.tx)) && (!e.ff || e.ff === 'sans')) e.ff = 'round'; if (e.t === 'text' && stN(e.fs, 11) < 12 && !stKiIsName(e)) e.fs = 12; }));
      d.pages.forEach((p) => p.els.forEach((e) => { if (e.t === 'text') stKiFitEl(e, p.els, f, stTheme(d)); }));
      done.push('Kinderfreundlich: runde Schrift, größere Texte');
    }
    // Titel löschen
    if (!hit && del && tg === 'title') {
      const tp = stKiTitleEl(pg, f) ? pg : d.pages[0];
      const t = stKiTitleEl(tp, f);
      if (t) { tp.els = tp.els.filter((e) => e !== t); hit = true; done.push('Titel gelöscht'); }
    }
    // Auswahl löschen
    if (!hit && del && Studio.selEl() && !selDeleted && (tg === 'sel' || /(?:^|\s)(?:das|es|dies|diese[ns]?)(?:\s|$)/.test(c))) {
      const el = Studio.selEl(), p = d.pages[Studio.sel.pi];
      p.els = p.els.filter((x) => x !== el); Studio.sel = null; selDeleted = true; hit = true; done.push('Ausgewähltes Element gelöscht');
    }
    if (!hit) unknown.push(c);
  }
  if (flags.improve) { const r = stKiImprove(d); done.push(...r.done); notes.push(...r.notes); }
  if (flags.beautify) { const r = stKiBeautify(d); done.push(...r.done); notes.push(...r.notes); }
  if (!done.length && !notes.length) return { html: stKiHelpHTML(empty) };
  if (unknown.length && done.length) notes.push(`Nicht verstanden: „${unknown.slice(0, 2).join('“, „')}“`);
  if (Studio.sel && !Studio.selEl()) Studio.sel = null;
  if (Studio.pi >= d.pages.length) Studio.pi = d.pages.length - 1;
  // Neue Texte (und nach Formatwechsel alle) so einpassen, dass nichts übersteht
  const fN = Studio.fmt(), thN = stTheme(d);
  d.pages.forEach((p) => p.els.forEach((e) => { if (e.t === 'text' && String(e.tx || '').trim() && (refit || !before.has(e))) stKiFitEl(e, p.els, fN, thN); }));
  Studio.renderPages(); Studio.commit(); Studio.renderTop();
  if (ST_FMT[d.fmt] !== f0) requestAnimationFrame(() => { if (Studio.root) Studio.zoomFit(); });
  return R();
};

// ------------------------------------------------------------------ Editor: KI-Leiste
Studio.kiPanelHTML = () => {
  const k = Studio.ki || (Studio.ki = { draft: '', log: [] });
  const d = Studio.doc;
  const empty = d.pages.every((p) => !p.els.length);
  const chips = empty
    ? ['Arbeitsblatt über Igel, Klasse 3', 'Einladung zum Elternabend', 'Urkunde für das Sportfest', 'Lernplakat Wasserkreislauf', 'Wochenplan']
    : ['Titel größer', 'Mach es bunter', 'Druckfreundlich', 'Füge 2 Aufgaben hinzu', 'Namenszeile', 'Smileys', 'Rahmen gestrichelt', 'Schrift kindlich', 'Querformat'];
  const hello = empty
    ? 'Hallo! Beschreibe, was ich gestalten soll – zum Beispiel „Arbeitsblatt über Igel für Klasse 3“. Oder fang selbst an: Text, Formen und Symbole findest du in der Leiste.'
    : 'Sag mir, was ich ändern soll – zum Beispiel „Titel größer“, „mach es bunter“ oder „füge 2 Aufgaben hinzu“. Alles lässt sich rückgängig machen.';
  const log = (k.log.length ? k.log : [{ html: esc(hello) }]).map((m) => `<div class="stk-msg ${m.me ? 'me' : 'ki'}">${m.html}</div>`).join('')
    + (k.busy ? '<div class="stk-msg ki stk-typing" role="status" aria-label="Die KI arbeitet"><i></i><i></i><i></i></div>' : '');
  return stHead('Design-KI', 'Läuft offline auf deinem Gerät') + `
    <div class="stk-quick">
      <button class="sp-btn" data-sa="ki-improve"${empty || k.busy ? ' disabled' : ''}>${icon('wand-sparkles')}<span><b>Verbessern</b><small>Text, Ränder, Kontrast</small></span></button>
      <button class="sp-btn" data-sa="ki-beautify"${empty || k.busy ? ' disabled' : ''}>${icon('sparkles')}<span><b>Verschönern</b><small>Farben, Rahmen, Deko</small></span></button>
      ${d.ki ? `<button class="sp-btn" data-sa="ki-again"${k.busy ? ' disabled' : ''}>${icon('shuffle')}<span><b>Noch ein Vorschlag</b><small>Die KI gestaltet es ganz neu</small></span></button>` : ''}
    </div>
    <div class="stk-log" id="stk-log" aria-live="polite">${log}</div>
    <div class="stk-foot">
      <div class="stk-chips">${chips.map((x) => `<button class="chip" data-sa="ki-chip" data-v="${esc(x)}"${k.busy ? ' disabled' : ''}>${esc(x)}</button>`).join('')}</div>
      <div class="stk-compose"><textarea id="stk-cmd" class="inp" rows="2" maxlength="600" placeholder="${empty ? 'Was soll ich gestalten?' : 'Was soll ich ändern?'}" aria-label="Anweisung für die Design-KI">${esc(k.draft || '')}</textarea><button class="btn btn-primary stk-send" data-sa="ki-send" aria-label="Senden" title="Senden (Enter)"${k.busy ? ' disabled' : ''}>${icon('send')}</button></div>
    </div>`;
};
Studio.kiRun = (userText, fn) => {
  const k = Studio.ki;
  if (!k || k.busy || !Studio.root) return;
  Studio.stopEdit();
  if (userText) k.log.push({ me: true, html: esc(userText) });
  k.busy = true;
  Studio.kiScroll = true;
  Studio.renderSide();
  const docId = Studio.doc.id;
  setTimeout(() => {
    if (!Studio.root || !Studio.doc || Studio.doc.id !== docId) { k.busy = false; return; }
    let html;
    try { html = fn(); } catch (e) { console.error(e); html = 'Da ist etwas schiefgegangen. Versuch es bitte etwas anders.'; }
    k.busy = false;
    k.log.push({ html });
    if (k.log.length > 40) k.log.splice(0, k.log.length - 40);
    Studio.kiScroll = true;
    Studio.renderSide();
    const ta = Studio.root && Studio.root.querySelector('#stk-cmd');
    if (ta && Studio.wide()) ta.focus();
  }, stKiRM() ? 0 : 380);
};
Studio.kiSend = (text) => {
  const t = String(text || '').trim();
  if (!t) { const ta = Studio.root && Studio.root.querySelector('#stk-cmd'); if (ta) ta.focus(); return; }
  if (Studio.ki) Studio.ki.draft = '';
  const ta = Studio.root && Studio.root.querySelector('#stk-cmd');
  if (ta) ta.value = '';
  Studio.kiRun(t, () => Studio.kiApply(t).html);
};
Studio.kiAgain = () => {
  const d = Studio.doc;
  if (!d || !d.ki) return;
  Studio.kiRun('Noch ein Vorschlag', () => {
    const seed = ((d.ki.seed || 0) + 7919 + Math.floor(Math.random() * 100000)) % 1e9;
    const r = Studio.kiBuild(d.ki.q, seed);
    stKiReplace(r, d.ki.q, seed);
    return stKiReplyHTML(r.done, [...r.notes, 'Gefällt dir der vorige Entwurf besser? Dann tippe oben auf „Rückgängig“.'], false);
  });
};
Studio.kiAct = (a, v) => {
  if (a === 'ki-send') { const ta = Studio.root.querySelector('#stk-cmd'); Studio.kiSend(ta ? ta.value : Studio.ki && Studio.ki.draft); return; }
  if (a === 'ki-chip') { Studio.kiSend(v); return; }
  if (a === 'ki-improve') { Studio.kiSend('Verbessern'); return; }
  if (a === 'ki-beautify') { Studio.kiSend('Verschönern'); return; }
  if (a === 'ki-again') Studio.kiAgain();
};

// ------------------------------------------------------------------ Einhängen ins Designstudio
if (typeof ST_TOOLS !== 'undefined' && !ST_TOOLS.some((t) => t.id === 'ki')) ST_TOOLS.unshift({ id: 'ki', l: 'KI', i: 'sparkles' });
(() => {
  const baseEdit = Studio.edit;
  Studio.edit = (id) => {
    Studio._kiShown = false;
    baseEdit(id);
    if (!Studio.root || !Studio.doc) return;
    Studio.kiLogs = Studio.kiLogs || {};
    Studio.ki = Studio.kiLogs[Studio.doc.id] || (Studio.kiLogs[Studio.doc.id] = { draft: '', log: [] });
    Studio.ki.busy = false;
    const empty = Studio.doc.pages.every((p) => !p.els.length);
    if (Studio.wide() || empty) { Studio.tool = 'ki'; Studio.renderSide(); }
  };
  const baseSide = Studio.renderSide;
  Studio.renderSide = () => {
    const was = Studio._kiShown;
    baseSide();
    const panel = Studio.root && Studio.root.querySelector('#st-panel');
    if (!panel) return;
    const on = Studio.tool === 'ki' && !panel.hidden;
    panel.classList.toggle('stk-panel', on);
    Studio._kiShown = on;
    if (on && (!was || Studio.kiScroll)) { panel.scrollTop = panel.scrollHeight; Studio.kiScroll = false; }
  };
  const basePanel = Studio.panelHTML;
  Studio.panelHTML = (tool) => (tool === 'ki' ? Studio.kiPanelHTML() : basePanel(tool));
  const baseAct = Studio.addAct;
  Studio.addAct = (a, v, b) => (String(a).startsWith('ki-') ? Studio.kiAct(a, v, b) : baseAct(a, v, b));
  const baseInput = Studio.onInput;
  // Nur echte Eingaben merken – ein „change“ beim Neuzeichnen würde den gesendeten Text zurückholen
  Studio.onInput = (e, done) => { if (e.target && e.target.id === 'stk-cmd') { if (Studio.ki && !done && e.target.isConnected) Studio.ki.draft = e.target.value; return; } baseInput(e, done); };
  const baseBind = Studio.bind;
  Studio.bind = () => {
    baseBind();
    Studio.root.addEventListener('keydown', (e) => {
      const t = e.target;
      if (t && t.id === 'stk-cmd' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); Studio.kiSend(t.value); }
    });
  };
  const baseMount = Studio.mountGallery;
  Studio.mountGallery = () => { const r = baseMount(); Studio.kiMount(); return r; };
})();
