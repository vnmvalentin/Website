// npm test -- startseite — Karten unter „Am meisten besucht“: lesen ist öffentlich, ändern darf nur der Betreiber.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const express = require('express');
const { createStartseiteRouter, pruefeIds } = require('../startseiteRoutes');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'startseite-test-'));
test.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

async function mitServer(fn) {
  const app = express();
  // Anmeldung der Attrappe: die Kopfzeile x-twitch nennt das Konto
  const requireAuth = (req, res, next) => {
    if (!req.headers['x-twitch']) return res.status(401).json({ error: 'Nicht angemeldet' });
    req.twitchId = req.headers['x-twitch'];
    return next();
  };
  app.use('/s', createStartseiteRouter({ requireAuth, STREAMER_TWITCH_ID: '42', datei: path.join(tmp, 'startseite.json') }));
  const server = http.createServer(app);
  await new Promise((r) => { server.listen(0, '127.0.0.1', r); });
  const base = `http://127.0.0.1:${server.address().port}/s`;
  const ruf = async (pfad, { ids, als } = {}) => {
    const res = await fetch(base + pfad, ids === undefined ? {} : {
      method: 'PUT', headers: { 'Content-Type': 'application/json', ...(als ? { 'x-twitch': als } : null) }, body: JSON.stringify({ ids }),
    });
    return { status: res.status, body: await res.json() };
  };
  try { await fn(ruf); } finally { await new Promise((r) => { server.close(r); }); }
}

test('Kennungen: höchstens vier, keine Doppelten, nur Kleinbuchstaben, Ziffern und Bindestrich', () => {
  assert.deepEqual(pruefeIds(['garden', 'cr-stats']), ['garden', 'cr-stats']);
  assert.deepEqual(pruefeIds([]), []);
  assert.equal(pruefeIds(['a', 'b', 'c', 'd', 'e']), null);
  assert.equal(pruefeIds(['garden', 'garden']), null);
  assert.equal(pruefeIds(['../etc']), null);
  assert.equal(pruefeIds('garden'), null);
});

test('Ohne Auswahl gilt die Vorgabe; nur der Betreiber ändert; leere Liste setzt zurück', async () => {
  await mitServer(async (ruf) => {
    assert.deepEqual((await ruf('/')).body, { beliebt: null });
    assert.equal((await ruf('/beliebt', { ids: ['garden'] })).status, 401);
    assert.equal((await ruf('/beliebt', { ids: ['garden'], als: '7' })).status, 403);
    assert.equal((await ruf('/beliebt', { ids: ['garden', 'garden'], als: '42' })).status, 400);
    assert.deepEqual((await ruf('/')).body, { beliebt: null });
    const ok = await ruf('/beliebt', { ids: ['cr-stats', 'garden', 'blobby', 'win-tracker'], als: '42' });
    assert.deepEqual(ok, { status: 200, body: { beliebt: ['cr-stats', 'garden', 'blobby', 'win-tracker'] } });
    assert.deepEqual((await ruf('/')).body.beliebt, ['cr-stats', 'garden', 'blobby', 'win-tracker']);
    assert.deepEqual((await ruf('/beliebt', { ids: [], als: '42' })).body, { beliebt: null });
    assert.deepEqual((await ruf('/')).body, { beliebt: null });
  });
});
