// Tests für Royallion (royallion/pfad.js): Arenen auf dem Pfad, Spieler-ID, Verlauf, Serie, Teilen-Text.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ARENA_STUFEN, ARENA_ZAHL, MAX_TROPHAEEN, arenaIndex, arenaSeite, kletterMs, strassenX, merkeTag, serieVon, spielerId, tage, teilText,
} from '../royallion/pfad.js';
import { STUFEN } from '../royallion/stufen.js';
import { erkenneAntwort } from '../royallion/suche.js';

const memory = (init = {}) => {
  const m = new Map(Object.entries(init).map(([k, v]) => [k, JSON.stringify(v)]));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), raw: m };
};

test('Pfad: 24 Arenen von 0 bis 500, aufsteigend; fünf Champion-Antworten reichen bis ganz oben', () => {
  assert.equal(ARENA_STUFEN.length, ARENA_ZAHL);
  assert.equal(ARENA_STUFEN[0], 0);
  assert.equal(ARENA_STUFEN[ARENA_ZAHL - 1], MAX_TROPHAEEN);
  for (let i = 1; i < ARENA_STUFEN.length; i++) assert.ok(ARENA_STUFEN[i] > ARENA_STUFEN[i - 1]);
  assert.equal(arenaIndex(0), 0);
  assert.equal(arenaIndex(-5), 0);
  assert.equal(arenaIndex(ARENA_STUFEN[5]), 5);
  assert.equal(arenaIndex(ARENA_STUFEN[5] - 1), 4);
  assert.equal(arenaIndex(5 * STUFEN.champion.punkte), ARENA_ZAHL - 1);
  assert.equal(arenaIndex(9999), ARENA_ZAHL - 1);
  // eine gewöhnliche Antwort kommt nicht über die zweite Arena hinaus, eine Champion-Antwort über mehrere
  assert.ok(arenaIndex(STUFEN.common.punkte) <= 1);
  assert.ok(arenaIndex(STUFEN.champion.punkte) >= 4);
});

test('Klettern: seltener dauert länger, 0 Punkte gar nicht, höchstens 2 Sekunden', () => {
  assert.equal(kletterMs(0), 0);
  assert.ok(kletterMs(STUFEN.champion.punkte) > kletterMs(STUFEN.common.punkte));
  assert.ok(kletterMs(1000) <= 2000);
});

test('Spieler-ID: einmal gezogen, danach dieselbe; passt zum Muster des Servers', () => {
  const s = memory();
  const a = spielerId(s);
  assert.match(a, /^[a-z0-9-]{8,40}$/i);
  assert.equal(spielerId(s), a);
  // kaputter Speicher → neue ID statt Absturz
  const kaputt = { getItem: () => '{nope', setItem: () => {} };
  assert.match(spielerId(kaputt), /^[a-z0-9-]{8,40}$/i);
});

test('Verlauf: Stand vom Server merken, ID bleibt erhalten', () => {
  const s = memory();
  const id = spielerId(s);
  merkeTag({ tag: '2026-12-04', antworten: [{ stufe: 'rare', punkte: 25 }], gesamt: 25, fertig: false }, s);
  assert.equal(tage(s)['2026-12-04'].fertig, false);
  merkeTag({
    tag: '2026-12-04',
    antworten: ['rare', 'common', 'none', 'epic', 'champion'].map((stufe) => ({ stufe, punkte: STUFEN[stufe].punkte })),
    gesamt: 185,
    fertig: true,
  }, s);
  assert.deepEqual(tage(s)['2026-12-04'], { stufen: ['rare', 'common', 'none', 'epic', 'champion'], gesamt: 185, fertig: true });
  assert.equal(spielerId(s), id);
  // Unsinn wird nicht gespeichert
  merkeTag(null, s);
  merkeTag({ tag: '2026-12-05' }, s);
  assert.deepEqual(Object.keys(tage(s)), ['2026-12-04']);
});

test('Serie: reißt erst nach einem ganzen fehlenden Tag, beste Serie aus dem Verlauf', () => {
  const f = { fertig: true };
  const alle = {
    '2026-11-20': f, '2026-11-21': f, '2026-11-22': f, '2026-11-23': f,
    '2026-11-30': { fertig: false },
    '2026-12-01': f, '2026-12-02': f, '2026-12-03': f,
  };
  assert.deepEqual(serieVon(alle, '2026-12-04'), { aktuell: 3, beste: 4 });
  assert.deepEqual(serieVon({ ...alle, '2026-12-04': f }, '2026-12-04'), { aktuell: 4, beste: 4 });
  assert.deepEqual(serieVon({ ...alle, '2026-12-04': { fertig: false } }, '2026-12-04'), { aktuell: 3, beste: 4 });
  assert.deepEqual(serieVon(alle, '2026-12-06'), { aktuell: 0, beste: 4 });
  assert.deepEqual(serieVon({}, '2026-12-04'), { aktuell: 0, beste: 0 });
});

test('Erkennen: ganzer Name, Schreibweisen, Kürzel, eindeutiges Wort — Satzzeichen und Groß/klein egal', () => {
  const karten = [
    { id: 'golden-knight', name: 'Golden Knight' }, { id: 'knight', name: 'Knight' }, { id: 'mega-knight', name: 'Mega Knight' },
    { id: 'hog-rider', name: 'Hog Rider' }, { id: 'royal-hogs', name: 'Royal Hogs' }, { id: 'pekka', name: 'P.E.K.K.A' },
    { id: 'mini-pekka', name: 'Mini P.E.K.K.A' }, { id: 'the-log', name: 'The Log' }, { id: 'x-bow', name: 'X-Bow' },
    { id: 'ram-rider', name: 'Ram Rider' },
  ];
  const id = (q, l = karten) => erkenneAntwort(q, l)?.id;
  assert.equal(id('Knight'), 'knight');
  assert.equal(id('golden knight'), 'golden-knight');
  assert.equal(id('pekka'), 'pekka');
  assert.equal(id('p.e.k.k.a'), 'pekka');
  assert.equal(id('xbow'), 'x-bow');
  // Kürzel aus dem Spiel
  assert.equal(id('mk'), 'mega-knight');
  assert.equal(id('hog'), 'hog-rider');
  assert.equal(id('log'), 'the-log');
  // ein ganzes Wort ab vier Buchstaben, nur wenn es eindeutig ist
  assert.equal(id('golden'), 'golden-knight');
  assert.deepEqual(erkenneAntwort('rider', karten), { mehrdeutig: true }, 'Hog Rider oder Ram Rider');
  // leer
  assert.equal(erkenneAntwort('', karten), null);
  assert.equal(erkenneAntwort('  ', karten), null);
  // weitere Schreibweisen und der deutsche Name zählen wie der Name
  const arenen = [
    { id: 'royal-arena', name: 'Royal Arena', alias: ['Arena 7'] }, { id: 'jungle-arena', name: 'Jungle Arena', alias: ['Arena 9'] },
    { id: 'little-princes-tavern', name: 'Little Prince’s Tavern', alias: ['Arena 31'] },
  ];
  assert.equal(id('arena 7', arenen), 'royal-arena');
  assert.equal(id('tavern', arenen), 'little-princes-tavern');
  assert.equal(id('little princes tavern', arenen), 'little-princes-tavern');
  const orte = [{ id: 'cologne', name: 'Cologne', de: 'Köln' }, { id: 'tokyo', name: 'Tokyo', de: 'Tokio', alias: ['Chiba'] }];
  assert.equal(id('köln', orte), 'cologne');
  assert.equal(id('Koeln', orte), 'cologne', 'oe statt ö ist ein kleiner Tippfehler');
  assert.equal(id('cologne', orte), 'cologne');
  assert.equal(id('chiba', orte), 'tokyo');
});

test('Erkennen aus dem Gedächtnis: Anfänge reichen nicht, kleine Tippfehler schon', () => {
  // Nutzer-Rückmeldung Dez. 2026: keine Vorschläge beim Schreiben, sonst zu einfach — „mo“ darf nichts finden
  const profis = [
    { id: 'mohamed-light', name: 'Mohamed Light' }, { id: 'rubizalez', name: 'RUBIZALEZ', alias: ['RUBEN'] },
    { id: 'morten', name: 'Morten' }, { id: 'morrislin', name: 'MorrisLin' }, { id: 'elmollejas', name: 'ElMollejas' },
    { id: 'surgical-goblin', name: 'Surgical Goblin' },
  ];
  const r = (q) => erkenneAntwort(q, profis);
  for (const q of ['m', 'mo', 'moh', 'mor', 'ml', 'sg', 'surg']) assert.deepEqual(r(q), { unbekannt: true }, q);
  assert.equal(r('Mohamed Light').id, 'mohamed-light');
  assert.equal(r('mohamedlight').id, 'mohamed-light');
  assert.equal(r('Mohamed').id, 'mohamed-light', 'ganzes, eindeutiges Wort');
  assert.equal(r('ruben').id, 'rubizalez', 'früherer Name');
  assert.equal(r('mollejas').id, 'elmollejas', 'Binnen-Großbuchstabe trennt Wörter');
  // Tippfehler: ab 5 Buchstaben einer, ab 9 zwei; vertauschte Nachbarn zählen als einer
  assert.equal(r('mohamad').id, 'mohamed-light');
  assert.equal(r('mhoamed').id, 'mohamed-light');
  assert.equal(r('mohamad lihgt').id, 'mohamed-light');
  assert.equal(r('srugical').id, 'surgical-goblin');
  assert.deepEqual(r('mortan morrislin'), { unbekannt: true });
  // Tippfehler am ganzen Namen schlägt den am Einzelwort: „Knigth“ ist Knight, nicht Mega Knight
  const karten = [{ id: 'knight', name: 'Knight' }, { id: 'mega-knight', name: 'Mega Knight' }, { id: 'golden-knight', name: 'Golden Knight' }];
  assert.equal(erkenneAntwort('Knigth', karten).id, 'knight');
});

test('Teilen: Datum je Sprache, ein Zeichen je Frage, Trophäen, Arena, Serie ab zwei Tagen', () => {
  const de = teilText({
    tag: '2026-12-04', stufen: ['common', 'rare', 'epic', 'legendary', 'champion'], gesamt: 260, arena: 'Jungle Arena',
    serie: 3, lang: 'de', url: 'vnmvalentin.de/royallion',
  });
  assert.equal(de, 'Royallion 04.12.2026\n🟦🟧🟪🌈👑\n🏆 260/500 · Jungle Arena · 3 Tage in Folge\nvnmvalentin.de/royallion');
  const en = teilText({ tag: '2026-12-04', stufen: ['invalid', 'none'], gesamt: 0, arena: '', serie: 1, lang: 'en', url: 'x' });
  assert.equal(en, 'Royallion 2026-12-04\n⬛⬛⬜⬜⬜\n🏆 0/500\nx');
});

test('Straße: schwingt an jeder Arena zu ihr hin, dazwischen weich, außerhalb gerade', () => {
  assert.equal(arenaSeite(0), -1);
  assert.equal(arenaSeite(1), 1);
  ARENA_STUFEN.forEach((min, i) => assert.equal(strassenX(min, 80), arenaSeite(i) * 80, `Arena ${i}`));
  // genau zwischen zwei Arenen in der Mitte, sonst nie weiter draußen als a
  assert.ok(Math.abs(strassenX((ARENA_STUFEN[0] + ARENA_STUFEN[1]) / 2, 80)) < 1e-9);
  for (let p = -50; p <= MAX_TROPHAEEN + 80; p += 0.5) assert.ok(Math.abs(strassenX(p, 80)) <= 80 + 1e-9);
  assert.equal(strassenX(-40, 80), -80);
  assert.equal(strassenX(MAX_TROPHAEEN + 60, 80), arenaSeite(ARENA_ZAHL - 1) * 80);
  assert.equal(strassenX(NaN, 80), -80);
});
