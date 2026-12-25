/* Schulplan Max – Lernkarten und Quiz (Nr. 24): Stapel anlegen oder fertige nehmen, an Schulplan Kids schicken,
   als Quiz mit der ganzen Klasse spielen (auch auf dem Beamer) und ausdrucken.
   Gegenstück in Schulplan Kids: js/kids-cards.js. Von dort kommen auch KCards.wrong und die Prüfung der Stapel. */
'use strict';

const cdPairs = (t) => t.split(';').map((x) => { const i = x.indexOf('='); return [x.slice(0, i).trim(), x.slice(i + 1).trim()]; });
const CD_SETS = [
  { k: 'verben', f: /englisch/i, n: 'Englisch: unregelmäßige Verben', i: 'languages', c: () => cdPairs('be (sein)=was/were, been;become (werden)=became, become;begin (beginnen)=began, begun;break (brechen)=broke, broken;bring (bringen)=brought, brought;build (bauen)=built, built;buy (kaufen)=bought, bought;catch (fangen)=caught, caught;choose (wählen)=chose, chosen;come (kommen)=came, come;cost (kosten)=cost, cost;cut (schneiden)=cut, cut;do (tun)=did, done;draw (zeichnen)=drew, drawn;drink (trinken)=drank, drunk;drive (fahren)=drove, driven;eat (essen)=ate, eaten;fall (fallen)=fell, fallen;feel (fühlen)=felt, felt;fight (kämpfen)=fought, fought;find (finden)=found, found;fly (fliegen)=flew, flown;forget (vergessen)=forgot, forgotten;get (bekommen)=got, got;give (geben)=gave, given;go (gehen)=went, gone;grow (wachsen)=grew, grown;have (haben)=had, had;hear (hören)=heard, heard;hide (verstecken)=hid, hidden;hit (schlagen)=hit, hit;hold (halten)=held, held;keep (behalten)=kept, kept;know (wissen)=knew, known;leave (verlassen)=left, left;lose (verlieren)=lost, lost;make (machen)=made, made;meet (treffen)=met, met;pay (bezahlen)=paid, paid;put (legen)=put, put;read (lesen)=read, read;ride (reiten)=rode, ridden;run (rennen)=ran, run;say (sagen)=said, said;see (sehen)=saw, seen;sell (verkaufen)=sold, sold;send (schicken)=sent, sent;sing (singen)=sang, sung;sit (sitzen)=sat, sat;sleep (schlafen)=slept, slept;speak (sprechen)=spoke, spoken;swim (schwimmen)=swam, swum;take (nehmen)=took, taken;teach (unterrichten)=taught, taught;tell (erzählen)=told, told;think (denken)=thought, thought;throw (werfen)=threw, thrown;understand (verstehen)=understood, understood;wear (tragen)=wore, worn;win (gewinnen)=won, won;write (schreiben)=wrote, written') },
  { k: 'mal', f: /mathe/i, n: 'Kleines Einmaleins', i: 'x', c: () => [2, 3, 4, 5, 6, 7, 8, 9].flatMap((a) => [2, 3, 4, 5, 6, 7, 8, 9].filter((b) => b >= a).map((b) => [`${a} · ${b}`, String(a * b)])) },
  { k: 'quadrat', f: /mathe/i, n: 'Quadratzahlen bis 20', i: 'square', c: () => Array.from({ length: 20 }, (_, i) => [`${i + 1}²`, String((i + 1) ** 2)]) },
  { k: 'prozent', f: /mathe/i, n: 'Brüche und Prozent', i: 'percent', c: () => cdPairs('1/2=50 %;1/3=33,3 % (gerundet);2/3=66,7 % (gerundet);1/4=25 %;3/4=75 %;1/5=20 %;2/5=40 %;3/5=60 %;4/5=80 %;1/8=12,5 %;3/8=37,5 %;5/8=62,5 %;7/8=87,5 %;1/10=10 %;3/10=30 %;7/10=70 %;9/10=90 %;1/20=5 %;1/25=4 %;1/50=2 %;1/100=1 %') },
  { k: 'laender', f: /erdkunde|geogr/i, n: 'Bundesländer und Hauptstädte', i: 'map-pin', c: () => cdPairs('Baden-Württemberg=Stuttgart;Bayern=München;Berlin=Berlin;Brandenburg=Potsdam;Bremen=Bremen;Hamburg=Hamburg;Hessen=Wiesbaden;Mecklenburg-Vorpommern=Schwerin;Niedersachsen=Hannover;Nordrhein-Westfalen=Düsseldorf;Rheinland-Pfalz=Mainz;Saarland=Saarbrücken;Sachsen=Dresden;Sachsen-Anhalt=Magdeburg;Schleswig-Holstein=Kiel;Thüringen=Erfurt') },
  { k: 'europa', f: /erdkunde|geogr/i, n: 'Hauptstädte in Europa', i: 'flag', c: () => cdPairs('Albanien=Tirana;Belarus=Minsk;Belgien=Brüssel;Bosnien und Herzegowina=Sarajevo;Bulgarien=Sofia;Dänemark=Kopenhagen;Deutschland=Berlin;Estland=Tallinn;Finnland=Helsinki;Frankreich=Paris;Griechenland=Athen;Großbritannien=London;Irland=Dublin;Island=Reykjavík;Italien=Rom;Kroatien=Zagreb;Lettland=Riga;Litauen=Vilnius;Luxemburg=Luxemburg;Malta=Valletta;Moldau=Chișinău;Montenegro=Podgorica;Niederlande=Amsterdam;Nordmazedonien=Skopje;Norwegen=Oslo;Österreich=Wien;Polen=Warschau;Portugal=Lissabon;Rumänien=Bukarest;Russland=Moskau;Schweden=Stockholm;Schweiz=Bern;Serbien=Belgrad;Slowakei=Bratislava;Slowenien=Ljubljana;Spanien=Madrid;Tschechien=Prag;Ukraine=Kyjiw / Kiew;Ungarn=Budapest;Zypern=Nikosia') },
  { k: 'grammatik', f: /deutsch/i, n: 'Deutsch: Wortarten und Satzglieder', i: 'type', c: () => cdPairs('Nomen=Namenwort für Menschen, Tiere und Dinge;Verb=Tunwort: gehen, lachen, sein;Adjektiv=Wiewort: groß, schnell, blau;Artikel=Begleiter: der, die, das, ein;Pronomen=Fürwort: ich, du, er, sie, es;Präposition=Verhältniswort: auf, unter, neben;Konjunktion=Bindewort: und, oder, weil;Adverb=Umstandswort: heute, dort, gern;Subjekt=Wer oder was tut etwas?;Prädikat=Was tut das Subjekt?;Akkusativobjekt=Wen oder was?;Dativobjekt=Wem?;Genitivobjekt=Wessen?;Präteritum=ich ging;Perfekt=ich bin gegangen;Plusquamperfekt=ich war gegangen;Futur I=ich werde gehen') },
  { k: 'elemente', f: /chemie/i, n: 'Chemische Elemente', i: 'flask-conical', c: () => cdPairs('H=Wasserstoff;He=Helium;Li=Lithium;Be=Beryllium;B=Bor;C=Kohlenstoff;N=Stickstoff;O=Sauerstoff;F=Fluor;Ne=Neon;Na=Natrium;Mg=Magnesium;Al=Aluminium;Si=Silicium;P=Phosphor;S=Schwefel;Cl=Chlor;Ar=Argon;K=Kalium;Ca=Calcium;Cr=Chrom;Mn=Mangan;Fe=Eisen;Ni=Nickel;Cu=Kupfer;Zn=Zink;Br=Brom;Ag=Silber;Sn=Zinn;I=Iod / Jod;Pt=Platin;Au=Gold;Hg=Quecksilber;Pb=Blei') },
  { k: 'einheiten', f: /physik/i, n: 'Größen und Einheiten in Physik', i: 'gauge', c: () => cdPairs('Kraft=F in Newton (N);Masse=m in Kilogramm (kg);Zeit=t in Sekunden (s);Weg=s in Meter (m);Geschwindigkeit=v in Meter pro Sekunde (m/s);Beschleunigung=a in Meter pro Quadratsekunde (m/s²);Arbeit=W in Joule (J);Energie=E in Joule (J);Leistung=P in Watt (W);Druck=p in Pascal (Pa);Temperatur=T in Kelvin (K);Dichte=ρ in Kilogramm pro Kubikmeter (kg/m³);Spannung=U in Volt (V);Stromstärke=I in Ampere (A);Widerstand=R in Ohm (Ω);Ladung=Q in Coulomb (C);Frequenz=f in Hertz (Hz)') },
  { k: 'musik', f: /musik/i, n: 'Musik: Fachwörter', i: 'music', c: () => cdPairs('pianissimo=sehr leise;piano=leise;mezzoforte=mittellaut;forte=laut;fortissimo=sehr laut;crescendo=lauter werden;decrescendo=leiser werden;adagio=langsam;andante=gehend;allegro=schnell und munter;presto=sehr schnell;ritardando=langsamer werden;legato=gebunden;staccato=kurz und getrennt;tutti=alle zusammen;da capo=noch einmal von vorn') },
];

const MxCards = {
  st: () => Max.part('decks', { list: [] }),
  get: (id) => MxCards.st().list.find((d) => d.id === id),
  good: (d) => d.c.filter((x) => String(x[0]).trim() && String(x[1]).trim()),
  color(d) { const c = d.cids.map(cls).find(Boolean); return c ? classColor(c) : '#52607a'; },
  names: (d) => d.cids.map(cls).filter(Boolean).map((c) => c.name).join(', '),
  sentTo: (d) => d.cids.filter((c) => cls(c) && (d.sent || {})[c]),
  out: (d) => ({ i: d.id, n: d.n, s: d.sid ? subName(d.sid) : '', d: d.due || '', c: MxCards.good(d).map((x) => [x[0].trim(), x[1].trim()]) }),
  make(o = {}) {
    const cid = MxCmd.ctx().cid || '', d = { id: uid(), n: 'Neuer Stapel', cids: cid ? [cid] : [], sid: '', due: '', c: [], sent: {}, at: today(), ...o }; if (!d.sid) d.sid = MxCards.fach(d);
    MxCards.st().list.unshift(d); save(); return d;
  },
  // Fach: bei fertigen Stapeln das passende, sonst nur wenn die Klasse genau eines hat
  fach(d) { const l = [...new Map(d.cids.flatMap((c) => subjectsOf(c)).map((x) => [x.id, x])).values()], x = CD_SETS.find((y) => y.k === d.set); return ((x ? l.find((y) => x.f.test(y.name)) : l.length === 1 && l[0]) || {}).id || ''; },
  // Liste lesen: „Wort - Bedeutung“, Tabelle aus Excel, „Frage: Antwort“ oder abwechselnd eine Zeile Frage, eine Zeile Antwort
  parse(text) {
    let l = String(text || '').split(/\r?\n/).map((x) => x.replace(/^\s*[•▪◦*]\s+/, '').replace(/^\s+|\s+$/g, '')).filter(Boolean);
    const nr = l.map((x) => /^(\d{1,3})[.)]\s+\S/.exec(x)); if (l.length > 1 && nr.every((m, i) => m && (i === 0 || Number(m[1]) === Number(nr[i - 1][1]) + 1))) l = l.map((x) => x.replace(/^\d{1,3}[.)]\s+/, ''));
    const R = [/\t+/, /\s*\|\s*/, /\s*=\s*/, /\s+[–—-]+\s+/, /\s*;\s*/, /:\s+/, /,\s+/], cut = (x, r) => { const m = r.exec(x), q = (y) => y.trim().replace(/^"(.*)"$/, '$1').replace(/""/g, '"').trim(); return m && m.index > 0 && m.index + m[0].length < x.length ? [q(x.slice(0, m.index)), q(x.slice(m.index + m[0].length)).replace(/\t+/g, ', ')] : null; };
    const best = R.map((r) => [r, l.filter((x) => cut(x, r)).length]).reduce((a, b) => (b[1] > a[1] ? b : a), [null, 0]);
    if (!best[1]) return l.length > 1 && l.length % 2 === 0 ? { c: l.filter((_, i) => i % 2 === 0).map((x, i) => [x, l[i * 2 + 1]]), miss: [] } : { c: [], miss: l };
    const c = [], miss = []; l.forEach((x) => { const y = cut(x, best[0]); if (y && y[0] && y[1]) c.push(y); else miss.push(x); }); return { c, miss };
  },
  // ------------------------------------------------ An die Kinder schicken
  send(d) {
    const n = MxCards.good(d).length, cids = d.cids.filter(cls); if (!n) { UI.toast('Schreibe zuerst ein paar Karten', { type: 'err' }); return; } if (!cids.length) { UI.toast('Wähle zuerst eine Klasse', { type: 'err' }); return; }
    const on = cids.filter((c) => KidsHub.connected(c).length);
    if (!on.length) { UI.menu('Hier hat noch kein Kind Schulplan Kids', [{ l: 'Kinder verbinden', s: 'Mit einem QR-Code für jedes Kind', i: 'smartphone', fn: () => App.navigate('/kids') }, { l: 'Karten drucken', s: 'Zum Ausschneiden', i: 'printer', fn: () => MxCards.print(d, 'karten') }]); return; }
    d.sent = d.sent || {};
    const q = on.map((c) => { const k = KidsHub.cls(c, true), m = { id: uid(), ty: 'info', t: `${d.sent[c] ? 'Neue Karten' : 'Neue Lernkarten'}: ${d.n}`, x: `${plural(n, 'Karte', 'Karten')}${d.sid ? ` für ${subName(d.sid)}` : ''}. ${d.due ? `Bitte übe sie bis ${fmtDL(d.due)}.` : 'Viel Spaß beim Üben!'}`, at: Date.now(), ud: d.due && d.due >= today() ? d.due : '', ut: '', to: [], a: '', created: Date.now(), reply: '', deck: d.id }; k.msgs = [m, ...(k.msgs || []).filter((x) => x.deck !== d.id)]; d.sent[c] = today(); return [c, [m.id]]; });
    save(); MxAsk.run(q);
  },
  drop(d) { d.cids.concat(Object.keys(d.sent || {})).forEach((c) => { const k = KidsHub.cls(c); if (k && k.msgs) k.msgs = k.msgs.filter((m) => m.deck !== d.id); }); },
  // ------------------------------------------------ Druck
  print(d, how) {
    const l = MxCards.good(d), sz = (x) => (x.length > 70 ? 'xs' : x.length > 28 ? 's' : x.length > 12 ? 'm' : ''), pages = [];
    if (how === 'karten') {
      const cell = (x) => `<div class="${sz(x)}"><span>${esc(x)}</span></div>`;
      for (let i = 0; i < l.length; i += 10) { const g = l.slice(i, i + 10); while (g.length < 10) g.push(['', '']); pages.push(`<div class="cdp">${g.map((x) => cell(x[0])).join('')}</div>`, `<div class="cdp b">${g.map((_, j) => cell(g[j % 2 ? j - 1 : j + 1][1])).join('')}</div>`); }
    } else {
      const top = (t, r) => `<div class="mxl-h"><b>${esc(S.settings.school || '')}</b><span>${esc(r)}</span></div><h1 class="cdl-t">${esc(t)}</h1>`;
      if (how === 'test') {
        const g = shuffle(l).slice(0, 20), row = (x, sol) => `<tr><td>${esc(x[0])}</td><td>${sol ? esc(x[1]) : ''}</td></tr>`, name = '<p class="cdl-n"><span>Name</span><u></u><span>Klasse</span><u class="k"></u><span>Datum</span><u class="k"></u></p>';
        pages.push(`<div class="mxl cdl">${top(d.n, teacherName())}${name}<table class="${g.length > 14 ? 'eng' : ''}">${g.map((x) => row(x)).join('')}</table><p class="cdl-p">Punkte: ______ von ${g.length}</p></div>`, `<div class="mxl cdl">${top(`Lösung: ${d.n}`, 'Nur für dich')}<table class="${g.length > 14 ? 'eng' : ''}">${g.map((x) => row(x, true)).join('')}</table></div>`);
      } else for (let i = 0; i < l.length; i += 30) pages.push(`<div class="mxl cdl">${top(d.n, i ? `Seite ${i / 30 + 1}` : plural(l.length, 'Karte', 'Karten'))}<table class="eng voll">${l.slice(i, i + 30).map((x) => `<tr><td>${esc(x[0])}</td><td>${esc(x[1])}</td></tr>`).join('')}</table></div>`);
    }
    Print.show(d.n, pages.join(''), { raw: true, page: 'A4' });
  },
  // ------------------------------------------------ Seiten
  home() {
    const l = MxCards.st().list, card = (d) => { const n = MxCards.good(d).length, s = MxCards.sentTo(d); return `<button class="tp-c cd-k" style="${Max.floodCss(MxCards.color(d))}" data-nav="/mx/deck/${d.id}"><b>${esc(d.n)}</b><span>${esc(mxList([d.sid ? subName(d.sid) : '', MxCards.names(d)])) || 'Noch ohne Klasse'}</span><span class="tp-m">${plural(n, 'Karte', 'Karten')}${s.length ? `, verschickt am ${fmtDS(d.sent[s[0]])}` : ''}</span></button>`; };
    const sets = CD_SETS.filter((x) => !l.some((d) => d.set === x.k));
    return { title: 'Lernkarten', sub: l.length ? `${plural(l.length, 'Stapel', 'Stapel')}` : 'Üben in Schulplan Kids und Quiz mit der Klasse', tab: 'more', cls: 'cdp-h', fab: l.length ? { act: 'cd-new', icon: 'plus', label: 'Neuer Stapel' } : null, html: `
      ${l.length ? `<div class="tp-g">${l.map(card).join('')}</div>` : `<div class="section-title">Womit fängst du an?</div><div class="tp-ks"><button data-act="cd-new">${icon('plus')}<b>Leerer Stapel</b></button><button data-act="cd-paste">${icon('clipboard-paste')}<b>Liste einfügen</b></button></div>`}
      ${sets.length ? `<div class="section-title">Fertige Stapel</div><div class="tp-ks">${sets.map((x) => `<button data-act="cd-set" data-k="${x.k}">${icon(x.i)}<b>${esc(x.n)}</b></button>`).join('')}</div>` : ''}` };
  },
  row: (x, i) => `<div class="cd-r"><textarea rows="1" class="inline-input" data-input="cd-c" data-k="0" placeholder="Vorderseite" aria-label="Vorderseite von Karte ${i + 1}">${esc(x[0])}</textarea><textarea rows="1" class="inline-input" data-input="cd-c" data-k="1" placeholder="Rückseite" aria-label="Rückseite von Karte ${i + 1}">${esc(x[1])}</textarea><button class="tp-x" data-act="cd-x" aria-label="Karte löschen">${icon('x')}</button></div>`,
  page(p) {
    const d = MxCards.get(p.id); if (!d) return { title: 'Lernkarten', tab: 'more', html: UI.empty('layers', 'Diesen Stapel gibt es nicht mehr.', '<button class="btn btn-primary" data-nav="/mx/karten">Zu den Lernkarten</button>') };
    d.c = d.c.filter((x) => String(x[0]).trim() || String(x[1]).trim()); const n = MxCards.good(d).length, s = MxCards.sentTo(d), all = activeClasses(), subs = d.cids.length ? [...new Map(d.cids.flatMap((c) => subjectsOf(c)).map((x) => [x.id, x])).values()] : S.subjects;
    return { title: d.n, sub: '', tab: 'more', cls: 'cdv', hue: MxCards.color(d), actions: [{ icon: 'ellipsis', act: 'cd-menu', id: d.id, label: 'Mehr' }], html: `
      <div class="rp-top" style="${Max.floodCss(MxCards.color(d))}"><div><b id="cd-n">${n}</b><span>${n === 1 ? 'Karte' : 'Karten'}${s.length ? `, verschickt am ${fmtDS(d.sent[s[0]])}` : ''}</span></div><button data-act="cd-send" data-id="${d.id}">${icon('send')}${s.length ? 'Noch einmal schicken' : 'An die Kinder schicken'}</button></div>
      <div class="rp-b"><button class="btn" data-act="cd-quiz" data-id="${d.id}">${icon('presentation')}Quiz mit der Klasse</button><button class="btn" data-act="cd-print" data-id="${d.id}">${icon('printer')}Drucken</button></div>
      <div class="card cd-s"><label class="field"><span>Name</span><input class="inline-input" data-input="cd-n" data-id="${d.id}" value="${esc(d.n === 'Neuer Stapel' ? '' : d.n)}" placeholder="Zum Beispiel Vokabeln Unit 3" maxlength="60"></label>
        ${all.length ? `<div class="field"><span>Für welche Klasse?</span><div class="chips mx-kc">${all.map((c) => `<button class="chip${d.cids.includes(c.id) ? ' on' : ''}" data-act="cd-cls" data-id="${d.id}" data-v="${c.id}" aria-pressed="${d.cids.includes(c.id)}">${esc(c.name)}</button>`).join('')}</div></div>` : ''}
        <div class="cd-2"><label class="field"><span>Fach</span><select class="inline-input" data-change="cd-sid" data-id="${d.id}"><option value="">Ohne Fach</option>${subs.map((x) => `<option value="${x.id}" ${d.sid === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label><label class="field"><span>Üben bis</span><input type="date" class="inline-input" data-change="cd-due" data-id="${d.id}" value="${esc(d.due || '')}"></label></div></div>
      <div class="section-title">Karten<button class="link" data-act="cd-paste" data-id="${d.id}">Liste einfügen</button></div>
      <div class="card pad0 cd-l" id="cd-l" data-id="${d.id}">${[...d.c, ['', '']].map(MxCards.row).join('')}</div><p class="sy-hint">${icon('info')}Du kannst eine ganze Liste aus Word oder Excel hier hineinkopieren.</p>`,
      mount: () => MxCards.keys() };
  },
  // Enter springt weiter, eine kopierte Liste wird zu Karten
  keys() {
    const box = $('#cd-l'); if (!box) return; const d = MxCards.get(box.dataset.id), at = (el) => [...box.children].indexOf(el.closest('.cd-r'));
    box.addEventListener('keydown', (e) => { if (e.key !== 'Enter' || e.shiftKey || !e.target.matches('textarea')) return; e.preventDefault(); const l = [...box.querySelectorAll('textarea')], x = l[l.indexOf(e.target) + 1]; if (x) x.focus(); });
    box.addEventListener('paste', (e) => { const t = (e.clipboardData || window.clipboardData).getData('text'); if (!/[\n\t]/.test(t.trim())) return; const r = MxCards.parse(t); if (!r.c.length) return; e.preventDefault(); MxCards.add(d, r.c, at(e.target)); });
  },
  add(d, l, i = d.c.length) { const old = deepCopy(d.c); d.c.splice(i, d.c[i] && !String(d.c[i][0]).trim() && !String(d.c[i][1]).trim() ? 1 : 0, ...l); d.c = d.c.slice(0, 200); save(); App.render(false); UI.toast(`${plural(l.length, 'Karte', 'Karten')} eingefügt`, { undo: () => { d.c = old; save(); App.render(false); } }); },
  paste(d) {
    UI.open({ title: 'Liste einfügen', cls: 'cd-ps', body: `<p class="sy-hint">${icon('info')}Eine Karte pro Zeile: zuerst die Vorderseite, dann die Rückseite. Dazwischen ein Strich, ein Gleichheitszeichen oder ein Tabulator.</p><textarea class="inline-input" id="cd-pt" rows="9" placeholder="das Haus - the house&#10;der Baum - the tree"></textarea><p class="cd-pc" id="cd-pc"></p>`, foot: '<button class="btn btn-primary" id="cd-pg" disabled>Einfügen</button>',
      onMount: (el, m) => { const t = el.querySelector('#cd-pt'), g = el.querySelector('#cd-pg'), c = el.querySelector('#cd-pc'); let r = { c: [], miss: [] }; t.addEventListener('input', () => { r = MxCards.parse(t.value); g.disabled = !r.c.length; g.textContent = r.c.length ? `${plural(r.c.length, 'Karte', 'Karten')} einfügen` : 'Einfügen'; c.textContent = r.miss.length ? `Nicht erkannt: ${r.miss.slice(0, 3).join(', ')}${r.miss.length > 3 ? ` und ${r.miss.length - 3} weitere` : ''}` : ''; }); g.addEventListener('click', () => { m.close(); if (d) MxCards.add(d, r.c); else { const x = MxCards.make({ c: r.c }); App.navigate('/mx/deck/' + x.id); } }); setTimeout(() => t.focus(), 60); } });
  },
};

// ------------------------------------------------------------------ Quiz mit der ganzen Klasse
const MxQuiz = {
  z: null, to: 0,
  ask(d) {
    const n = MxCards.good(d).length; if (n < 3) { UI.toast('Für ein Quiz brauchst du mindestens 3 Karten', { type: 'err' }); return; }
    const o = Max.part('quiz', { n: '10', t: '20', g: '0', rev: false });
    UI.form({ title: 'Quiz starten', submit: 'Los geht es', values: { ...o }, fields: [
      { k: 'n', label: 'Wie viele Fragen?', type: 'seg', opts: [['5', '5'], ['10', '10'], ['15', '15'], ['0', 'Alle']].map(([v, l]) => ({ v, l })) }, { k: 't', label: 'Zeit pro Frage', type: 'seg', opts: [['0', 'Ohne'], ['10', '10 s'], ['20', '20 s'], ['40', '40 s']].map(([v, l]) => ({ v, l })) },
      { k: 'g', label: 'Gruppen, die Punkte sammeln', type: 'seg', opts: [['0', 'Keine'], ...['2', '3', '4', '5', '6'].map((x) => [x, x])].map(([v, l]) => ({ v, l })) }, { k: 'rev', label: 'Nach der Vorderseite fragen', type: 'switch' }, { type: 'html', html: `<p class="sy-hint">${icon('hand')}Die Kinder zeigen ihre Antwort mit den Fingern: 1, 2, 3 oder 4.</p>` }],
      onSave: (v) => { Object.assign(o, { n: v.n, t: v.t, g: v.g, rev: !!v.rev }); save(); setTimeout(() => { MxQuiz.start(d, o); App.navigate('/mx/quiz/' + d.id); }, 240); } });
  },
  start(d, o) {
    const c = MxCards.good(d), F = o.rev ? 1 : 0;
    MxQuiz.z = { id: d.id, n: d.n, col: MxCards.color(d), i: 0, show: false, end: false, late: false, t: Number(o.t), won: new Set(), teams: Array.from({ length: Number(o.g) }, () => 0), q: shuffle(c).slice(0, Number(o.n) || c.length).map((x) => { const l = shuffle([x[1 - F], ...KCards.wrong({ c }, x, 3, 1 - F)]); return { f: x[F], o: l, r: l.indexOf(x[1 - F]) }; }) };
    MxQuiz.clock();
  },
  clock() { const z = MxQuiz.z; clearTimeout(MxQuiz.to); z.late = false; if (z.t && !z.show && !z.end) MxQuiz.to = setTimeout(() => { z.late = true; Sound.beep(520, 0.25); MxQuiz.draw(); }, z.t * 1000 + 300); },
  // Das Bild für die Klasse, auf diesem Gerät und auf dem Beamer
  html() {
    const z = MxQuiz.z, q = z.q[z.i], top = (r) => `<div class="bm-h"><b>${esc(z.n)}</b><span>${r}</span></div>`, name = (i) => `Gruppe ${i + 1}`, best = Math.max(0, ...z.teams);
    if (z.end) {
      const win = z.teams.map((p, i) => [p, i]).filter((x) => x[0] === best && best > 0), t = !z.teams.length ? `${plural(z.q.length, 'Frage', 'Fragen')} geschafft!` : !win.length ? 'Alle haben mitgemacht!' : win.length === 1 ? `${name(win[0][1])} gewinnt!` : `Unentschieden: ${win.map((x) => name(x[1])).join(' und ')}`;
      return `<div class="bm bm-qz" style="${Max.floodCss(z.col)}">${top('Geschafft')}<div class="qz-q"><div data-fit="10">${t}</div></div>${z.teams.length ? `<div class="qz-e${z.teams.length > 4 ? ' many' : ''}">${z.teams.map((p, i) => `<section class="${p === best && best ? 'top' : ''}" style="--h:${best ? Math.round(24 + (76 * p) / best) : 24}%"><em>${p}</em><b><span>Gruppe </span>${i + 1}</b></section>`).join('')}</div>` : ''}</div>`;
    }
    return `<div class="bm bm-qz" style="${Max.floodCss(z.col)}">${top(`Frage ${z.i + 1} von ${z.q.length}`)}<div class="qz-q"><div data-fit="11">${esc(q.f)}</div></div><i class="qz-t">${z.t && !z.show ? `<u data-q="${z.i}" style="animation-duration:${z.t}s"></u>` : ''}</i>
      <div class="qz-o"><div data-fit="5">${q.o.map((x, j) => `<section class="${z.show ? (j === q.r ? 'ja' : 'weg') : ''}"><b>${j + 1}</b><p>${esc(x)}</p></section>`).join('')}</div></div>${z.teams.length ? `<div class="qz-g">${z.teams.map((p, i) => `<span class="${p === best && best ? 'top' : ''}">${name(i)}<b>${p}</b></span>`).join('')}</div>` : ''}</div>`;
  },
  ctl() {
    const z = MxQuiz.z, last = z.i === z.q.length - 1, ib = (act, i, l) => `<button class="qz-i" data-act="${act}" aria-label="${l}" title="${l}">${icon(i)}</button>`;
    return `${ib('qz-stop', 'x', 'Beenden')}${ib('mx-full', 'maximize', 'Vollbild')}${MxBeamer.canWin() ? ib('qz-win', 'projector', 'Auf dem Beamer zeigen') : ''}
      ${z.show && z.teams.length && !z.end ? `<div class="qz-w"><span>Wer hatte recht?</span>${z.teams.map((_, i) => `<button class="${z.won.has(i) ? 'on' : ''}" data-act="qz-team" data-v="${i}" aria-pressed="${z.won.has(i)}">${i + 1}</button>`).join('')}</div>` : '<div class="qz-w"></div>'}
      <button class="qz-go${z.late ? ' late' : ''}" data-act="qz-next">${z.end ? `${icon('rotate-ccw')}Noch einmal` : z.show ? `${icon('arrow-right')}${last ? 'Ergebnis' : 'Nächste Frage'}` : `${icon('eye')}Auflösen`}</button>`;
  },
  draw() {
    const el = $('#qz-scr'), c = $('#qz-c'); if (!el || !MxQuiz.z) return; const h = MxQuiz.html();
    if (el._h !== h) { el._h = h; el.innerHTML = h; BmScreen.fit(el); } c.innerHTML = MxQuiz.ctl(); if (MxBeamer.quiz !== h) { MxBeamer.quiz = h; MxBeamer.tafel = null; MxBeamer.send(); }
  },
  next() {
    const z = MxQuiz.z; if (!z) return;
    if (z.end) { const d = MxCards.get(z.id); if (d) MxQuiz.start(d, Max.part('quiz', {})); MxQuiz.draw(); return; }
    if (!z.show) z.show = true; else { z.won.clear(); z.show = false; if (z.i === z.q.length - 1) z.end = true; else z.i++; } MxQuiz.clock(); MxQuiz.draw();
  },
  team(i) { const z = MxQuiz.z; if (!z || !z.show || z.end || i >= z.teams.length) return; if (z.won.has(i)) { z.won.delete(i); z.teams[i]--; } else { z.won.add(i); z.teams[i]++; Native.call('vibrate', 20); } MxQuiz.draw(); },
  stop() { clearTimeout(MxQuiz.to); MxQuiz.z = null; MxBeamer.quiz = null; MxBeamer.send(); MxFull.awake(Timer.running); if (document.body.classList.contains('full')) MxFull.off(); },
  key(e) { if (e.ctrlKey || e.metaKey || e.altKey || UI.stack.length || !MxQuiz.z) return; if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); MxQuiz.next(); } else if (/^[1-6]$/.test(e.key)) MxQuiz.team(Number(e.key) - 1); },
  page(p) {
    const d = MxCards.get(p.id); if (!d) return { title: 'Quiz', tab: 'more', html: UI.empty('layers', 'Diesen Stapel gibt es nicht mehr.') };
    if (!MxQuiz.z || MxQuiz.z.id !== d.id) { if (MxCards.good(d).length < 3) return MxCards.page(p); MxQuiz.start(d, Max.part('quiz', { n: '10', t: '20', g: '0', rev: false })); }
    return { title: 'Quiz', stage: true, cls: 'qzp', tab: 'more', html: '<div class="qz-scr" id="qz-scr"></div><div class="qz-c" id="qz-c"></div>',
      mount: () => { MxBeamer.boot(); MxFull.awake(true); MxQuiz.draw(); document.addEventListener('keydown', MxQuiz.key); const el = $('#qz-scr'), fit = () => BmScreen.fit(el); if (document.fonts) document.fonts.ready.then(fit); if (window.ResizeObserver) { MxQuiz.ro = new ResizeObserver(fit); MxQuiz.ro.observe(el); } },
      unmount: () => { document.removeEventListener('keydown', MxQuiz.key); if (MxQuiz.ro) MxQuiz.ro.disconnect(); setTimeout(() => { if (!App.path.startsWith('/mx/quiz/')) MxQuiz.stop(); }, 0); } };
  },
};

MX_TILES.karten = { l: 'Lernkarten', i: 'layers', g: 'Unterricht', sz: ['m', 's'], nav: '/mx/karten', draw: () => { const l = MxCards.st().list; return { sub: l.length ? plural(l.length, 'Stapel', 'Stapel') : '', rows: l.slice(0, 5).map((d) => mxRow(d.cids.map(cls).find(Boolean) ? mxMark(d.cids.map(cls).find(Boolean)) : mxIc('layers', '#52607a'), esc(d.n), plural(MxCards.good(d).length, 'Karte', 'Karten'), `data-nav="/mx/deck/${d.id}"`)), empty: 'Lege deinen ersten Stapel an' }; } };

if (Max.on()) {
  const D = (el) => MxCards.get(el.dataset.id);
  // Was an Schulplan Kids geht: der Stapel zur Nachricht und im Klassen-Update alle verschickten Stapel
  KidsHub.deck = (id) => { const d = MxCards.get(id); return d ? MxCards.out(d) : null; };
  KidsHub.more = (cid, out) => { const l = MxCards.st().list.filter((d) => (d.sent || {})[cid] && d.cids.includes(cid) && MxCards.good(d).length).map(MxCards.out); if (l.length) out.dk = l; };
  App.def('/mx/karten', () => MxCards.home()); App.def('/mx/deck/:id', (p) => MxCards.page(p)); App.def('/mx/quiz/:id', (p) => MxQuiz.page(p));
  A['cd-new'] = () => App.navigate('/mx/deck/' + MxCards.make().id);
  A['cd-set'] = (el) => { const x = CD_SETS.find((y) => y.k === el.dataset.k); if (x) App.navigate('/mx/deck/' + MxCards.make({ n: x.n, set: x.k, c: x.c() }).id); };
  A['cd-paste'] = (el) => MxCards.paste(D(el));
  A['cd-send'] = (el) => MxCards.send(D(el));
  A['cd-n'] = (el) => { D(el).n = el.value.trim() || 'Neuer Stapel'; save(); };
  A['cd-cls'] = (el) => { const d = D(el), v = el.dataset.v; d.cids = d.cids.includes(v) ? d.cids.filter((x) => x !== v) : [...d.cids, v]; if (d.cids.length && !d.cids.some((c) => subjectsOf(c).some((x) => x.id === d.sid))) d.sid = MxCards.fach(d); save(); App.render(false); };
  A['cd-sid'] = (el) => { D(el).sid = el.value; save(); };
  A['cd-due'] = (el) => { D(el).due = el.value; save(); };
  A['cd-c'] = (el) => {
    const box = $('#cd-l'), d = MxCards.get(box.dataset.id), r = el.closest('.cd-r'), i = [...box.children].indexOf(r); while (d.c.length <= i) d.c.push(['', '']); d.c[i][Number(el.dataset.k)] = el.value.replace(/\n/g, ' ');
    if (r === box.lastElementChild && el.value.trim() && d.c.length < 200) box.insertAdjacentHTML('beforeend', MxCards.row(['', ''], i + 1)); $('#cd-n').textContent = MxCards.good(d).length; save();
  };
  A['cd-x'] = (el) => { const box = $('#cd-l'), d = MxCards.get(box.dataset.id), r = el.closest('.cd-r'), i = [...box.children].indexOf(r), x = d.c[i]; if (!x) return; d.c.splice(i, 1); r.remove(); $('#cd-n').textContent = MxCards.good(d).length; save(); if (String(x[0] + x[1]).trim()) UI.toast('Karte gelöscht', { undo: () => { d.c.splice(i, 0, x); save(); App.render(false); } }); };
  A['cd-quiz'] = (el) => MxQuiz.ask(D(el));
  A['cd-print'] = (el) => { const d = D(el), n = MxCards.good(d).length; if (!n) { UI.toast('Schreibe zuerst ein paar Karten', { type: 'err' }); return; } UI.menu('Was möchtest du drucken?', [{ l: 'Karten zum Ausschneiden', s: 'Beidseitig drucken, über die lange Seite', i: 'layers', fn: () => MxCards.print(d, 'karten') }, { l: 'Test mit Lösung', s: n > 20 ? '20 zufällige Karten, jedes Mal andere' : 'In zufälliger Reihenfolge', i: 'file-pen', fn: () => MxCards.print(d, 'test') }, { l: 'Als Liste', i: 'list', fn: () => MxCards.print(d, 'liste') }]); };
  A['cd-menu'] = (el) => { const d = D(el); UI.menu(esc(d.n), [{ l: 'Vorder- und Rückseite tauschen', i: 'shuffle', fn: () => { const f = () => { d.c = d.c.map((x) => [x[1], x[0]]); save(); App.render(false); }; f(); UI.toast('Getauscht', { undo: f }); } }, { l: 'Als Text kopieren', s: 'Zum Weitergeben an Kollegen', i: 'copy', fn: () => Files.copy(MxCards.good(d).map((x) => `${x[0]}\t${x[1]}`).join('\n')) }, { l: 'Verdoppeln', i: 'copy-plus', fn: () => { const x = MxCards.make({ ...deepCopy(d), id: uid(), n: `${d.n} (Kopie)`, sent: {}, set: '', at: today() }); App.navigate('/mx/deck/' + x.id); } },
    MxCards.sentTo(d).length ? { l: 'Nicht mehr verteilen', s: 'Verschwindet bei den Kindern mit dem nächsten Update', i: 'ban', fn: () => { const o = d.sent; MxCards.drop(d); d.sent = {}; save(); App.render(false); UI.toast('Wird nicht mehr verteilt', { undo: () => { d.sent = o; save(); App.render(false); } }); } } : null,
    { l: 'Löschen', i: 'trash-2', danger: true, fn: () => { const L = MxCards.st(), i = L.list.indexOf(d); MxCards.drop(d); L.list.splice(i, 1); save(); App.navigate('/mx/karten', { replace: true }); UI.toast('Stapel gelöscht', { undo: () => { L.list.splice(i, 0, d); save(); App.refresh(); } }); } }]); };
  A['qz-next'] = () => MxQuiz.next(); A['qz-team'] = (el) => MxQuiz.team(Number(el.dataset.v)); A['qz-win'] = () => MxBeamer.second();
  A['qz-stop'] = () => App.back();
}
