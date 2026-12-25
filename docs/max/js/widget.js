/* Schulplan Max – Desktop-Widget: die Stunde jetzt in der Farbe der Klasse, darunter der Tag, Aufgaben und die nächste Arbeit */
'use strict';

if (typeof teamMemberName === 'undefined') {
  window.teamMemberName = (id, short) => { const m = S.team && S.team.members.find((x) => x.id === id); return m ? (short ? m.short || m.name : [m.title, m.name].filter(Boolean).join(' ')) : '?'; };
}
const wIcon = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ICONS[n] || ''}</svg>`;
const wName = (l) => { const c = cls(l.classId); return c ? c.name : (l.change && l.change.note) || l.note || 'Stunde'; };
const wRoom = (l) => l.roomChange || l.room || (cls(l.classId) || {}).room || '';
const wList = (a) => a.filter(Boolean).join(', ');
const wHue = (l) => { const c = cls(l.classId); return c ? classColor(c) : subjectColor(l.subjectId); };
const W = (id) => document.getElementById(id);
let pinned = location.hash.includes('pinned');

function render() {
  Store.load();
  const dark = S.settings.theme === 'dark' || (S.settings.theme !== 'light' && Native.call('isSystemDark')), root = document.documentElement;
  root.dataset.theme = dark ? 'dark' : 'light'; Max.init();
  const v = Max.palette(Max.board(), dark); Object.keys(v).forEach((k) => root.style.setProperty(k, v[k]));
  const td = today(), nm = nowMin(), ls = lessonsOn(td).filter((l) => !l.holiday), on = ls.filter((l) => !l.cancelled && periodTime(l.period)), t = (l) => { const p = periodTime(l.period); return { s: tmin(p.s), e: tmin(p.e) }; };
  const cur = on.find((l) => nm >= t(l).s && nm < t(l).e), next = on.find((l) => nm < t(l).s), hol = holidayOn(td);
  // Oben: die Stunde jetzt, die nächste oder der nächste Schultag
  let big = { l: null, k: WDS[dow(td)] + ', ' + fmtDS(td), b: 'Frei', s: 'Heute sind keine Stunden mehr.', r: '/timetable', p: -1 };
  if (cur) { const x = t(cur); big = { l: cur, k: `Jetzt, ${cur.period + 1}. Stunde`, b: wName(cur), s: wList([subName(cur.subjectId), wRoom(cur) && 'Raum ' + wRoom(cur)]), r: `/lesson/${td}/${cur.period}`, p: Math.round((100 * (nm - x.s)) / (x.e - x.s)), e: `noch ${x.e - nm} Minuten` }; }
  else if (next) { const x = t(next), m = x.s - nm; big = { l: next, k: m < 60 ? `In ${m} Minuten` : `Um ${mint(x.s)} Uhr`, b: wName(next), s: wList([subName(next.subjectId), wRoom(next) && 'Raum ' + wRoom(next), `${next.period + 1}. Stunde`]), r: `/lesson/${td}/${next.period}`, p: -1 }; }
  else if (hol) big = { ...big, b: hol.title, s: 'Schöne freie Zeit!', r: '/calendar' };
  else {
    for (let i = 1; i < 14; i++) { const d = addDays(td, i), f = lessonsOn(d).filter((l) => !l.cancelled && !l.holiday)[0]; if (f) { big = { l: f, k: `${capDay(d)}, ${(periodTime(f.period) || {}).s || ''} Uhr`, b: wName(f), s: wList([subName(f.subjectId), wRoom(f) && 'Raum ' + wRoom(f)]), r: `/lesson/${d}/${f.period}`, p: -1 }; break; } }
    if (!big.l && !S.timetable.length) big.s = 'Trage zuerst deinen Stundenplan ein.';
  }
  W('top').style.cssText = Max.floodCss(big.l ? wHue(big.l) : '#52607a');
  W('title').textContent = big.k;
  W('now').innerHTML = `<button class="now" data-r="${big.r}"><b class="${big.b.length > 7 ? 'long' : ''}">${esc(big.b)}</b><span>${esc(big.s)}</span>${big.p >= 0 ? `<i class="pb"><i style="width:${big.p}%"></i></i><span style="margin:0">${big.e}</span>` : ''}</button>`;
  let h = '';
  if (ls.length && ls.some((l) => periodTime(l.period) && t(l).e > nm)) {
    h += '<h2>Heute</h2>' + ls.map((l) => { const c = mxCover(wHue(l)), p = periodTime(l.period), past = p && tmin(p.e) <= nm; return `<button class="r${past ? ' past' : ''}${l.cancelled ? ' off' : ''}" data-r="/lesson/${td}/${l.period}"><u style="--c:${c};--i:${mxInk(c)}">${l.period + 1}</u><span><b>${esc(wList([wName(l), subName(l.subjectId)]))}</b></span><small>${l.cancelled ? 'entfällt' : esc(wRoom(l))}</small></button>`; }).join('');
  }
  const tasks = sortBy(S.tasks.filter((x) => !x.done), (x) => x.due || '9999', (x) => -(x.prio || 0));
  h += `<h2>Aufgaben${tasks.length ? `<em>${tasks.length}</em>` : ''}</h2>` + (tasks.slice(0, 4).map((x) => `<button class="r" data-r="/tasks"><u>${wIcon(x.prio ? 'flag' : 'circle')}</u><span><b>${esc(x.title)}</b></span>${x.due ? `<small class="${x.due < td ? 'late' : ''}">${relDay(x.due)}</small>` : ''}</button>`).join('') || '<p class="leer">Alles erledigt.</p>');
  const a = sortBy(S.assessments.filter((x) => x.date && x.date >= td && (cat(x.catId) || {}).exam), 'date')[0];
  if (a) { const c = mxCover(classColor(cls(a.classId))); h += `<h2>Nächste Arbeit</h2><button class="r" data-r="/assessment/${a.id}"><u style="--c:${c};--i:${mxInk(c)}">${wIcon('file-text')}</u><span><b>${esc(a.title)}</b>${esc(cName(a.classId))}</span><small>${relDay(a.date)}</small></button>`; }
  W('body').innerHTML = h;
}
function capDay(d) { const x = relDay(d); return x.charAt(0).toUpperCase() + x.slice(1); }

W('open').innerHTML = wIcon('external-link'); W('close').innerHTML = wIcon('x');
const drawPin = () => { const b = W('pin'); b.innerHTML = wIcon(pinned ? 'pin' : 'pin-off'); b.classList.toggle('on', pinned); b.title = pinned ? 'Nicht mehr im Vordergrund' : 'Immer im Vordergrund'; b.setAttribute('aria-label', b.title); };
drawPin();
W('pin').addEventListener('click', () => { pinned = !pinned; drawPin(); Native.call('widgetPin', pinned); });
W('open').addEventListener('click', () => Native.call('openRoute', '/today'));
W('close').addEventListener('click', () => Native.call('widgetClose'));
document.addEventListener('click', (e) => { const r = e.target.closest('[data-r]'); if (r) Native.call('openRoute', r.dataset.r); });
window.addEventListener('message', (e) => { if (e.data && e.data.schulplanRefresh) render(); });
render();
setInterval(render, 30000);
