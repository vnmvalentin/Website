// Blobs für „Stream Starting“: Was aus dem Partykeller-Stand eines Kontos nach außen geht (nur kleine Zahlen).
const test = require('node:test');
const assert = require('node:assert/strict');

// Nie die echte Datenbank öffnen (sceneStore legt sie beim Laden an): nur im Arbeitsspeicher
process.env.STREAM_SCENES_DB = ':memory:';
const { blobAus } = require('../routes/streamScenesRoutes');

test('ohne Aussehen am Konto gibt es keinen Blob', () => {
  assert.equal(blobAus(null), null);
  assert.equal(blobAus({ daten: {} }), null);
  assert.equal(blobAus({ daten: { aussehen: { teile: { kopf: 1 } } } }), null);
});

test('nur kleine ganze Zahlen kommen durch, Name und Zeit nie', () => {
  const b = blobAus({ daten: { aussehen: { name: 'Geheim', t: 123, skin: { c: 3, h: 26, f: 'x', m: -1, o: 1.5, a: 2, fremd: 9 }, teile: { kopf: 3, hals: 0, 'bö se': 2, ding: 'x', brust: 999, haare: 5 } } } });
  assert.deepEqual(b, { skin: { c: 3, h: 26, a: 2 }, teile: { kopf: 3, haare: 5 } });
});
