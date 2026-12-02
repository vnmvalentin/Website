// Partykeller (26.11.2026): DJ-Wertung über den Abend hinaus (wertungen.js), Sterne-Meldung, Kritzelwand mit Stärken.
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner). Die Datenbank liegt im Arbeitsspeicher.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const K = require("../keller");
const { createWertungen } = require("../wertungen");

function aufbau() {
  let t = 1_000_000;
  const sent = [];
  let saat = 21;
  const zufall = () => {
    saat = (saat * 1664525 + 1013904223) >>> 0;
    return saat / 2 ** 32;
  };
  const wertungen = createWertungen({ datei: ":memory:" });
  const k = K.createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => t, random: zufall, wertungen });
  // Anna hat ein Konto, Ben und Cy auch, Dana ist ohne Konto da
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" }, { kontoId: "k-anna" });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" }, { kontoId: "k-ben" });
  k.beitreten("s3", { code, name: "Cy", token: "token-3-abcdef" }, { kontoId: "k-cy" });
  k.beitreten("s4", { code, name: "Dana", token: "token-4-abcdef" });
  const letzte = (id, ev) => [...sent].reverse().find((m) => m.id === id && m.ev === ev)?.data;
  const p = () => {
    const m = [...sent].reverse().find((x) => x.id === "s1" && (x.ev === "pk:party" || x.ev === "pk:keller"));
    return m.ev === "pk:party" ? m.data : m.data.party;
  };
  return { k, sent, letzte, p, wertungen, code, vor: (ms) => { t += ms; } };
}

test("Speicher: Stimmen zählen zusammen, Unsinn wird nicht gemerkt, ohne Stimmen gibt es nichts", () => {
  const w = createWertungen({ datei: ":memory:" });
  assert.equal(w.lies("x"), null);
  assert.equal(w.merke("x", 9, 2), true);
  assert.equal(w.merke("x", 4, 1), true);
  assert.deepEqual(w.lies("x"), { schnitt: 4.3, stimmen: 3, auftritte: 2 });
  for (const [s, n] of [[0, 0], [3, 5], [30, 2], [5, -1]]) assert.equal(w.merke("y", s, n), false, `${s}/${n}`);
  assert.equal(w.merke("", 5, 1), false);
  assert.equal(w.lies("y"), null);
});

test("Bewerten: alle sehen kurz die Sterne über dem DJ — ohne Namen; eine zurückgenommene Wertung zeigt nichts", () => {
  const a = aufbau();
  a.k.party("s1", { art: "dj" });
  a.sent.length = 0;
  a.k.party("s2", { art: "sterne", wert: 4 });
  const fx = a.sent.filter((m) => m.ev === "pk:partyfx" && m.data.art === "sterne");
  assert.equal(fx.length, 4, "an alle vier");
  assert.deepEqual(fx[0].data, { art: "sterne", wert: 4, dj: 1 });
  a.vor(2000);
  a.sent.length = 0;
  a.k.party("s2", { art: "sterne", wert: 0 });
  assert.equal(a.sent.some((m) => m.ev === "pk:partyfx"), false);
});

test("Endet der Auftritt, kommt die Wertung ans Konto des DJs — und steht beim nächsten Mal als Gesamtwertung da", () => {
  const a = aufbau();
  a.k.party("s1", { art: "dj" });
  assert.equal(a.p().djGesamt, null, "noch nie bewertet");
  a.k.party("s2", { art: "sterne", wert: 5 });
  a.k.party("s3", { art: "sterne", wert: 4 });
  assert.equal(a.wertungen.lies("k-anna"), null, "erst am Ende des Auftritts");
  a.k.party("s1", { art: "dj", an: false });
  assert.deepEqual(a.wertungen.lies("k-anna"), { schnitt: 4.5, stimmen: 2, auftritte: 1 });
  // zweiter Auftritt: die Wertung des Abends beginnt bei null, die Gesamtwertung ist da
  a.k.party("s1", { art: "dj" });
  assert.deepEqual([a.p().sterne.zahl, a.p().djGesamt], [0, { schnitt: 4.5, stimmen: 2, auftritte: 1 }]);
  a.vor(2000);
  a.k.party("s2", { art: "sterne", wert: 2 });
  // Übergabe über die Schlange zählt genauso als Ende
  a.k.party("s2", { art: "schlange" });
  a.k.party("s1", { art: "dj", an: false });
  assert.deepEqual(a.wertungen.lies("k-anna"), { schnitt: 3.7, stimmen: 3, auftritte: 2 });
  assert.equal(a.p().djName, "Ben");
  assert.equal(a.p().djGesamt, null, "Ben hat noch keine");
});

test("Wertung: auch wenn der DJ einfach geht; ohne Konto und ohne Stimmen wird nichts gemerkt", () => {
  const a = aufbau();
  a.k.party("s2", { art: "dj" });
  a.k.party("s1", { art: "sterne", wert: 3 });
  a.k.verlassen("s2");
  assert.deepEqual(a.wertungen.lies("k-ben"), { schnitt: 3, stimmen: 1, auftritte: 1 });
  a.k.party("s4", { art: "dj" }); // Dana, ohne Konto
  a.vor(2000);
  a.k.party("s1", { art: "sterne", wert: 5 });
  a.k.party("s4", { art: "dj", an: false });
  a.k.party("s3", { art: "dj" });
  a.k.party("s3", { art: "dj", an: false }); // ohne Stimmen
  assert.equal(a.wertungen.lies("k-cy"), null);
});

test("Ohne Speicher läuft alles wie bisher", () => {
  const sent = [];
  const k = K.createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => 5 });
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" }, { kontoId: "k" });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" });
  k.party("s1", { art: "dj" });
  k.party("s2", { art: "sterne", wert: 5 });
  assert.equal(k.party("s1", { art: "dj", an: false }).ok, true);
});

test("Kritzelwand: zehn Farben, vier Strichstärken, Unsinn wird fein und schwarz", () => {
  const a = aufbau();
  a.k.ort("s1", { x: (K.KLO.x0 + K.KLO.x1) / 2, z: (K.KLO.z0 + K.KLO.z1) / 2, r: 0 });
  assert.deepEqual([K.KRITZEL_FARBEN, K.KRITZEL_DICKEN, K.RADIERER], [10, 4, 10]);
  a.k.kritzeln("s1", { punkte: [[0.1, 0.1], [0.2, 0.2]], farbe: 9, dick: 3 });
  assert.deepEqual(a.letzte("s2", "pk:kritzel").strich, { p: [[0.1, 0.1], [0.2, 0.2]], f: 9, d: 3 });
  a.vor(500);
  a.k.kritzeln("s1", { punkte: [[0.3, 0.3]], farbe: 2 });
  assert.deepEqual(a.letzte("s2", "pk:kritzel").strich, { p: [[0.3, 0.3]], f: 2 }, "fein steht nicht eigens dabei");
  a.vor(500);
  a.k.kritzeln("s1", { punkte: [[0.3, 0.3]], farbe: 55, dick: 9 });
  assert.deepEqual(a.letzte("s2", "pk:kritzel").strich, { p: [[0.3, 0.3]], f: 0 });
});
