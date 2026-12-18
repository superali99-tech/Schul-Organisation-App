/* Designstudio: Werkzeug-Leisten (Text, Formen, Symbole, Bilder, Tabellen, Linien, Daten, Seite, Ebenen, Pro)
   und das Eigenschaften-Fenster für das ausgewählte Element. */
'use strict';

const ST_TEXTS = [
  ['h1', 'Überschrift', { t: 'text', w: 160, h: 14, tx: 'Überschrift', fs: 28, fw: 800 }],
  ['h2', 'Zwischenüberschrift', { t: 'text', w: 130, h: 9, tx: 'Zwischenüberschrift', fs: 16, fw: 700, c: '@a' }],
  ['p', 'Fließtext', { t: 'text', w: 150, h: 18, tx: 'Hier steht dein Text. Tippe noch einmal darauf, um ihn zu bearbeiten.', fs: 11 }],
  ['small', 'Kleiner Hinweis', { t: 'text', w: 120, h: 6, tx: 'Kleiner Hinweis', fs: 9, c: '@m' }],
  ['dot', 'Aufzählung', { t: 'text', w: 120, h: 22, tx: 'Erster Punkt\nZweiter Punkt\nDritter Punkt', fs: 12, ls: 'dot', lh: 1.55 }],
  ['num', 'Nummerierte Liste', { t: 'text', w: 120, h: 22, tx: 'Erster Schritt\nZweiter Schritt\nDritter Schritt', fs: 12, ls: 'num', lh: 1.55 }],
  ['check', 'Ankreuzliste', { t: 'text', w: 120, h: 24, tx: 'Antwort A\nAntwort B\nAntwort C', fs: 12, ls: 'check', lh: 1.8 }],
  ['info', 'Infokasten', { t: 'text', w: 160, h: 22, tx: '**Info:** Hier steht eine wichtige Information für die Klasse.', fs: 11, bg: '@as', pad: 5, rad: 3 }],
  ['merke', 'Merkkasten', { t: 'text', w: 160, h: 24, tx: '**Merke:** Hier steht die Regel, die alle kennen sollen.', fs: 12, bg: '@bs', bw: 0.6, bc: '@b', pad: 5, rad: 3 }],
  ['note', 'Notizzettel', { t: 'text', w: 62, h: 52, tx: 'Nicht vergessen!', fs: 16, ff: 'hand', bg: '#fef08a', pad: 6, r: -3, c: '#3f3f46' }],
  ['poster', 'Plakat-Titel', { t: 'text', w: 180, h: 22, tx: 'GROSSER TITEL', fs: 44, ff: 'display', fw: 900, al: 'center', c: '@a', lh: 1.05 }],
  ['hand', 'Handschrift', { t: 'text', w: 130, h: 12, tx: 'Wie von Hand geschrieben', fs: 18, ff: 'hand' }],
  ['chalk', 'Kreidetafel', { t: 'text', w: 150, h: 60, tx: 'Tafelbild', fs: 22, ff: 'hand', c: '#f8fafc', bg: '#1f3b2c', pad: 7, rad: 2, al: 'center', va: 'middle', bw: 2.5, bc: '#8b5a2b' }],
  ['quote', 'Zitat', { t: 'text', w: 150, h: 16, tx: '„Ein schönes Zitat.“', fs: 16, ff: 'serif', it: true, al: 'center', c: '@a' }],
  ['bubble', 'Sprechblase', { t: 'shape', sh: 'speech', w: 70, h: 46, fill: '@w', stroke: '@i', sw: 0.6, tx: 'Hallo!', fs: 15, ff: 'round', fw: 700 }],
  ['badge', 'Nummer im Kreis', { t: 'shape', sh: 'ellipse', w: 12, h: 12, fill: '@a', tx: '1', fs: 14, fw: 800, c: '@w', pad: 0 }],
];
const ST_TABLES = [['2x3', '2 × 3', 3, 2], ['3x4', '3 × 4', 4, 3], ['4x6', '4 × 6', 6, 4], ['5x8', '5 × 8', 8, 5], ['week', 'Woche Mo–Fr', 6, 6], ['vocab', 'Vokabeln', 16, 3], ['check', 'Checkliste', 10, 3], ['rubric', 'Bewertung', 5, 5]];
const ST_RULED = [
  ['l8', 'Schreiblinien 8 mm', { kind: 'lines', gap: 8 }], ['l10', 'Schreiblinien 10 mm', { kind: 'lines', gap: 10 }], ['l12', 'Große Linien 12 mm', { kind: 'lines', gap: 12 }],
  ['s1', 'Lineatur Klasse 1', { kind: 'school', gap: 4.5 }], ['s2', 'Lineatur Klasse 2', { kind: 'school', gap: 3.6 }], ['s3', 'Lineatur Klasse 3/4', { kind: 'school', gap: 2.8 }],
  ['g5', 'Karo 5 mm', { kind: 'grid', gap: 5 }], ['g10', 'Karo 10 mm', { kind: 'grid', gap: 10 }], ['d5', 'Punktraster', { kind: 'dots', gap: 5 }],
];
function stShapeIcon(k) {
  const s = ST_SHAPES[k];
  if (k === 'rect') return '<svg viewBox="0 0 100 100"><rect x="6" y="16" width="88" height="68"/></svg>';
  if (k === 'round') return '<svg viewBox="0 0 100 100"><rect x="6" y="16" width="88" height="68" rx="16"/></svg>';
  if (k === 'ellipse') return '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44"/></svg>';
  return `<svg viewBox="0 0 100 100"><path d="${s.d}"/></svg>`;
}
const stHead = (t, sub) => `<div class="sp-h"><div class="sp-ht"><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</div><button class="st-ib sp-x" data-sa="panel-close" aria-label="Schließen">${icon('x')}</button></div>`;

Studio.symGrid = () => {
  const q = String(Studio.ui.symQ || '').trim().toLowerCase();
  let names;
  if (q) {
    const en = Object.entries(ST_SYN).filter(([de]) => de.startsWith(q) || q.startsWith(de)).map(([, e]) => e);
    names = Object.keys(STUDIO_SYM).filter((n) => n.includes(q) || en.some((e) => n.includes(e)));
  } else names = (STUDIO_SYM_CATS.find((c) => c[0] === Studio.ui.symCat) || STUDIO_SYM_CATS[0])[2];
  if (!names.length) return '<p class="text2 small sp-pad">Nichts gefunden. Versuch es mit einem anderen Wort (z. B. Buch, Sonne, Stern).</p>';
  return names.map((n) => `<button class="st-sym" data-sa="add-sym" data-v="${n}" title="${n}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${STUDIO_SYM[n]}</svg></button>`).join('');
};

Studio.panelHTML = (tool) => {
  const pro = Studio.pro();
  const lock = pro ? '' : `<span class="badge acc sp-pb">${icon('gem')}Pro</span>`;
  switch (tool) {
    case 'text':
      return stHead('Text', 'Antippen zum Einfügen') + `<div class="sp-list">${ST_TEXTS.map(([k, l, e]) => `<button class="sp-txt sp-txt-${k}" data-sa="add-text" data-v="${k}"><span style="${stFontCss({ ...e, fs: Math.min(e.fs || 11, k === 'poster' ? 20 : 17) })}${e.c && e.c[0] === '@' ? `color:${stCol(e.c, Studio.th())};` : e.c ? `color:${e.c};` : ''}${e.bg ? `background:${stCol(e.bg, Studio.th())};` : ''}">${esc(l)}</span></button>`).join('')}</div>
        <div class="sp-sub">Bausteine</div><div class="sp-list">
          <button class="sp-btn" data-sa="add-block" data-v="namerow">${icon('user')}Name · Datum · Klasse</button>
          <button class="sp-btn" data-sa="add-block" data-v="band">${icon('panels-top-left')}Kopfzeile mit Titel</button>
          <button class="sp-btn" data-sa="add-block" data-v="task">${icon('list-ordered')}Aufgabe mit Linien</button>
          <button class="sp-btn" data-sa="add-block" data-v="points">${icon('award')}Punkte & Note</button>
          <button class="sp-btn" data-sa="add-block" data-v="cut">${icon('scissors')}Schneidelinie</button>
          <button class="sp-btn" data-sa="add-block" data-v="sign">${icon('pen-line')}Unterschriften</button></div>
        <div class="sp-sub">Emoji</div><div class="sp-emo">${ST_EMOJI.map((e) => `<button data-sa="add-emoji" data-v="${e}">${e}</button>`).join('')}</div>`;
    case 'shapes':
      return stHead('Formen') + `<div class="sp-shapes">${Object.keys(ST_SHAPES).map((k) => `<button data-sa="add-shape" data-v="${k}" title="${esc(ST_SHAPES[k].l)}">${stShapeIcon(k)}</button>`).join('')}</div>
        <div class="sp-sub">Kästen</div><div class="sp-list">
          <button class="sp-btn" data-sa="add-shape" data-v="frame">${icon('square')}Rahmen ohne Füllung</button>
          <button class="sp-btn" data-sa="add-shape" data-v="dashbox">${icon('square-dashed')}Gestrichelter Kasten</button>
          <button class="sp-btn" data-sa="add-shape" data-v="softbox">${icon('square')}Farbfläche, abgerundet</button></div>
        <div class="sp-sub">Linien & Pfeile</div><div class="sp-lines">
          ${[['plain', 'Linie'], ['arrow', 'Pfeil'], ['double', 'Doppelpfeil'], ['dash', 'Gestrichelt'], ['dot', 'Gepunktet'], ['thick', 'Dick']].map(([k, l]) => `<button data-sa="add-line" data-v="${k}">${Studio.lineIcon(k)}<small>${l}</small></button>`).join('')}</div>`;
    case 'sym':
      return stHead('Symbole', Studio.symSwap ? 'Neues Symbol für die Auswahl wählen' : '224 Symbole · antippen zum Einfügen') + `<div class="sp-pad"><input id="st-symq" class="inp" type="search" placeholder="Suchen: Buch, Sonne, Stern …" value="${esc(Studio.ui.symQ || '')}" autocomplete="off"></div>
        <div class="chips sp-chips">${STUDIO_SYM_CATS.map(([id, l]) => `<button class="chip${!Studio.ui.symQ && Studio.ui.symCat === id ? ' on' : ''}" data-sa="sym-cat" data-v="${id}">${esc(l)}</button>`).join('')}</div>
        <div class="sp-syms" id="st-symgrid">${Studio.symGrid()}</div>`;
    case 'img': {
      const used = new Set();
      Studio.doc.pages.forEach((p) => p.els.forEach((e) => { if (e.t === 'image' && String(e.src).startsWith('img:')) used.add(e.src.slice(4)); }));
      const imgs = [...used].filter((k) => Studio.st().img[k]);
      return stHead('Bilder') + `<div class="sp-pad"><button class="btn btn-primary btn-block" data-sa="img-pick">${icon('image-plus')}Bild vom Gerät einfügen</button>
        <p class="small text2">Fotos, Zeichnungen oder Scans (JPG, PNG). Große Bilder werden automatisch verkleinert. Du kannst Bilder auch mit Strg+V einfügen.</p></div>
        ${imgs.length ? `<div class="sp-sub">In diesem Design</div><div class="sp-imgs">${imgs.map((k) => `<button data-sa="img-again" data-v="${k}"><img src="${Studio.st().img[k]}" alt=""></button>`).join('')}</div>` : ''}
        <div class="banner sp-ban">${icon('shield-check')}<div class="small">Bilder bleiben auf deinem Gerät. Fotos von Schüler:innen bitte nur mit Einwilligung verwenden.</div></div>`;
    }
    case 'table':
      return stHead('Tabellen') + `<div class="sp-grid2">${ST_TABLES.map(([k, l, r, c]) => `<button class="sp-tb" data-sa="add-table" data-v="${k}"><span class="sp-tbi" style="grid-template-columns:repeat(${Math.min(c, 6)},1fr)">${'<i></i>'.repeat(Math.min(c, 6) * Math.min(r, 5))}</span><small>${esc(l)}</small></button>`).join('')}</div>
        <div class="sp-sub">Eigene Größe</div><div class="sp-pad sp-row"><label>Zeilen <input id="st-tbr" class="inp" type="number" min="1" max="40" value="5"></label><label>Spalten <input id="st-tbc" class="inp" type="number" min="1" max="12" value="4"></label><button class="btn" data-sa="add-table" data-v="custom">${icon('plus')}Einfügen</button></div>
        <p class="small text2 sp-pad">Tipp: Tabelle auswählen und noch einmal antippen, dann kannst du in die Zellen schreiben (Tab springt weiter).</p>`;
    case 'lines':
      return stHead('Linien & Felder', 'Zum Schreiben, Rechnen und Zeichnen') + `<div class="sp-grid2">${ST_RULED.map(([k, l, o]) => `<button class="sp-ru" data-sa="add-ruled" data-v="${k}"><span class="sp-rui">${stRuledSVG(o.kind, 40, 26, o.kind === 'school' ? o.gap * 1.1 : o.gap, '#94a3b8', 0.5, '#e2e8f0')}</span><small>${esc(l)}</small></button>`).join('')}</div>
        <div class="sp-sub">Felder</div><div class="sp-list">
          <button class="sp-btn" data-sa="add-block" data-v="answer">${icon('rows-3')}Antwortkasten mit Linien</button>
          <button class="sp-btn" data-sa="add-block" data-v="draw">${icon('palette')}Zeichenfeld</button>
          <button class="sp-btn" data-sa="add-block" data-v="calcbox">${icon('grid-3x3')}Rechenkasten (Karo)</button>
          <button class="sp-btn" data-sa="add-block" data-v="namerow">${icon('user')}Name · Datum · Klasse</button></div>`;
    case 'data':
      return stHead('Schulplan-Daten', 'Aus deinem Schulplan einfügen') + `<div class="sp-list">
          <button class="sp-btn" data-sa="add-data" data-v="tt">${icon('calendar-days')}<span><b>Stundenplan</b><small>Deine Woche als Tabelle</small></span></button>
          <button class="sp-btn" data-sa="add-data" data-v="class">${icon('users')}<span><b>Klassenliste</b><small>Namen mit freien Spalten zum Abhaken</small></span></button>
          <button class="sp-btn" data-sa="add-data" data-v="events">${icon('calendar')}<span><b>Termine</b><small>Die nächsten 6 Wochen</small></span></button>
          <button class="sp-btn" data-sa="add-data" data-v="hw">${icon('book-open')}<span><b>Hausaufgaben</b><small>Alle offenen Aufgaben</small></span></button>
          <button class="sp-btn" data-sa="add-data" data-v="exams">${icon('file-text')}<span><b>Klassenarbeiten & Tests</b><small>Anstehende Prüfungen</small></span></button>
          <button class="sp-btn" data-sa="add-data" data-v="bdays">${icon('cake')}<span><b>Geburtstage einer Klasse</b><small>Nach Monaten</small></span></button>
          <button class="sp-btn" data-sa="add-data" data-v="school">${icon('school')}<span><b>Schule & Lehrkraft</b><small>${esc([S.settings.school, typeof teacherName === 'function' ? teacherName() : ''].filter(Boolean).join(' · ') || 'Aus deinem Profil')}</small></span></button></div>
        <div class="sp-sub">Platzhalter</div><p class="small text2 sp-pad">Werden beim Drucken ersetzt. Mit dem <b>Klassensatz</b> (Pro) steht auf jedem Blatt der Name eines Kindes.</p>
        <div class="chips sp-chips">${ST_VARS.map((k) => `<button class="chip" data-sa="add-var" data-v="${k}">{${k}}</button>`).join('')}</div>
        <div class="sp-sub">QR-Code ${lock}</div><div class="sp-list"><button class="sp-btn" data-sa="add-qr">${icon('qr-code')}<span><b>QR-Code</b><small>Link zu Video, Lernapp oder Lösung</small></span></button></div>`;
    case 'page': {
      const pg = Studio.page();
      const th = Studio.th();
      const d = Studio.doc;
      return stHead('Seite', `Seite ${Studio.pi + 1} von ${d.pages.length}`) + `<div class="sp-sub">Format</div><div class="seg sp-seg">${Object.entries(ST_FMT).map(([k, f]) => `<button class="${d.fmt === k ? 'on' : ''}" data-sa="fmt" data-v="${k}">${f.l}</button>`).join('')}</div>
        <div class="sp-sub">Farbwelt</div><div class="sp-themes">${ST_THEMES.map((t) => `<button class="${d.th === t.id ? 'on' : ''}" data-sa="theme" data-v="${t.id}" title="${esc(t.l)}"><i style="background:${t.a}"></i><i style="background:${t.b}"></i><i style="background:${t.s}"></i><small>${esc(t.l)}</small></button>`).join('')}</div>
        <div class="sp-sub">Hintergrund</div><div class="sp-row sp-pad"><button class="st-swb" data-sa="pcol" data-k="bg"><i style="--c:${stCol(pg.bg || '@w', th)}"></i>Farbe</button></div>
        <div class="sp-sub">Muster</div><div class="seg sp-seg">${ST_PATS.map(([k, l]) => `<button class="${(pg.pat || 'none') === k ? 'on' : ''}" data-sa="pset" data-k="pat" data-v="${k}">${l}</button>`).join('')}</div>
        ${pg.pat && pg.pat !== 'none' ? `<div class="sp-row sp-pad"><button class="st-swb" data-sa="pcol" data-k="pc"><i style="--c:${stCol(pg.pc || '@l', th)}"></i>Musterfarbe</button><div class="seg sp-seg sp-mini">${[5, 8, 10].map((g) => `<button class="${stN(pg.pg, pg.pat === 'lines' ? 9 : 5) === g ? 'on' : ''}" data-sa="pset" data-k="pg" data-num="1" data-v="${g}">${g} mm</button>`).join('')}</div></div>` : ''}
        <div class="sp-sub">Rahmen</div><div class="chips sp-chips">${ST_FRAMES.map(([k, l]) => `<button class="chip${(pg.fr || 'none') === k ? ' on' : ''}" data-sa="pset" data-k="fr" data-v="${k}">${l}</button>`).join('')}</div>
        ${pg.fr && pg.fr !== 'none' ? `<div class="sp-row sp-pad"><button class="st-swb" data-sa="pcol" data-k="fc"><i style="--c:${stCol(pg.fc || '@a', th)}"></i>Rahmenfarbe</button></div>` : ''}
        <div class="sp-sub">Wasserzeichen</div><div class="sp-list"><button class="sp-btn" data-sa="wm-toggle" aria-pressed="${stWmOn()}">${icon('stamp')}<span><b>Schulplan-Logo unten rechts</b><small>${stWmOn() ? (Studio.pro() ? 'An – antippen zum Ausschalten' : 'Ausschalten mit Schulplan Pro') : 'Aus – antippen zum Einschalten'}</small></span>${Studio.pro() ? `<i class="sp-tg${stWmOn() ? ' on' : ''}"></i>` : icon('gem', 'sp-lk')}</button></div>
        <div class="sp-sub">Seiten${!Studio.pro() ? ` <span class="small text2">(bis ${ST_FREE_PAGES}, mehr mit Pro)</span>` : ''}</div>
        <div class="sp-pages">${d.pages.map((p, i) => `<div class="sp-pgi${i === Studio.pi ? ' on' : ''}"><button class="sp-pgn" data-sa="page-go" data-v="${i}">Seite ${i + 1}<small>${plural(p.els.length, 'Element', 'Elemente')}</small></button>
          <button class="st-ib" data-sa="page-up" data-v="${i}" aria-label="Nach oben"${i ? '' : ' disabled'}>${icon('arrow-up')}</button><button class="st-ib" data-sa="page-down" data-v="${i}" aria-label="Nach unten"${i < d.pages.length - 1 ? '' : ' disabled'}>${icon('arrow-down')}</button>
          <button class="st-ib" data-sa="page-dup" data-v="${i}" aria-label="Duplizieren">${icon('copy')}</button><button class="st-ib" data-sa="page-del" data-v="${i}" aria-label="Löschen"${d.pages.length > 1 ? '' : ' disabled'}>${icon('trash-2')}</button></div>`).join('')}</div>
        <div class="sp-pad"><button class="btn btn-block" data-sa="page-add">${icon('file-plus')}Seite hinzufügen</button></div>`;
    }
    case 'layers': {
      const pg = Studio.page();
      const lbl = (e) => ({ text: () => String(e.tx || 'Text').split('\n')[0].slice(0, 34) || 'Text', shape: () => (e.tx ? String(e.tx).split('\n')[0].slice(0, 24) + ' · ' : '') + ((ST_SHAPES[e.sh] || {}).l || 'Form'), line: () => (e.a1 || e.a2 ? 'Pfeil' : 'Linie'), icon: () => 'Symbol: ' + e.ic, image: () => 'Bild', table: () => `Tabelle ${e.cells.length} × ${e.cells[0].length}`, ruled: () => (ST_RULED.find((r) => r[2].kind === e.kind) || [0, 'Linienfeld'])[1].replace(/ \d.*$/, ''), qr: () => 'QR-Code' }[e.t] || (() => e.t))();
      const ic = { text: 'type', shape: 'shapes', line: 'minus', icon: 'sticker', image: 'image', table: 'table', ruled: 'rows-3', qr: 'qr-code' };
      return stHead('Ebenen', `Seite ${Studio.pi + 1} · oben liegt vorne`) + (pg.els.length ? `<div class="sp-layers">${pg.els.slice().reverse().map((e) => `<div class="sp-ly${Studio.sel && Studio.sel.id === e.id ? ' on' : ''}${e.hide ? ' hid' : ''}"><button class="sp-lyn" data-sa="layer" data-v="${e.id}">${icon(ic[e.t] || 'square')}<span>${esc(lbl(e))}</span></button>
          <button class="st-ib" data-sa="layer-hide" data-v="${e.id}" aria-label="${e.hide ? 'Einblenden' : 'Ausblenden'}">${icon(e.hide ? 'eye-off' : 'eye')}</button><button class="st-ib" data-sa="layer-lock" data-v="${e.id}" aria-label="${e.lock ? 'Entsperren' : 'Sperren'}">${icon(e.lock ? 'lock' : 'lock-open')}</button></div>`).join('')}</div>` : '<p class="text2 small sp-pad">Diese Seite ist noch leer.</p>');
    }
    case 'pro':
      return stHead('Pro-Werkzeuge', pro ? 'Mit Schulplan Pro freigeschaltet' : 'Mit Schulplan Pro') + (pro ? '' : `<div class="sp-pad"><div class="banner">${icon('gem')}<div class="small">Mit Schulplan Pro bekommst du Pro-Vorlagen, Generatoren, den Klassensatz mit Namen, eigene Vorlagen, QR-Codes und beliebig viele Seiten.</div></div></div>`)
        + `<div class="sp-sub">Generatoren</div><div class="sp-list">${(typeof ST_GEN !== 'undefined' ? ST_GEN : []).map((g) => `<button class="sp-btn" data-sa="gen" data-v="${g.id}">${icon(g.i)}<span><b>${esc(g.l)}</b><small>${esc(g.d)}</small></span>${pro ? '' : icon('gem', 'sp-lk')}</button>`).join('')}</div>
        <div class="sp-sub">Drucken & Vorlagen</div><div class="sp-list">
          <button class="sp-btn" data-sa="classset">${icon('users')}<span><b>Klassensatz mit Namen</b><small>Ein Blatt je Kind – mit {Name}</small></span>${pro ? '' : icon('gem', 'sp-lk')}</button>
          <button class="sp-btn" data-sa="savetpl">${icon('layout-template')}<span><b>Als eigene Vorlage speichern</b><small>Immer wieder verwenden</small></span>${pro ? '' : icon('gem', 'sp-lk')}</button>
          <button class="sp-btn" data-sa="add-qr">${icon('qr-code')}<span><b>QR-Code einfügen</b><small>Link zu Video, Lernapp, Lösung</small></span>${pro ? '' : icon('gem', 'sp-lk')}</button>
          <button class="sp-btn" data-sa="wm-toggle" aria-pressed="${!stWmOn()}">${icon('stamp')}<span><b>${stWmOn() ? 'Ohne Wasserzeichen drucken' : 'Wasserzeichen ist aus'}</b><small>${stWmOn() ? 'Schulplan-Logo unten rechts entfernen' : 'Antippen, um es wieder anzuzeigen'}</small></span>${pro ? `<i class="sp-tg${stWmOn() ? '' : ' on'}"></i>` : icon('gem', 'sp-lk')}</button></div>
        ${pro ? '' : `<div class="sp-pad"><button class="btn btn-primary btn-block" data-sa="pro-info">${icon('gem')}Schulplan Pro ansehen</button></div>`}`;
    default: return '';
  }
};
Studio.lineIcon = (k) => {
  const da = k === 'dash' ? ' stroke-dasharray="7 5"' : k === 'dot' ? ' stroke-dasharray="0.1 6" stroke-linecap="round"' : '';
  const w = k === 'thick' ? 6 : 3;
  const head = (x) => `<path d="M${x} 20l-9 -6v12z" fill="currentColor" stroke="none"/>`;
  return `<svg viewBox="0 0 60 40"><line x1="${k === 'double' ? 12 : 6}" y1="20" x2="${k === 'arrow' || k === 'double' ? 48 : 54}" y2="20" stroke="currentColor" stroke-width="${w}"${da}/>${k === 'arrow' || k === 'double' ? head(56) : ''}${k === 'double' ? '<path d="M4 20l9 -6v12z" fill="currentColor" stroke="none"/>' : ''}</svg>`;
};

// ------------------------------------------------------------------ Eigenschaften des ausgewählten Elements
Studio.propsHTML = (el) => {
  const th = Studio.th();
  const T = { text: 'Text', shape: 'Form', line: 'Linie', icon: 'Symbol', image: 'Bild', table: 'Tabelle', ruled: 'Linienfeld', qr: 'QR-Code' }[el.t] || 'Element';
  const sw = (k, label, def, none) => `<button class="st-swb" data-sa="col" data-k="${k}"${none ? ' data-none="1"' : ''}><i style="--c:${stCol(el[k] || def, th)}"${!(el[k] || def) ? ' class="none"' : ''}></i>${label}</button>`;
  const seg = (k, opts, cur, num) => `<div class="seg sp-seg">${opts.map(([v, l]) => `<button class="${String(cur) === String(v) ? 'on' : ''}" data-sa="set" data-k="${k}" data-v="${v}"${num ? ' data-num="1"' : ''}>${l}</button>`).join('')}</div>`;
  const step = (k, label, def, d, min, max, unit) => `<div class="sp-step"><span>${label}</span><button class="st-ib" data-sa="inc" data-k="${k}" data-d="${-d}" data-min="${min}" data-max="${max}" data-def="${def}" aria-label="Weniger">${icon('minus')}</button><b>${fmtNumShort ? fmtNumShort(stN(el[k], def)) : stN(el[k], def)}${unit}</b><button class="st-ib" data-sa="inc" data-k="${k}" data-d="${d}" data-min="${min}" data-max="${max}" data-def="${def}" aria-label="Mehr">${icon('plus')}</button></div>`;
  const sub = (t) => `<div class="sp-sub">${t}</div>`;
  let h = `<div class="sp-h"><div class="sp-ht"><b>${T}</b><small>${el.lock ? 'Gesperrt' : 'Ausgewählt'}</small></div>
    <div class="sp-hq"><button class="st-ib" data-sa="dup" aria-label="Duplizieren" title="Duplizieren (Strg+D)">${icon('copy')}</button><button class="st-ib" data-sa="lock" aria-label="${el.lock ? 'Entsperren' : 'Sperren'}" title="${el.lock ? 'Entsperren' : 'Sperren'}">${icon(el.lock ? 'lock-open' : 'lock')}</button><button class="st-ib dn" data-sa="del" aria-label="Löschen" title="Löschen (Entf)">${icon('trash-2')}</button></div>
    <button class="st-ib sp-x" data-sa="props-close" aria-label="Schließen">${icon('x')}</button></div>`;
  const textish = el.t === 'text' || el.t === 'shape' || el.t === 'table';
  if (textish) {
    const f = ST_FONTS[el.ff] || ST_FONTS.sans;
    const bold = stN(el.fw, f.fw || 400) >= 600;
    h += `${el.t !== 'table' ? `<div class="sp-pad"><button class="btn btn-block" data-sa="edit">${icon('pencil')}Text bearbeiten</button></div>` : `<div class="sp-pad"><button class="btn btn-block" data-sa="edit">${icon('pencil')}In die Zellen schreiben</button></div>`}
      ${sub('Schrift')}<div class="sp-fonts">${Object.entries(ST_FONTS).map(([k, x]) => `<button class="${(el.ff || 'sans') === k ? 'on' : ''}" data-sa="set" data-k="ff" data-v="${k}" style="font-family:${x.css};font-weight:${x.fw || 600}">${x.l}</button>`).join('')}</div>
      ${step('fs', 'Größe', 11, el.fs >= 24 ? 4 : 1, 5, 160, ' pt')}
      <div class="sp-row sp-pad sp-tools"><button class="st-ib${bold ? ' on' : ''}" data-sa="bold" aria-label="Fett">${icon('bold')}</button><button class="st-ib${el.it ? ' on' : ''}" data-sa="tog" data-k="it" aria-label="Kursiv">${icon('italic')}</button><button class="st-ib${el.ul ? ' on' : ''}" data-sa="tog" data-k="ul" aria-label="Unterstrichen">${icon('underline')}</button>
        <span class="sp-sep"></span>${['left', 'center', 'right', 'justify'].map((a) => `<button class="st-ib${(el.al || (el.t === 'shape' ? 'center' : 'left')) === a ? ' on' : ''}" data-sa="set" data-k="al" data-v="${a}" aria-label="Ausrichtung ${a}">${icon('align-' + a)}</button>`).join('')}</div>
      ${sub('Senkrecht')}${seg('va', [['top', 'Oben'], ['middle', 'Mitte'], ['bottom', 'Unten']], el.va || (el.t === 'text' ? 'top' : 'middle'))}
      <div class="sp-row sp-pad">${sw('c', 'Schriftfarbe', '@i')}${el.t === 'text' ? sw('bg', 'Hintergrund', '', true) : ''}</div>
      ${el.t !== 'table' ? `${sub('Liste')}<div class="seg sp-seg">${ST_LIST.map(([v, l]) => `<button class="${(el.ls || 'none') === v ? 'on' : ''}" data-sa="set" data-k="ls" data-v="${v}">${l}</button>`).join('')}</div>` : ''}
      ${sub('Zeilenabstand')}${seg('lh', [[1, '1,0'], [1.2, '1,2'], [1.3, '1,3'], [1.5, '1,5'], [1.8, '1,8'], [2.2, '2,2']], stN(el.lh, 1.3), true)}`;
    if (el.t === 'text') {
      h += `${sub('Kasten')}<div class="sp-row sp-pad">${sw('bc', 'Rahmen', '@i')}</div>${seg('bw', [[0, 'Ohne'], [0.3, 'Dünn'], [0.6, 'Mittel'], [1.2, 'Dick'], [2.5, 'Breit']], stN(el.bw), true)}
        ${stN(el.bw) ? seg('bs', [['solid', 'Durchgezogen'], ['dash', 'Gestrichelt'], ['dot', 'Gepunktet']], el.bs || 'solid') : ''}
        ${sub('Innenabstand & Ecken')}${seg('pad', [[0, '0'], [2, '2'], [4, '4'], [6, '6'], [9, '9 mm']], stN(el.pad), true)}${seg('rad', [[0, 'Eckig'], [2, 'Leicht'], [4, 'Rund'], [8, 'Sehr rund']], stN(el.rad), true)}`;
    }
  }
  if (el.t === 'shape') {
    h += `${sub('Form')}<div class="sp-shapes sp-shapes-s">${Object.keys(ST_SHAPES).map((k) => `<button class="${el.sh === k ? 'on' : ''}" data-sa="set" data-k="sh" data-v="${k}" title="${esc(ST_SHAPES[k].l)}">${stShapeIcon(k)}</button>`).join('')}</div>
      <div class="sp-row sp-pad">${sw('fill', 'Füllung', '', true)}${sw('stroke', 'Kontur', '@i', true)}</div>
      ${sub('Konturstärke')}${seg('sw', [[0, 'Ohne'], [0.3, 'Dünn'], [0.6, 'Mittel'], [1.2, 'Dick'], [2.5, 'Breit']], stN(el.sw), true)}
      ${stN(el.sw) ? seg('dash', [['solid', 'Durchgezogen'], ['dash', 'Gestrichelt'], ['dot', 'Gepunktet']], el.dash || 'solid') : ''}
      ${el.sh === 'rect' || el.sh === 'round' ? `${sub('Ecken')}${seg('rad', [[0, 'Eckig'], [2, 'Leicht'], [5, 'Rund'], [10, 'Sehr rund']], stN(el.rad, el.sh === 'round' ? 5 : 0), true)}` : ''}`;
  }
  if (el.t === 'line') {
    h += `<div class="sp-row sp-pad">${sw('c', 'Farbe', '@i')}</div>${sub('Stärke')}${seg('sw', [[0.3, 'Dünn'], [0.5, 'Normal'], [0.9, 'Mittel'], [1.5, 'Dick'], [3, 'Breit']], stN(el.sw, 0.5), true)}
      ${sub('Strich')}${seg('dash', [['solid', 'Durchgezogen'], ['dash', 'Gestrichelt'], ['dot', 'Gepunktet']], el.dash || 'solid')}
      ${sub('Pfeilspitzen')}<div class="sp-row sp-pad"><button class="chip${el.a1 ? ' on' : ''}" data-sa="tog" data-k="a1">${icon('arrow-left')}Anfang</button><button class="chip${el.a2 ? ' on' : ''}" data-sa="tog" data-k="a2">Ende${icon('arrow-right')}</button></div>`;
  }
  if (el.t === 'icon') {
    h += `<div class="sp-pad"><button class="btn btn-block" data-sa="sym-swap">${icon('sticker')}Anderes Symbol wählen</button></div><div class="sp-row sp-pad">${sw('c', 'Farbe', '@a')}${sw('fill', 'Füllung', '', true)}</div>
      ${sub('Strichstärke')}${seg('sw', [[1, 'Fein'], [1.5, 'Dünn'], [2, 'Normal'], [2.5, 'Kräftig'], [3, 'Fett']], stN(el.sw, 2), true)}`;
  }
  if (el.t === 'image') {
    h += `<div class="sp-pad"><button class="btn btn-block" data-sa="img-replace">${icon('image-plus')}Bild ersetzen</button></div>${sub('Anpassen')}${seg('fit', [['cover', 'Ausfüllen'], ['contain', 'Ganz zeigen']], el.fit || 'cover')}
      ${sub('Ecken')}${seg('rad', [[0, 'Eckig'], [2, 'Leicht'], [5, 'Rund'], [40, 'Kreis']], stN(el.rad), true)}
      ${sub('Rahmen')}<div class="sp-row sp-pad">${sw('bc', 'Rahmenfarbe', '@i')}</div>${seg('bw', [[0, 'Ohne'], [0.4, 'Dünn'], [1, 'Mittel'], [2.5, 'Breit']], stN(el.bw), true)}`;
  }
  if (el.t === 'table') {
    h += `${sub(`Größe: ${el.cells.length} Zeilen × ${el.cells[0].length} Spalten`)}<div class="sp-row sp-pad sp-tools"><button class="chip" data-sa="tb" data-v="row+">${icon('plus')}Zeile</button><button class="chip" data-sa="tb" data-v="row-">${icon('minus')}Zeile</button><button class="chip" data-sa="tb" data-v="col+">${icon('plus')}Spalte</button><button class="chip" data-sa="tb" data-v="col-">${icon('minus')}Spalte</button></div>
      ${sub('Gestaltung')}<div class="sp-row sp-pad"><button class="chip${el.hdr ? ' on' : ''}" data-sa="tog" data-k="hdr">Kopfzeile</button><button class="chip${el.hcol ? ' on' : ''}" data-sa="tog" data-k="hcol">Erste Spalte</button><button class="chip${el.zebra ? ' on' : ''}" data-sa="tog" data-k="zebra">Streifen</button></div>
      <div class="sp-row sp-pad">${sw('hc', 'Kopffarbe', '@a')}${sw('bc', 'Linien', '@l')}</div>
      ${sub('Linienstärke')}${seg('bw', [[0.15, 'Fein'], [0.3, 'Normal'], [0.6, 'Kräftig'], [1, 'Dick']], stN(el.bw, 0.3), true)}`;
  }
  if (el.t === 'ruled') {
    h += `${sub('Art')}${seg('kind', [['lines', 'Linien'], ['school', 'Grundschule'], ['grid', 'Karo'], ['dots', 'Punkte']], el.kind || 'lines')}
      ${sub('Abstand')}${step('gap', 'Abstand', 8, el.kind === 'school' ? 0.2 : 1, 1.5, 30, ' mm')}
      <div class="sp-row sp-pad">${sw('c', 'Linienfarbe', '@l')}${sw('bg', 'Hintergrund', '', true)}</div>
      ${sub('Rahmen')}<div class="sp-row sp-pad">${sw('bc', 'Rahmenfarbe', '@l')}</div>${seg('bw', [[0, 'Ohne'], [0.3, 'Dünn'], [0.6, 'Mittel'], [1.2, 'Dick']], stN(el.bw), true)}
      ${seg('rad', [[0, 'Eckig'], [2, 'Leicht'], [4, 'Rund']], stN(el.rad), true)}`;
  }
  if (el.t === 'qr') {
    h += `${sub('Inhalt')}<div class="sp-pad"><input class="inp" data-sk="data" value="${esc(el.data || '')}" placeholder="https://…"></div><div class="sp-row sp-pad">${sw('c', 'Farbe', '#000000')}</div>`;
  }
  // Anordnen
  const b = stBox(el);
  h += `${sub('Anordnen')}<div class="sp-row sp-pad sp-tools"><button class="st-ib" data-sa="z" data-v="bottom" title="Ganz nach hinten">${icon('send-to-back')}</button><button class="st-ib" data-sa="z" data-v="down" title="Nach hinten">${icon('arrow-down-to-line')}</button><button class="st-ib" data-sa="z" data-v="up" title="Nach vorn">${icon('arrow-up-to-line')}</button><button class="st-ib" data-sa="z" data-v="top" title="Ganz nach vorn">${icon('bring-to-front')}</button></div>
    ${sub('Auf der Seite ausrichten')}<div class="sp-row sp-pad sp-tools sp-align">${[['l', 'Links'], ['c', 'Mitte'], ['r', 'Rechts'], ['t', 'Oben'], ['m', 'Mittig'], ['b', 'Unten']].map(([v, l]) => `<button class="chip" data-sa="align" data-v="${v}">${l}</button>`).join('')}</div>
    ${sub('Position & Größe (mm)')}<div class="sp-geo sp-pad"><label>X<input class="inp" type="number" step="0.5" data-sk="x" data-geo="1" value="${stR(b.x)}"></label><label>Y<input class="inp" type="number" step="0.5" data-sk="y" data-geo="1" value="${stR(b.y)}"></label>${el.t !== 'line' ? `<label>Breite<input class="inp" type="number" step="0.5" min="2" data-sk="w" data-geo="1" value="${stR(el.w)}"></label><label>Höhe<input class="inp" type="number" step="0.5" min="2" data-sk="h" data-geo="1" value="${stR(el.h)}"></label>` : ''}</div>
    ${el.t !== 'line' ? `<div class="sp-rng sp-pad"><span>Drehung</span><input type="range" min="-180" max="180" step="1" data-sk="r" value="${stN(el.r)}" data-unit="°"><output>${stN(el.r)}°</output></div>` : ''}
    <div class="sp-rng sp-pad"><span>Deckkraft</span><input type="range" min="10" max="100" step="5" data-sk="o" data-div="100" data-unit="%" value="${Math.round(stN(el.o, 1) * 100)}"><output>${Math.round(stN(el.o, 1) * 100)} %</output></div>`;
  return h;
};

// ------------------------------------------------------------------ Einfügen
Studio.blockEls = (k) => {
  const f = Studio.fmt();
  const W = Math.min(180, f.w - 30);
  switch (k) {
    case 'namerow': {
      const parts = [['Name:', 0.5], ['Datum:', 0.25], ['Klasse:', 0.25]];
      let x = 0;
      const out = [];
      parts.forEach(([l, p]) => {
        const w = W * p - (x + W * p >= W - 0.1 ? 0 : 4);
        out.push({ t: 'text', x, y: 0, w: 16, h: 6, tx: l, fs: 10, fw: 600, c: '@m' });
        out.push({ t: 'line', x1: x + 15, y1: 5.5, x2: x + w, y2: 5.5, c: '@l', sw: 0.35 });
        x += W * p;
      });
      return out;
    }
    case 'band': return [{ t: 'shape', sh: 'rect', x: 0, y: 0, w: f.w, h: 30, fill: '@a' }, { t: 'text', x: 15, y: 8, w: f.w - 30, h: 14, tx: 'Titel der Seite', fs: 26, fw: 800, c: '@w' }];
    case 'task': return [{ t: 'shape', sh: 'ellipse', x: 0, y: 0, w: 9, h: 9, fill: '@a', tx: '1', fs: 12, fw: 800, c: '@w', pad: 0 }, { t: 'text', x: 12, y: 1, w: W - 12, h: 8, tx: 'Aufgabe: Was ist zu tun?', fs: 12, fw: 600 }, { t: 'ruled', x: 12, y: 10, w: W - 12, h: 34, kind: 'lines', gap: 8.5, c: '@l', sw: 0.3 }];
    case 'points': return [{ t: 'text', x: 0, y: 0, w: 70, h: 16, tx: 'Punkte: ____ / ____\nNote: ____', fs: 11, fw: 600, bg: '@s', pad: 3, rad: 2, lh: 1.5 }];
    case 'cut': return [{ t: 'line', x1: 8, y1: 4, x2: W, y2: 4, c: '@m', sw: 0.35, dash: 'dash' }, { t: 'icon', x: 0, y: 0.5, w: 7, h: 7, ic: 'scissors', c: '@m', sw: 2 }];
    case 'sign': return [{ t: 'line', x1: 0, y1: 10, x2: W * 0.42, y2: 10, c: '@i', sw: 0.35 }, { t: 'text', x: 0, y: 11.5, w: W * 0.42, h: 5, tx: 'Datum, Unterschrift Lehrkraft', fs: 8, c: '@m' }, { t: 'line', x1: W * 0.58, y1: 10, x2: W, y2: 10, c: '@i', sw: 0.35 }, { t: 'text', x: W * 0.58, y: 11.5, w: W * 0.42, h: 5, tx: 'Datum, Unterschrift Erziehungsberechtigte', fs: 8, c: '@m' }];
    case 'answer': return [{ t: 'ruled', x: 0, y: 0, w: W, h: 50, kind: 'lines', gap: 9, c: '@l', sw: 0.3, bw: 0.4, bc: '@l', rad: 3 }];
    case 'draw': return [{ t: 'shape', sh: 'round', x: 0, y: 0, w: W, h: 80, fill: '', stroke: '@l', sw: 0.5, rad: 4, tx: 'Zeichne hier:', fs: 9, c: '@m', va: 'top', al: 'left', pad: 3 }];
    case 'calcbox': return [{ t: 'ruled', x: 0, y: 0, w: W, h: 60, kind: 'grid', gap: 5, c: '#b9c4d6', sw: 0.2, bw: 0.4, bc: '@l' }];
    default: return [];
  }
};
Studio.dataEls = async (k) => {
  const f = Studio.fmt();
  const W = Math.min(f.w - 30, 260);
  const maxH = f.h - 40;
  const tbl = (rows, o = {}) => ({ t: 'table', x: 0, y: 0, w: W, h: Math.min(maxH, rows.length * (o.rh || 8)), cells: rows, hdr: true, hc: '@a', bc: '@l', bw: 0.3, fs: o.fs || 10, zebra: true, ...o.x });
  if (k === 'tt') {
    const days = Math.max(5, Math.min(7, S.settings.days || 5));
    const per = S.settings.periods || [];
    const used = S.timetable.length ? Math.max(...S.timetable.map((t) => t.period)) + 1 : Math.min(6, per.length);
    if (!S.timetable.length) UI.toast('Noch kein Stundenplan eingetragen – die Tabelle ist leer', { ms: 3500 });
    const rows = [['', ...WD.slice(0, days)]];
    for (let p = 0; p < Math.max(1, used); p++) {
      const pt = per[p];
      rows.push([`${p + 1}.${pt ? '\n' + pt.s + '–' + pt.e : ''}`, ...Array.from({ length: days }, (_, d) => S.timetable.filter((t) => t.day === d && t.period === p).map((t) => [subName(t.subjectId), t.classId ? cName(t.classId) : '', t.room ? 'R ' + t.room : ''].filter(Boolean).join(' · ') + (t.week && t.week !== 'all' ? ` (${t.week})` : '')).join('\n'))]);
    }
    return [tbl(rows, { rh: 14, fs: 9, x: { hcol: true, zebra: false, cw: [0.9, ...Array(days).fill(2)], al: 'center' } })];
  }
  if (k === 'class' || k === 'bdays') {
    const cid = await UI.pickClass('Welche Klasse?');
    if (!cid) return [];
    const c = cls(cid);
    const st = studentsOf(cid);
    if (k === 'class') {
      const rows = [['Nr.', 'Name', '', '', '', ''], ...st.map((s, i) => [String(i + 1), sNameRev(s), '', '', '', ''])];
      return [{ t: 'text', x: 0, y: -10, w: W, h: 8, tx: `Klasse ${c.name}`, fs: 14, fw: 800 }, tbl(rows, { rh: 7, x: { cw: [0.6, 4, 1, 1, 1, 1] } })];
    }
    const rows = [['Monat', 'Geburtstage']];
    for (let m = 0; m < 12; m++) {
      const list = st.filter((s) => s.birthday && +s.birthday.slice(5, 7) === m + 1).sort((a, b) => a.birthday.slice(8) - b.birthday.slice(8));
      rows.push([MONTHS[m], list.map((s) => `${s.firstName || sName(s)} (${+s.birthday.slice(8, 10)}.)`).join(', ')]);
    }
    return [{ t: 'text', x: 0, y: -12, w: W, h: 10, tx: `🎂 Geburtstage der Klasse ${c.name}`, fs: 16, fw: 800 }, tbl(rows, { rh: 12, x: { cw: [1, 4], hcol: true } })];
  }
  if (k === 'events') {
    const td = today(), end = addDays(td, 42);
    const list = S.events.filter((e) => (e.end || e.date) >= td && e.date <= end).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
    if (!list.length) { UI.toast('In den nächsten 6 Wochen stehen keine Termine im Kalender'); return []; }
    const rows = [['Datum', 'Termin', 'Zeit & Ort'], ...list.slice(0, 30).map((e) => [`${WDS[dow(e.date)]}, ${fmtD(e.date)}${e.end && e.end !== e.date ? '\nbis ' + fmtD(e.end) : ''}`, e.title || (EVENT_TYPES[e.type] || EVENT_TYPES.termin).l, [e.time ? e.time + (e.endTime ? '–' + e.endTime : '') + ' Uhr' : '', e.place || ''].filter(Boolean).join(' · ')])];
    return [{ t: 'text', x: 0, y: -12, w: W, h: 10, tx: 'Termine', fs: 16, fw: 800 }, tbl(rows, { rh: 11, x: { cw: [1.4, 3, 2] } })];
  }
  if (k === 'hw') {
    const list = S.homework.filter((x) => !x.done).sort((a, b) => String(a.due || '9').localeCompare(String(b.due || '9')));
    if (!list.length) { UI.toast('Keine offenen Hausaufgaben'); return []; }
    return [{ t: 'text', x: 0, y: 0, w: W, h: Math.min(maxH, 8 + list.length * 6.5), tx: '**Hausaufgaben**\n' + list.slice(0, 30).map((x) => `${[cName(x.classId) !== '–' ? cName(x.classId) : '', subName(x.subjectId)].filter(Boolean).join(' · ')}: ${x.title}${x.due ? ' (bis ' + fmtDS(x.due) + ')' : ''}`).join('\n'), fs: 11, lh: 1.5 }];
  }
  if (k === 'exams') {
    const td = today();
    const list = S.assessments.filter((a) => a.date && a.date >= td && (S.categories.find((c) => c.id === a.catId) || {}).exam).sort((a, b) => a.date.localeCompare(b.date));
    if (!list.length) { UI.toast('Keine anstehenden Klassenarbeiten oder Tests'); return []; }
    const rows = [['Datum', 'Klasse', 'Fach', 'Thema'], ...list.slice(0, 30).map((a) => [`${WDS[dow(a.date)]}, ${fmtD(a.date)}`, cName(a.classId), subName(a.subjectId), a.title || ''])];
    return [{ t: 'text', x: 0, y: -12, w: W, h: 10, tx: 'Klassenarbeiten & Tests', fs: 16, fw: 800 }, tbl(rows, { rh: 9, x: { cw: [1.5, 1, 1.3, 3] } })];
  }
  if (k === 'school') return [{ t: 'text', x: 0, y: 0, w: W, h: 12, tx: '**{Schule}**\n{Lehrkraft}', fs: 11, lh: 1.4 }];
  return [];
};
Studio.addAct = async (a, v, b) => {
  const f = Studio.fmt();
  const el = Studio.selEl();
  if (a === 'add-text') { const t = ST_TEXTS.find((x) => x[0] === v); if (t) Studio.add({ ...stClone(t[2]), x: 0, y: 0 }, { edit: t[2].t === 'text' }); return; }
  if (a === 'add-emoji') { Studio.add({ t: 'text', x: 0, y: 0, w: 24, h: 24, tx: v, fs: 48, al: 'center', va: 'middle', lh: 1 }); return; }
  if (a === 'add-block') { const els = Studio.blockEls(v); if (els.length) Studio.add(els); return; }
  if (a === 'add-shape') {
    if (v === 'frame') { Studio.add({ t: 'shape', sh: 'rect', x: 0, y: 0, w: 80, h: 50, fill: '', stroke: '@i', sw: 0.5 }); return; }
    if (v === 'dashbox') { Studio.add({ t: 'shape', sh: 'round', x: 0, y: 0, w: 80, h: 50, fill: '', stroke: '@m', sw: 0.5, dash: 'dash', rad: 3 }); return; }
    if (v === 'softbox') { Studio.add({ t: 'shape', sh: 'round', x: 0, y: 0, w: 90, h: 50, fill: '@as', rad: 5 }); return; }
    const sq = ['ellipse', 'star', 'star8', 'burst', 'heart', 'plus', 'octagon', 'hexagon', 'pentagon', 'diamond', 'triangle', 'moon'].includes(v);
    Studio.add({ t: 'shape', sh: v, x: 0, y: 0, w: sq ? 40 : v === 'speech' || v === 'cloud' ? 70 : 60, h: sq ? 40 : v === 'speech' || v === 'cloud' ? 46 : 36, fill: v === 'speech' || v === 'cloud' ? '@w' : '@a', stroke: v === 'speech' || v === 'cloud' ? '@i' : '', sw: v === 'speech' || v === 'cloud' ? 0.6 : 0, fs: 14, c: v === 'speech' || v === 'cloud' ? '@i' : '@w', fw: 700 });
    return;
  }
  if (a === 'add-line') {
    const o = { plain: {}, arrow: { a2: true }, double: { a1: true, a2: true }, dash: { dash: 'dash' }, dot: { dash: 'dot', sw: 0.9 }, thick: { sw: 2 } }[v] || {};
    Studio.add({ t: 'line', x1: 0, y1: 0, x2: 80, y2: 0, c: '@i', sw: 0.6, ...o });
    return;
  }
  if (a === 'add-sym') {
    if (Studio.symSwap && el && el.id === Studio.symSwap && el.t === 'icon') { Studio.symSwap = null; Studio.set('ic', v); if (!Studio.wide()) { Studio.tool = null; Studio.propsOpen = true; Studio.renderSide(); } return; }
    Studio.symSwap = null;
    Studio.add({ t: 'icon', ic: v, x: 0, y: 0, w: 24, h: 24, c: '@a', sw: 2 });
    return;
  }
  if (a === 'sym-swap') { if (el) { Studio.symSwap = el.id; Studio.tool = 'sym'; Studio.propsOpen = false; Studio.renderSide(); } return; }
  if (a === 'add-table') {
    let rows, cols, preset = {};
    if (v === 'custom') { rows = Math.max(1, Math.min(40, +Studio.root.querySelector('#st-tbr').value || 5)); cols = Math.max(1, Math.min(12, +Studio.root.querySelector('#st-tbc').value || 4)); } else {
      const t = ST_TABLES.find((x) => x[0] === v); rows = t[2]; cols = t[3];
    }
    let cells = Array.from({ length: rows }, () => Array(cols).fill(''));
    if (v === 'week') { cells[0] = ['', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag']; preset = { hcol: true }; }
    if (v === 'vocab') { cells[0] = ['Deutsch', 'Englisch', '✓']; preset = { cw: [3, 3, 0.7] }; }
    if (v === 'check') { cells[0] = ['Aufgabe', 'Erledigt', 'Kontrolle']; preset = { cw: [4, 1, 1] }; }
    if (v === 'rubric') { cells[0] = ['Kriterium', 'Sehr gut', 'Gut', 'Geht so', 'Noch nicht']; preset = { hcol: true, cw: [2, 1, 1, 1, 1] }; }
    const W = Math.min(f.w - 30, 180);
    Studio.add({ t: 'table', x: 0, y: 0, w: W, h: Math.min(f.h - 40, rows * 9), cells, hdr: true, hc: '@a', bc: '@l', bw: 0.3, fs: 10, ...preset });
    return;
  }
  if (a === 'add-ruled') { const r = ST_RULED.find((x) => x[0] === v); if (r) Studio.add({ t: 'ruled', x: 0, y: 0, w: Math.min(f.w - 30, 180), h: 60, c: r[2].kind === 'grid' || r[2].kind === 'dots' ? '#b9c4d6' : '@l', sw: r[2].kind === 'grid' ? 0.2 : 0.3, ...r[2] }); return; }
  if (a === 'add-data') { const els = await Studio.dataEls(v); if (els && els.length) Studio.add(els); return; }
  if (a === 'add-var') { Studio.add({ t: 'text', x: 0, y: 0, w: 60, h: 7, tx: `{${v}}`, fs: 12, fw: 600 }); return; }
  if (a === 'add-qr') {
    if (!Studio.needPro('QR-Codes')) return;
    const d = await UI.prompt('Link oder Text für den QR-Code', { ph: 'https://…', ok: 'Einfügen' });
    if (!d || !d.trim()) return;
    Studio.add({ t: 'qr', x: 0, y: 0, w: 30, h: 30, data: d.trim(), c: '#000000' });
    return;
  }
  if (a === 'gen') { Studio.gen(v); return; }
  if (a === 'classset') { Studio.classSet(); return; }
  if (a === 'savetpl') { Studio.saveAsTpl(); return; }
  if (a === 'pro-info') { Studio.close(); App.navigate('/pro'); return; }
  void b;
};
