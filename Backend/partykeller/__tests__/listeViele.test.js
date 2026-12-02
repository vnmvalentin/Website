// Partykeller, Runde 61 (2.12.2026, Rückmeldung eines Gastes: „nimmt er manchmal Playlisten nicht, weil die zu groß
// sind?“): Viele Lieder auf einmal werden nie still abgelehnt — die Antwort nennt, wie viele von wie vielen
// hineinkamen und warum der Rest nicht (voll, schon drin, gesperrt).
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const P = require("../party");
const { createKeller } = require("../keller");

const LIED = (n) => `GGGGGGG${String(n).padStart(4, "0")}`;
const leute = [{ id: 1, name: "Anna", raum: P.PARTY, connected: true }];
const [anna] = leute;

function aufbau() {
  const p = P.neueParty();
  let t = 1_000_000;
  const tu = (daten) => {
    t += 5000;
    return P.aktion(p, anna, leute, daten, t, () => 0.5);
  };
  assert.equal(tu({ art: "dj" }).ok, true);
  return { p, tu };
}
const reihe = (ab, n) => Array.from({ length: n }, (_, i) => ({ id: LIED(ab + i) }));

test("200 Lieder in die leere Playlist: 101 kommen an (eins läuft sofort), der Rest wird als „uebrig“ gezählt", () => {
  const a = aufbau();
  const r = a.tu({ art: "listeViele", lieder: reihe(0, 200) });
  assert.equal(r.ok, true);
  assert.equal(a.p.wuensche.length, P.LISTE_MAX - 1, "das erste läuft und hat die Liste verlassen");
  assert.deepEqual(r.viele, { neu: 100, von: 200, doppelt: 0, gesperrt: 0, uebrig: 100, max: P.LISTE_MAX });
  assert.match(r.hinweis, /legt 100 von 200 Liedern in die Playlist \(jetzt voll, mehr als 100 passen nicht hinein\)\.$/);
});

test("Mehr als 200 auf einmal: gezählt und genommen wird aus den ersten 200", () => {
  const a = aufbau();
  const r = a.tu({ art: "listeViele", lieder: reihe(0, 500) });
  assert.equal(r.ok, true);
  assert.equal(r.viele.von, 200);
});

test("Volle Playlist: die nächste Liste wird abgelehnt — mit Zahl und dem, was zu tun ist", () => {
  const a = aufbau();
  a.tu({ art: "listeViele", lieder: reihe(0, 150) });
  a.tu({ art: "listeViele", lieder: reihe(900, 1) }); // den Platz des laufenden Lieds füllen
  assert.equal(a.p.wuensche.length, P.LISTE_MAX);
  const r = a.tu({ art: "listeViele", lieder: reihe(1000, 30) });
  assert.equal(r.ok, false);
  assert.match(r.error, /Die Playlist ist voll \(100 Lieder\) — nimm erst Lieder heraus/);
  assert.deepEqual(r.viele, { neu: 0, von: 30, doppelt: 0, gesperrt: 0, uebrig: 30, max: P.LISTE_MAX });
});

test("Doppelte zählen als doppelt, nicht als „passt nicht“", () => {
  const a = aufbau();
  a.tu({ art: "listeViele", lieder: reihe(0, 10) });
  const r = a.tu({ art: "listeViele", lieder: [...reihe(5, 10), { id: LIED(14) }, { id: "kein lied" }] });
  assert.equal(r.ok, true);
  // LIED(5)…(9) stehen schon drin (LIED(0) läuft und zählt nicht dazu), LIED(14) steht zweimal in der Liste
  assert.equal(r.viele.neu, 5);
  assert.equal(r.viele.doppelt, 6);
  assert.equal(r.viele.uebrig, 0);
  const nichts = a.tu({ art: "listeViele", lieder: reihe(5, 5) });
  assert.equal(nichts.ok, false);
  assert.equal(nichts.error, "Das steht alles schon in der Playlist.");
  assert.equal(nichts.viele.doppelt, 5);
});

test("Der Keller reicht die Zahlen an den DJ durch (bei Erfolg und bei Ablehnung)", () => {
  let t = 1_000_000;
  const k = createKeller({ send: () => {}, now: () => t, random: () => 0.5 });
  k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" });
  k.party("s1", { art: "dj" });
  t += 5000;
  const r = k.party("s1", { art: "listeViele", lieder: reihe(0, 120) });
  assert.equal(r.ok, true);
  assert.equal(r.viele.neu, 100);
  assert.equal(r.viele.uebrig, 20);
  t += 5000;
  k.party("s1", { art: "listeViele", lieder: reihe(900, 1) });
  t += 5000;
  const voll = k.party("s1", { art: "listeViele", lieder: reihe(1000, 3) });
  assert.equal(voll.ok, false);
  assert.equal(voll.viele.uebrig, 3);
});
