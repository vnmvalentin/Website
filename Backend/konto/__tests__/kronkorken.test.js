// npm test -- konto — Kronkorken, die Währung der Website (kronkorken.js, kontoStore.js kk_*): Startguthaben aus dem
// alten Stand, Verdienst aus XP nur für Neues und mit Tagesgrenze, Abzeichen, Spielzeit, Ausgeben, Zusammenführen und
// Löschen. Nur Temp-Ordner.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const { createKontoStore } = require("../kontoStore");
const { REGELN, startGuthaben, preisGueltig } = require("../kronkorken");

const TAG = 24 * 60 * 60 * 1000;
const START = Date.UTC(2026, 10, 29, 11, 0, 0); // 29.11.2026, 12:00 in Berlin
const ERLAUBT = new Set(["flick-soccer:erstes-tor", "flick-soccer:hattrick", "worldflip:sieg", "website:unterstuetzer"]);

function neuerStore(uhr = { t: START }) {
  const ordner = fs.mkdtempSync(path.join(os.tmpdir(), "kk-test-"));
  const store = createKontoStore({
    datei: path.join(ordner, "konten.db"),
    now: () => uhr.t,
    erfolgErlaubt: (spiel, id) => ERLAUBT.has(`${spiel}:${id}`),
  });
  return { store, uhr, weg: () => { store.close(); fs.rmSync(ordner, { recursive: true, force: true }); } };
}

/** Speichert einen Stand mit der nächsten passenden Version */
function speichere(store, kontoId, spiel, xp) {
  const v = store.stand(kontoId, spiel)?.version || 0;
  const r = store.speichereStand(kontoId, spiel, { xp }, { xp, version: v });
  assert.equal(r.ok, true);
  return r;
}

test("Regeln: Startguthaben gedeckelt, Preise im Rahmen", () => {
  assert.equal(startGuthaben(0, 0), 0);
  assert.equal(startGuthaben(4500, 3), 4500 + 3 * REGELN.startJeAbzeichen);
  assert.equal(startGuthaben(1e9, 0), REGELN.startXpMax);
  assert.equal(startGuthaben("kaputt", -2), 0);
  assert.ok(preisGueltig(REGELN.preisMin) && preisGueltig(REGELN.preisMax));
  assert.ok(!preisGueltig(REGELN.preisMin - 1) && !preisGueltig(1.5) && !preisGueltig("100"));
});

test("Neues Konto: Start 0, der erste Stand ist Verdienst", () => {
  const { store, weg } = neuerStore();
  try {
    const { kontoId } = store.erstelleGast();
    speichere(store, kontoId, "flick-soccer", 300);
    // Der erste Stand legt den Geldbeutel an (Start 0, es gab noch nichts) und bezahlt 300 (Tagesgrenze 400)
    assert.equal(store.kronkorkenStand(kontoId), 300);
    const k = store.kronkorken(kontoId);
    assert.equal(k.heute.xp.verdient, 300);
    assert.equal(k.heute.xp.max, REGELN.tagXp);
    assert.deepEqual(k.verlauf.map((b) => [b.grund, b.menge, b.ref]), [["xp", 300, "flick-soccer"]]);
  } finally {
    weg();
  }
});

test("Startguthaben bei einem Konto mit altem Stand (Datenbank von vor dem Update)", () => {
  const ordner = fs.mkdtempSync(path.join(os.tmpdir(), "kk-alt-"));
  const datei = path.join(ordner, "konten.db");
  const uhr = { t: START };
  try {
    // Alten Stand direkt in die Tabellen schreiben, wie ihn die Website vor dem 29.11.2026 hinterlassen hat
    const vorher = createKontoStore({ datei, now: () => uhr.t, erfolgErlaubt: () => true });
    const { kontoId } = vorher.erstelleGast();
    vorher.close();
    const Database = require("better-sqlite3");
    const db = new Database(datei);
    db.prepare("INSERT INTO fortschritt (konto_id, spiel, daten, xp, version, geaendert) VALUES (?, ?, '{}', ?, 1, ?)").run(kontoId, "blobby", 4000, uhr.t);
    db.prepare("INSERT INTO fortschritt (konto_id, spiel, daten, xp, version, geaendert) VALUES (?, ?, '{}', ?, 1, ?)").run(kontoId, "worldflip", 500, uhr.t);
    db.prepare("INSERT INTO erfolge (konto_id, spiel, erfolg, erreicht) VALUES (?, 'worldflip', 'sieg', ?)").run(kontoId, uhr.t);
    db.close();

    const store = createKontoStore({ datei, now: () => uhr.t, erfolgErlaubt: (s, id) => ERLAUBT.has(`${s}:${id}`) });
    try {
      // Erster Zugriff überhaupt ist ein neuer Stand mit mehr XP: Start aus dem ALTEN Stand, dann nur das Neue
      const r = speichere(store, kontoId, "blobby", 4100);
      assert.deepEqual(r.kronkorken, { gutgeschrieben: 100, stand: 4500 + 25 + 100 });
      const k = store.kronkorken(kontoId);
      assert.equal(k.stand, 4625);
      assert.deepEqual(k.verlauf.map((b) => [b.grund, b.menge]), [["xp", 100], ["start", 4525]]);
      assert.equal(k.verlauf[1].ref, "4500/1");
      // Ein zweiter Zugriff vergibt kein zweites Startguthaben
      assert.equal(store.kronkorkenStand(kontoId), 4625);
    } finally {
      store.close();
    }
  } finally {
    fs.rmSync(ordner, { recursive: true, force: true });
  }
});

test("XP: Tagesgrenze über alle Spiele, verfällt; am nächsten Tag geht es weiter; Rückgang zahlt nichts doppelt", () => {
  const { store, uhr, weg } = neuerStore();
  try {
    const { kontoId } = store.erstelleGast();
    assert.equal(store.kronkorkenStand(kontoId), 0, "neues Konto: Start 0");
    speichere(store, kontoId, "blobby", 250);
    assert.equal(speichere(store, kontoId, "worldflip", 250).kronkorken.gutgeschrieben, 150, "nur bis 400 am Tag");
    assert.equal(speichere(store, kontoId, "worldflip", 300).kronkorken.gutgeschrieben, 0);
    assert.equal(store.kronkorkenStand(kontoId), 400);
    assert.equal(store.kronkorken(kontoId).heute.xp.verdient, 400);

    uhr.t += TAG;
    // Was gestern über der Grenze lag, verfällt: bezahlt wird nur, was ab jetzt dazukommt
    assert.equal(speichere(store, kontoId, "worldflip", 310).kronkorken.gutgeschrieben, 10);
    // Ein Gerät mit altem Stand setzt die XP zurück — beim Wiederanstieg wird erst über dem alten Höchststand bezahlt
    speichere(store, kontoId, "worldflip", 100);
    assert.equal(speichere(store, kontoId, "worldflip", 305).kronkorken, null);
    assert.equal(speichere(store, kontoId, "worldflip", 320).kronkorken.gutgeschrieben, 10);
    assert.equal(store.kronkorkenStand(kontoId), 420);
    // Riesige XP (Browser kann alles schicken): die Tagesgrenze hält
    assert.equal(speichere(store, kontoId, "seed-runners", 999_999_999).kronkorken.gutgeschrieben, REGELN.tagXp - 20);
  } finally {
    weg();
  }
});

test("Verlauf: Verdienste desselben Spiels am selben Tag stehen in einer Zeile", () => {
  const { store, uhr, weg } = neuerStore();
  try {
    const { kontoId } = store.erstelleGast();
    speichere(store, kontoId, "blobby", 10);
    speichere(store, kontoId, "blobby", 25);
    speichere(store, kontoId, "worldflip", 5);
    speichere(store, kontoId, "worldflip", 15);
    uhr.t += TAG;
    speichere(store, kontoId, "worldflip", 20);
    assert.deepEqual(store.kronkorken(kontoId).verlauf.map((b) => [b.ref, b.menge]), [["worldflip", 5], ["worldflip", 15], ["blobby", 25]]);
  } finally {
    weg();
  }
});

test("Abzeichen: 25 je neuem, nichts für doppelte; entzogen = zurück, nie unter null", () => {
  const { store, weg } = neuerStore();
  try {
    const { kontoId } = store.erstelleGast();
    assert.equal(store.meldeErfolge(kontoId, "flick-soccer", ["erstes-tor", "hattrick"]).kronkorken.gutgeschrieben, 50);
    assert.equal(store.meldeErfolge(kontoId, "flick-soccer", ["erstes-tor"]).kronkorken, null);
    assert.equal(store.kronkorkenStand(kontoId), 50);
    // Vom Server vergeben (Unterstützer), dann erstattet
    store.meldeErfolge(kontoId, "website", ["unterstuetzer"]);
    assert.equal(store.kronkorkenStand(kontoId), 75);
    assert.equal(store.entziehErfolg(kontoId, "website", "unterstuetzer"), true);
    assert.equal(store.kronkorkenStand(kontoId), 50);
    assert.equal(store.zahleKronkorken(kontoId, 40, { ref: "x" }).ok, true);
    store.entziehErfolg(kontoId, "flick-soccer", "hattrick");
    assert.equal(store.kronkorkenStand(kontoId), 0, "nur die 10, die noch da waren");
  } finally {
    weg();
  }
});

test("Spielzeit: nur mit echtem Spiel, Tagesgrenze 120, unbekannte Quelle nichts", () => {
  const { store, uhr, weg } = neuerStore();
  try {
    const { kontoId } = store.erstelleGast();
    assert.deepEqual(store.verdieneKronkorken(kontoId, { quelle: "zeit", spiel: "partykeller", menge: 1 }), { gutgeschrieben: 1, stand: 1 });
    assert.equal(store.verdieneKronkorken(kontoId, { quelle: "zeit", spiel: "gibts-nicht", menge: 5 }).gutgeschrieben, 0);
    assert.equal(store.verdieneKronkorken(kontoId, { quelle: "zeit", menge: 5 }).gutgeschrieben, 0, "zeit braucht ein Spiel");
    assert.equal(store.verdieneKronkorken(kontoId, { quelle: "geschenk", spiel: "partykeller", menge: 5 }).gutgeschrieben, 0);
    assert.equal(store.verdieneKronkorken(kontoId, { quelle: "zeit", spiel: "partykeller", menge: -3 }).gutgeschrieben, 0);
    assert.equal(store.verdieneKronkorken("kGibtEsNicht0000000", { quelle: "zeit", spiel: "partykeller", menge: 1 }).stand, null);
    for (let i = 0; i < 200; i++) store.verdieneKronkorken(kontoId, { quelle: "zeit", spiel: "partykeller", menge: 1 });
    assert.equal(store.kronkorkenStand(kontoId), REGELN.tagZeit);
    assert.equal(store.kronkorken(kontoId).heute.zeit.verdient, REGELN.tagZeit);
    // XP und Spielzeit haben getrennte Grenzen
    assert.equal(speichere(store, kontoId, "blobby", 30).kronkorken.gutgeschrieben, 30);
    uhr.t += TAG;
    assert.equal(store.verdieneKronkorken(kontoId, { quelle: "zeit", spiel: "partykeller", menge: 1 }).gutgeschrieben, 1);
    assert.equal(store.kronkorken(kontoId).verlauf.length, 3, "Spielzeit eines Tages in einer Zeile");
    // Alte Tageszähler räumt raeumeAuf weg (heute bleibt)
    uhr.t += 30 * TAG;
    store.raeumeAuf();
    assert.equal(store.kronkorken(kontoId).heute.zeit.verdient, 0);
  } finally {
    weg();
  }
});

test("Ausgeben: nur mit genug Kronkorken, Erstatten bucht zurück", () => {
  const { store, weg } = neuerStore();
  try {
    const { kontoId } = store.erstelleGast();
    speichere(store, kontoId, "blobby", 100);
    assert.deepEqual(store.zahleKronkorken(kontoId, 150, { ref: "pk-kopf-x" }), { ok: false, fehler: "zu-wenig", stand: 100, fehlt: 50 });
    assert.equal(store.zahleKronkorken(kontoId, 0).fehler, "menge");
    assert.equal(store.zahleKronkorken(kontoId, 2.5).fehler, "menge");
    assert.deepEqual(store.zahleKronkorken(kontoId, 60, { grund: "laden", ref: "pk-kopf-x" }), { ok: true, stand: 40 });
    assert.equal(store.erstatteKronkorken(kontoId, 60, { ref: "pk-kopf-x" }), 100);
    const k = store.kronkorken(kontoId);
    assert.equal(k.stand, 100);
    assert.equal(k.ausgegeben, 0);
    assert.deepEqual(k.verlauf.slice(0, 2).map((b) => [b.grund, b.menge, b.ref]), [["zurueck", 60, "pk-kopf-x"], ["laden", -60, "pk-kopf-x"]]);
  } finally {
    weg();
  }
});

test("Zusammenführen: Stände addiert, bezahlte XP je Spiel das Größere, Verlauf zieht mit; Löschen nimmt alles", () => {
  const { store, weg } = neuerStore();
  try {
    const twitch = store.anmelden("twitch", "123", { name: "V" }).kontoId;
    const gast = store.erstelleGast().kontoId;
    speichere(store, twitch, "blobby", 100);
    speichere(store, gast, "blobby", 200);
    speichere(store, gast, "worldflip", 50);
    assert.equal(store.kronkorkenStand(gast), 250);
    store.fasseZusammen(twitch, gast);
    assert.equal(store.kronkorkenStand(twitch), 350);
    assert.equal(store.kronkorken(twitch).heute.xp.verdient, 350);
    assert.equal(store.kronkorken(twitch).verlauf.length, 3);
    // blobby wurde beim Gast bis 200 bezahlt — der übernommene Stand zahlt erst darüber wieder
    assert.equal(speichere(store, twitch, "blobby", 210).kronkorken.gutgeschrieben, 10);
    assert.equal(store.kronkorkenStand(gast), null, "das Gastkonto gibt es nicht mehr");
    store.loesche(twitch);
    assert.equal(store.kronkorkenStand(twitch), null);
  } finally {
    weg();
  }
});
