/* Designstudio: Vorlagen (frei und Pro) und Generatoren (Pro) für Rechenblätter, Zahlenmauern, Wortsuchrätsel,
   Lückentexte und Buchstabensalat. Alle Maße in Millimetern (A4 hoch 210 × 297, A4 quer 297 × 210).
   Farben als Platzhalter (@a Akzent, @b Zweitfarbe, @s/@as/@bs hell, @i Schrift, @m Grau, @l Linien, @w Weiß),
   damit jede Vorlage mit jeder Farbwelt funktioniert. */
'use strict';

const ST_PREVIEW_VARS = { Name: 'Mia Sommer', Vorname: 'Mia', Nachname: 'Sommer', Klasse: '4a' };

const TT = {
  t: (x, y, w, h, tx, o) => ({ t: 'text', x, y, w, h, tx, fs: 11, ...o }),
  box: (x, y, w, h, o) => ({ t: 'shape', sh: 'round', x, y, w, h, fill: '@s', rad: 4, ...o }),
  rect: (x, y, w, h, o) => ({ t: 'shape', sh: 'rect', x, y, w, h, fill: '@a', ...o }),
  circ: (x, y, d, o) => ({ t: 'shape', sh: 'ellipse', x, y, w: d, h: d, fill: '@a', pad: 0, ...o }),
  sh: (sh, x, y, w, h, o) => ({ t: 'shape', sh, x, y, w, h, fill: '@a', ...o }),
  ln: (x1, y1, x2, y2, o) => ({ t: 'line', x1, y1, x2, y2, c: '@l', sw: 0.35, ...o }),
  ic: (ic, x, y, s, o) => ({ t: 'icon', ic, x, y, w: s, h: s, c: '@a', sw: 2, ...o }),
  tb: (x, y, w, h, cells, o) => ({ t: 'table', x, y, w, h, cells, hdr: true, hc: '@a', bc: '@l', bw: 0.3, fs: 10, ...o }),
  ru: (x, y, w, h, o) => ({ t: 'ruled', x, y, w, h, kind: 'lines', gap: 9, c: '@l', sw: 0.3, ...o }),
  num: (x, y, n, o) => ({ t: 'shape', sh: 'ellipse', x, y, w: 9, h: 9, fill: '@a', tx: String(n), fs: 12, fw: 800, c: '@w', pad: 0, ...o }),
  rows: (n, cols, fill = '') => Array.from({ length: n }, () => Array(cols).fill(fill)),
};
// Zeile „Name: ____ Datum: ____ Klasse: ____“
function ttName(x, y, w, o = {}) {
  const parts = o.parts || [['Name:', 0.5], ['Datum:', 0.25], ['Klasse:', 0.25]];
  const fs = o.fs || 10;
  const out = [];
  let cx = x;
  parts.forEach(([l, p], i) => {
    const pw = w * p - (i < parts.length - 1 ? 5 : 0);
    const lw = l.length * fs * 0.2 + 2.5;
    out.push(TT.t(cx, y, lw + 3, 6, l, { fs, fw: 600, c: o.lc || '@m' }));
    out.push(TT.ln(cx + lw, y + 5.2, cx + pw, y + 5.2, { c: o.c || '@l' }));
    cx += w * p;
  });
  return out;
}
function ttTask(n, x, y, w, tx, o = {}) {
  return [TT.num(x, y, n, o.num), TT.t(x + 12, y + 0.9, w - 12, o.h || 8, tx, { fs: 12, fw: 600, ...o.t })];
}
// Kopf: Titel, Etikett rechts, Akzentstrich, Untertitel, Namenszeile
function ttHead(title, o = {}) {
  const W = (o.w || 210) - 30;
  const els = [TT.t(15, 12, W - (o.chip ? 62 : 0), 13, title, { fs: o.fs || 24, fw: 800, ff: o.ff || 'sans', c: o.tc || '@i' })];
  if (o.chip) els.push(TT.sh('round', 15 + W - 56, 14, 56, 9, { fill: '@as', tx: o.chip, fs: 9.5, fw: 700, c: '@a', pad: 1, rad: 4.5 }));
  els.push(TT.rect(15, 27, 26, 1.6, { sh: 'round', rad: 0.8 }));
  let y = 33;
  if (o.sub) { els.push(TT.t(15, 31.5, W, 6, o.sub, { fs: 10.5, c: '@m' })); y = 41; }
  if (o.name !== false) els.push(...ttName(15, y, W, o.nameOpt));
  return els;
}
const ttRnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
function ttShuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const ttFaces = (x, y, s = 10) => [TT.ic('smile', x, y, s, { c: '#16a34a' }), TT.ic('meh', x + s + 4, y, s, { c: '#f59e0b' }), TT.ic('frown', x + 2 * (s + 4), y, s, { c: '#dc2626' })];

// ------------------------------------------------------------------ Vorlagen
const ST_TPL = [
  // ================================================================ Arbeitsblätter
  {
    id: 'ab-klassisch', l: 'Arbeitsblatt', d: 'Kopf mit Name und drei Aufgaben', cat: 'ab', fmt: 'a4p', th: 'indigo',
    build: () => ({ pages: [{ els: [
      ...ttHead('Arbeitsblatt', { chip: 'Fach · Thema' }),
      ...ttTask(1, 15, 48, 180, 'Lies den Text und beantworte die Fragen.'),
      TT.ru(27, 58, 168, 46),
      ...ttTask(2, 15, 111, 180, 'Erkläre mit eigenen Worten.'),
      TT.ru(27, 121, 168, 46),
      ...ttTask(3, 15, 174, 180, 'Zeichne und beschrifte.'),
      TT.box(27, 184, 168, 70, { fill: '', stroke: '@l', sw: 0.5, dash: 'dash' }),
      TT.ic('clover', 15, 266, 8, { c: '@b', sw: 1.8 }),
      TT.t(25, 266.5, 80, 8, 'Viel Erfolg!', { fs: 13, ff: 'hand', c: '@a' }),
      TT.t(140, 260, 55, 18, 'Punkte: ____ / ____\nNote: ____', { fs: 10, fw: 600, bg: '@s', pad: 3, rad: 2, lh: 1.5 }),
    ] }] }),
  },
  {
    id: 'ab-kaesten', l: 'Aufgaben in Kästen', d: 'Farbiger Kopf, drei Aufgabenkästen', cat: 'ab', fmt: 'a4p', th: 'ozean',
    build: () => {
      const els = [
        TT.rect(0, 0, 210, 34),
        TT.t(15, 8, 140, 13, 'Arbeitsblatt', { fs: 26, fw: 800, c: '@w' }),
        TT.t(15, 22, 140, 7, 'Thema der Stunde', { fs: 12, c: '@w', o: 0.9 }),
        TT.ic('book-open', 168, 6, 24, { c: '@w', sw: 1.6 }),
        ...ttName(15, 42, 180),
      ];
      ['Lies genau und markiere die wichtigsten Wörter.', 'Beantworte die Fragen in ganzen Sätzen.', 'Schreibe deine eigene Meinung auf.'].forEach((tx, i) => {
        const y = 58 + i * 74;
        els.push(TT.box(15, y, 180, 66, { fill: '', stroke: '@l', sw: 0.5 }),
          TT.sh('round', 21, y - 4.5, 34, 9, { tx: `Aufgabe ${i + 1}`, fs: 10, fw: 800, c: '@w', rad: 4.5, pad: 0 }),
          TT.t(21, y + 8, 168, 7, tx, { fs: 11.5, fw: 600 }),
          TT.ru(21, y + 17, 168, 44));
      });
      return { pages: [{ els }] };
    },
  },
  {
    id: 'ab-grundschule', l: 'Schreibblatt Klasse 1/2', d: 'Große Lineatur, Malfeld, Smileys', cat: 'ab', fmt: 'a4p', th: 'sonne',
    build: () => ({ pages: [{ els: [
      TT.t(15, 12, 150, 15, 'Mein Arbeitsblatt', { fs: 28, ff: 'round', fw: 800, c: '@a' }),
      TT.ic('sun', 170, 8, 25, { c: '@b', sw: 1.8 }),
      ...ttName(15, 32, 180, { parts: [['Name:', 0.65], ['Datum:', 0.35]], fs: 11 }),
      TT.ic('pencil', 15, 46, 8),
      TT.t(26, 46.5, 169, 8, 'Schreibe die Wörter ab.', { fs: 14, ff: 'round', fw: 700 }),
      TT.t(15, 57, 180, 14, 'Sonne · Mond · Sterne · Wolke', { fs: 20, ff: 'round', fw: 700, al: 'center', va: 'middle', bg: '@s', rad: 4, c: '@a' }),
      TT.ru(15, 76, 180, 72, { kind: 'school', gap: 4.5, c: '#9aa5b8' }),
      TT.ic('palette', 15, 154, 8),
      TT.t(26, 154.5, 169, 8, 'Male ein Bild und schreibe einen Satz dazu.', { fs: 14, ff: 'round', fw: 700 }),
      TT.box(15, 165, 180, 64, { fill: '', stroke: '@b', sw: 0.6, dash: 'dash', rad: 6 }),
      TT.ru(15, 233, 180, 36, { kind: 'school', gap: 4.5, c: '#9aa5b8' }),
      TT.t(15, 276, 80, 8, 'So gut konnte ich es:', { fs: 11, ff: 'round', c: '@m', va: 'middle' }),
      ...ttFaces(100, 275),
    ] }] }),
  },
  {
    id: 'ab-lesetext', l: 'Lesetext mit Fragen', d: 'Sachtext und Fragen zum Text', cat: 'ab', fmt: 'a4p', th: 'wald',
    build: () => {
      const els = [
        ...ttHead('Lesetext', { chip: 'Lesen und verstehen' }),
        TT.t(15, 47, 150, 10, 'Der Igel', { fs: 20, fw: 800, ff: 'serif', c: '@a' }),
        TT.ic('leaf', 183, 46, 12, { c: '@b', sw: 1.8 }),
        TT.t(15, 59, 180, 60, 'Der Igel ist ein kleines Säugetier. Er lebt in Gärten, in Parks und am Waldrand. Auf seinem Rücken trägt er etwa 7000 Stacheln. Wenn er Angst hat, rollt er sich zu einer stacheligen Kugel zusammen. So kann ihm kaum ein Feind etwas tun.\nIgel sind nachtaktiv. Tagsüber schlafen sie in einem Versteck aus Laub und Zweigen. Nachts gehen sie auf Futtersuche. Am liebsten fressen sie Käfer, Regenwürmer und Raupen.\nIm Herbst frisst sich der Igel einen dicken Fettvorrat an. Von November bis März hält er Winterschlaf. Dabei schlägt sein Herz viel langsamer als sonst.', { fs: 11.5, ff: 'serif', lh: 1.6 }),
        TT.box(15, 123, 180, 11, { fill: '@as', rad: 3, tx: 'Fragen zum Text', fs: 11.5, fw: 800, c: '@a', al: 'left', pad: 2.2 }),
      ];
      ['Wo lebt der Igel?', 'Was macht der Igel, wenn er Angst hat?', 'Was fressen Igel am liebsten?', 'Was passiert mit dem Igel im Winter?'].forEach((q, i) => {
        const y = 139 + i * 31;
        els.push(TT.t(15, y, 180, 7, `${i + 1}. ${q}`, { fs: 11.5, fw: 600 }), TT.ru(15, y + 7, 180, 19));
      });
      els.push(TT.t(15, 264, 180, 7, 'Diese Wörter kenne ich noch nicht:', { fs: 10.5, fw: 600, c: '@m' }), TT.ru(15, 270, 180, 10));
      return { pages: [{ els }] };
    },
  },
  {
    id: 'ab-quiz', l: 'Quiz zum Ankreuzen', d: 'Sechs Fragen mit Antworten', cat: 'ab', fmt: 'a4p', th: 'beere',
    build: () => {
      const Q = [['Wie viele Beine hat eine Spinne?', '6\n8\n10'], ['Welcher Planet ist der Sonne am nächsten?', 'Merkur\nVenus\nMars'], ['Wie viele Tage hat ein Schaltjahr?', '364\n365\n366'],
        ['Welches Tier ist ein Säugetier?', 'Hai\nDelfin\nPinguin'], ['Wie heißt die Hauptstadt von Deutschland?', 'Bonn\nBerlin\nHamburg'], ['Was ergibt 7 · 8?', '54\n56\n64']];
      const els = [...ttHead('Quiz', { chip: 'Kreuze an!', sub: 'Kreuze bei jeder Frage die richtige Antwort an.' })];
      Q.forEach(([q, a], i) => {
        const x = 15 + (i % 2) * 93, y = 54 + Math.floor(i / 2) * 68;
        els.push(TT.box(x, y, 87, 62, { rad: 5 }), TT.num(x + 5, y + 5, i + 1),
          TT.t(x + 17, y + 5, 66, 14, q, { fs: 11.5, fw: 700, lh: 1.25 }),
          TT.t(x + 8, y + 23, 74, 34, a, { fs: 12, ls: 'check', lh: 2 }));
      });
      els.push(TT.ic('trophy', 15, 260, 9, { c: '@b' }), TT.t(27, 261, 120, 8, 'Richtige Antworten: ____ von 6', { fs: 12, fw: 700, c: '@a' }));
      return { pages: [{ els }] };
    },
  },
  {
    id: 'ab-vokabeln', l: 'Vokabeltest', d: 'Wörterliste zum Übersetzen', cat: 'ab', fmt: 'a4p', th: 'himmel',
    build: () => {
      const words = ['der Hund', 'die Katze', 'das Haus', 'die Schule', 'der Apfel', 'lesen', 'schreiben', 'spielen', 'groß', 'klein', 'heute', 'morgen'];
      return { pages: [{ els: [
        ...ttHead('Vokabeltest', { chip: 'Englisch' }),
        TT.tb(15, 47, 180, 195, [['Deutsch', 'Englisch', '✓'], ...words.map((w) => [w, '', '']), ['', '', ''], ['', '', '']], { cw: [3, 3, 0.6], zebra: true, fs: 12, ca: ['left', 'left', 'center'] }),
        TT.t(15, 250, 110, 8, 'Punkte: ____ von 12', { fs: 12, fw: 700, c: '@a' }),
        TT.box(135, 248, 60, 26, { fill: '', stroke: '@l', sw: 0.5, tx: 'Note / Kommentar', fs: 8, c: '@m', va: 'top', al: 'left', pad: 2 }),
      ] }] };
    },
  },
  {
    id: 'ab-test', l: 'Klassenarbeit', d: 'Kopf-Tabelle, Punkte, Note, Unterschriften', cat: 'ab', fmt: 'a4p', th: 'schiefer',
    build: () => {
      const els = [
        TT.t(15, 12, 120, 12, 'Klassenarbeit Nr. ___', { fs: 22, fw: 800 }),
        TT.t(120, 14, 75, 6, '{Schule}', { fs: 9, c: '@m', al: 'right' }),
        TT.rect(15, 26, 26, 1.6, { sh: 'round', rad: 0.8 }),
        TT.tb(15, 32, 180, 17, [['Name', 'Klasse', 'Fach', 'Datum'], ['', '', '', '']], { cw: [3, 1, 1.5, 1.5], hc: '@s', htc: '@m', fs: 9, rh: [0.6, 1] }),
      ];
      [['Nenne drei Beispiele und erkläre sie kurz.', 6, 34], ['Berechne und schreibe den Rechenweg auf.', 6, 34], ['Begründe deine Antwort.', 4, 34], ['Zusatzaufgabe für Schnelle', 2, 17]].forEach(([tx, p, h], i) => {
        const y = 57 + i * 49;
        els.push(...ttTask(i + 1, 15, y, 150, tx), TT.t(160, y + 1.5, 35, 6, `___ / ${p} P.`, { fs: 10, c: '@m', al: 'right' }), TT.ru(27, y + 10, 168, h, { gap: 8.5 }));
      });
      els.push(
        TT.tb(15, 238, 180, 16, [['Aufgabe', '1', '2', '3', '4', 'Gesamt'], ['Punkte', '', '', '', '', '___ / 18']], { cw: [1.6, 1, 1, 1, 1, 1.6], hcol: true, fs: 10, ca: ['left', 'center', 'center', 'center', 'center', 'center'] }),
        TT.t(15, 260, 50, 18, 'Note:', { fs: 12, fw: 700, bg: '@s', pad: 3, rad: 2 }),
        TT.ln(80, 273, 135, 273, { c: '@i' }), TT.t(80, 274.5, 55, 5, 'Datum, Unterschrift Lehrkraft', { fs: 8, c: '@m' }),
        TT.ln(145, 273, 195, 273, { c: '@i' }), TT.t(145, 274.5, 50, 5, 'Unterschrift Eltern', { fs: 8, c: '@m' }),
      );
      return { pages: [{ els }] };
    },
  },
  {
    id: 'ab-steckbrief', l: 'Steckbrief', d: 'Foto, Lieblingsdinge, Wünsche', cat: 'ab', fmt: 'a4p', th: 'koralle',
    build: () => {
      const els = [
        TT.sh('burst', 160, 6, 36, 36, { fill: '@bs' }),
        TT.ic('star', 169.5, 15.5, 17, { c: '@b', fill: '@b', sw: 1.5 }),
        TT.t(15, 14, 140, 18, 'Steckbrief', { fs: 36, ff: 'display', c: '@a', lh: 1.1 }),
        TT.box(15, 44, 76, 92, { stroke: '@a', sw: 0.6, dash: 'dash', rad: 5, tx: 'Hier ist Platz für ein Foto oder ein gemaltes Bild.', fs: 10, c: '@m', pad: 8 }),
      ];
      ['Name:', 'Geburtstag:', 'Alter:', 'Wohnort:', 'Lieblingsfarbe:', 'Lieblingsessen:', 'Lieblingstier:', 'Hobbys:'].forEach((l, i) => {
        const y = 47 + i * 11.5;
        els.push(TT.t(100, y, 34, 6, l, { fs: 10, fw: 700, c: '@a' }), TT.ln(134, y + 5.2, 195, y + 5.2));
      });
      [['Das mag ich:', 'thumbs-up', '@as', '@a'], ['Das mag ich nicht:', 'thumbs-down', '@bs', '@b']].forEach(([l, ic, bg, c], i) => {
        const x = 15 + i * 93;
        els.push(TT.box(x, 146, 87, 62, { fill: bg, rad: 5 }), TT.ic(ic, x + 5, 151, 8, { c }), TT.t(x + 16, 151.5, 66, 7, l, { fs: 12, fw: 700, c }), TT.ru(x + 5, 160, 77, 44, { gap: 8.5 }));
      });
      els.push(TT.t(15, 217, 180, 7, 'Mein größter Wunsch:', { fs: 12, fw: 700, c: '@a' }), TT.ru(15, 224, 180, 37));
      return { pages: [{ els }] };
    },
  },
  {
    id: 'ab-mindmap', l: 'Mindmap', d: 'Thema in der Mitte, sechs Äste', cat: 'ab', fmt: 'a4l', th: 'mint',
    build: () => {
      const cx = 148.5, cy = 108;
      const nodes = [210, 270, 330, 30, 90, 150].map((a) => { const r = (a * Math.PI) / 180; return [cx + 100 * Math.cos(r), cy + 62 * Math.sin(r)]; });
      const els = [
        TT.t(15, 10, 120, 11, 'Mindmap', { fs: 22, fw: 800 }),
        ...ttName(167, 13, 115, { parts: [['Name:', 1]] }),
        ...nodes.map(([x, y]) => TT.ln(cx, cy, x, y, { c: '@a', sw: 0.8 })),
        TT.circ(cx - 35, cy - 18, 70, { h: 36, tx: 'Thema', fs: 20, fw: 800, c: '@w' }),
        ...nodes.map(([x, y], i) => TT.box(x - 32, y - 13, 64, 26, { fill: i % 2 ? '@bs' : '@as', stroke: i % 2 ? '@b' : '@a', sw: 0.5, rad: 13, tx: 'Unterthema', fs: 12, fw: 700 })),
      ];
      return { fmt: 'a4l', pages: [{ els }] };
    },
  },
  {
    id: 'ab-zeitstrahl', l: 'Zeitstrahl', d: 'Sechs Ereignisse in der richtigen Reihenfolge', cat: 'ab', fmt: 'a4l', th: 'herbst',
    build: () => {
      const els = [
        TT.t(15, 10, 150, 11, 'Zeitstrahl', { fs: 22, fw: 800 }),
        TT.t(15, 22, 200, 6, 'Trage die Ereignisse in der richtigen Reihenfolge ein.', { fs: 11, c: '@m' }),
        ...ttName(182, 13, 100, { parts: [['Name:', 1]] }),
        TT.ln(12, 105, 285, 105, { c: '@a', sw: 1.6, a2: true }),
      ];
      for (let i = 0; i < 6; i++) {
        const x = 48 + i * 41, up = i % 2 === 0;
        const cy = up ? 46 : 122;
        els.push(TT.ln(x, up ? 88 : 108, x, up ? 102 : 122, { c: '@a', sw: 0.5 }),
          TT.circ(x - 3, 102, 6),
          TT.t(x - 16, up ? 110 : 93, 32, 6, 'Jahr', { fs: 10, fw: 700, al: 'center', c: '@a' }),
          TT.box(x - 35, cy, 70, 42, { fill: up ? '@as' : '@bs', rad: 4, tx: 'Was ist passiert?', fs: 8.5, c: '@m', va: 'top', al: 'left', pad: 2.5 }),
          TT.ru(x - 32, cy + 8, 64, 32, { gap: 7.5 }));
      }
      els.push(TT.t(15, 172, 100, 7, 'Notizen', { fs: 12, fw: 700, c: '@a' }), TT.ru(15, 179, 267, 19));
      return { fmt: 'a4l', pages: [{ els }] };
    },
  },
  {
    id: 'ab-liniert', l: 'Liniertes Blatt', d: 'Mit Rand und Namenszeile', cat: 'ab', fmt: 'a4p', th: 'indigo',
    build: () => ({ pages: [{ els: [...ttHead('Titel'), TT.ru(15, 46, 180, 236), TT.ln(27, 46, 27, 282, { c: '#f3a5a5', sw: 0.4 })] }] }),
  },
  {
    id: 'ab-karo', l: 'Karopapier', d: 'Kästchen 5 mm für Mathe', cat: 'ab', fmt: 'a4p', th: 'himmel',
    build: () => ({ pages: [{ els: [...ttHead('Mathe', { chip: 'Rechnen' }), TT.ru(15, 46, 180, 235, { kind: 'grid', gap: 5, c: '#b9c4d6', sw: 0.2 })] }] }),
  },

  // ================================================================ Planung
  {
    id: 'plan-woche', l: 'Wochenplan', d: 'Pflicht- und Wahlaufgaben zum Abhaken', cat: 'plan', fmt: 'a4p', th: 'indigo',
    build: () => {
      const subj = ['Deutsch', 'Deutsch', 'Mathe', 'Mathe', 'Sachunterricht', 'Englisch', 'Lesen', 'Kunst', 'Wahlaufgabe', 'Wahlaufgabe'];
      return { pages: [{ els: [
        TT.rect(0, 0, 210, 32),
        TT.t(15, 8, 140, 12, 'Mein Wochenplan', { fs: 24, fw: 800, c: '@w' }),
        TT.t(15, 21, 140, 6, 'vom ____________ bis ____________', { fs: 10.5, c: '@w' }),
        TT.ic('calendar-check', 172, 6, 22, { c: '@w', sw: 1.7 }),
        ...ttName(15, 40, 180, { parts: [['Name:', 0.62], ['Klasse:', 0.38]] }),
        TT.tb(15, 54, 180, 154, [['Fach', 'Aufgabe', 'P / W', 'Erledigt', 'Kontrolle'], ...subj.map((s, i) => [s, '', i >= 8 ? 'W' : 'P', '', ''])], { cw: [1.5, 4, 0.8, 1.1, 1.1], zebra: true, ca: ['left', 'left', 'center', 'center', 'center'] }),
        TT.t(15, 210, 180, 5, 'P = Pflichtaufgabe · W = Wahlaufgabe', { fs: 8.5, c: '@m' }),
        TT.t(15, 220, 70, 9, 'So lief meine Woche:', { fs: 11, fw: 600, va: 'middle' }),
        ...ttFaces(88, 219.5),
        TT.box(15, 234, 180, 26, { fill: '', stroke: '@l', sw: 0.5, tx: 'Rückmeldung der Lehrkraft:', fs: 9, c: '@m', al: 'left', va: 'top', pad: 3 }),
        TT.ln(15, 276, 95, 276, { c: '@i' }), TT.t(15, 277.5, 80, 5, 'Unterschrift Erziehungsberechtigte', { fs: 8, c: '@m' }),
      ] }] };
    },
  },
  {
    id: 'plan-wochenplaner', l: 'Wochenplaner', d: 'Montag bis Freitag und Notizen', cat: 'plan', fmt: 'a4l', th: 'schiefer',
    build: () => {
      const els = [
        TT.t(15, 10, 150, 12, 'Wochenplaner', { fs: 22, fw: 800 }),
        TT.t(150, 13, 132, 6, 'KW ____  ·  vom __________ bis __________', { fs: 10, c: '@m', al: 'right' }),
        TT.rect(15, 24, 26, 1.6, { sh: 'round', rad: 0.8 }),
      ];
      const cw = (267 - 5 * 4) / 6;
      ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Notizen'].forEach((d, i) => {
        const x = 15 + i * (cw + 4);
        els.push(TT.ru(x, 41, cw, 154, { gap: 7.6, bw: 0.35, bc: '@l', rad: 2 }), TT.box(x, 30, cw, 9, { fill: i === 5 ? '@b' : '@a', tx: d, fs: 10.5, fw: 700, c: '@w', rad: 2 }));
      });
      return { fmt: 'a4l', pages: [{ els }] };
    },
  },
  {
    id: 'plan-arbeitsplan', l: 'Arbeitsplan', d: 'Aufgaben, Material, Sozialform, Termine', cat: 'plan', fmt: 'a4p', th: 'wald',
    build: () => ({ pages: [{ els: [
      ...ttHead('Arbeitsplan', { chip: 'Fach · Klasse', name: false }),
      ...ttName(15, 34, 180, { parts: [['Thema:', 1]] }),
      ...ttName(15, 43, 180, { parts: [['Zeitraum:', 0.5], ['Name:', 0.5]] }),
      ...ttName(15, 52, 180, { parts: [['Ziel:', 1]] }),
      TT.tb(15, 64, 180, 196, [['Nr.', 'Aufgabe', 'Material', 'Sozialform', 'bis', 'Erledigt'], ...Array.from({ length: 13 }, (_, i) => [String(i + 1), '', '', '', '', ''])], { cw: [0.6, 3.2, 1.6, 1.3, 0.9, 1], zebra: true, ca: ['center', 'left', 'left', 'center', 'center', 'center'] }),
      TT.t(15, 264, 180, 5, 'Sozialform: EA = Einzelarbeit · PA = Partnerarbeit · GA = Gruppenarbeit', { fs: 8.5, c: '@m' }),
    ] }] }),
  },
  {
    id: 'plan-stundenplan', l: 'Stundenplan', d: 'Aus deinem Schulplan-Stundenplan', cat: 'plan', fmt: 'a4l', th: 'himmel', data: true,
    build: () => {
      const days = Math.max(5, Math.min(6, S.settings.days || 5));
      const per = S.settings.periods || [];
      const tt = S.timetable || [];
      const used = Math.max(6, tt.length ? Math.max(...tt.map((t) => t.period)) + 1 : 0);
      const rows = [['', ...WD.slice(0, days)]];
      for (let p = 0; p < used; p++) {
        const pt = per[p];
        rows.push([`**${p + 1}.**${pt ? '\n' + pt.s + '–' + pt.e : ''}`, ...Array.from({ length: days }, (_, d) => tt.filter((t) => t.day === d && t.period === p).map((t) => [subName(t.subjectId), t.classId ? cName(t.classId) : '', t.room ? 'R ' + t.room : ''].filter((x) => x && x !== '–').join(' · ') + (t.week && t.week !== 'all' ? ` (${t.week})` : '')).join('\n'))]);
      }
      const who = typeof teacherName === 'function' ? teacherName() : '';
      return { fmt: 'a4l', pages: [{ els: [
        TT.t(15, 10, 150, 13, 'Stundenplan', { fs: 26, fw: 800 }),
        TT.t(160, 14, 122, 7, who || '{Lehrkraft}', { fs: 11, c: '@m', al: 'right' }),
        TT.rect(15, 25, 26, 1.6, { sh: 'round', rad: 0.8 }),
        TT.tb(15, 32, 267, 164, rows, { hcol: true, cw: [0.85, ...Array(days).fill(2)], al: 'center', ca: Array(days + 1).fill('center'), fs: used > 8 ? 9 : 10, rh: [0.55, ...Array(used).fill(1)] }),
      ] }] };
    },
  },
  {
    id: 'plan-hausaufgaben', l: 'Hausaufgaben-Woche', d: 'Montag bis Freitag zum Abhaken', cat: 'plan', fmt: 'a4p', th: 'sonne',
    build: () => {
      const els = [...ttHead('Hausaufgaben', { chip: 'Woche vom ________', name: false }), TT.t(160, 37, 35, 5, 'erledigt', { fs: 7.5, c: '@m', al: 'right' })];
      ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag'].forEach((d, i) => {
        const y = 36 + i * 49;
        els.push(TT.box(15, y, 34, 8.5, { fill: '@a', tx: d, fs: 10.5, fw: 800, c: '@w', rad: 4.25 }), TT.ru(15, y + 9, 172, 36));
        for (let k = 1; k <= 4; k++) els.push(TT.box(190, y + 9 + 9 * k - 5.5, 5, 5, { fill: '', stroke: '@m', sw: 0.35, rad: 1 }));
      });
      return { pages: [{ els }] };
    },
  },
  {
    id: 'plan-termine', l: 'Terminübersicht', d: 'Die nächsten Termine aus deinem Kalender', cat: 'plan', fmt: 'a4p', th: 'koralle', data: true,
    build: () => {
      const td = today(), end = addDays(td, 120);
      const list = (S.events || []).filter((e) => (e.end || e.date) >= td && e.date <= end).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || ''))).slice(0, 20);
      const rows = [['Datum', 'Termin', 'Uhrzeit', 'Ort'], ...list.map((e) => [`${WDS[dow(e.date)]}, ${fmtD(e.date)}${e.end && e.end !== e.date ? '\nbis ' + fmtD(e.end) : ''}`, e.title || ((typeof EVENT_TYPES !== 'undefined' && EVENT_TYPES[e.type]) || { l: 'Termin' }).l, e.time ? e.time + (e.endTime ? '–' + e.endTime : '') : '', e.place || ''])];
      while (rows.length < 16) rows.push(['', '', '', '']);
      return { pages: [{ els: [
        TT.circ(15, 12, 15), TT.ic('calendar-days', 18.5, 15.5, 8, { c: '@w' }),
        TT.t(34, 11, 120, 12, 'Termine', { fs: 24, fw: 800 }),
        TT.t(34, 23, 161, 6, 'Was steht an? · Stand: {Datum}', { fs: 10.5, c: '@m' }),
        TT.tb(15, 36, 180, Math.min(236, rows.length * 12), rows, { cw: [1.5, 3, 1.1, 1.6], zebra: true, fs: 10 }),
      ] }] };
    },
  },
  {
    id: 'plan-monat', l: 'Monatskalender', d: 'Aktueller Monat mit Ferien und Terminen', cat: 'plan', fmt: 'a4l', th: 'indigo', data: true,
    build: () => {
      const td = today();
      const Y = +td.slice(0, 4), M = +td.slice(5, 7) - 1;
      const off = dow(`${Y}-${pad2(M + 1)}-01`);
      const dim = new Date(Y, M + 1, 0).getDate();
      const weeks = Math.ceil((off + dim) / 7);
      const rows = [WD.slice()];
      const hl = {};
      for (let w = 0; w < weeks; w++) {
        const r = [];
        for (let d = 0; d < 7; d++) {
          const n = w * 7 + d - off + 1;
          if (n < 1 || n > dim) { r.push(''); hl[w + 1 + '_' + d] = '@s'; continue; }
          const ds = `${Y}-${pad2(M + 1)}-${pad2(n)}`;
          const hol = holidayOn(ds);
          const ev = (S.events || []).filter((e) => e.date === ds && e.type !== 'ferien' && e.type !== 'feiertag').slice(0, 2).map((e) => e.title).filter(Boolean);
          r.push(`**${n}**${hol ? '\n' + (hol.title || 'Frei') : ''}${ev.length ? '\n' + ev.join('\n') : ''}`);
          if (ds === td) hl[w + 1 + '_' + d] = '@as';
          else if (hol) hl[w + 1 + '_' + d] = '@bs';
          else if (d >= 5) hl[w + 1 + '_' + d] = '@s';
        }
        rows.push(r);
      }
      return { name: `Monatskalender ${MONTHS[M]} ${Y}`, fmt: 'a4l', pages: [{ els: [
        TT.t(15, 9, 200, 15, `${MONTHS[M]} ${Y}`, { fs: 28, fw: 800, c: '@a' }),
        TT.t(182, 15, 100, 6, '{Lehrkraft}', { fs: 10, c: '@m', al: 'right' }),
        TT.tb(15, 29, 267, 169, rows, { hl, fs: 9, va: 'top', rh: [0.3, ...Array(weeks).fill(1)], cw: [1, 1, 1, 1, 1, 0.8, 0.8] }),
      ] }] };
    },
  },

  // ================================================================ Klasse
  {
    id: 'klasse-regeln', l: 'Klassenregeln', d: 'Sechs Regeln mit Symbolen', cat: 'klasse', fmt: 'a4p', th: 'mint',
    build: () => {
      const R = [['Wir sind freundlich und helfen einander.', 'heart-handshake'], ['Wir hören zu, wenn jemand spricht.', 'ear'], ['Wir melden uns, wenn wir etwas sagen möchten.', 'hand'],
        ['Wir gehen sorgsam mit allen Sachen um.', 'backpack'], ['Wir lösen Streit mit Worten.', 'message-circle'], ['Wir räumen unseren Platz auf.', 'sparkles']];
      const els = [
        TT.ic('star', 18, 15, 12, { c: '@b', fill: '@b', sw: 1.5 }), TT.ic('star', 180, 15, 12, { c: '@b', fill: '@b', sw: 1.5 }),
        TT.t(32, 13, 146, 16, 'Unsere Klassenregeln', { fs: 30, ff: 'display', al: 'center', c: '@a', lh: 1.1 }),
        TT.t(15, 33, 180, 8, 'Klasse ________', { fs: 13, al: 'center', c: '@m' }),
      ];
      R.forEach(([tx, ic], i) => {
        const y = 48 + i * 35, k = i % 2 ? 'b' : 'a';
        els.push(TT.box(15, y, 180, 29, { fill: `@${k}s`, rad: 6 }),
          TT.circ(22, y + 7.5, 14, { fill: `@${k}`, tx: String(i + 1), fs: 16, fw: 800, c: '@w' }),
          TT.t(43, y + 4, 125, 21, tx, { fs: 15, fw: 700, va: 'middle', lh: 1.2 }),
          TT.ic(ic, 172, y + 5.5, 18, { c: `@${k}`, sw: 1.8 }));
      });
      els.push(TT.box(15, 261, 180, 21, { fill: '', stroke: '@m', sw: 0.4, dash: 'dash', tx: 'Hier unterschreiben alle Kinder der Klasse.', fs: 9, c: '@m', va: 'top', pad: 2.5 }));
      return { pages: [{ els }] };
    },
  },
  {
    id: 'klasse-dienste', l: 'Klassendienste', d: 'Acht Dienste mit Symbolen', cat: 'klasse', fmt: 'a4p', th: 'sonne',
    build: () => {
      const D = [['Tafeldienst', 'presentation'], ['Blumendienst', 'flower-2'], ['Ordnungsdienst', 'sparkles'], ['Austeildienst', 'hand-helping'], ['Fegedienst', 'brush'], ['Mülldienst', 'trash-2'], ['Lichtdienst', 'lightbulb'], ['Kalenderdienst', 'calendar-days']];
      const els = [TT.t(15, 12, 180, 15, 'Unsere Klassendienste', { fs: 28, ff: 'display', c: '@a' }), TT.t(15, 29, 180, 7, 'Woche: ________________', { fs: 12, c: '@m' })];
      D.forEach(([l, ic], i) => {
        const x = 15 + (i % 2) * 93, y = 42 + Math.floor(i / 2) * 59;
        els.push(TT.box(x, y, 87, 53, { rad: 5 }), TT.circ(x + 6, y + 6, 18, { fill: i % 2 ? '@b' : '@a' }), TT.ic(ic, x + 10, y + 10, 10, { c: '@w' }),
          TT.t(x + 28, y + 9, 55, 12, l, { fs: 15, fw: 800, va: 'middle' }),
          TT.t(x + 6, y + 30, 14, 6, 'Wer?', { fs: 10, fw: 600, c: '@m' }),
          TT.ln(x + 20, y + 35, x + 81, y + 35), TT.ln(x + 20, y + 45, x + 81, y + 45));
      });
      return { pages: [{ els }] };
    },
  },
  {
    id: 'klasse-geburtstage', l: 'Geburtstagskalender', d: 'Zwölf bunte Monate', cat: 'klasse', fmt: 'a4p', th: 'pastell',
    build: () => {
      const C = ['#3b82f6', '#06b6d4', '#10b981', '#84cc16', '#eab308', '#f59e0b', '#f97316', '#ef4444', '#ec4899', '#a855f7', '#6366f1', '#0ea5e9'];
      const els = [TT.ic('cake', 15, 13, 16, { sw: 1.8 }), TT.t(35, 12, 160, 15, 'Geburtstagskalender', { fs: 28, ff: 'display', c: '@a' }), TT.t(35, 28, 160, 7, 'Klasse ________', { fs: 12, c: '@m' })];
      const cw = (180 - 10) / 3;
      for (let m = 0; m < 12; m++) {
        const x = 15 + (m % 3) * (cw + 5), y = 42 + Math.floor(m / 3) * 59;
        els.push(TT.box(x, y, cw, 54, { fill: '', stroke: C[m], sw: 0.5 }), TT.box(x, y, cw, 10, { fill: C[m], tx: MONTHS[m], fs: 11.5, fw: 800, c: '#ffffff' }), TT.ru(x + 4, y + 12, cw - 8, 40, { gap: 8 }));
      }
      return { pages: [{ els }] };
    },
  },
  {
    id: 'klasse-namen', l: 'Tischkärtchen', d: 'Zum Falten – mit Pro für die ganze Klasse', cat: 'klasse', fmt: 'a4l', th: 'ozean',
    build: () => ({ fmt: 'a4l', pages: [{ els: [
      TT.rect(0, 0, 297, 9), TT.rect(0, 201, 297, 9),
      TT.ln(10, 105, 287, 105, { c: '@m', sw: 0.3, dash: 'dash' }),
      TT.t(12, 99.5, 40, 5, 'hier falten', { fs: 7.5, c: '@m' }),
      TT.t(20, 29, 257, 9, '{Schule}', { fs: 12, al: 'center', c: '@m', r: 180 }),
      TT.ln(60, 43, 237, 43),
      TT.t(20, 48, 257, 30, '{Vorname}', { fs: 66, ff: 'round', fw: 800, al: 'center', va: 'middle', c: '@a', lh: 1.05, r: 180 }),
      TT.t(20, 132, 257, 30, '{Vorname}', { fs: 66, ff: 'round', fw: 800, al: 'center', va: 'middle', c: '@a', lh: 1.05 }),
      TT.ln(60, 167, 237, 167),
      TT.t(20, 172, 257, 9, '{Schule}', { fs: 12, al: 'center', c: '@m' }),
      TT.ic('pencil', 26, 140, 14, { c: '@b', sw: 1.7 }), TT.ic('star', 257, 140, 14, { c: '@b', sw: 1.7 }),
    ] }] }),
  },
  {
    id: 'klasse-sitzplan', l: 'Sitzplan', d: 'Tafel, Lehrertisch, 24 Plätze', cat: 'klasse', fmt: 'a4l', th: 'ozean',
    build: () => {
      const els = [
        TT.t(15, 10, 150, 12, 'Sitzplan', { fs: 22, fw: 800 }),
        TT.t(160, 13, 122, 6, 'Klasse ______  ·  Raum ______', { fs: 10.5, c: '@m', al: 'right' }),
        TT.rect(15, 24, 26, 1.6, { sh: 'round', rad: 0.8 }),
        TT.box(98.5, 30, 100, 9, { fill: '@i', tx: 'Tafel', fs: 10, fw: 700, c: '@w', rad: 1.5 }),
        TT.box(222, 44, 54, 14, { fill: '@bs', tx: 'Lehrertisch', fs: 10, fw: 700, rad: 3 }),
      ];
      for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
        const x = 21 + c * 89, y = 68 + r * 33;
        els.push(TT.box(x, y, 78, 24, { fill: '@as', stroke: '@a', sw: 0.4, rad: 3 }), TT.ln(x + 39, y + 3, x + 39, y + 21, { c: '@a', sw: 0.3 }),
          TT.ln(x + 4, y + 17, x + 35, y + 17), TT.ln(x + 43, y + 17, x + 74, y + 17));
      }
      els.push(TT.t(15, 196, 267, 6, 'Tipp: Namen mit Bleistift eintragen – dann lässt sich der Plan leicht ändern.', { fs: 8.5, c: '@m' }));
      return { fmt: 'a4l', pages: [{ els }] };
    },
  },

  // ================================================================ Briefe & Urkunden
  {
    id: 'brief-eltern', l: 'Elternbrief', d: 'Briefkopf, Text und Rückmeldeabschnitt', cat: 'brief', fmt: 'a4p', th: 'indigo',
    build: () => ({ pages: [{ els: [
      TT.circ(15, 13, 14), TT.ic('school', 18, 16, 8, { c: '@w' }),
      TT.t(33, 12.5, 107, 7, '{Schule}', { fs: 13, fw: 800 }),
      TT.t(33, 20, 107, 6, '{Lehrkraft}', { fs: 10, c: '@m' }),
      TT.t(140, 15, 55, 6, '{Datum}', { fs: 10, c: '@m', al: 'right' }),
      TT.rect(15, 32, 180, 0.6),
      TT.t(15, 42, 180, 9, 'Elternbrief: Wandertag', { fs: 16, fw: 800, c: '@a' }),
      TT.t(15, 55, 180, 118, 'Liebe Eltern,\n\nam ____________ machen wir mit der Klasse einen Wandertag. Wir treffen uns um 8:00 Uhr auf dem Schulhof und sind gegen 13:00 Uhr zurück.\n\nBitte geben Sie Ihrem Kind wetterfeste Kleidung, feste Schuhe, ein Getränk und ein Frühstück mit.\n\nBitte füllen Sie den Abschnitt unten aus und geben Sie ihn Ihrem Kind bis zum ____________ wieder mit.\n\nMit freundlichen Grüßen\n\n\n{Lehrkraft}', { fs: 11, lh: 1.5 }),
      TT.ic('scissors', 15, 186, 7, { c: '@m' }),
      TT.ln(24, 189.5, 195, 189.5, { c: '@m', dash: 'dash' }),
      TT.t(15, 198, 180, 8, 'Rückmeldung zum Wandertag', { fs: 13, fw: 800 }),
      ...ttName(15, 210, 180, { parts: [['Name des Kindes:', 0.7], ['Klasse:', 0.3]] }),
      TT.t(15, 222, 180, 18, 'Mein Kind nimmt am Wandertag teil.\nMein Kind nimmt nicht teil.', { fs: 11, ls: 'check', lh: 1.7 }),
      TT.t(15, 244, 180, 6, 'Bemerkungen:', { fs: 10, fw: 600, c: '@m' }),
      TT.ru(15, 249, 180, 18),
      TT.ln(15, 279, 100, 279, { c: '@i' }), TT.t(15, 280.5, 85, 5, 'Datum, Unterschrift Erziehungsberechtigte', { fs: 8, c: '@m' }),
    ] }] }),
  },
  {
    id: 'brief-einladung', l: 'Einladung', d: 'Fest, Feier oder Elternabend', cat: 'brief', fmt: 'a4p', th: 'beere',
    build: () => ({ pages: [{ els: [
      TT.circ(140, -40, 110, { fill: '@as' }), TT.circ(-30, 230, 90, { fill: '@bs' }),
      TT.ic('party-popper', 160, 16, 28, { sw: 1.6 }),
      TT.t(15, 44, 180, 22, 'Einladung', { fs: 48, ff: 'display', c: '@a', lh: 1.05 }),
      TT.t(15, 68, 180, 12, 'zu unserem Sommerfest', { fs: 22, ff: 'hand' }),
      TT.box(15, 92, 180, 84, { fill: '@w', stroke: '@a', sw: 0.6, rad: 6 }),
      ...[['calendar-days', 'Wann?', 'Freitag, ____________, von 15 bis 18 Uhr'], ['map-pin', 'Wo?', 'Auf dem Schulhof'], ['music', 'Was erwartet euch?', 'Spiele, Musik, ein buntes Buffet und viele Überraschungen']].flatMap(([ic, l, tx], i) => {
        const y = 100 + i * 25;
        return [TT.circ(23, y, 16, { fill: '@as' }), TT.ic(ic, 27, y + 4, 8), TT.t(45, y - 0.5, 142, 6, l, { fs: 10, fw: 700, c: '@a' }), TT.t(45, y + 5.5, 142, 13, tx, { fs: 12 })];
      }),
      TT.t(15, 188, 180, 12, 'Wir freuen uns auf euch!', { fs: 22, ff: 'hand', al: 'center', c: '@a' }),
      TT.t(15, 204, 180, 6, 'Bitte gebt bis zum ____________ Bescheid, ob ihr kommt.', { fs: 10.5, al: 'center', c: '@m' }),
      TT.ic('cake', 34, 238, 16, { c: '@b', sw: 1.6 }), TT.ic('music', 172, 228, 14, { sw: 1.6 }), TT.ic('sparkles', 158, 254, 12, { c: '@b', sw: 1.6 }),
      TT.t(95, 272, 100, 6, '{Lehrkraft}', { fs: 10, al: 'right', c: '@m' }),
    ] }] }),
  },
  {
    id: 'brief-urkunde', l: 'Urkunde', d: 'Mit Siegel – mit Pro für die ganze Klasse', cat: 'brief', fmt: 'a4l', th: 'sonne',
    build: () => ({ fmt: 'a4l', pages: [{ fr: 'double', fc: '@a', fm: 9, els: [
      TT.ic('star', 62, 31, 12, { c: '@b', fill: '@b', sw: 1.2 }), TT.ic('star', 223, 31, 12, { c: '@b', fill: '@b', sw: 1.2 }),
      TT.t(78, 26, 141, 22, 'URKUNDE', { fs: 46, ff: 'display', al: 'center', c: '@a', lh: 1.05 }),
      TT.t(48, 56, 201, 8, 'für', { fs: 16, ff: 'serif', it: true, al: 'center', c: '@m' }),
      TT.t(48, 66, 201, 17, '{Name}', { fs: 32, ff: 'hand', al: 'center', va: 'bottom', lh: 1.1 }),
      TT.ln(68, 85, 229, 85, { c: '@m', sw: 0.4 }),
      TT.t(48, 93, 201, 18, 'für tolle Leistungen beim Lesewettbewerb', { fs: 17, ff: 'serif', al: 'center', lh: 1.3 }),
      TT.sh('burst', 129.5, 124, 38, 38, { fill: '@b' }),
      TT.ic('award', 138.5, 133, 20, { c: '@w', sw: 1.8 }),
      TT.ln(40, 172, 112, 172, { c: '@i' }), TT.t(40, 173.5, 72, 5, 'Ort, Datum', { fs: 9, al: 'center', c: '@m' }),
      TT.ln(185, 172, 257, 172, { c: '@i' }), TT.t(185, 173.5, 72, 5, 'Unterschrift', { fs: 9, al: 'center', c: '@m' }),
    ] }] }),
  },

  // ================================================================ Kärtchen & Plakate
  {
    id: 'karte-lob', l: 'Lobkärtchen', d: 'Acht Kärtchen zum Ausschneiden', cat: 'karte', fmt: 'a4p', th: 'pastell',
    build: () => {
      const L = [['Super gemacht!', 'star'], ['Toll gelesen!', 'book-open'], ['Rechen-Profi!', 'calculator'], ['Schön geschrieben!', 'pencil'], ['Prima mitgemacht!', 'thumbs-up'], ['Sehr hilfsbereit!', 'heart-handshake'], ['Klasse Idee!', 'lightbulb'], ['Weiter so!', 'rocket']];
      const F = ['#e0e7ff', '#fce7f3', '#dcfce7', '#fef9c3', '#e0f2fe', '#ffe4e6', '#fef3c7', '#ede9fe'];
      const C = ['#4f46e5', '#db2777', '#16a34a', '#ca8a04', '#0284c7', '#e11d48', '#d97706', '#7c3aed'];
      const els = [];
      L.forEach(([tx, ic], i) => {
        const x = 15 + (i % 2) * 93, y = 15 + Math.floor(i / 2) * 68;
        els.push(TT.box(x, y, 87, 62, { fill: F[i], stroke: '@m', sw: 0.25, dash: 'dash', rad: 5 }),
          TT.ic(ic, x + 34.5, y + 8, 18, { c: C[i], sw: 1.8 }),
          TT.t(x + 4, y + 29, 79, 11, tx, { fs: 17, ff: 'round', fw: 800, al: 'center', c: C[i] }),
          TT.t(x + 8, y + 46.5, 10, 6, 'für', { fs: 9.5, c: '@m' }), TT.ln(x + 16, y + 52, x + 79, y + 52, { c: '@m', sw: 0.3 }));
      });
      return { pages: [{ els }] };
    },
  },
  {
    id: 'karte-lernplakat', l: 'Lernplakat', d: 'Drei Bereiche mit Beispielen', cat: 'karte', fmt: 'a4p', th: 'koralle',
    build: () => ({ pages: [{ els: [
      TT.rect(0, 0, 210, 58),
      TT.t(15, 13, 180, 22, 'LERNPLAKAT', { fs: 44, ff: 'display', c: '@w', lh: 1.05 }),
      TT.t(15, 40, 180, 9, 'Thema: Die Wortarten', { fs: 16, c: '@w', fw: 600 }),
      ...[['Nomen', 'Namenwörter für Menschen, Tiere, Pflanzen und Dinge. Man schreibt sie groß.', 'der Hund · die Schule · das Glück', 'box'], ['Verben', 'Tunwörter: Sie sagen, was jemand tut oder was passiert.', 'laufen · lesen · lachen', 'footprints'], ['Adjektive', 'Wiewörter: Sie beschreiben, wie etwas ist.', 'groß · bunt · leise', 'palette']].flatMap(([h, tx, ex, ic], i) => {
        const y = 70 + i * 70, k = i === 1 ? 'b' : 'a';
        return [TT.box(15, y, 180, 62, { fill: `@${k}s`, rad: 6 }), TT.circ(23, y + 8, 18, { fill: `@${k}` }), TT.ic(ic, 27, y + 12, 10, { c: '@w' }),
          TT.t(47, y + 9, 140, 12, h, { fs: 22, fw: 800, c: `@${k}` }),
          TT.t(23, y + 30, 164, 14, tx, { fs: 13, lh: 1.35 }),
          TT.t(23, y + 47, 164, 10, ex, { fs: 15, ff: 'hand', c: '@m' })];
      }),
    ] }] }),
  },
  {
    id: 'karte-packliste', l: 'Packliste', d: 'Für Klassenfahrt oder Ausflug', cat: 'karte', fmt: 'a4p', th: 'mint',
    build: () => ({ pages: [{ els: [
      TT.ic('backpack', 15, 12, 18, { sw: 1.7 }),
      TT.t(38, 11, 157, 15, 'Packliste', { fs: 30, ff: 'display', c: '@a' }),
      TT.t(38, 27, 157, 7, 'für unsere Klassenfahrt vom ________ bis ________', { fs: 12, c: '@m' }),
      TT.box(15, 44, 87, 112, { fill: '@as', rad: 5 }), TT.box(108, 44, 87, 112, { fill: '@bs', rad: 5 }),
      TT.t(22, 50, 75, 8, 'Für den Tag', { fs: 14, fw: 800, c: '@a' }),
      TT.t(115, 50, 75, 8, 'Für die Nacht', { fs: 14, fw: 800, c: '@b' }),
      TT.t(22, 61, 75, 90, 'Rucksack\nTrinkflasche\nFrühstück\nRegenjacke\nFeste Schuhe\nSonnencreme\nMütze oder Kappe\nTaschentücher', { fs: 12.5, ls: 'check', lh: 1.95 }),
      TT.t(115, 61, 75, 90, 'Schlafsack\nKissenbezug\nSchlafanzug\nKuscheltier\nZahnbürste\nZahnpasta\nHandtuch\nTaschenlampe', { fs: 12.5, ls: 'check', lh: 1.95 }),
      TT.t(15, 166, 180, 8, 'Wichtige Infos', { fs: 14, fw: 800 }),
      ...ttName(15, 178, 180, { parts: [['Treffpunkt:', 0.55], ['Uhrzeit:', 0.45]], fs: 10.5 }),
      ...ttName(15, 190, 180, { parts: [['Rückkehr:', 0.55], ['Kosten:', 0.45]], fs: 10.5 }),
      ...ttName(15, 202, 180, { parts: [['Notfallnummer:', 1]], fs: 10.5 }),
      TT.box(15, 218, 180, 40, { fill: '', stroke: '@l', sw: 0.5, tx: '**Bitte nicht mitbringen:** Wertsachen, viel Taschengeld und große Mengen Süßigkeiten.', fs: 10.5, c: '@m', al: 'left', va: 'top', pad: 4 }),
    ] }] }),
  },
  {
    id: 'karte-aushang', l: 'Aushang', d: 'Wichtige Info groß und deutlich', cat: 'karte', fmt: 'a4p', th: 'koralle',
    build: () => ({ pages: [{ fr: 'band', fc: '@a', fbh: 16, els: [
      TT.ic('megaphone', 15, 28, 20, { sw: 1.7 }),
      TT.t(40, 27, 155, 22, 'Wichtige Info', { fs: 34, ff: 'display', c: '@a', va: 'middle' }),
      TT.t(15, 60, 180, 60, 'Am ____________ endet der Unterricht schon nach der 4. Stunde.\n\nDie Betreuung findet wie gewohnt statt.', { fs: 22, fw: 600, lh: 1.35 }),
      TT.box(15, 132, 180, 42, { fill: '@as', rad: 6, tx: '**Bei Fragen:** Bitte im Sekretariat melden oder der Klassenleitung eine Nachricht schicken.', fs: 15, c: '@i', al: 'left', pad: 8 }),
      TT.t(95, 272, 100, 6, '{Lehrkraft} · {Datum}', { fs: 10, c: '@m', al: 'right' }),
    ] }] }),
  },
  {
    id: 'karte-tuerschild', l: 'Türschild', d: 'Klassenname groß für die Tür', cat: 'karte', fmt: 'a4l', th: 'wald',
    build: () => ({ fmt: 'a4l', pages: [{ els: [
      TT.circ(-40, -50, 150, { fill: '@as' }), TT.circ(215, 130, 130, { fill: '@bs' }),
      TT.t(30, 40, 237, 16, 'Willkommen in der', { fs: 28, ff: 'hand', al: 'center', c: '@m' }),
      TT.t(30, 60, 237, 42, 'Klasse 4a', { fs: 96, ff: 'display', al: 'center', c: '@a', lh: 1 }),
      TT.t(30, 112, 237, 12, '{Lehrkraft}', { fs: 22, al: 'center', fw: 600 }),
      TT.ic('sun', 36, 150, 24, { c: '@b', sw: 1.6 }), TT.ic('flower-2', 244, 34, 22, { sw: 1.6 }),
    ] }] }),
  },

  // ================================================================ Pro-Vorlagen
  {
    id: 'pro-lerntagebuch', l: 'Lerntagebuch', d: 'Gelernt, schwierig, üben, Fragen', cat: 'ab', fmt: 'a4p', th: 'mint', pro: true,
    build: () => {
      const els = [...ttHead('Lerntagebuch', { chip: 'Datum: ________' })];
      [['Heute habe ich gelernt …', 'lightbulb'], ['Das war schwierig …', 'mountain'], ['Das möchte ich noch üben …', 'target'], ['Meine Frage an die Lehrkraft …', 'circle-help']].forEach(([l, ic], i) => {
        const y = 47 + i * 52, k = i % 2 ? 'b' : 'a';
        els.push(TT.circ(15, y, 10, { fill: `@${k}s` }), TT.ic(ic, 17, y + 2, 6, { c: `@${k}` }), TT.t(28, y + 1.5, 167, 7, l, { fs: 12.5, fw: 700, c: `@${k}` }), TT.ru(15, y + 9, 180, 37));
      });
      els.push(TT.t(15, 262, 90, 9, 'Wie gut habe ich heute gelernt?', { fs: 11, fw: 600, va: 'middle' }));
      for (let k = 0; k < 5; k++) els.push(TT.ic('star', 110 + k * 12, 261.5, 10, { c: '@b', sw: 1.6 }));
      return { pages: [{ els }] };
    },
  },
  {
    id: 'pro-reflexion', l: 'Selbsteinschätzung', d: '„Ich kann …“ mit drei Stufen', cat: 'ab', fmt: 'a4p', th: 'himmel', pro: true,
    build: () => {
      const S1 = ['Ich kann die wichtigsten Begriffe erklären.', 'Ich kann die Aufgaben ohne Hilfe lösen.', 'Ich kann meinen Rechenweg begründen.', 'Ich kann anderen das Thema erklären.', 'Ich kann Fehler selbst finden.'];
      const rows = [['Ich kann …', 'sicher', 'teilweise', 'noch nicht'], ...S1.map((s) => [s, '', '', '']), ...TT.rows(6, 4).map((r) => ['Ich kann …', ...r.slice(1)])];
      const U = 180 / 7;
      return { pages: [{ els: [
        ...ttHead('Selbsteinschätzung', { chip: 'Thema: ________' }),
        TT.ic('smile', 15 + 4 * U + U / 2 - 4.5, 49, 9, { c: '#16a34a' }), TT.ic('meh', 15 + 5 * U + U / 2 - 4.5, 49, 9, { c: '#f59e0b' }), TT.ic('frown', 15 + 6 * U + U / 2 - 4.5, 49, 9, { c: '#dc2626' }),
        TT.tb(15, 60, 180, 176, rows, { cw: [4, 1, 1, 1], zebra: true, fs: 10.5, ca: ['left', 'center', 'center', 'center'] }),
        TT.t(15, 244, 180, 7, 'Mein Ziel für die nächsten Wochen:', { fs: 12, fw: 700, c: '@a' }),
        TT.ru(15, 251, 180, 28),
      ] }] };
    },
  },
  {
    id: 'pro-stationen', l: 'Stationenlauf', d: 'Laufzettel und sechs Stationskarten', cat: 'ab', fmt: 'a4p', th: 'sonne', pro: true,
    build: () => {
      const p1 = [
        ...ttHead('Laufzettel', { chip: 'Stationenlauf' }),
        TT.tb(15, 47, 180, 176, [['Station', 'Thema', 'P / W', 'Erledigt', 'Kontrolle'], ...Array.from({ length: 10 }, (_, i) => [String(i + 1), '', i < 6 ? 'P' : 'W', '', ''])], { cw: [0.9, 3.6, 0.8, 1.1, 1.1], zebra: true, ca: ['center', 'left', 'center', 'center', 'center'] }),
        TT.t(15, 226, 180, 5, 'P = Pflichtstation · W = Wahlstation', { fs: 8.5, c: '@m' }),
        TT.t(15, 236, 180, 7, 'Meine Lieblingsstation war …', { fs: 12, fw: 700, c: '@a' }),
        TT.ru(15, 243, 180, 28),
      ];
      const p2 = [];
      for (let i = 0; i < 6; i++) {
        const x = 15 + (i % 2) * 93, y = 15 + Math.floor(i / 2) * 90;
        p2.push(TT.box(x, y, 87, 84, { stroke: '@m', sw: 0.25, dash: 'dash', rad: 5 }), TT.circ(x + 6, y + 6, 18, { tx: String(i + 1), fs: 20, fw: 800, c: '@w' }),
          TT.t(x + 28, y + 9, 54, 12, `Station ${i + 1}`, { fs: 17, fw: 800, va: 'middle' }),
          TT.t(x + 6, y + 29, 75, 6, 'Aufgabe:', { fs: 10, fw: 600, c: '@m' }), TT.ru(x + 6, y + 35, 75, 44, { gap: 8.5 }));
      }
      return { pages: [{ els: p1 }, { els: p2 }] };
    },
  },
  {
    id: 'pro-exit', l: 'Exit-Tickets', d: 'Vier Tickets nach der 3-2-1-Methode', cat: 'ab', fmt: 'a4p', th: 'beere', pro: true,
    build: () => {
      const els = [];
      for (let i = 0; i < 4; i++) {
        const x = 15 + (i % 2) * 93, y = 15 + Math.floor(i / 2) * 139;
        els.push(TT.box(x, y, 87, 128, { fill: '', stroke: '@m', sw: 0.3, dash: 'dash', rad: 5 }), TT.box(x, y, 87, 14, { fill: '@a', rad: 5, tx: 'Exit-Ticket', fs: 13, fw: 800, c: '@w' }),
          ...ttName(x + 5, y + 18, 77, { parts: [['Name:', 1]], fs: 9 }));
        [['3', 'Dinge, die ich gelernt habe', 24], ['2', 'Dinge, die ich spannend fand', 16], ['1', 'Frage, die ich noch habe', 16]].forEach(([n, l, h], k) => {
          const yy = y + [28, 63, 90][k];
          els.push(TT.circ(x + 5, yy, 7, { fill: k === 1 ? '@b' : '@a', tx: n, fs: 9.5, fw: 800, c: '@w' }), TT.t(x + 14, yy + 0.5, 68, 6, l, { fs: 9.5, fw: 700 }), TT.ru(x + 5, yy + 7, 77, h, { gap: 8 }));
        });
        els.push(TT.t(x + 5, y + 116, 22, 8, 'Heute:', { fs: 9, c: '@m', va: 'middle' }), ...ttFaces(x + 26, y + 116, 8));
      }
      return { pages: [{ els }] };
    },
  },
  {
    id: 'pro-bingo', l: 'Kennenlern-Bingo', d: '5 × 5 Felder zum Unterschreiben', cat: 'klasse', fmt: 'a4p', th: 'koralle', pro: true,
    build: () => {
      const P = ['hat ein Haustier', 'spielt ein Instrument', 'hat im selben Monat Geburtstag', 'mag Pizza', 'war schon mal am Meer', 'kann einen Purzelbaum', 'hat Geschwister', 'liest gern', 'spricht mehr als eine Sprache', 'mag Mathe',
        'kann pfeifen', 'trägt eine Brille', 'JOKER', 'fährt gern Fahrrad', 'hat schon mal gezeltet', 'mag Spinat', 'malt gern', 'steht gern früh auf', 'hat ein Lieblingsbuch', 'kann schwimmen', 'mag Regenwetter', 'spielt Fußball', 'kann jonglieren', 'hat einen Garten', 'backt gern'];
      const cells = [];
      for (let r = 0; r < 5; r++) cells.push(P.slice(r * 5, r * 5 + 5).map((p) => (p === 'JOKER' ? '**JOKER**' : `${p}\n\n_____________`)));
      return { pages: [{ els: [
        ...ttHead('Kennenlern-Bingo', { chip: 'Bingo!', sub: 'Finde für jedes Feld ein Kind und lass es unterschreiben. Wer eine Reihe voll hat, ruft „Bingo!“' }),
        TT.tb(15, 52, 180, 180, cells, { hdr: false, fs: 9.5, al: 'center', ca: Array(5).fill('center'), hl: { '2_2': '@bs' }, bw: 0.5, bc: '@a' }),
        TT.ic('trophy', 15, 242, 10, { c: '@b' }), TT.t(28, 243, 167, 8, 'Erste Reihe voll um ______ Uhr', { fs: 12, fw: 700, c: '@a' }),
      ] }] };
    },
  },
  {
    id: 'pro-raster', l: 'Bewertungsraster', d: 'Kriterien in vier Stufen mit Punkten', cat: 'ab', fmt: 'a4l', th: 'schiefer', pro: true,
    build: () => {
      const R = [['Inhalt', 'vollständig und richtig', 'fast vollständig, kleine Fehler', 'lückenhaft, einige Fehler', 'kaum Inhalt, viele Fehler'],
        ['Aufbau', 'klar gegliedert, roter Faden', 'meist gut gegliedert', 'teilweise ungeordnet', 'kein erkennbarer Aufbau'],
        ['Sprache', 'treffend und fehlerfrei', 'verständlich, wenige Fehler', 'oft unklar, einige Fehler', 'schwer verständlich'],
        ['Gestaltung', 'übersichtlich und ansprechend', 'ordentlich', 'etwas unübersichtlich', 'unordentlich'],
        ['Präsentation', 'frei, laut und deutlich', 'meist frei und verständlich', 'oft abgelesen', 'kaum verständlich'],
        ['Zusammenarbeit', 'alle arbeiten aktiv mit', 'meist gut abgesprochen', 'Arbeit ungleich verteilt', 'kaum Zusammenarbeit']];
      return { fmt: 'a4l', pages: [{ els: [
        ...ttHead('Bewertungsraster', { w: 297, chip: 'Projekt: ________' }),
        TT.tb(15, 46, 267, 132, [['Kriterium', 'Sehr gut (4)', 'Gut (3)', 'Ausreichend (2)', 'Noch nicht (1)', 'Punkte'], ...R.map((r) => [...r, '']), ['**Gesamt**', '', '', '', '', '___ / 24']], { hcol: true, cw: [1.4, 2, 2, 2, 2, 0.9], fs: 9.5, ca: ['left', 'left', 'left', 'left', 'left', 'center'] }),
        TT.t(15, 184, 45, 16, 'Note:', { fs: 12, fw: 700, bg: '@s', pad: 3, rad: 2 }),
        TT.t(68, 184, 40, 6, 'Kommentar:', { fs: 10, fw: 600, c: '@m' }), TT.ru(68, 188, 214, 14, { gap: 7 }),
      ] }] };
    },
  },
  {
    id: 'pro-leseprotokoll', l: 'Lesetagebuch', d: 'Datum, Seiten, Minuten, Inhalt', cat: 'ab', fmt: 'a4p', th: 'ozean', pro: true,
    build: () => {
      const els = [
        ...ttHead('Mein Lesetagebuch', { chip: 'Lesen' }),
        ...ttName(15, 44, 180, { parts: [['Buchtitel:', 0.62], ['Autor:in:', 0.38]] }),
        TT.tb(15, 56, 180, 196, [['Datum', 'Seiten', 'Minuten', 'Das ist passiert', 'Unterschrift'], ...TT.rows(13, 5)], { cw: [1.1, 1.1, 0.9, 3.6, 1.4], zebra: true }),
        TT.t(15, 260, 70, 9, 'So fand ich das Buch:', { fs: 11, fw: 600, va: 'middle' }),
      ];
      for (let k = 0; k < 5; k++) els.push(TT.ic('star', 88 + k * 12, 259.5, 10, { c: '@b', sw: 1.6 }));
      return { pages: [{ els }] };
    },
  },
  {
    id: 'pro-projekt', l: 'Projektplan', d: 'Aufgaben über acht Wochen', cat: 'plan', fmt: 'a4l', th: 'indigo', pro: true,
    build: () => {
      const T = [['Thema finden', 'alle', [0]], ['Infos sammeln', '', [1, 2]], ['Material besorgen', '', [2]], ['Plakat gestalten', '', [3, 4]], ['Vortrag üben', '', [5]], ['Präsentation', 'alle', [6]], ['Rückblick', 'alle', [7]], ['', '', []], ['', '', []]];
      const hl = {};
      T.forEach(([, , w], r) => w.forEach((c) => { hl[r + 1 + '_' + (c + 2)] = '@as'; }));
      return { fmt: 'a4l', pages: [{ els: [
        ...ttHead('Projektplan', { w: 297, chip: 'Projekt: ________', nameOpt: { parts: [['Gruppe:', 0.5], ['Start:', 0.25], ['Ende:', 0.25]] } }),
        TT.tb(15, 46, 267, 120, [['Aufgabe', 'Wer?', 'Woche 1', 'Woche 2', 'Woche 3', 'Woche 4', 'Woche 5', 'Woche 6', 'Woche 7', 'Woche 8', 'Fertig'], ...T.map(([a, w]) => [a, w, '', '', '', '', '', '', '', '', ''])], { cw: [2.4, 1.3, 1, 1, 1, 1, 1, 1, 1, 1, 0.9], hl, fs: 9.5, ca: ['left', 'left', 'center', 'center', 'center', 'center', 'center', 'center', 'center', 'center', 'center'] }),
        TT.t(15, 172, 130, 7, 'Absprachen', { fs: 12, fw: 700, c: '@a' }), TT.ru(15, 179, 130, 19, { gap: 6.5 }),
        TT.t(152, 172, 130, 7, 'Das brauchen wir noch', { fs: 12, fw: 700, c: '@a' }), TT.ru(152, 179, 130, 19, { gap: 6.5 }),
      ] }] };
    },
  },
  {
    id: 'pro-lernlandkarte', l: 'Lernlandkarte', d: 'Weg mit acht „Ich kann …“-Stationen', cat: 'ab', fmt: 'a4l', th: 'wald', pro: true,
    build: () => {
      const P = Array.from({ length: 8 }, (_, i) => [36 + i * 33, 140 - i * 8.6 + (i % 2 ? -14 : 14)]);
      const els = [
        TT.circ(200, -60, 140, { fill: '@as' }), TT.circ(-50, 150, 110, { fill: '@bs' }),
        TT.t(15, 10, 150, 12, 'Lernlandkarte', { fs: 24, fw: 800 }),
        TT.t(15, 23, 150, 6, 'Thema: ________________', { fs: 11, c: '@m' }),
        ...ttName(182, 13, 100, { parts: [['Name:', 1]] }),
      ];
      P.slice(1).forEach(([x, y], i) => els.push(TT.ln(P[i][0], P[i][1], x, y, { c: '@a', sw: 1, dash: 'dash' })));
      P.forEach(([x, y], i) => {
        const below = i % 2 === 0;
        els.push(TT.circ(x - 7, y - 7, 14, { tx: String(i + 1), fs: 13, fw: 800, c: '@w', stroke: '@w', sw: 0.8 }),
          TT.box(x - 17, below ? y + 10 : y - 31, 34, 21, { fill: '@w', stroke: '@l', sw: 0.4, rad: 3, tx: 'Ich kann …', fs: 8, c: '@m', va: 'top', al: 'left', pad: 1.5 }));
      });
      els.push(TT.ic('flag', 14, P[0][1] - 20, 12, { c: '@b', sw: 1.8 }), TT.t(9, P[0][1] - 26, 22, 6, 'Start', { fs: 9, fw: 700, al: 'center', c: '@b' }),
        TT.ic('trophy', 270, P[7][1] - 16, 14, { c: '@b', sw: 1.8 }), TT.t(265, P[7][1] - 23, 24, 6, 'Ziel!', { fs: 10, fw: 800, al: 'center', c: '@b' }),
        TT.t(15, 196, 267, 6, 'Male jede Station aus, die du geschafft hast.', { fs: 9, c: '@m' }));
      return { fmt: 'a4l', pages: [{ els }] };
    },
  },
  {
    id: 'pro-rueckblick', l: 'Wochenrückblick', d: 'Geklappt, schwierig, vornehmen', cat: 'ab', fmt: 'a4p', th: 'koralle', pro: true,
    build: () => {
      const els = [...ttHead('Mein Wochenrückblick', { chip: 'KW ____' })];
      [['Das hat gut geklappt', 'thumbs-up', '#16a34a', '#dcfce7'], ['Das war schwierig', 'mountain', '#d97706', '#fef3c7'], ['Das nehme ich mir vor', 'target', '#2563eb', '#dbeafe']].forEach(([l, ic, c, bg], i) => {
        const y = 47 + i * 62;
        els.push(TT.box(15, y, 180, 56, { fill: bg, rad: 5 }), TT.ic(ic, 21, y + 5, 9, { c }), TT.t(33, y + 5.5, 150, 8, l, { fs: 13, fw: 800, c }), TT.ru(21, y + 15, 168, 37, { gap: 9 }));
      });
      els.push(TT.t(15, 236, 60, 10, 'So geht es mir:', { fs: 12, fw: 700, va: 'middle' }));
      [['laugh', '#16a34a'], ['smile', '#65a30d'], ['meh', '#f59e0b'], ['frown', '#ea580c'], ['angry', '#dc2626']].forEach(([ic, c], k) => els.push(TT.ic(ic, 78 + k * 15, 235.5, 11, { c })));
      els.push(TT.t(15, 252, 180, 7, 'Darauf bin ich stolz:', { fs: 12, fw: 700, c: '@a' }), TT.ru(15, 259, 180, 20));
      return { pages: [{ els }] };
    },
  },
  {
    id: 'pro-verlauf', l: 'Stundenverlaufsplan', d: 'Zeit, Phase, Inhalt, Sozialform, Medien', cat: 'plan', fmt: 'a4l', th: 'schiefer', pro: true,
    build: () => ({ fmt: 'a4l', pages: [{ els: [
      ...ttHead('Stundenverlauf', { w: 297, chip: 'Fach · Klasse · Datum', name: false }),
      ...ttName(15, 33, 267, { parts: [['Thema:', 0.5], ['Stundenziel:', 0.5]] }),
      TT.tb(15, 44, 267, 128, [['Zeit', 'Phase', 'Inhalt und Ablauf', 'Sozialform', 'Medien und Material'], ['5 min', 'Einstieg', '', 'Plenum', 'Tafel'], ['10 min', 'Erarbeitung I', '', 'EA', 'Arbeitsblatt'], ['15 min', 'Erarbeitung II', '', 'PA', ''], ['10 min', 'Sicherung', '', 'Plenum', 'Tafel'], ['5 min', 'Abschluss', '', '', 'Exit-Ticket'], ['', '', '', '', ''], ['', '', '', '', '']], { cw: [0.8, 1.5, 4.6, 1.2, 1.8], zebra: true, fs: 10, rh: [0.7, 1, 1, 1, 1, 1, 1, 1] }),
      ...ttName(15, 178, 267, { parts: [['Hausaufgabe:', 1]] }),
      TT.t(15, 188, 40, 6, 'Reflexion:', { fs: 10, fw: 600, c: '@m' }), TT.ru(42, 186, 240, 14, { gap: 7 }),
    ] }] }),
  },
  {
    id: 'pro-elternabend', l: 'Elternabend', d: 'Tagesordnung und Anwesenheitsliste', cat: 'brief', fmt: 'a4p', th: 'indigo', pro: true,
    build: () => ({ pages: [
      { els: [
        ...ttHead('Elternabend', { chip: 'Klasse ____', name: false }),
        ...ttName(15, 34, 180, { parts: [['Datum:', 0.34], ['Uhrzeit:', 0.3], ['Raum:', 0.36]] }),
        TT.box(15, 48, 180, 80, { fill: '@as', rad: 5 }),
        TT.t(22, 53, 160, 8, 'Tagesordnung', { fs: 14, fw: 800, c: '@a' }),
        TT.t(22, 63, 166, 60, 'Begrüßung\nRückblick auf das Halbjahr\nAusblick: Themen und Termine\nKlassenfahrt\nWahl der Elternvertretung\nVerschiedenes', { fs: 12.5, ls: 'num', lh: 1.75 }),
        TT.t(15, 136, 180, 8, 'Notizen', { fs: 14, fw: 800 }),
        TT.ru(15, 144, 180, 136),
      ] },
      { els: [
        ...ttHead('Anwesenheitsliste', { chip: 'Elternabend', name: false }),
        TT.tb(15, 36, 180, 245, [['Nr.', 'Name des Kindes', 'Name Erziehungsberechtigte', 'Unterschrift'], ...Array.from({ length: 24 }, (_, i) => [String(i + 1), '', '', ''])], { cw: [0.5, 2.4, 2.6, 2], zebra: true, ca: ['center', 'left', 'left', 'left'] }),
      ] },
    ] }),
  },
  {
    id: 'pro-klassenfahrt', l: 'Klassenfahrt-Infos', d: 'Tagesplan, Unterkunft, Kontakte', cat: 'brief', fmt: 'a4p', th: 'ozean', pro: true,
    build: () => ({ pages: [{ els: [
      TT.rect(0, 0, 210, 38),
      TT.ic('bus', 15, 9, 20, { c: '@w', sw: 1.6 }),
      TT.t(40, 8, 155, 13, 'Klassenfahrt nach ________', { fs: 24, fw: 800, c: '@w' }),
      TT.t(40, 22, 155, 7, 'vom ____________ bis ____________', { fs: 12, c: '@w' }),
      TT.t(15, 46, 180, 8, 'Unser Tagesplan', { fs: 14, fw: 800, c: '@a' }),
      TT.tb(15, 56, 180, 100, [['Tag', 'Vormittag', 'Nachmittag', 'Abend'], ['Montag', 'Anreise', '', ''], ['Dienstag', '', '', ''], ['Mittwoch', '', '', ''], ['Donnerstag', '', '', ''], ['Freitag', '', 'Rückreise', '']], { hcol: true, cw: [1.1, 2, 2, 2], fs: 10 }),
      TT.t(15, 164, 180, 8, 'Wichtige Infos', { fs: 14, fw: 800, c: '@a' }),
      ...ttName(15, 175, 180, { parts: [['Unterkunft:', 1]] }),
      ...ttName(15, 186, 180, { parts: [['Adresse:', 1]] }),
      ...ttName(15, 197, 180, { parts: [['Telefon:', 0.5], ['Kosten:', 0.5]] }),
      ...ttName(15, 208, 180, { parts: [['Abfahrt:', 0.5], ['Rückkehr:', 0.5]] }),
      TT.box(15, 222, 180, 52, { fill: '@as', rad: 5 }),
      TT.ic('phone', 21, 227, 8),
      TT.t(32, 227.5, 150, 7, 'Notfallkontakte während der Fahrt', { fs: 12, fw: 700, c: '@a' }),
      TT.ru(21, 236, 168, 34),
    ] }] }),
  },
  {
    id: 'pro-portfolio', l: 'Portfolio-Deckblatt', d: 'Titel, Name, Bild – für Mappen', cat: 'karte', fmt: 'a4p', th: 'pastell', pro: true,
    build: () => ({ pages: [{ els: [
      TT.circ(110, -50, 150, { fill: '@as' }), TT.circ(-60, 200, 150, { fill: '@bs' }),
      TT.t(15, 40, 180, 22, 'Mein Portfolio', { fs: 44, ff: 'display', c: '@a', lh: 1.05 }),
      TT.t(15, 64, 180, 10, 'Fach: ________________', { fs: 18, ff: 'hand' }),
      TT.box(30, 88, 150, 112, { fill: '@w', stroke: '@a', sw: 0.6, dash: 'dash', rad: 8, tx: 'Hier ist Platz für ein Bild', fs: 11, c: '@m' }),
      TT.box(30, 212, 150, 50, { fill: '@w', rad: 6 }),
      ...ttName(38, 220, 134, { parts: [['Name:', 1]], fs: 11 }),
      ...ttName(38, 233, 134, { parts: [['Klasse:', 0.45], ['Schuljahr:', 0.55]], fs: 11 }),
      ...ttName(38, 246, 134, { parts: [['Lehrkraft:', 1]], fs: 11 }),
    ] }] }),
  },
  {
    id: 'pro-gespraech', l: 'Gesprächsnotiz', d: 'Elterngespräch mit Vereinbarungen', cat: 'brief', fmt: 'a4p', th: 'schiefer', pro: true,
    build: () => ({ pages: [{ els: [
      ...ttHead('Gesprächsnotiz', { chip: 'vertraulich', name: false }),
      ...ttName(15, 34, 180, { parts: [['Datum:', 0.4], ['Uhrzeit:', 0.3], ['Ort:', 0.3]] }),
      ...ttName(15, 45, 180, { parts: [['Teilnehmende:', 1]] }),
      ...ttName(15, 56, 180, { parts: [['Anlass:', 1]] }),
      TT.t(15, 70, 180, 8, 'Gesprächsinhalt', { fs: 13, fw: 800, c: '@a' }),
      TT.ru(15, 78, 180, 72),
      TT.box(15, 158, 180, 72, { fill: '@as', rad: 5 }),
      TT.t(21, 163, 160, 8, 'Vereinbarungen', { fs: 13, fw: 800, c: '@a' }),
      ...[0, 1, 2, 3].flatMap((k) => [TT.num(21, 175 + k * 13, k + 1, { w: 7, h: 7, fs: 9.5 }), TT.ln(32, 181.5 + k * 13, 189, 181.5 + k * 13)]),
      ...ttName(15, 238, 180, { parts: [['Nächster Termin:', 1]] }),
      TT.ln(15, 270, 95, 270, { c: '@i' }), TT.t(15, 271.5, 80, 5, 'Unterschrift Lehrkraft', { fs: 8, c: '@m' }),
      TT.ln(115, 270, 195, 270, { c: '@i' }), TT.t(115, 271.5, 80, 5, 'Unterschrift Erziehungsberechtigte', { fs: 8, c: '@m' }),
    ] }] }),
  },
  {
    id: 'pro-jahresplan', l: 'Jahresplan', d: 'Schuljahr mit Ferien, Terminen, Arbeiten', cat: 'plan', fmt: 'a4l', th: 'herbst', pro: true, data: true,
    build: () => {
      const td = today();
      const Y = +td.slice(0, 4), M = +td.slice(5, 7) - 1;
      const y0 = M >= 7 ? Y : Y - 1;
      const exams = new Set((S.categories || []).filter((c) => c.exam).map((c) => c.id));
      const rows = [['Monat', 'Themen', 'Ferien und Termine', 'Klassenarbeiten', 'Sonstiges']];
      for (let k = 0; k < 12; k++) {
        const m = (7 + k) % 12, yy = m >= 7 ? y0 : y0 + 1;
        const pre = `${yy}-${pad2(m + 1)}`;
        const ev = (S.events || []).filter((e) => e.date && e.date.slice(0, 7) === pre).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3).map((e) => `${fmtDS(e.date)} ${e.title || ''}`.trim());
        const ex = (S.assessments || []).filter((a) => a.date && a.date.slice(0, 7) === pre && exams.has(a.catId)).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3).map((a) => `${fmtDS(a.date)} ${[cName(a.classId), subName(a.subjectId)].filter((x) => x && x !== '–').join(' ')}`);
        rows.push([`**${MONTHS[m]}**`, '', ev.join('\n'), ex.join('\n'), '']);
      }
      return { fmt: 'a4l', pages: [{ els: [
        TT.t(15, 9, 180, 13, `Jahresplan ${y0}/${String(y0 + 1).slice(2)}`, { fs: 24, fw: 800 }),
        TT.t(182, 13, 100, 6, '{Lehrkraft}', { fs: 10, c: '@m', al: 'right' }),
        TT.rect(15, 24, 26, 1.6, { sh: 'round', rad: 0.8 }),
        TT.tb(15, 30, 267, 168, rows, { hcol: true, cw: [1, 2.6, 2.6, 2.2, 1.6], fs: 8, va: 'top', zebra: true, rh: [0.7, ...Array(12).fill(1)] }),
      ] }] };
    },
  },
];

// ------------------------------------------------------------------ Generatoren (Pro)
function stGenRechnen(v) {
  const ops = (v.ops && v.ops.length ? v.ops : ['+']).filter((o) => ['+', '-', '·', ':'].includes(o));
  if (!ops.length) throw new Error('Bitte wähle mindestens eine Rechenart');
  const max = +v.max || 20;
  const n = Math.max(6, Math.min(60, Math.round(+v.n || 24)));
  const probs = [];
  const seen = new Set();
  for (let guard = 0; probs.length < n && guard < 6000; guard++) {
    const op = ops[ttRnd(0, ops.length - 1)];
    let a, b, c;
    if (op === '+') { a = ttRnd(1, max - 1); b = ttRnd(1, Math.max(1, max - a)); c = a + b; }
    else if (op === '-') { a = ttRnd(2, max); b = ttRnd(1, a - 1); c = a - b; }
    else if (op === '·') { if (max >= 1000) { a = ttRnd(11, 99); b = ttRnd(2, 9); } else { a = ttRnd(2, 10); b = ttRnd(2, 10); } c = a * b; }
    else { b = ttRnd(2, max >= 1000 ? 9 : 10); c = max >= 1000 ? ttRnd(11, 99) : ttRnd(2, 10); a = b * c; }
    const key = a + op + b;
    if (seen.has(key) && guard < 4000) continue;
    seen.add(key);
    probs.push([a, op === '-' ? '−' : op, b, c]);
  }
  const cols = probs.length > 30 ? 3 : 2;
  const per = Math.ceil(probs.length / cols);
  const rowH = Math.min(12, 226 / per);
  const fs = cols === 3 ? 13 : 15;
  const colW = (180 - (cols - 1) * 6) / cols;
  const names = { '+': 'Plus', '-': 'Minus', '·': 'Mal', ':': 'Geteilt' };
  const chip = `${ops.map((o) => names[o]).join(' · ')} bis ${max}`;
  const page = (sol) => {
    const els = [...ttHead(sol ? 'Lösungen' : 'Rechenblatt', { chip, name: !sol })];
    for (let c = 0; c < cols; c++) {
      const part = probs.slice(c * per, (c + 1) * per);
      if (!part.length) continue;
      els.push(TT.tb(15 + c * (colW + 6), sol ? 40 : 48, colW, part.length * rowH, part.map(([a, op, b, r]) => [String(a), op, String(b), '=', sol ? `**${r}**` : '______']), {
        hdr: false, zebra: true, bw: 0, fs, cw: [1.3, 0.6, 1.3, 0.6, 2], ca: ['right', 'center', 'left', 'center', 'left'], c: '@i',
      }));
    }
    return { els };
  };
  return { name: 'Rechenblatt', th: 'himmel', pages: v.sol ? [page(false), page(true)] : [page(false)] };
}
function stGenMauer(v) {
  const R = +v.rows === 4 ? 4 : 3;
  const max = +v.max || 20;
  const n = Math.max(2, Math.min(8, Math.round(+v.n || 6)));
  const walls = [];
  for (let k = 0; k < n; k++) {
    let base = null;
    for (let t = 0; t < 600 && !base; t++) {
      const hi = Math.max(1, Math.floor(max / (R === 3 ? 2.5 : 4.5)));
      const b = Array.from({ length: R }, () => ttRnd(1, hi));
      const top = R === 3 ? b[0] + 2 * b[1] + b[2] : b[0] + 3 * b[1] + 3 * b[2] + b[3];
      if (top <= max && (top >= max * 0.45 || t > 400)) base = b;
    }
    if (!base) base = Array(R).fill(1);
    const rows = [base];
    for (let r = 1; r < R; r++) rows.push(rows[r - 1].slice(1).map((x, i) => x + rows[r - 1][i]));
    const show = rows.map((row, r) => row.map(() => r === 0));
    if (v.mode === 'mix') {
      const j = ttRnd(0, R - 1);
      show[0][j] = false;
      show[1][j > 0 ? j - 1 : 0] = true;
      show[R - 1][0] = true;
    }
    walls.push({ rows, show });
  }
  const bw = R === 3 ? 22 : 19, bh = 10;
  const page = (sol) => {
    const els = [...ttHead(sol ? 'Lösungen' : 'Zahlenmauern', { chip: `${R} Reihen · bis ${max}`, name: !sol, sub: sol ? '' : 'Jeder Stein ist die Summe der beiden Steine darunter.' })];
    walls.forEach((w, k) => {
      const cx = k % 2 ? 150 : 60;
      const yBottom = 56 + Math.floor(k / 2) * (R * bh + 15) + (R - 1) * bh;
      w.rows.forEach((row, r) => row.forEach((val, i) => {
        const x = cx - ((R - r) * bw) / 2 + i * bw, y = yBottom - r * bh;
        const vis = w.show[r][i];
        els.push(TT.rect(x, y, bw, bh, { fill: vis ? '@as' : '@w', stroke: '@a', sw: 0.3, tx: vis || sol ? String(val) : '', fs: 13, fw: 700, c: sol && !vis ? '@a' : '@i', pad: 0 }));
      }));
    });
    return { els };
  };
  return { name: 'Zahlenmauern', th: 'sonne', pages: v.sol ? [page(false), page(true)] : [page(false)] };
}
function stWordList(s, max) {
  return [...new Set(String(s || '').split(/[\n,;]+/).map((w) => w.trim()).filter((w) => w.length >= 2))].slice(0, max);
}
function stGenWortsuche(v) {
  const words = [...new Set(stWordList(v.words, 30).map((w) => w.toUpperCase().replace(/[^A-ZÄÖÜ]/g, '')).filter((w) => w.length >= 2))].slice(0, 20);
  if (!words.length) throw new Error('Bitte gib mindestens ein Wort ein');
  const N = [10, 12, 15].includes(+v.size) ? +v.size : 12;
  const dirs = v.level === 'schwer' ? [[1, 0], [0, 1], [1, 1], [-1, 0], [0, -1], [1, -1], [-1, -1], [-1, 1]] : v.level === 'mittel' ? [[1, 0], [0, 1], [1, 1], [1, -1]] : [[1, 0], [0, 1]];
  const g = Array.from({ length: N }, () => Array(N).fill(''));
  const hl = {};
  const placed = [], failed = words.filter((w) => w.length > N);
  words.filter((w) => w.length <= N).sort((a, b) => b.length - a.length).forEach((w) => {
    for (let t = 0; t < 500; t++) {
      const [dx, dy] = dirs[ttRnd(0, dirs.length - 1)];
      const x0 = ttRnd(0, N - 1), y0 = ttRnd(0, N - 1);
      const x1 = x0 + dx * (w.length - 1), y1 = y0 + dy * (w.length - 1);
      if (x1 < 0 || x1 >= N || y1 < 0 || y1 >= N) continue;
      let ok = true;
      for (let i = 0; i < w.length && ok; i++) { const c = g[y0 + dy * i][x0 + dx * i]; if (c && c !== w[i]) ok = false; }
      if (!ok) continue;
      for (let i = 0; i < w.length; i++) { g[y0 + dy * i][x0 + dx * i] = w[i]; hl[`${y0 + dy * i}_${x0 + dx * i}`] = '@as'; }
      placed.push(w);
      return;
    }
    failed.push(w);
  });
  if (!placed.length) throw new Error('Die Wörter passen nicht ins Gitter – nimm ein größeres Gitter oder kürzere Wörter');
  const AL = 'EEEEEENNNNIIIISSSRRRAAATTTDDHHUULLCGMOBWFKZPVÄÖÜ';
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!g[y][x]) g[y][x] = AL[ttRnd(0, AL.length - 1)];
  const S2 = N === 10 ? 150 : N === 12 ? 168 : 180;
  const title = String(v.title || '').trim() || 'Wortsuchrätsel';
  const list = placed.slice().sort((a, b) => a.localeCompare(b, 'de'));
  const lc = list.length > 15 ? 4 : list.length > 8 ? 3 : 2;
  const per = Math.ceil(list.length / lc);
  const page = (sol) => {
    const top = sol ? 40 : 48;
    const els = [...ttHead(sol ? 'Lösung' : title, { chip: `${placed.length} Wörter`, name: !sol }),
      TT.tb(15 + (180 - S2) / 2, top, S2, S2, g.map((r) => r.slice()), { hdr: false, fs: N >= 15 ? 13 : 15, fw: 600, al: 'center', ca: Array(N).fill('center'), bc: '@l', bw: 0.25, ...(sol ? { hl } : {}) })];
    if (!sol) {
      const y = top + S2 + 7;
      els.push(TT.t(15, y, 120, 7, 'Diese Wörter sind versteckt:', { fs: 11, fw: 700, c: '@a' }));
      for (let c = 0; c < lc; c++) {
        const part = list.slice(c * per, (c + 1) * per);
        if (part.length) els.push(TT.t(15 + c * (180 / lc), y + 8, 180 / lc - 3, part.length * 6.4 + 2, part.join('\n'), { fs: 10.5, ls: 'check', lh: 1.65 }));
      }
    }
    return { els };
  };
  return { name: title, th: 'wald', pages: v.sol ? [page(false), page(true)] : [page(false)], note: failed.length ? `Nicht untergebracht: ${failed.join(', ')}` : '' };
}
function stGenLuecke(v) {
  const raw = String(v.text || '').trim().slice(0, 2400);
  if (!raw) throw new Error('Bitte gib einen Text ein');
  const gaps = [];
  const ex = raw.replace(/\*\*?([^*\n]+?)\*\*?/g, (m, w) => { gaps.push(w.trim()); return '_'.repeat(Math.max(8, Math.round(w.trim().length * 1.6))); });
  if (!gaps.length) throw new Error('Markiere die Lückenwörter mit Sternchen, zum Beispiel: Der *Igel* hat Stacheln.');
  const sol = raw.replace(/\*\*?([^*\n]+?)\*\*?/g, (m, w) => `**${w.trim()}**`);
  const title = String(v.title || '').trim() || 'Lückentext';
  const lines = (s, cpl) => s.split('\n').reduce((n, p) => n + Math.max(1, Math.ceil(p.length / cpl)), 0);
  const bankH = v.bank ? 34 : 0;
  let fs = 13, lh = 2;
  if (lines(ex, 74) * fs * 0.3528 * lh > 228 - bankH) { fs = 11.5; lh = 1.8; }
  const h = Math.min(232 - bankH, lines(ex, fs === 13 ? 74 : 86) * fs * 0.3528 * lh + 8);
  const p1 = [...ttHead(title, { chip: `${gaps.length} Lücken` }), TT.t(15, 48, 180, h, ex, { fs, lh })];
  if (v.bank) p1.push(TT.box(15, 282 - bankH + 4, 180, bankH - 4, { fill: '@as', rad: 4 }), TT.t(21, 282 - bankH + 7, 120, 6, 'Wörterkasten', { fs: 10, fw: 800, c: '@a' }), TT.t(21, 282 - bankH + 14, 168, bankH - 14, ttShuffle(gaps.slice()).join('   ·   '), { fs: 11.5, lh: 1.5 }));
  const pages = [{ els: p1 }];
  if (v.sol) pages.push({ els: [...ttHead('Lösung', { chip: title, name: false }), TT.t(15, 40, 180, Math.min(240, h), sol, { fs, lh })] });
  return { name: title, th: 'beere', pages };
}
function stGenSalat(v) {
  const words = stWordList(v.words, 18);
  if (!words.length) throw new Error('Bitte gib mindestens ein Wort ein');
  const scr = words.map((w) => {
    const up = w.toUpperCase();
    const a = [...up];
    for (let t = 0; t < 40; t++) { ttShuffle(a); if (a.join('') !== up || new Set(a).size < 2) break; }
    return a.join(' ');
  });
  const title = String(v.title || '').trim() || 'Buchstabensalat';
  const rowH = Math.min(13, 222 / (words.length + 1));
  const page = (sol) => ({ els: [
    ...ttHead(sol ? 'Lösung' : title, { chip: 'Buchstabensalat', name: !sol, sub: sol ? '' : 'Bringe die Buchstaben in die richtige Reihenfolge.' }),
    TT.tb(15, sol ? 40 : 54, 180, (words.length + 1) * rowH, [['Nr.', 'Buchstabensalat', 'Lösungswort'], ...words.map((w, i) => [String(i + 1), scr[i], sol ? `**${w}**` : v.hint ? `${w[0].toUpperCase()} ______` : ''])], { cw: [0.5, 3, 3], zebra: true, fs: 13, ca: ['center', 'center', 'left'] }),
  ] });
  return { name: title, th: 'koralle', pages: v.sol ? [page(false), page(true)] : [page(false)] };
}
const ST_GEN = [
  { id: 'rechnen', l: 'Rechenblatt', d: 'Plus, Minus, Mal, Geteilt – mit Lösungsblatt', i: 'calculator', c: '#2563eb', make: stGenRechnen,
    def: { ops: ['+', '-'], max: '20', n: 30, sol: true },
    fields: () => [{ k: 'ops', label: 'Rechenarten', type: 'multi', req: true, opts: [{ v: '+', l: 'Plus (+)' }, { v: '-', l: 'Minus (−)' }, { v: '·', l: 'Mal (·)' }, { v: ':', l: 'Geteilt (:)' }] },
      { k: 'max', label: 'Zahlenraum', type: 'seg', opts: [{ v: '10', l: 'bis 10' }, { v: '20', l: 'bis 20' }, { v: '100', l: 'bis 100' }, { v: '1000', l: 'bis 1000' }] },
      { k: 'n', label: 'Anzahl Aufgaben', type: 'number', min: 6, max: 60 }, { k: 'sol', label: 'Lösungsblatt anhängen', type: 'switch' }] },
  { id: 'mauer', l: 'Zahlenmauern', d: 'Mauern mit Lücken – mit Lösungsblatt', i: 'brick-wall', c: '#ea580c', make: stGenMauer,
    def: { rows: '3', max: '20', mode: 'unten', n: 6, sol: true },
    fields: () => [{ k: 'rows', label: 'Größe', type: 'seg', opts: [{ v: '3', l: '3 Reihen' }, { v: '4', l: '4 Reihen' }] },
      { k: 'max', label: 'Zahlenraum', type: 'seg', opts: [{ v: '20', l: 'bis 20' }, { v: '100', l: 'bis 100' }, { v: '1000', l: 'bis 1000' }] },
      { k: 'mode', label: 'Art', type: 'seg', opts: [{ v: 'unten', l: 'Unten vorgegeben' }, { v: 'mix', l: 'Gemischt' }] },
      { k: 'n', label: 'Anzahl Mauern', type: 'number', min: 2, max: 8 }, { k: 'sol', label: 'Lösungsblatt anhängen', type: 'switch' }] },
  { id: 'wortsuche', l: 'Wortsuchrätsel', d: 'Eigene Wörter im Buchstabengitter verstecken', i: 'grid-3x3', c: '#16a34a', make: stGenWortsuche,
    def: { title: 'Wortsuchrätsel', words: 'Igel\nFuchs\nHase\nEule\nReh\nDachs\nSpecht\nMaus', size: '12', level: 'leicht', sol: true },
    fields: () => [{ k: 'title', label: 'Überschrift' }, { k: 'words', label: 'Wörter (eins pro Zeile, höchstens 20)', type: 'textarea', rows: 6, req: true },
      { k: 'size', label: 'Gittergröße', type: 'seg', opts: [{ v: '10', l: '10 × 10' }, { v: '12', l: '12 × 12' }, { v: '15', l: '15 × 15' }] },
      { k: 'level', label: 'Schwierigkeit', type: 'seg', opts: [{ v: 'leicht', l: 'Leicht' }, { v: 'mittel', l: 'Mittel' }, { v: 'schwer', l: 'Schwer' }], hint: 'Leicht: waagerecht und senkrecht · Mittel: auch schräg · Schwer: auch rückwärts' },
      { k: 'sol', label: 'Lösungsblatt anhängen', type: 'switch' }] },
  { id: 'luecke', l: 'Lückentext', d: 'Wörter mit *Sternchen* werden zu Lücken', i: 'text-cursor-input', c: '#9333ea', make: stGenLuecke,
    def: { title: 'Lückentext', text: 'Der *Igel* ist ein kleines *Säugetier*. Auf seinem Rücken trägt er viele *Stacheln*. Igel sind *nachtaktiv* und schlafen tagsüber in einem Versteck aus *Laub*. Im Winter hält der Igel *Winterschlaf*.', bank: true, sol: true },
    fields: () => [{ k: 'title', label: 'Überschrift' }, { k: 'text', label: 'Text – Lückenwörter mit *Sternchen* markieren', type: 'textarea', rows: 8, req: true },
      { k: 'bank', label: 'Wörterkasten mit allen Lückenwörtern', type: 'switch' }, { k: 'sol', label: 'Lösungsblatt anhängen', type: 'switch' }] },
  { id: 'salat', l: 'Buchstabensalat', d: 'Wörter durcheinanderwürfeln – mit Lösung', i: 'shuffle', c: '#db2777', make: stGenSalat,
    def: { title: 'Buchstabensalat', words: 'Schule\nFreunde\nPause\nTafel\nRucksack\nLineal\nFüller\nHeft', hint: false, sol: true },
    fields: () => [{ k: 'title', label: 'Überschrift' }, { k: 'words', label: 'Wörter (eins pro Zeile, höchstens 18)', type: 'textarea', rows: 6, req: true },
      { k: 'hint', label: 'Ersten Buchstaben als Hilfe zeigen', type: 'switch' }, { k: 'sol', label: 'Lösungsblatt anhängen', type: 'switch' }] },
];
Studio.gen = (id) => {
  const g = ST_GEN.find((x) => x.id === id);
  if (!g) return;
  if (!Studio.needPro(`Generator „${g.l}“`)) return;
  UI.form({
    title: g.l, submit: 'Blatt erstellen', fields: g.fields(), values: stClone(g.def),
    onSave: async (v) => {
      let r;
      try { r = g.make(v); } catch (e) { UI.toast(e.message || 'Das hat nicht geklappt', { type: 'err', ms: 4500 }); return false; }
      if (Studio.isOpen()) Studio.close(true);
      const d = Studio.newDoc({ name: r.name || g.l, fmt: r.fmt || 'a4p', th: r.th || 'indigo', pages: r.pages, tpl: 'gen-' + g.id });
      setTimeout(() => { Studio.edit(d.id); if (r.note) UI.toast(r.note, { ms: 5000 }); }, 60);
      return true;
    },
  });
};
