// npm test -- laden — „Neu im Inventar“ (ladenDienst.neu / neuGesehen) und Kaufverlauf (kaufListe), ohne Netz:
// Datenbanken im Temp-Ordner, Stripe wird nicht gebraucht. Prüft: ein Kauf steht einmal als neu da, alter Besitz
// (von vor dem Update) nicht, Nachträge sehen nur, wer das Design schon länger hat, und jeder nur einmal.
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Database = require('better-sqlite3');
const { createLadenStore } = require('../ladenStore');
const { createLadenDienst } = require('../ladenDienst');

const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'laden-neu-'));
test.after(() => fs.rmSync(ordner, { recursive: true, force: true }));

const ZEILE = { de: 'Schuppen', en: 'Shed', bild: '/x.png' };
const ARTIKEL = [
  { id: 'ss-ruecken-mond', spiel: 'sacrifice-and-sigils', name: { de: 'Mond-Rücken', en: 'Moon back' }, text: { de: 't', en: 't' }, preisCent: 199, bild: '/media/laden/mond.webp' },
  {
    id: 'ss-paket-nacht', spiel: 'sacrifice-and-sigils', name: { de: 'Nacht-Paket', en: 'Night pack' }, text: { de: 't', en: 't' }, preisCent: 399,
    inhalt: [{ de: 'Alle Stücke', en: 'All pieces', bild: '/a.png' }, ZEILE],
    nachtrag: [{ id: 'gebaeude', zeilen: [ZEILE] }],
  },
];
const konten = { ansicht: (k) => (k === 'kA' ? { name: 'Anna', twitch: { name: 'anna_tv' } } : k === 'kB' ? { name: 'Ben', twitch: null } : null) };
const dienstMit = (store) => createLadenDienst({ store, kontoStore: konten, stripe: () => ({}), artikel: ARTIKEL, frontendUrl: 'https://example.test', log: { error() {}, warn() {} } });

test('Kauf steht einmal als neu da — mit allem, was drinsteckt; danach nicht mehr, auch nicht als Nachtrag', () => {
  const store = createLadenStore({ datei: path.join(ordner, 'a.db') });
  try {
    const d = dienstMit(store);
    assert.deepEqual(d.neu('kA'), { kaeufe: [], nachtraege: [] });
    store.verbuche({ sessionId: 'cs_1', kontoId: 'kA', typ: 'artikel', artikelId: 'ss-ruecken-mond', betragCent: 199 });
    store.verbuche({ sessionId: 'cs_2', kontoId: 'kA', typ: 'artikel', artikelId: 'ss-paket-nacht', betragCent: 399 });
    store.verbuche({ sessionId: 'cs_3', kontoId: 'kA', typ: 'unterstuetzer', betragCent: 500 });
    const n = d.neu('kA');
    // Beide Käufe fallen in dieselbe Millisekunde — die Reihenfolge ist dann nicht festgelegt
    const von = (id) => n.kaeufe.find((k) => k.artikelId === id);
    assert.deepEqual(n.kaeufe.map((k) => k.artikelId).sort(), ['ss-paket-nacht', 'ss-ruecken-mond'], 'Beiträge stehen nicht im Inventar');
    assert.deepEqual(von('ss-ruecken-mond').zeilen, [{ de: 'Mond-Rücken', en: 'Moon back', bild: '/media/laden/mond.webp' }], 'ohne inhalt: der Artikel selbst');
    assert.equal(von('ss-paket-nacht').zeilen.length, 2);
    assert.equal(von('ss-paket-nacht').pfad.startsWith('/'), true);
    assert.deepEqual(n.nachtraege, [], 'frisch gekauft: kein Nachtrag, er steht im Inhalt');

    // Nur eines als gesehen melden: das andere bleibt offen; Fremdes und Erfundenes wird übergangen
    const rest = d.neuGesehen('kA', { artikel: ['ss-paket-nacht', 'gibts-nicht'], nachtraege: [{ artikelId: 'ss-ruecken-mond', nachtragId: 'x' }] });
    assert.deepEqual(rest.kaeufe.map((k) => k.artikelId), ['ss-ruecken-mond']);
    assert.deepEqual(rest.nachtraege, [], 'mit dem Kauf gilt auch der Nachtrag des Pakets als gesehen');
    assert.deepEqual(d.neuGesehen('kA', { artikel: ['ss-ruecken-mond'] }), { kaeufe: [], nachtraege: [] });
    assert.deepEqual(d.neuGesehen('kB', { artikel: ['ss-ruecken-mond'] }), { kaeufe: [], nachtraege: [] }, 'fremdes Konto: nichts zu sehen, nichts kaputt');
  } finally { store.close(); }
});

test('Besitz von vor dem Update gilt als gezeigt — der Nachtrag dazu erscheint genau einmal', () => {
  const datei = path.join(ordner, 'alt.db');
  const alt = new Database(datei);
  alt.exec(`CREATE TABLE besitz (konto_id TEXT NOT NULL, artikel_id TEXT NOT NULL, seit INTEGER NOT NULL, PRIMARY KEY (konto_id, artikel_id)) WITHOUT ROWID;
    INSERT INTO besitz VALUES ('kA', 'ss-paket-nacht', 1000), ('kA', 'ss-ruecken-mond', 1000);`);
  alt.close();
  const store = createLadenStore({ datei });
  try {
    const d = dienstMit(store);
    const n = d.neu('kA');
    assert.deepEqual(n.kaeufe, [], 'alte Käufe poppen nicht auf');
    assert.deepEqual(n.nachtraege.map((x) => [x.artikelId, x.nachtragId]), [['ss-paket-nacht', 'gebaeude']]);
    assert.deepEqual(n.nachtraege[0].zeilen, [ZEILE]);
    assert.deepEqual(d.neuGesehen('kA', { nachtraege: [{ artikelId: 'ss-paket-nacht', nachtragId: 'gebaeude' }] }), { kaeufe: [], nachtraege: [] });
    assert.deepEqual(d.neu('kA'), { kaeufe: [], nachtraege: [] });
  } finally { store.close(); }
  // Zweiter Start: die Umstellung läuft nicht noch einmal
  const wieder = createLadenStore({ datei });
  try { assert.deepEqual(dienstMit(wieder).neu('kA'), { kaeufe: [], nachtraege: [] }); } finally { wieder.close(); }
});

test('Vergebenes Design steht als neu da; Zusammenführen nimmt den Stand mit, Löschen räumt auf', () => {
  const store = createLadenStore({ datei: path.join(ordner, 'c.db') });
  try {
    const d = dienstMit(store);
    d.schenke({ kontoId: 'kB', artikelIds: ['ss-paket-nacht'], login: 'ben' });
    assert.deepEqual(d.neu('kB').kaeufe.map((k) => k.artikelId), ['ss-paket-nacht']);
    d.neuGesehen('kB', { artikel: ['ss-paket-nacht'] });
    store.zusammenfuehren('kA', 'kB');
    assert.deepEqual(d.neu('kA'), { kaeufe: [], nachtraege: [] }, 'gesehen bleibt gesehen');
    store.kontoLoeschen('kA');
    assert.deepEqual(store.nachtraegeGezeigt('kA'), []);
  } finally { store.close(); }
});

test('Kaufverlauf: neueste zuerst, mit Namen, Twitch-Name und Design; Erstattung und gelöschtes Konto sichtbar', () => {
  const uhr = { t: 1000 };
  const store = createLadenStore({ datei: path.join(ordner, 'd.db'), now: () => uhr.t });
  try {
    const d = dienstMit(store);
    store.verbuche({ sessionId: 'cs_1', kontoId: 'kA', typ: 'artikel', artikelId: 'ss-ruecken-mond', betragCent: 199, paymentIntent: 'pi_1' });
    uhr.t = 2000;
    store.verbuche({ sessionId: 'cs_2', kontoId: 'kB', typ: 'unterstuetzer', betragCent: 500 });
    uhr.t = 3000;
    store.verbuche({ sessionId: 'cs_3', kontoId: 'kC', typ: 'artikel', artikelId: 'ss-paket-nacht', betragCent: 399 });
    store.nimmZurueck('pi_1');
    store.kontoLoeschen('kC');
    const l = d.kaufListe();
    assert.deepEqual(l.map((z) => z.sessionId), ['cs_3', 'cs_2', 'cs_1']);
    assert.deepEqual([l[0].kontoId, l[0].name, l[0].artikelName], ['geloescht', '', 'Nacht-Paket']);
    assert.deepEqual([l[1].name, l[1].twitch, l[1].typ, l[1].betragCent], ['Ben', '', 'unterstuetzer', 500]);
    assert.deepEqual([l[2].name, l[2].twitch, l[2].artikelName, l[2].zurueck], ['Anna', 'anna_tv', 'Mond-Rücken', 3000]);
    assert.equal(d.kaufListe(1).length, 1);
  } finally { store.close(); }
});
