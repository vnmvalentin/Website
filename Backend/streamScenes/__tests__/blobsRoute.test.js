// GET /api/stream-scenes/blobs: Suche über Twitch-ID und (für den Abspann) über den Twitch-Namen, dazu die Prüfung,
// welche Party-Sachen ein Konto im Stream tragen darf. Konto-Speicher und Prüfer sind hier erfunden.
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const express = require('express');

// Nie die echte Datenbank öffnen (sceneStore legt sie beim Laden an): nur im Arbeitsspeicher
process.env.STREAM_SCENES_DB = ':memory:';
const createStreamScenesRouter = require('../routes/streamScenesRoutes');

const aussehen = (teile) => ({ daten: { aussehen: { skin: { c: 2, h: 5 }, teile } } });
const STAENDE = {
  k1: aussehen({ kopf: 3, hals: 7 }),
  k2: aussehen({ haare: 2 }),
  kChef: aussehen({ kopf: 1 }),
};
// Dieselben drei Funktionen, die die Route vom echten kontoStore benutzt
const speicher = {
  kontoVonLink: (art, id) => (art === 'twitch' && { 111: 'k1', 222: 'k2', 999: 'kChef' }[id]) || null,
  kontoVonLinkName: (art, name) => (art === 'twitch' && { anna: { kontoId: 'k1', externId: '111' } }[name]) || null,
  stand: (kontoId, bereich) => (bereich === 'partykeller' ? STAENDE[kontoId] || null : null),
};

async function mitServer(optionen, lauf) {
  const app = express();
  app.use('/api/stream-scenes', createStreamScenesRouter({ requireAuth: (req, res, next) => next(), STREAMER_TWITCH_ID: '999', kontoStore: speicher, ...optionen }));
  const server = http.createServer(app);
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  try {
    const hole = async (pfad) => (await fetch(`http://127.0.0.1:${server.address().port}/api/stream-scenes${pfad}`)).json();
    await lauf(hole);
  } finally {
    await new Promise((r) => server.close(r));
  }
}

test('Blobs über die Twitch-ID; unbekannte und ungültige IDs fehlen einfach', async () => {
  await mitServer({}, async (hole) => {
    const d = await hole('/blobs?ids=111,222,333,abc');
    assert.deepEqual(Object.keys(d.blobs).sort(), ['111', '222']);
    assert.deepEqual(d.blobs['111'].skin, { c: 2, h: 5 });
    assert.deepEqual(d.blobs['222'].teile, { haare: 2 });
    assert.ok(d.streamer, 'der Blob des Streamers kommt immer mit');
  });
});

test('Abspann: Suche über den Twitch-Namen, Groß-/Kleinschreibung egal, Unbekannte fehlen', async () => {
  await mitServer({}, async (hole) => {
    const d = await hole('/blobs?logins=Anna,niemand,x');
    assert.deepEqual(Object.keys(d.logins), ['anna']);
    assert.deepEqual(d.logins.anna.teile, { kopf: 3, hals: 7 });
  });
});

test('Party-Sachen gehen nur durch, soweit der Prüfer sie dem Konto lässt', async () => {
  const gefragt = [];
  const teilePruefer = ({ twitchId, kontoId, teile }) => {
    gefragt.push({ twitchId, kontoId });
    // wie keller.sauberTeile: alle Plätze zurück, Verbotenes auf 0
    return { ...teile, hals: 0 };
  };
  await mitServer({ teilePruefer }, async (hole) => {
    const d = await hole('/blobs?ids=111&logins=anna');
    assert.deepEqual(d.blobs['111'].teile, { kopf: 3 }, 'das Stück ohne Berechtigung fehlt, leere Plätze auch');
    assert.deepEqual(d.logins.anna.teile, { kopf: 3 });
    assert.ok(gefragt.some((g) => g.twitchId === '111' && g.kontoId === 'k1'), 'der Prüfer bekommt Twitch-ID und Konto');
  });
});

test('ohne Konto-Speicher antwortet die Route leer statt mit einem Fehler', async () => {
  await mitServer({ kontoStore: null }, async (hole) => {
    const d = await hole('/blobs?ids=111&logins=anna');
    assert.deepEqual(d.blobs, {});
    assert.deepEqual(d.logins, {});
  });
});
