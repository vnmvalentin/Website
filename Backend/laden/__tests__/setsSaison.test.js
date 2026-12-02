// npm test -- laden — Runde 53 (29.11.2026): Sets für Kronkorken (nur fehlende Stücke, mit Rabatt, ganz oder gar
// nicht, ein Eintrag im Verlauf), Saison-Stücke (nur in ihrer Zeit kaufbar, für Kronkorken wie für Geld) und das
// Kennzeichen „im VIP-Pass enthalten“ im Katalog. Echte Speicher im Temp-Ordner, eigene Artikel und Sets.
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createLadenStore } = require('../ladenStore');
const { createLadenDienst } = require('../ladenDienst');
const { artikelFehler, gueltigeArtikel, gueltigeSets, saisonOffen, setPreis, heuteTag } = require('../katalog');
const { PK_SETS, PARTYKELLER_ARTIKEL } = require('../katalogPartykeller');
const { createKontoStore } = require('../../konto/kontoStore');

const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'laden-set-test-'));
const offen = [];
test.after(() => {
  for (const s of offen) s.close();
  fs.rmSync(ordner, { recursive: true, force: true });
});
const still = { error() {}, warn() {} };
let nr = 0;

const a = (id, preisKk, mehr = {}) => ({ id, spiel: 'partykeller', name: { de: id, en: id }, text: { de: 't', en: 't' }, preisKk, ...mehr });
const ARTIKEL = [
  a('pk-test-eins', 400),
  a('pk-test-zwei', 300),
  a('pk-test-drei', 300, { preisCent: 99, vip: true }),
  a('pk-test-winter', 500, { preisCent: 149, vip: true, saison: { von: '12-01', bis: '01-06' } }),
];
const SETS = [
  { id: 'pk-set-test', name: { de: 'Testset', en: 'Test set' }, teile: ['pk-test-eins', 'pk-test-zwei', 'pk-test-drei'], rabatt: 0.25 },
  { id: 'pk-set-winter', name: { de: 'Winter', en: 'Winter' }, teile: ['pk-test-eins', 'pk-test-winter'], rabatt: 0.1 },
];
// 15. Juli bzw. 20. Dezember, mittags deutscher Zeit
const SOMMER = Date.UTC(2026, 6, 15, 10);
const WINTER = Date.UTC(2026, 11, 20, 11);

function aufbau(jetzt = SOMMER) {
  nr += 1;
  const kontoStore = createKontoStore({ datei: path.join(ordner, `konten-${nr}.db`), erfolgErlaubt: () => true });
  const store = createLadenStore({ datei: path.join(ordner, `laden-${nr}.db`) });
  offen.push(kontoStore, store);
  const glocke = [];
  const stripe = () => ({ checkout: { sessions: { create: async () => ({ url: 'https://stripe.test/pay' }) } } });
  const uhr = { t: jetzt };
  const dienst = createLadenDienst({ store, kontoStore, stripe, melde: async (n) => { glocke.push(n); }, artikel: gueltigeArtikel(ARTIKEL, still), sets: SETS, now: () => uhr.t, log: still });
  const kontoId = kontoStore.erstelleGast().kontoId;
  const gib = (menge) => kontoStore.verdieneKronkorken(kontoId, { quelle: 'abzeichen', spiel: 'website', menge });
  return { kontoStore, store, dienst, kontoId, gib, glocke, uhr };
}

test('Katalog: vip nur true, Saison im Format MM-TT; Saison über den Jahreswechsel', () => {
  assert.equal(artikelFehler(ARTIKEL[3]), null);
  assert.equal(artikelFehler({ ...ARTIKEL[2], vip: 'ja' }), 'vip');
  assert.equal(artikelFehler({ ...ARTIKEL[3], saison: { von: '13-01', bis: '01-06' } }), 'saison');
  assert.equal(artikelFehler({ ...ARTIKEL[3], saison: { von: '12-1', bis: '01-06' } }), 'saison');
  assert.equal(heuteTag(WINTER), '12-20');
  assert.equal(saisonOffen(ARTIKEL[3], WINTER), true);
  assert.equal(saisonOffen(ARTIKEL[3], Date.UTC(2027, 0, 6, 12)), true, 'bis einschließlich 6. Januar');
  assert.equal(saisonOffen(ARTIKEL[3], Date.UTC(2027, 0, 7, 12)), false);
  assert.equal(saisonOffen(ARTIKEL[3], SOMMER), false);
  // 30.11., 23:30 UTC ist in Berlin schon der 1.12.
  assert.equal(saisonOffen(ARTIKEL[3], Date.UTC(2026, 10, 30, 23, 30)), true, 'deutsche Zeit');
  assert.equal(saisonOffen(ARTIKEL[0], SOMMER), true, 'ohne Saison immer');
  assert.equal(saisonOffen({ saison: { von: '10-15', bis: '11-01' } }, Date.UTC(2026, 9, 31, 12)), true);
});

test('Sets prüfen: Stücke da und für Kronkorken, Rabatt bis 50 %, mindestens zwei Stücke; die echten Sets sind gültig', () => {
  const art = gueltigeArtikel(ARTIKEL, still);
  assert.equal(gueltigeSets(SETS, art, still).length, 2);
  assert.equal(gueltigeSets([{ ...SETS[0], rabatt: 0.6 }], art, still).length, 0);
  assert.equal(gueltigeSets([{ ...SETS[0], teile: ['pk-test-eins'] }], art, still).length, 0);
  assert.equal(gueltigeSets([{ ...SETS[0], teile: ['pk-test-eins', 'gibts-nicht'] }], art, still).length, 0);
  assert.equal(gueltigeSets([{ ...SETS[0], id: 'pk-test-eins' }], art, still).length, 0, 'ID schon ein Artikel');
  // der echte Katalog
  const echt = gueltigeArtikel(undefined, still);
  assert.equal(gueltigeSets(PK_SETS, echt, still).length, PK_SETS.length, 'alle Sets im Katalog gültig');
  for (const s of PK_SETS) for (const id of s.teile) assert.ok(PARTYKELLER_ARTIKEL.some((x) => x.id === id), `${s.id}: ${id}`);
  // Preis: (400 + 300 + 300) × 0,75 = 750; wer eins hat, zahlt (300 + 300) × 0,75 = 450
  const von = new Map(art.map((x) => [x.id, x]));
  assert.equal(setPreis(SETS[0], von).preis, 750);
  assert.deepEqual(setPreis(SETS[0], von, new Set(['pk-test-eins'])), { fehlen: ['pk-test-zwei', 'pk-test-drei'], summe: 600, preis: 450 });
});

test('Set kaufen: nur das Fehlende mit Rabatt, eine Abbuchung, jedes Stück im Besitz; zu wenig, schon, Saison', async () => {
  const { kontoStore, store, dienst, kontoId, gib, glocke } = aufbau();
  gib(1000);
  assert.equal(dienst.kaufeMitKronkorken({ kontoId, artikelId: 'pk-test-eins' }).kronkorken, 600);
  const r = dienst.kaufeSetMitKronkorken({ kontoId, setId: 'pk-set-test' });
  assert.equal(r.preis, 450);
  assert.equal(r.kronkorken, 150);
  assert.deepEqual(r.neu, ['pk-test-zwei', 'pk-test-drei']);
  assert.deepEqual([...r.mein.besitz].sort(), ['pk-test-drei', 'pk-test-eins', 'pk-test-zwei']);
  // ein Eintrag im Verlauf für das Set, Anteile in laden.db zusammen = Preis
  const verlauf = kontoStore.kronkorken(kontoId).verlauf;
  assert.equal(verlauf.filter((v) => v.ref === 'pk-set-test').length, 1);
  assert.equal(store.kronkorkenSumme().kk, 400 + 450);
  await new Promise((x) => setImmediate(x));
  assert.equal(glocke.at(-1).url, '/partykeller');
  assert.equal(dienst.kaufeSetMitKronkorken({ kontoId, setId: 'pk-set-test' }).fehler, 'schon');
  assert.equal(dienst.kaufeSetMitKronkorken({ kontoId, setId: 'gibts-nicht' }).fehler, 'set');
  // zu wenig: nichts abgebucht, nichts im Besitz
  const z = aufbau();
  z.gib(100);
  assert.deepEqual(z.dienst.kaufeSetMitKronkorken({ kontoId: z.kontoId, setId: 'pk-set-test' }), { fehler: 'zu-wenig', stand: 100, fehlt: 650 });
  assert.deepEqual(z.store.besitz(z.kontoId), []);
  // Winterset im Sommer nicht (ein Stück außerhalb seiner Zeit), im Winter schon
  const w = aufbau();
  w.gib(5000);
  assert.equal(w.dienst.kaufeSetMitKronkorken({ kontoId: w.kontoId, setId: 'pk-set-winter' }).fehler, 'saison');
  w.uhr.t = WINTER;
  assert.equal(w.dienst.kaufeSetMitKronkorken({ kontoId: w.kontoId, setId: 'pk-set-winter' }).preis, Math.floor(900 * 0.9));
});

test('Scheitert das Verbuchen eines Sets, ist nichts abgebucht und nichts im Besitz', () => {
  const { kontoStore, store, dienst, kontoId, gib } = aufbau();
  gib(2000);
  const echt = store.verbucheSetKauf;
  store.verbucheSetKauf = () => { throw new Error('Platte voll'); };
  assert.equal(dienst.kaufeSetMitKronkorken({ kontoId, setId: 'pk-set-test' }).fehler, 'server');
  store.verbucheSetKauf = echt;
  assert.equal(kontoStore.kronkorkenStand(kontoId), 2000);
  assert.deepEqual(store.besitz(kontoId), []);
});

test('Saison-Stück: außerhalb seiner Zeit weder für Kronkorken noch für Geld; Besitz bleibt; Katalog zeigt vip und Saison', async () => {
  const { dienst, kontoId, gib, uhr } = aufbau(SOMMER);
  gib(2000);
  assert.equal(dienst.kaufeMitKronkorken({ kontoId, artikelId: 'pk-test-winter' }).fehler, 'saison');
  assert.equal((await dienst.checkout({ kontoId, typ: 'artikel', artikelId: 'pk-test-winter' })).fehler, 'saison');
  const kat = new Map(dienst.artikel().map((x) => [x.id, x]));
  assert.deepEqual(kat.get('pk-test-winter').saison, { von: '12-01', bis: '01-06', offen: false });
  assert.equal(kat.get('pk-test-winter').vip, true);
  assert.equal(kat.get('pk-test-eins').vip, false);
  assert.equal(kat.get('pk-test-eins').saison, null);
  uhr.t = WINTER;
  assert.equal(dienst.kaufeMitKronkorken({ kontoId, artikelId: 'pk-test-winter' }).kronkorken, 1500);
  assert.equal(new Map(dienst.artikel().map((x) => [x.id, x])).get('pk-test-winter').saison.offen, true);
  // Geldkauf eines Stücks mit beiden Preisen geht über die Bezahlseite
  assert.deepEqual(await dienst.checkout({ kontoId, typ: 'artikel', artikelId: 'pk-test-drei' }), { url: 'https://stripe.test/pay' });
  assert.deepEqual(dienst.sets().map((s) => s.id), ['pk-set-test', 'pk-set-winter']);
});
