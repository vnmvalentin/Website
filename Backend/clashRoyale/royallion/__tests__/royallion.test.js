// Royallion (Tagesspiel): Fragen, Fragen des Tages, Seltenheit, Ablauf über die Routen. Nie gegen Backend/data —
// Speicher im Arbeitsspeicher, Meta-Daten als Attrappe (die echte Scout-Datenbank darf hier nicht geöffnet werden).
process.env.CR_ROYALLION_DB = ':memory:';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const express = require('express');

const meta = require('../meta');
meta._setMetaQuelle(() => null);

const { FRAGEN, FRAGE_BY_ID, artVon, gueltigeIds, moeglicheIds, spielbareFragen, MIN_ANTWORTEN, FACTS } = require('../fragen');
const { ARTEN, auswahlVon } = require('../arten');
const { rangliste, werte, STUFEN, SCHAETZUNG_BIS } = require('../seltenheit');
const { fragenFuerTag, FRAGEN_JE_TAG, verwandt } = require('../tagesfragen');
const speicher = require('../speicher');
const { createRoyallionRouter } = require('../routes');

test.after(() => speicher.close());

test('Fragen: jede hat genug gültige Antworten, Texte auf Deutsch und Englisch, IDs eindeutig', () => {
  assert.equal(spielbareFragen().length, FRAGEN.length);
  assert.equal(new Set(FRAGEN.map((f) => f.id)).size, FRAGEN.length);
  for (const f of FRAGEN) {
    assert.ok(gueltigeIds(f).length >= MIN_ANTWORTEN, `${f.id}: zu wenige Antworten`);
    assert.ok(f.text.de && f.text.en, `${f.id}: Text fehlt`);
  }
  assert.ok(gueltigeIds(FRAGE_BY_ID.get('win')).includes('hog-rider'));
  assert.ok(!gueltigeIds(FRAGE_BY_ID.get('five')).includes('mortar'));
});

test('Antworten stimmen mit dem Spiel (Rückmeldung Dez. 2026: Evo-Spiegel fehlte)', () => {
  const gilt = (frage, karte) => gueltigeIds(FRAGE_BY_ID.get(frage)).includes(karte);
  // Evolution aus der offiziellen Kartenliste
  for (const k of ['mirror', 'giant', 'elite-barbarians', 'electro-giant', 'knight', 'skeletons']) assert.ok(gilt('evo', k), `evo: ${k}`);
  assert.ok(!gilt('evo', 'hog-rider'));
  // mehrere Einheiten nach Wiki-Anzahl, Flächenschaden auch bei Zaubern, Ballon ist mittel schnell
  assert.ok(gilt('swarm', 'archers'));
  assert.ok(gilt('splash', 'poison'));
  assert.ok(!gilt('slow', 'balloon'));
  assert.ok(gilt('slow', 'golem'));
});

test('Antworten jenseits der Karten: Listen sauber, Suche verrät nichts, Vorwissen ohne Meta-Daten', () => {
  for (const [art, liste] of Object.entries(ARTEN)) {
    assert.ok(liste.length >= MIN_ANTWORTEN, `${art}: zu kurz`);
    assert.equal(new Set(liste.map((e) => e.id)).size, liste.length, `${art}: IDs doppelt`);
    for (const e of liste) {
      assert.match(e.id, /^[a-z0-9-]+$/, `${art}: ID ${e.id}`);
      assert.ok(e.name, `${art}: ${e.id} ohne Namen`);
      assert.ok(e.bekannt > 0 && e.bekannt <= 1, `${art}: ${e.id} bekannt`);
    }
    // Die Suche bekommt nur Name und Schreibweisen, keine Merkmale (verrieten, was passt)
    for (const e of auswahlVon(art)) assert.deepEqual(Object.keys(e).filter((k) => !['id', 'name', 'de', 'alias'].includes(k)), []);
    assert.equal(auswahlVon(art).length, liste.length, `${art}: nichts fehlt`);
  }
  // jede Art kommt in mindestens einer Frage vor, jede Nicht-Karten-Frage hat auch falsche Antworten oder ist bewusst „alle“
  for (const art of Object.keys(ARTEN)) assert.ok(FRAGEN.some((f) => artVon(f) === art), `${art}: keine Frage`);
  const a5 = gueltigeIds(FRAGE_BY_ID.get('arena5000'));
  assert.ok(a5.includes('miners-mine') && a5.includes('spirit-square'));
  assert.ok(!a5.includes('serenity-peak') && !a5.includes('goblin-stadium'));
  assert.ok(moeglicheIds(FRAGE_BY_ID.get('arena5000')).has('goblin-stadium'), 'Unpassendes lässt sich nennen');
  assert.ok(!moeglicheIds(FRAGE_BY_ID.get('arena')).has('hog-rider'));
  // Vorwissen: frühe Arenen bekannter als späte, Meta-Daten der Karten zählen hier nicht
  const f = FRAGE_BY_ID.get('arena');
  const r = rangliste(f, gueltigeIds(f), FACTS, new Map(), new Map([['goblin-stadium', 0.9]]));
  assert.equal(r.liste[0].id, 'goblin-stadium');
  assert.ok(r.je.get('goblin-stadium').anteil > r.je.get('spirit-square').anteil);
  assert.equal(r.liste.length, 32);
});

test('Turnierorte und Creator: Belege aus den Daten, großzügig knapp unter der Schwelle', () => {
  const gilt = (frage, id) => gueltigeIds(FRAGE_BY_ID.get(frage)).includes(id);
  // offizielle Turniere vor Ort (Liquipedia): Weltfinals und Ligen ja, fremde Veranstalter nein
  for (const o of ['helsinki', 'atlanta', 'london', 'tokyo', 'seoul', 'cologne']) assert.ok(gilt('ort', o), `ort: ${o}`);
  for (const o of ['paris', 'madrid', 'berlin', 'jakarta']) assert.ok(!gilt('ort', o), `ort: ${o} ist nicht offiziell`);
  // Tokio: Makuhari Messe liegt in Chiba, beides findet die Suche (alias)
  const tokio = auswahlVon('ort').find((e) => e.id === 'tokyo');
  assert.equal(tokio.de, 'Tokio');
  assert.ok(tokio.alias.includes('Chiba'));
  // Creator: Twitch-Follower ab 250.000 (knapp darunter zählt), YouTube ab 1 Mio., Sprache
  assert.ok(gilt('creatortwitch', 'bigspin'));
  assert.ok(gilt('creatortwitch', 'bale'), '237.000 ist knapp unter 250.000 und zählt');
  assert.ok(!gilt('creatortwitch', 'mohamed-light'));
  assert.ok(!gilt('creatortwitch', 'orange-juice-gaming'), 'ohne Twitch-Zahl kein Streamer-Treffer');
  assert.ok(gilt('creatoryoutube', 'alvaro845'));
  assert.ok(!gilt('creatoryoutube', 'yosoyrick'));
  assert.ok(gilt('creatorde', 'morten') && gilt('creatorde', 'bigspin'));
  assert.ok(!gilt('creatorde', 'beniju'));
  assert.ok(gilt('creatores', 'beniju'));
  // Große Streamer, die mit Clash Royale bekannt wurden oder es regelmäßig spielen, zählen auch (Nutzer-Rückmeldung
  // Dez. 2026: „jemand wie Trymacs sollte auch als Clash-Royale-Streamer zählen“)
  for (const f of ['creator', 'creatortwitch', 'creatoryoutube', 'creatorde']) assert.ok(gilt(f, 'trymacs'), `Trymacs: ${f}`);
  assert.ok(gilt('creatores', 'thegrefg') && gilt('creatortwitch', 'thegrefg'));
  assert.ok(gilt('creatorde', 'tobi-spirithawk'));
  // Vorwissen: große Kanäle bekannter als kleine
  const f = FRAGE_BY_ID.get('creator');
  const r = rangliste(f, gueltigeIds(f), FACTS);
  assert.ok(r.je.get('jynxzi').anteil > r.je.get('ruusskov').anteil);
});

test('Profis und Teams (Liquipedia): Weltmeister samt Siegerteams, Länder, kaum Bekannte sind selten', () => {
  const gilt = (frage, id) => gueltigeIds(FRAGE_BY_ID.get(frage)).includes(id);
  // Einzel-Weltmeister und die Kader der Siegerteams 2018 (Nova), 2019 (Liquid), 2020 (Queso)
  const wm = gueltigeIds(FRAGE_BY_ID.get('weltmeister'));
  for (const s of ['mohamed-light', 'mugi', 'sergioramos', 'lciop', 'surgical-goblin', 'beniju', 'rubizalez']) assert.ok(wm.includes(s), `weltmeister: ${s}`);
  assert.equal(wm.length, 15);
  assert.ok(!gilt('weltmeister', 'morten'), 'Morten war zweimal Zweiter');
  assert.ok(gilt('weltfinale3', 'morten') && gilt('weltfinale', 'morten'));
  assert.ok(gilt('profide', 'morten') && !gilt('profide', 'beniju'));
  assert.ok(gilt('profies', 'beniju'));
  assert.ok(gilt('weltmeister', 'egor'), 'Egór, Suche findet ihn auch als Egor');
  // Suche: frühere Namen und Schreibweisen
  const ruben = auswahlVon('spieler').find((e) => e.id === 'rubizalez');
  assert.ok(ruben.alias.includes('RUBEN'));
  assert.ok(gilt('team', 'team-liquid'));
  // Vorwissen geschärft: ein kaum bekannter Weltfinal-Spieler ist ohne Antworten mindestens legendär, der bekannteste gewöhnlich
  const f = FRAGE_BY_ID.get('weltfinale');
  const r = rangliste(f, gueltigeIds(f), FACTS);
  assert.equal(r.je.get('mohamed-light').stufe, 'common');
  assert.ok(['legendary', 'champion'].includes(r.liste[r.liste.length - 1].stufe));
});

test('Fragen des Tages: fünf verschiedene, für alle gleich, innerhalb eines Blocks keine Wiederholung', () => {
  const a = fragenFuerTag('2026-12-04');
  assert.equal(a.length, FRAGEN_JE_TAG);
  assert.equal(new Set(a).size, FRAGEN_JE_TAG);
  assert.deepEqual(fragenFuerTag('2026-12-04'), a);
  // n Fragen → Blöcke zu ⌊n/5⌋ Tagen; innerhalb eines Blocks keine Frage doppelt
  const tageJeBlock = Math.floor(FRAGEN.length / FRAGEN_JE_TAG);
  const start = Date.UTC(2026, 0, 1);
  const tag = (n) => new Date(start + n * 86400000).toISOString().slice(0, 10);
  for (const b of [0, 3, 50]) {
    const ids = [];
    for (let i = 0; i < tageJeBlock; i++) ids.push(...fragenFuerTag(tag(b * tageJeBlock + i)));
    assert.equal(new Set(ids).size, ids.length, `Block ${b} wiederholt eine Frage`);
  }
  // auch vor dem Startdatum gültig
  assert.equal(new Set(fragenFuerTag('2025-06-01')).size, FRAGEN_JE_TAG);
});

test('Fragen des Tages: nie zwei verwandte Fragen an einem Tag', () => {
  // das Beispiel aus der Rückmeldung (2 Elixier / höchstens 3) und offensichtlich Verwandtes
  assert.ok(verwandt('cheap', 'three'));
  assert.ok(verwandt('melee', 'ranged'));
  assert.ok(verwandt('legendary', 'legendarytroop'));
  assert.ok(!verwandt('air', 'female'));
  assert.ok(verwandt('arena', 'arena5000'));
  assert.ok(verwandt('creator', 'creatorde'));
  assert.ok(!verwandt('arena', 'win'));
  const start = Date.UTC(2026, 0, 1);
  for (let n = -10; n < 400; n++) {
    const tag = new Date(start + n * 86400000).toISOString().slice(0, 10);
    const ids = fragenFuerTag(tag);
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) assert.ok(!verwandt(ids[i], ids[j]), `${tag}: ${ids[i]} + ${ids[j]}`);
    }
  }
});

test('Seltenheit: Vorwissen ohne Stimmen, Gleichstand gleiche Stufe, Stimmen machen eine Karte gewöhnlich', () => {
  const frage = FRAGE_BY_ID.get('win');
  const ids = gueltigeIds(frage);
  const leer = rangliste(frage, ids, FACTS);
  assert.equal(leer.schaetzung, true);
  assert.equal(leer.je.get('hog-rider').stufe, 'common');
  assert.deepEqual(new Set(leer.liste.map((e) => e.stufe)), new Set(STUFEN.map((s) => s.id)));
  // eine seltene Karte wird nach vielen Nennungen gewöhnlich
  const selten = leer.liste[leer.liste.length - 1].id;
  const viel = rangliste(frage, ids, FACTS, new Map([[selten, 500]]));
  assert.equal(viel.je.get(selten).stufe, 'common');
  assert.equal(viel.schaetzung, 500 < SCHAETZUNG_BIS);
  // gleich bekannt (drei gewöhnliche Karten von 2016) → alle gleich gewertet
  const gleich = rangliste({ id: 'x' }, ['knight', 'archers', 'minions'], { knight: { released: 2016 }, archers: { released: 2016 }, minions: { released: 2016 } });
  assert.equal(new Set(gleich.liste.map((e) => e.stufe)).size, 1);
  assert.deepEqual(werte(leer, null), { stufe: 'none', punkte: 0, anteil: null });
  assert.equal(werte(leer, 'zap').stufe, 'invalid');
});

test('Meta-Daten der Stats-Seiten werden zu Karten-IDs, eine kaputte Quelle schadet nicht', () => {
  meta._setMetaQuelle(() => ({ cards: [{ name: 'Hog Rider', usage: 0.3 }, { name: 'Mini P.E.K.K.A', usage: 0.1 }, { name: 'Gibtsnicht', usage: 0.2 }] }));
  const m = meta.metaNutzung();
  assert.equal(m.get('hog-rider'), 0.3);
  assert.equal(m.get('mini-pekka'), 0.1);
  assert.equal(m.size, 2);
  meta._setMetaQuelle(() => { throw new Error('kaputt'); });
  assert.equal(meta.metaNutzung(), null);
  meta._setMetaQuelle(() => null);
});

async function mitServer({ login = null, jetzt = () => new Date('2026-12-04T10:00:00Z') } = {}, fn) {
  const app = express();
  const optional = (req, res, next) => { if (login) Object.assign(req, { twitchId: login.id, twitchLogin: login.name }); next(); };
  app.use('/r', createRoyallionRouter({ optionalAuth: optional, now: jetzt, STREAMER_TWITCH_ID: '99' }));
  const server = http.createServer(app);
  await new Promise((r) => { server.listen(0, '127.0.0.1', r); });
  const base = `http://127.0.0.1:${server.address().port}/r`;
  try {
    await fn({
      get: async (p) => { const res = await fetch(base + p); return { status: res.status, body: await res.json() }; },
      neu: async () => {
        const res = await fetch(`${base}/neu`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
        return { status: res.status, body: await res.json() };
      },
      post: async (body) => {
        const res = await fetch(`${base}/antwort`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        return { status: res.status, body: await res.json() };
      },
    });
  } finally {
    await new Promise((r) => { server.close(r); });
  }
}

const TAG = '2026-12-04';
const gueltigFuer = (nr) => gueltigeIds(FRAGE_BY_ID.get(fragenFuerTag(TAG)[nr]));

test('Ablauf: eine Frage nach der anderen, Wertung gegen den Stand davor, nichts zählt doppelt', async () => {
  await mitServer({}, async ({ get, post }) => {
    const id = 'gast-abcdef12';
    let h = await get(`/heute?id=${id}`);
    assert.equal(h.body.ok, true);
    assert.equal(h.body.tag, TAG);
    assert.equal(h.body.fragen.length, 1, 'nur die erste Frage ist offen');
    assert.equal(h.body.antworten.length, 0);

    // ohne ID, falsche Nummer, unbekannte Karte, anderer Tag
    assert.equal((await post({ tag: TAG, nr: 0, karte: null })).status, 400);
    assert.equal((await post({ id, tag: TAG, nr: 2, karte: null })).status, 409);
    assert.equal((await post({ id, tag: TAG, nr: 0, karte: 'gibts-nicht' })).status, 400);
    assert.equal((await post({ id, tag: '2026-12-03', nr: 0, karte: null })).body.key, 'neuerTag');

    const karte = gueltigFuer(0)[0];
    const frageId = fragenFuerTag(TAG)[0];
    const vorher = speicher.stimmenFuer(frageId).get(karte) || 0;
    const r1 = await post({ id, tag: TAG, nr: 0, karte });
    assert.equal(r1.status, 200);
    assert.ok(['common', 'rare', 'epic', 'legendary', 'champion'].includes(r1.body.ergebnis.stufe));
    assert.ok(r1.body.ergebnis.punkte > 0);
    // keine Karten der anderen vor dem Ende — sie verrieten die beste Antwort für die nächste Frage
    assert.equal(r1.body.haeufig, undefined);
    assert.equal(r1.body.selten, undefined);
    assert.equal(r1.body.aufloesung, undefined);
    assert.equal(r1.body.fragen.length, 2, 'jetzt ist Frage 2 offen');
    assert.equal(speicher.stimmenFuer(frageId).get(karte), vorher + 1);

    // dieselbe Antwort nochmal (Doppelklick, Neuladen): gleiche Wertung, keine zweite Stimme
    const r2 = await post({ id, tag: TAG, nr: 0, karte: gueltigFuer(0)[1] });
    assert.deepEqual(r2.body.ergebnis.stufe, r1.body.ergebnis.stufe);
    assert.equal(r2.body.ergebnis.karte, karte);
    assert.equal(speicher.stimmenFuer(frageId).get(karte), vorher + 1);

    // Antwort passt nicht: nur „falsch“ zurück, nichts gespeichert, keine Stimme, die Frage bleibt offen (wie bei
    // Krillion) — auch mehrmals hintereinander; danach zählt der nächste passende Versuch
    const falsche = [...moeglicheIds(FRAGE_BY_ID.get(fragenFuerTag(TAG)[1]))].filter((x) => !gueltigFuer(1).includes(x));
    for (const falsch of falsche.slice(0, 2)) {
      const r3 = await post({ id, tag: TAG, nr: 1, karte: falsch });
      assert.equal(r3.status, 200);
      assert.deepEqual(r3.body, { ok: true, nr: 1, falsch: true, karte: falsch });
      assert.equal(speicher.stimmenFuer(fragenFuerTag(TAG)[1]).get(falsch) || 0, 0);
    }
    h = await get(`/heute?id=${id}`);
    assert.equal(h.body.antworten.length, 1, 'falsche Versuche zählen nicht als Antwort');
    assert.equal(h.body.fragen.length, 2, 'Frage 2 ist noch offen');
    const r3b = await post({ id, tag: TAG, nr: 1, karte: gueltigFuer(1)[0] });
    assert.ok(r3b.body.ergebnis.punkte > 0, 'nach falschen Versuchen zählt die passende Antwort');
    assert.equal(r3b.body.fragen.length, 3);
    // Zeit abgelaufen: keine Antwort, 0 Punkte
    const r4 = await post({ id, tag: TAG, nr: 2, karte: null });
    assert.equal(r4.body.ergebnis.stufe, 'none');

    await post({ id, tag: TAG, nr: 3, karte: gueltigFuer(3)[0] });
    const r5 = await post({ id, tag: TAG, nr: 4, karte: gueltigFuer(4)[0] });
    assert.equal(r5.body.fertig, true);
    assert.equal(r5.body.fragen.length, 5);
    assert.equal(r5.body.gesamt, r5.body.antworten.reduce((s, a) => s + a.punkte, 0));
    // erst jetzt die Auflösung: je Frage die häufigsten, als „selten“ nur Karten, die wirklich jemand nannte
    assert.equal(r5.body.aufloesung.length, 5);
    assert.deepEqual(r5.body.aufloesung.map((a) => a.id), fragenFuerTag(TAG));
    for (const a of r5.body.aufloesung) {
      assert.equal(a.haeufig.length, 3);
      for (const e of a.selten) assert.ok((speicher.stimmenFuer(a.id).get(e.id) || 0) > 0, `${a.id}: ${e.id} nie genannt`);
      for (const e of a.selten) assert.ok(!a.haeufig.some((h) => h.id === e.id), `${a.id}: ${e.id} in beiden Listen`);
    }
    const oben = r5.body.aufloesung[0].haeufig.some((e) => e.id === karte);
    assert.deepEqual(r5.body.aufloesung[0].selten.map((e) => e.id), oben ? [] : [karte]);
    assert.equal(r5.body.aufloesung[2].selten.length, 0, 'Frage 3 hat niemand beantwortet');

    // Neuladen: der Stand kommt vom Server
    h = await get(`/heute?id=${id}`);
    assert.equal(h.body.antworten.length, 5);
    assert.equal(h.body.fertig, true);
    // Gäste stehen nicht in der Bestenliste
    assert.equal((await get('/board')).body.spieler, 0);
  });
});

test('Ablauf mit einer Frage, deren Antwort keine Karte ist: Auswahl kommt mit, Karten werden abgewiesen', async () => {
  // erster Tag ab dem 1.12.2026 mit so einer Frage (der Plan hängt an der Fragenliste, deshalb gesucht statt fest)
  let tag = null;
  let k = -1;
  for (let d = 0; d < 60 && k < 0; d++) {
    tag = new Date(Date.UTC(2026, 11, 1) + d * 86400000).toISOString().slice(0, 10);
    k = fragenFuerTag(tag).findIndex((id) => artVon(FRAGE_BY_ID.get(id)) !== 'karte');
  }
  assert.ok(k >= 0, 'in 60 Tagen keine Frage jenseits der Karten');
  const frage = FRAGE_BY_ID.get(fragenFuerTag(tag)[k]);
  await mitServer({ jetzt: () => new Date(`${tag}T10:00:00Z`) }, async ({ get, post }) => {
    const id = 'gast-arten123';
    for (let nr = 0; nr < k; nr++) await post({ id, tag, nr, karte: null });
    const h = await get(`/heute?id=${id}`);
    const offen = h.body.fragen[k];
    assert.equal(offen.art, frage.art);
    assert.equal(h.body.auswahl[frage.art].length, ARTEN[frage.art].length);
    assert.equal(h.body.auswahl.karte, undefined, 'Karten kennt der Browser selbst');
    assert.equal((await post({ id, tag, nr: k, karte: 'hog-rider' })).status, 400);
    const r = await post({ id, tag, nr: k, karte: gueltigeIds(frage)[0] });
    assert.equal(r.status, 200);
    assert.ok(r.body.ergebnis.punkte > 0);
    assert.equal(r.body.frage.art, frage.art);
  });
});

test('Neue Runde: nur der Betreiber, Antworten weg, Stimmen wieder abgezogen', async () => {
  const frageId = fragenFuerTag(TAG)[0];
  const karte = gueltigFuer(0)[gueltigFuer(0).length - 1];
  // Gast und angemeldeter Nicht-Betreiber dürfen nicht
  await mitServer({}, async ({ neu }) => { assert.equal((await neu()).status, 403); });
  await mitServer({ login: { id: '5', name: 'eve' } }, async ({ get, neu }) => {
    assert.equal((await neu()).status, 403);
    assert.equal((await get('/heute')).body.admin, undefined, 'kein Knopf für andere');
  });
  await mitServer({ login: { id: '99', name: 'betreiber' } }, async ({ get, post, neu }) => {
    const vorher = speicher.stimmenFuer(frageId).get(karte) || 0;
    await post({ tag: TAG, nr: 0, karte });
    await post({ tag: TAG, nr: 1, karte: null });
    assert.equal(speicher.stimmenFuer(frageId).get(karte), vorher + 1);
    const h = await get('/heute');
    assert.equal(h.body.admin, true);
    assert.equal(h.body.antworten.length, 2);
    const r = await neu();
    assert.deepEqual(r.body, { ok: true, geloescht: 2 });
    assert.equal(speicher.stimmenFuer(frageId).get(karte) || 0, vorher, 'Stimme wieder abgezogen');
    const danach = await get('/heute');
    assert.equal(danach.body.antworten.length, 0);
    assert.equal(danach.body.fragen.length, 1, 'wieder bei Frage 1');
  });
});

test('Bestenliste: nur fertige Runden mit Login, mehr Punkte zuerst', async () => {
  const spiele = async (login, karten) => {
    await mitServer({ login }, async ({ post }) => {
      for (let nr = 0; nr < karten.length; nr++) await post({ tag: TAG, nr, karte: karten[nr] });
    });
  };
  // Anna: lauter seltene Antworten, Ben: nur zwei Fragen, Cem: nichts beantwortet (Zeit abgelaufen)
  const seltenste = (nr) => {
    const f = FRAGE_BY_ID.get(fragenFuerTag(TAG)[nr]);
    const l = rangliste(f, gueltigeIds(f), FACTS, speicher.stimmenFuer(f.id)).liste;
    return l[l.length - 1].id;
  };
  await spiele({ id: '1', name: 'anna' }, [0, 1, 2, 3, 4].map(seltenste));
  await spiele({ id: '2', name: 'ben' }, [gueltigFuer(0)[0], gueltigFuer(1)[0]]);
  await spiele({ id: '3', name: 'cem' }, [null, null, null, null, null]);
  await mitServer({ login: { id: '2', name: 'ben' } }, async ({ get }) => {
    const b = (await get(`/board?tag=${TAG}`)).body;
    assert.equal(b.spieler, 2);
    assert.deepEqual(b.top.map((e) => e.name), ['anna', 'cem']);
    assert.equal(b.top[0].stufen.length, 5);
    assert.ok(b.top[0].punkte > 0);
    assert.equal(b.top[1].punkte, 0);
    assert.equal(b.me, null, 'Ben ist noch nicht fertig');
    assert.equal(b.top[0].spieler, undefined, 'keine Konto-IDs nach außen');
  });
});
