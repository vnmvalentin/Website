// Partykeller, Ausbauplan Runde 1: viele Lieder auf einmal, eigene Bühnenfarben, der Tanz bleibt gemerkt.
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createKeller } = require("../keller");
const party = require("../party");

function aufbau() {
  let t = 1_000_000;
  const sent = [];
  let saat = 11;
  const zufall = () => {
    saat = (saat * 1664525 + 1013904223) >>> 0;
    return saat / 2 ** 32;
  };
  const k = createKeller({ send: (id, ev, data) => sent.push({ id, ev, data }), now: () => t, random: zufall });
  const { code } = k.erstellen("s1", { name: "Anna", token: "token-1-abcdef" });
  k.beitreten("s2", { code, name: "Ben", token: "token-2-abcdef" });
  const letzte = (id, ev = "pk:keller") => [...sent].reverse().find((m) => m.id === id && m.ev === ev)?.data;
  return { k, sent, letzte, code, vor: (ms) => { t += ms; } };
}
// elf Zeichen, wie eine YouTube-ID
const lied = (i) => `lied${String(i).padStart(7, "0")}`;

test("Viele Lieder auf einmal: nur der DJ, das erste läuft sofort, Doppeltes und Unsinn bleiben weg", () => {
  const { k, letzte } = aufbau();
  assert.equal(k.party("s2", { art: "listeViele", lieder: [{ id: lied(1) }] }).ok, false, "Gäste nicht");
  k.party("s1", { art: "dj" });
  const lieder = [{ id: lied(1), titel: "Eins" }, { id: lied(2) }, { id: lied(2) }, { id: "kein lied" }, null, { id: `https://youtu.be/${lied(3)}`, titel: "<b>Drei</b>" }];
  assert.equal(k.party("s1", { art: "listeViele", lieder }).ok, true);
  const p = letzte("s2", "pk:party");
  assert.equal(p.video.id, lied(1), "läuft nichts, beginnt die Playlist gleich");
  assert.deepEqual(p.wuensche.map((w) => [w.id, w.titel, w.wunsch]), [[lied(2), "", false], [lied(3), "bDrei/b", false]]);
  assert.equal(k.party("s1", { art: "listeViele", lieder: [{ id: lied(2) }] }).ok, false, "alles schon da");
  assert.equal(k.party("s1", { art: "listeViele", lieder: [] }).ok, false);
  assert.equal(k.party("s1", { art: "listeViele", lieder: "nein" }).ok, false);
});

test("Viele Lieder auf einmal: die Playlist wird nie länger als LISTE_MAX", () => {
  const { k, letzte } = aufbau();
  k.party("s1", { art: "dj" });
  const lieder = Array.from({ length: party.VIELE_MAX + 50 }, (_, i) => ({ id: lied(i) }));
  assert.equal(k.party("s1", { art: "listeViele", lieder }).ok, true);
  // gefüllt bis LISTE_MAX, dann beginnt das erste zu laufen und verlässt die Liste
  assert.equal(letzte("s1", "pk:party").wuensche.length, party.LISTE_MAX - 1);
  assert.equal(k.party("s1", { art: "listeViele", lieder: [{ id: lied(9001) }, { id: lied(9002) }] }).ok, true, "ein Platz ist noch frei");
  assert.equal(letzte("s1", "pk:party").wuensche.length, party.LISTE_MAX);
  assert.equal(k.party("s1", { art: "listeViele", lieder: [{ id: lied(9003) }] }).ok, false, "voll");
});

test("Eigene Bühnenfarben: zwei Farbwerte, nur der DJ, Unsinn wird abgelehnt", () => {
  const { k, letzte } = aufbau();
  assert.equal(letzte("s1").party.eigen.length, 2);
  assert.equal(k.party("s2", { art: "regler", eigen: ["#112233", "#445566"] }).ok, false);
  k.party("s1", { art: "dj" });
  assert.equal(k.party("s1", { art: "regler", farbe: party.FARBEN - 1, eigen: ["#11AA33", "#445566"] }).ok, true);
  const p = letzte("s2", "pk:party");
  assert.deepEqual([p.farbe, p.eigen], [party.FARBEN - 1, ["#11aa33", "#445566"]]);
  for (const eigen of [["#123", "#445566"], ["rot", "blau"], ["#112233"], "#112233", ["#112233", "#445566", "#778899"]]) {
    assert.equal(k.party("s1", { art: "regler", eigen }).ok, false, JSON.stringify(eigen));
  }
  assert.deepEqual(letzte("s2", "pk:party").eigen, ["#11aa33", "#445566"], "bleibt, wie es war");
});

test("Der Tanz bleibt gemerkt: wer später kommt, sieht ihn; „stopp“ löscht ihn", () => {
  const { k, letzte, code, vor } = aufbau();
  k.geste("s1", { tanz: "bhangra" });
  k.ort("s1", { x: 3, z: 3, r: 0 }); // loslaufen beendet den Tanz nicht mehr
  k.beitreten("s3", { code, name: "Cy", token: "token-3-abcdef" });
  assert.equal(letzte("s3").leute.find((p) => p.name === "Anna").tanz, "bhangra");
  assert.equal(letzte("s3").leute.find((p) => p.name === "Ben").tanz, null);
  vor(600);
  k.geste("s1", { tanz: "stopp" });
  k.profil("s1", {}); // schickt den Saalstand neu
  assert.equal(letzte("s3").leute.find((p) => p.name === "Anna").tanz, null);
});
