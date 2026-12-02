// Win Challenge: Abo-Extras (eigene Schrift, Zielfeier) — geprüft beim Speichern, ohne Abo beim Ausliefern gestrichen.
// npm test -- winchallenge
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { WC_FONTS, normalizeExtras, stripPremium } = require('../premiumExtras');

test('Abo-Extras: nur bekannte Schriften und Zielfeier-Arten, alles andere fällt auf den kostenlosen Stand', () => {
  assert.deepEqual(normalizeExtras({ font: 'oswald', finish: 'card' }), { font: 'oswald', finish: 'card' });
  assert.deepEqual(normalizeExtras({ font: 'comic', finish: 'riesig' }), { font: 'inter', finish: 'off' });
  for (const x of [null, undefined, {}, { font: 5 }]) assert.deepEqual(normalizeExtras(x), { font: 'inter', finish: 'off' });
  assert.equal(WC_FONTS[0], 'inter');
});

test('Ohne Abo: die OBS-Quelle bekommt Inter und keine Zielfeier, der Rest des Stils bleibt', () => {
  const stil = { accent: '#ff0000', boxWidth: 400, font: 'lilita', finish: 'card' };
  assert.deepEqual(stripPremium(stil), { accent: '#ff0000', boxWidth: 400, font: 'inter', finish: 'off' });
  assert.equal(stil.font, 'lilita', 'das gespeicherte Dokument bleibt unberührt');
});

test('Vorlagen: höchstens zehn, eindeutige IDs, ohne Spielstand; ohne Abo nur löschen', () => {
  const { normalizeTemplates, mergeTemplates, TEMPLATES_MAX } = require('../premiumExtras');
  const roh = [
    { id: 'abcd1234', name: '  Mein Abend  ', title: 'Abend', items: [{ name: 'Fortnite', useWins: true, target: 3, progress: 2, done: true }], savedAt: 5 },
    { id: 'abcd1234', name: 'doppelt', items: [] },
    { id: 'x', name: 'zu kurz', items: [] },
    null,
  ];
  const sauber = normalizeTemplates(roh);
  assert.equal(sauber.length, 1);
  assert.deepEqual(sauber[0], { id: 'abcd1234', name: 'Mein Abend', title: 'Abend', items: [{ name: 'Fortnite', useWins: true, target: 3, progress: 0, done: false }], savedAt: 5 });
  const viele = Array.from({ length: 15 }, (_, i) => ({ id: `vorlage${i}`, name: `V${i}`, items: [] }));
  assert.equal(normalizeTemplates(viele).length, TEMPLATES_MAX);
  assert.deepEqual(normalizeTemplates('nix'), []);

  const alt = [{ id: 'aaaa1111', name: 'A' }, { id: 'bbbb2222', name: 'B' }];
  const neu = [{ id: 'aaaa1111', name: 'A umbenannt' }, { id: 'cccc3333', name: 'C' }];
  assert.deepEqual(mergeTemplates(alt, neu, true), neu, 'mit Abo gilt die neue Liste');
  assert.deepEqual(mergeTemplates(alt, neu, false), [{ id: 'aaaa1111', name: 'A' }], 'ohne Abo: B gelöscht, C nicht angenommen, A unverändert');
  assert.deepEqual(mergeTemplates(alt, undefined, false), alt, 'nichts geschickt: bleibt');
});
