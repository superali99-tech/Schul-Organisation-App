#!/usr/bin/env node
/* Lizenzschlüssel für die Schulplan-Schullizenz erzeugen und prüfen.

   Lizenzschlüssel erzeugen (nach Zahlungseingang):
     node tools/lizenz.js neu --privat schulplan-lizenz-PRIVAT.json --schule "Astrid-Lindgren-Schule" --ort "Musterstadt"
     (optional: --nr SP-2026-0001  --datum 2026-12-17)

   Pro-Schlüssel für das Abo Schulplan Pro erzeugen (nach jedem Zahlungseingang, gilt bis zum Ende des bezahlten Zeitraums):
     node tools/lizenz.js pro --privat schulplan-lizenz-PRIVAT.json --name "Anna Muster" --bis 2027-01-31
     (optional: --nr SPP-2026-0001)

   Schlüssel für die App Schulplan Max erzeugen (mit eigenem Zugangspasswort für jede Kundin und jeden Kunden):
     node tools/lizenz.js max --privat schulplan-lizenz-PRIVAT.json --name "Anna Muster" --bis 2027-01-31
     (optional: --passwort "eigenes Passwort"  --nr SPM-2026-0001; ohne --passwort wird ein zufälliges erzeugt)

   Schlüssel prüfen (Schullizenz SPL1-… oder Pro SPP1-…):
     node tools/lizenz.js pruefen SPL1-...

   Neues Schlüsselpaar (nur falls der geheime Schlüssel verloren ging – alte Lizenzschlüssel werden dann ungültig,
   der neue öffentliche Schlüssel muss in app/src/main/assets/www/js/edition.js eingetragen werden):
     node tools/lizenz.js schluesselpaar --privat neuer-schluessel-PRIVAT.json

   Ohne Kommandozeile geht es auch mit tools/lizenz-generator.html (im Browser öffnen). */
'use strict';
const fs = require('fs');
const path = require('path');
const { webcrypto } = require('crypto');
const subtle = webcrypto.subtle;

const arg = (name) => { const i = process.argv.indexOf('--' + name); return i > 0 ? process.argv[i + 1] : ''; };
const b64u = (buf) => Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64u = (s) => Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64');

function publicKeyFromApp() {
  const src = fs.readFileSync(path.join(__dirname, '..', 'app', 'src', 'main', 'assets', 'www', 'js', 'edition.js'), 'utf8');
  const m = /const LICENSE_PUB = (\{[^}]+\});/.exec(src);
  if (!m) throw new Error('Öffentlicher Schlüssel in edition.js nicht gefunden');
  return Function('return ' + m[1])();
}

async function create() {
  const file = arg('privat');
  const school = arg('schule').trim();
  if (!file || !school) throw new Error('Bitte --privat <Datei> und --schule "Name der Schule" angeben');
  const jwk = JSON.parse(fs.readFileSync(file, 'utf8')).privat;
  const key = await subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const date = arg('datum') || new Date().toISOString().slice(0, 10);
  const nr = arg('nr') || `SP-${date.slice(0, 4)}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
  const payload = { v: 1, t: 'schule', s: school, o: arg('ort').trim() || undefined, n: nr, d: date };
  const data = b64u(Buffer.from(JSON.stringify(payload), 'utf8'));
  const sig = await subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, Buffer.from(data, 'utf8'));
  const lic = `SPL1-${data}.${b64u(sig)}`;
  console.log(`\nLizenzschlüssel für ${school}${payload.o ? ' (' + payload.o + ')' : ''} · Nr. ${nr} · ${date}:\n\n${lic}\n`);
  if (!(await verify(lic))) throw new Error('Der Schlüssel passt nicht zum öffentlichen Schlüssel der App – falsche Datei?');
  console.log('✓ Geprüft: Die App wird diesen Schlüssel annehmen.');
}

// Zugangspasswort: im Schlüssel steht nur ein gesalzener Prüfwert (wie maxPassIs in js/edition.js)
async function passCheck(pass) {
  const salt = webcrypto.getRandomValues(new Uint8Array(16));
  const base = await subtle.importKey('raw', Buffer.from(pass, 'utf8'), 'PBKDF2', false, ['deriveBits']);
  return { s: b64u(salt), h: b64u(await subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 210000, hash: 'SHA-256' }, base, 256)) };
}
function randomPass() {
  const abc = 'abcdefghjkmnpqrstuvwxyz23456789';
  return Array.from({ length: 12 }, (_, i) => (i && i % 4 === 0 ? '-' : '') + abc[require('crypto').randomInt(abc.length)]).join('');
}

async function createPro(max) {
  const file = arg('privat');
  const name = arg('name').trim();
  const until = arg('bis').trim();
  if (!file || !name || !/^\d{4}-\d{2}-\d{2}$/.test(until)) throw new Error('Bitte --privat <Datei>, --name "Vor- und Nachname" und --bis JJJJ-MM-TT angeben');
  const jwk = JSON.parse(fs.readFileSync(file, 'utf8')).privat;
  const key = await subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const date = new Date().toISOString().slice(0, 10);
  const nr = arg('nr') || `${max ? 'SPM' : 'SPP'}-${date.slice(0, 4)}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
  const payload = { v: 1, t: 'pro', n: name, no: nr, u: until, d: date };
  const pass = max ? arg('passwort').trim() || randomPass() : '';
  if (max) { payload.p = 'max'; payload.z = await passCheck(pass); }
  const data = b64u(Buffer.from(JSON.stringify(payload), 'utf8'));
  const sig = await subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, Buffer.from(data, 'utf8'));
  const lic = `SPP1-${data}.${b64u(sig)}`;
  console.log(`\n${max ? 'Max' : 'Pro'}-Schlüssel für ${name} · Nr. ${nr} · gültig bis ${until}:\n\n${lic}\n`);
  if (max) console.log(`Zugangspasswort (getrennt vom Schlüssel mitteilen): ${pass}\n`);
  if (!(await verify(lic))) throw new Error('Der Schlüssel passt nicht zum öffentlichen Schlüssel der App – falsche Datei?');
  console.log('✓ Geprüft: Die App wird diesen Schlüssel annehmen.');
}

async function verify(lic) {
  const m = /^SP[LP]1-([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)$/.exec(String(lic || '').replace(/\s+/g, ''));
  if (!m) return null;
  const pub = await subtle.importKey('jwk', publicKeyFromApp(), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  const ok = await subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pub, fromB64u(m[2]), Buffer.from(m[1], 'utf8'));
  return ok ? JSON.parse(fromB64u(m[1]).toString('utf8')) : null;
}

async function keypair() {
  const file = arg('privat');
  if (!file) throw new Error('Bitte --privat <Datei> angeben');
  if (fs.existsSync(file)) throw new Error('Datei existiert schon – bitte nicht überschreiben');
  const kp = await subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const priv = await subtle.exportKey('jwk', kp.privateKey);
  const pub = await subtle.exportKey('jwk', kp.publicKey);
  fs.writeFileSync(file, JSON.stringify({ hinweis: 'GEHEIM – nur damit erzeugst du Lizenzschlüssel. Nicht weitergeben, nicht hochladen.', erstellt: new Date().toISOString(), privat: priv }, null, 2));
  console.log('Geheimer Schlüssel gespeichert in', file);
  console.log('In edition.js eintragen:\nconst LICENSE_PUB = ' + JSON.stringify({ kty: pub.kty, crv: pub.crv, x: pub.x, y: pub.y }).replace(/"(\w+)":/g, '$1: ').replace(/"/g, "'") + ';');
}

(async () => {
  const cmd = process.argv[2];
  if (cmd === 'neu') await create();
  else if (cmd === 'pro') await createPro();
  else if (cmd === 'max') await createPro(true);
  else if (cmd === 'pruefen') { const p = await verify(process.argv[3]); console.log(p ? '✓ Gültig: ' + JSON.stringify(p) : '✗ Ungültig'); process.exitCode = p ? 0 : 1; }
  else if (cmd === 'schluesselpaar') await keypair();
  else console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0]);
})().catch((e) => { console.error('Fehler:', e.message); process.exit(1); });
