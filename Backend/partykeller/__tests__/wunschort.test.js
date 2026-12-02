// Partykeller (26.11.2026): Der DJ stellt ein, wohin neue Wünsche in die Playlist kommen — ans Ende, als Nächstes
// oder an eine zufällige Stelle. Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const P = require("../party");

const LIED = (n) => `CCCCCCCCC${String(n).padStart(2, "0")}`;
const leute = [
  { id: 1, name: "Anna", raum: P.PARTY, connected: true },
  { id: 2, name: "Ben", raum: P.PARTY, connected: true },
  { id: 3, name: "Cy", raum: P.PARTY, connected: true },
];
const [anna, ben, cy] = leute;

/** Anna legt auf, ein Lied läuft, drei eigene Lieder stehen in der Playlist. */
function aufbau() {
  const p = P.neueParty();
  let t = 1_000_000;
  for (const x of leute) delete x.wunschAb; // (die Sperre „ein Wunsch nach dem anderen“ hängt an der Person)
  const tu = (wer, daten, zufall) => {
    t += 5000; // (je Person höchstens ein Wunsch in 3 s)
    return P.aktion(p, wer, leute, daten, t, zufall);
  };
  assert.equal(tu(anna, { art: "dj" }).ok, true);
  assert.equal(tu(anna, { art: "regler", blende: 0 }).ok, true);
  assert.equal(tu(anna, { art: "video", url: LIED(1) }).ok, true);
  for (const n of [2, 3, 4]) assert.equal(tu(anna, { art: "liste", url: LIED(n) }).ok, true);
  return { p, tu, ids: () => p.wuensche.map((w) => w.id) };
}

test("Vorgabe: Wünsche kommen ans Ende", () => {
  const a = aufbau();
  assert.equal(a.p.wunschOrt, "ende");
  const r = a.tu(ben, { art: "wunsch", url: LIED(10) });
  assert.equal(r.ok, true);
  assert.equal(r.platz, 4);
  assert.deepEqual(a.ids(), [LIED(2), LIED(3), LIED(4), LIED(10)]);
});

test("Als Nächstes: vor die Lieder des DJs, hinter Wünsche, die dort schon stehen", () => {
  const a = aufbau();
  assert.equal(a.tu(anna, { art: "regler", wunschOrt: "naechstes" }).ok, true);
  assert.equal(P.sicht(a.p, leute).wunschOrt, "naechstes");
  assert.equal(a.tu(ben, { art: "wunsch", url: LIED(10) }).platz, 1);
  assert.equal(a.tu(cy, { art: "wunsch", url: LIED(11) }).platz, 2);
  assert.deepEqual(a.ids(), [LIED(10), LIED(11), LIED(2), LIED(3), LIED(4)]);
  // läuft das nächste Lied, ist Bens Wunsch dran
  a.tu(anna, { art: "weiter" });
  assert.equal(a.p.video.id, LIED(10));
});

test("Zufällig dazwischen: die Stelle kommt vom Würfel, jede Stelle ist möglich", () => {
  const a = aufbau();
  a.tu(anna, { art: "regler", wunschOrt: "zufall" });
  // 3 Lieder in der Liste → 4 mögliche Stellen; 0,5 → Stelle 2 (Platz 3)
  assert.equal(a.tu(ben, { art: "wunsch", url: LIED(10) }, () => 0.5).platz, 3);
  assert.deepEqual(a.ids(), [LIED(2), LIED(3), LIED(10), LIED(4)]);
  assert.equal(a.tu(cy, { art: "wunsch", url: LIED(11) }, () => 0).platz, 1);
  assert.equal(a.tu(ben, { art: "wunsch", url: LIED(12) }, () => 0.9999).platz, 6);
  assert.deepEqual(a.ids(), [LIED(11), LIED(2), LIED(3), LIED(10), LIED(4), LIED(12)]);
});

test("Nur gültige Orte; nur der DJ stellt um; was in der Liste steht, bleibt, wo es ist", () => {
  const a = aufbau();
  assert.equal(a.tu(ben, { art: "wunsch", url: LIED(10) }).platz, 4);
  assert.equal(a.tu(anna, { art: "regler", wunschOrt: "vorne" }).ok, false);
  assert.equal(a.p.wunschOrt, "ende");
  assert.equal(a.tu(ben, { art: "regler", wunschOrt: "naechstes" }).ok, false);
  assert.equal(a.p.wunschOrt, "ende");
  assert.equal(a.tu(anna, { art: "regler", wunschOrt: "naechstes" }).ok, true);
  assert.deepEqual(a.ids(), [LIED(2), LIED(3), LIED(4), LIED(10)]);
});

test("Wartende Wünsche (nicht von selbst) kommen ebenfalls an die eingestellte Stelle", () => {
  const a = aufbau();
  a.tu(anna, { art: "regler", wunschOrt: "naechstes", wunschAuto: false });
  assert.equal(a.tu(ben, { art: "wunsch", url: LIED(10) }).platz, 1);
  assert.equal(a.p.wuensche[0].wartet, true);
  // der wartende Wunsch wird beim Weiterschalten übersprungen, bis Anna ihn annimmt
  a.tu(anna, { art: "weiter" });
  assert.equal(a.p.video.id, LIED(2));
});
