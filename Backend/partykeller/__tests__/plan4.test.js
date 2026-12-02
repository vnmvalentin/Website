// Partykeller, Ausbauplan Runde 4: Bass-Regler, Schwarzlicht, neue Effekte, DJ mit Sternen bewerten, Drop.
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const K = require("../keller");
const party = require("../party");

function aufbau() {
  let t = 1_000_000;
  const sent = [];
  let saat = 9;
  const zufall = () => {
    saat = (saat * 1664525 + 1013904223) >>> 0;
    return saat / 2 ** 32;
  };
  const k = K.createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => t, random: zufall });
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" });
  k.beitreten("s3", { code, name: "Cy", token: "token-3-abcdef" });
  const letzte = (id, ev = "pk:party") => [...sent].reverse().find((m) => m.id === id && m.ev === ev)?.data;
  return { k, sent, letzte, code, jetzt: () => t, vor: (ms) => { t += ms; } };
}

test("Bass und Schwarzlicht: Regler mit Grenzen und Schalter, nur der DJ", () => {
  const { k, letzte } = aufbau();
  assert.equal(k.party("s2", { art: "regler", bass: 90 }).ok, false);
  k.party("s1", { art: "dj" });
  assert.deepEqual([letzte("s2").bass, letzte("s2").uv], [60, false], "Vorgabe");
  k.party("s1", { art: "regler", bass: 250, uv: true });
  assert.deepEqual([letzte("s2").bass, letzte("s2").uv], [100, true]);
  k.party("s1", { art: "regler", bass: -5, uv: false });
  assert.deepEqual([letzte("s2").bass, letzte("s2").uv], [0, false]);
});

test("Neue Effekte gehen an alle im Saal", () => {
  const { k, sent, vor } = aufbau();
  k.party("s1", { art: "dj" });
  for (const effekt of ["funken", "blasen", "ballons", "schaum", "blender"]) {
    vor(1000);
    sent.length = 0;
    assert.equal(k.party("s1", { art: "effekt", effekt }).ok, true, effekt);
    assert.deepEqual(sent.filter((m) => m.ev === "pk:partyfx").map((m) => [m.id, m.data.art]).sort(), [["s1", effekt], ["s2", effekt], ["s3", effekt]]);
  }
});

test("DJ bewerten: 1–5 Sterne je Gast, änderbar, nicht der DJ selbst; beim nächsten DJ beginnt es neu", () => {
  const { k, letzte, vor } = aufbau();
  assert.equal(k.party("s2", { art: "sterne", wert: 5 }).ok, false, "ohne DJ nichts zu bewerten");
  k.party("s1", { art: "dj" });
  assert.deepEqual(letzte("s2").sterne, { zahl: 0, schnitt: 0 });
  assert.equal(k.party("s1", { art: "sterne", wert: 5 }).ok, false, "nicht sich selbst");
  for (const wert of [0.5, 6, -1, "viel"]) assert.equal(k.party("s2", { art: "sterne", wert }).ok, false, String(wert));
  assert.equal(k.party("s2", { art: "sterne", wert: 5 }).meine, 5);
  assert.equal(k.party("s3", { art: "sterne", wert: 2 }).meine, 2);
  assert.deepEqual(letzte("s1").sterne, { zahl: 2, schnitt: 3.5 });
  assert.equal(k.party("s2", { art: "sterne", wert: 4 }).ok, false, "nicht im Dauerfeuer");
  vor(party.STERNE_MS);
  k.party("s2", { art: "sterne", wert: 4 });
  assert.deepEqual(letzte("s1").sterne, { zahl: 2, schnitt: 3 }, "geändert, nicht doppelt gezählt");
  // zurücknehmen
  vor(party.STERNE_MS);
  k.party("s3", { art: "sterne", wert: 0 });
  assert.deepEqual(letzte("s1").sterne, { zahl: 1, schnitt: 4 });
  // wer geht, nimmt seine Stimme mit
  k.verlassen("s2");
  assert.deepEqual(letzte("s1", "pk:keller").party.sterne, { zahl: 0, schnitt: 0 });
  // neuer DJ: leere Wertung
  vor(party.STERNE_MS);
  k.party("s3", { art: "sterne", wert: 5 });
  k.party("s1", { art: "dj", an: false });
  k.party("s3", { art: "dj" });
  assert.deepEqual(letzte("s1").sterne, { zahl: 0, schnitt: 0 });
});

test("Drop: nur der DJ, nur bei laufender Musik, mit Vorlauf für alle gleich und einer Pause danach", () => {
  const { k, letzte, jetzt, vor } = aufbau();
  k.party("s1", { art: "dj" });
  assert.equal(k.party("s1", { art: "drop" }).ok, false, "ohne Musik kein Drop");
  k.party("s1", { art: "video", url: "dQw4w9WgXcQ" });
  assert.equal(k.party("s2", { art: "drop" }).ok, false, "Gäste nicht");
  assert.equal(letzte("s2").drop, null);
  assert.equal(k.party("s1", { art: "drop" }).ok, true);
  assert.equal(letzte("s2").drop.um, jetzt() + party.DROP_VORLAUF_MS);
  assert.equal(k.party("s1", { art: "drop" }).ok, false, "nicht gleich noch einmal");
  vor(party.DROP_PAUSE_MS);
  assert.equal(k.party("s1", { art: "drop" }).ok, true);
  k.party("s1", { art: "pause" });
  vor(party.DROP_PAUSE_MS);
  assert.equal(k.party("s1", { art: "drop" }).ok, false, "in der Pause nicht");
});
