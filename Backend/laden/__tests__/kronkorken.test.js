// npm test -- laden — Kaufen mit Kronkorken: echter Konten-Speicher und Laden-Speicher im Temp-Ordner, Katalog mit
// eigenen Artikeln. Prüft Katalog-Regeln für preisKk, Abbuchen + Besitz in einem Schritt, „zu wenig“, „schon“,
// Zurückbuchen bei einem Fehler, dass Kronkorken-Artikel nicht über Stripe gehen und dass weder eine entfernte Vergabe
// noch eine Erstattung den gekauften Besitz mitnimmt. Dazu die Route.
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const express = require('express');
const { createLadenStore } = require('../ladenStore');
const { createLadenDienst } = require('../ladenDienst');
const { createLadenRouter } = require('../ladenRoutes');
const { artikelFehler, gueltigeArtikel } = require('../katalog');
const { createKontoStore } = require('../../konto/kontoStore');

const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'laden-kk-test-'));
const offen = []; // Windows löscht offene Datenbanken nicht — erst schließen
test.after(() => {
  for (const s of offen) s.close();
  fs.rmSync(ordner, { recursive: true, force: true });
});
const still = { error() {}, warn() {} };
let nr = 0;

const ARTIKEL = [
  { id: 'pk-kopf-testhut', spiel: 'partykeller', name: { de: 'Testhut', en: 'Test hat' }, text: { de: 't', en: 't' }, preisKk: 150, bild: '/media/laden/pk-kopf-testhut.webp' },
  { id: 'wf-hut-beides', spiel: 'worldflip', name: { de: 'Beides', en: 'Both' }, text: { de: 't', en: 't' }, preisCent: 199, preisKk: 900 },
  { id: 'wf-hut-nurgeld', spiel: 'worldflip', name: { de: 'Geld', en: 'Money' }, text: { de: 't', en: 't' }, preisCent: 199 },
];

function aufbau() {
  nr += 1;
  const kontoStore = createKontoStore({ datei: path.join(ordner, `konten-${nr}.db`), erfolgErlaubt: () => true });
  const store = createLadenStore({ datei: path.join(ordner, `laden-${nr}.db`) });
  offen.push(kontoStore, store);
  const glocke = [];
  const stripeCalls = [];
  const stripe = () => ({ checkout: { sessions: { create: async (p) => { stripeCalls.push(p); return { url: 'https://stripe.test/pay' }; } } } });
  const dienst = createLadenDienst({ store, kontoStore, stripe, melde: async (n) => { glocke.push(n); }, artikel: gueltigeArtikel(ARTIKEL, still), log: still });
  const kontoId = kontoStore.erstelleGast().kontoId;
  const gib = (menge) => kontoStore.verdieneKronkorken(kontoId, { quelle: 'abzeichen', spiel: 'website', menge });
  return { kontoStore, store, dienst, kontoId, gib, glocke, stripeCalls };
}

test('Katalog: preisKk statt oder neben preisCent, im Rahmen; ohne beide ungültig', () => {
  assert.equal(artikelFehler(ARTIKEL[0]), null);
  assert.equal(artikelFehler(ARTIKEL[1]), null);
  assert.equal(artikelFehler({ ...ARTIKEL[0], preisKk: 5 }), 'preis-kk');
  assert.equal(artikelFehler({ ...ARTIKEL[0], preisKk: 12.5 }), 'preis-kk');
  assert.equal(artikelFehler({ ...ARTIKEL[0], preisKk: undefined }), 'preis');
  assert.equal(artikelFehler({ ...ARTIKEL[1], preisCent: 10 }), 'preis');
});

test('Kauf mit Kronkorken: abbuchen, Besitz neu im Inventar, Glocke; zweimal geht nicht; zu wenig sagt, wie viel fehlt', async () => {
  const { kontoStore, store, dienst, kontoId, gib, glocke } = aufbau();
  gib(100);
  assert.deepEqual(dienst.kaufeMitKronkorken({ kontoId, artikelId: 'pk-kopf-testhut' }), { fehler: 'zu-wenig', stand: 100, fehlt: 50 });
  assert.equal(store.besitzt(kontoId, 'pk-kopf-testhut'), false);
  gib(100);
  const r = dienst.kaufeMitKronkorken({ kontoId, artikelId: 'pk-kopf-testhut' });
  assert.equal(r.kronkorken, 50);
  assert.deepEqual(r.mein.besitz, ['pk-kopf-testhut']);
  assert.equal(kontoStore.kronkorkenStand(kontoId), 50);
  assert.equal(kontoStore.kronkorken(kontoId).verlauf[0].ref, 'pk-kopf-testhut');
  // „Neu im Inventar“ zeigt ihn, die Glocke führt in den Partykeller
  assert.deepEqual(dienst.neu(kontoId).kaeufe.map((k) => k.artikelId), ['pk-kopf-testhut']);
  await new Promise((r2) => setImmediate(r2));
  assert.equal(glocke.length, 1);
  assert.equal(glocke[0].url, '/partykeller');
  assert.equal(dienst.kaufeMitKronkorken({ kontoId, artikelId: 'pk-kopf-testhut' }).fehler, 'schon');
  assert.equal(dienst.kaufeMitKronkorken({ kontoId, artikelId: 'wf-hut-nurgeld' }).fehler, 'artikel', 'nur für Geld');
  assert.equal(dienst.kaufeMitKronkorken({ kontoId, artikelId: 'gibts-nicht' }).fehler, 'artikel');
  assert.equal(store.kronkorkenSumme().anzahl, 1);
});

test('Scheitert das Verbuchen, kommen die Kronkorken zurück', () => {
  const { kontoStore, store, dienst, kontoId, gib } = aufbau();
  gib(1000);
  const echt = store.verbucheKronkorkenKauf;
  store.verbucheKronkorkenKauf = () => { throw new Error('Platte voll'); };
  try {
    assert.equal(dienst.kaufeMitKronkorken({ kontoId, artikelId: 'wf-hut-beides' }).fehler, 'server');
  } finally {
    store.verbucheKronkorkenKauf = echt;
  }
  assert.equal(kontoStore.kronkorkenStand(kontoId), 1000);
  assert.equal(kontoStore.kronkorken(kontoId).ausgegeben, 0);
  assert.equal(store.besitzt(kontoId, 'wf-hut-beides'), false);
});

test('Nur-Kronkorken-Artikel gehen nicht über Stripe; Artikel mit beiden Preisen schon', async () => {
  const { dienst, kontoId, stripeCalls } = aufbau();
  assert.deepEqual(await dienst.checkout({ kontoId, typ: 'artikel', artikelId: 'pk-kopf-testhut' }), { fehler: 'nur-kronkorken' });
  assert.ok((await dienst.checkout({ kontoId, typ: 'artikel', artikelId: 'wf-hut-beides' })).url);
  assert.equal(stripeCalls.length, 1);
  assert.deepEqual(dienst.artikel().map((a) => [a.id, a.preisCent, a.preisKk]), [['pk-kopf-testhut', null, 150], ['wf-hut-beides', 199, 900], ['wf-hut-nurgeld', 199, null]]);
});

test('Mit Kronkorken Gekauftes bleibt: Vergabe entfernen, Zahlung erstatten, Konten zusammenführen', () => {
  const { store, dienst, kontoId, gib } = aufbau();
  gib(2000);
  dienst.kaufeMitKronkorken({ kontoId, artikelId: 'wf-hut-beides' });
  // Der Betreiber hatte es zusätzlich vergeben und nimmt die Vergabe zurück
  store.schenke(kontoId, 'wf-hut-beides', 'test');
  assert.equal(store.nimmGeschenk(kontoId, 'wf-hut-beides'), true);
  assert.equal(store.besitzt(kontoId, 'wf-hut-beides'), true);
  // Zusätzlich mit Geld gekauft und erstattet
  store.verbuche({ sessionId: 'cs_1', kontoId, typ: 'artikel', artikelId: 'wf-hut-beides', betragCent: 199, paymentIntent: 'pi_1' });
  assert.ok(store.nimmZurueck('pi_1'));
  assert.equal(store.besitzt(kontoId, 'wf-hut-beides'), true);
  // Zusammenführen: der Kauf zieht mit, eine entfernte Vergabe am Ziel nimmt ihn auch dort nicht mit
  store.zusammenfuehren('kZiel0000000000000', kontoId);
  assert.equal(store.besitzt('kZiel0000000000000', 'wf-hut-beides'), true);
  store.schenke('kZiel0000000000000', 'wf-hut-beides');
  store.nimmGeschenk('kZiel0000000000000', 'wf-hut-beides');
  assert.equal(store.besitzt('kZiel0000000000000', 'wf-hut-beides'), true);
  store.kontoLoeschen('kZiel0000000000000');
  assert.equal(store.kronkorkenSumme().anzahl, 0);
});

test('Route POST /kronkorken/kauf und Katalog mit Regeln', async () => {
  const { dienst, store, kontoId, gib } = aufbau();
  gib(160);
  const app = express();
  app.use(express.json());
  const requireKonto = (req, res, next) => { if (!req.get('x-konto')) return res.status(401).json({}); req.kontoId = req.get('x-konto'); return next(); };
  app.use('/api/laden', createLadenRouter({ dienst, store, optionalKonto: (q, s, n) => n(), requireKonto, log: still }));
  const server = http.createServer(app);
  await new Promise((r) => server.listen(0, r));
  const basis = `http://127.0.0.1:${server.address().port}/api/laden`;
  const kauf = (id, konto = kontoId) => fetch(`${basis}/kronkorken/kauf`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-konto': konto }, body: JSON.stringify({ artikelId: id }) });
  try {
    const katalog = await (await fetch(`${basis}/katalog`)).json();
    assert.equal(katalog.kronkorken.regeln.tagXp, 400);
    assert.equal(katalog.artikel.find((a) => a.id === 'pk-kopf-testhut').preisKk, 150);
    let r = await kauf('wf-hut-beides');
    assert.equal(r.status, 409);
    assert.deepEqual(await r.json(), { error: 'Dafür reichen deine Kronkorken noch nicht.', fehler: 'zu-wenig', stand: 160, fehlt: 740 });
    r = await kauf('pk-kopf-testhut');
    assert.equal(r.status, 200);
    const d = await r.json();
    assert.equal(d.kronkorken, 10);
    assert.deepEqual(d.mein.besitz, ['pk-kopf-testhut']);
    assert.equal((await kauf('pk-kopf-testhut')).status, 409);
    assert.equal((await kauf('gibts-nicht')).status, 404);
    assert.equal((await fetch(`${basis}/kronkorken/kauf`, { method: 'POST' })).status, 401);
  } finally {
    server.close();
  }
});
