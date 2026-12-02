// Partykeller, Runde 44 (27.11.2026): Kamera-Leinwand (der DJ stellt ein, was sie zeigt) und der Funkenvorhang.
// Ausführen: node --test partykeller/__tests__/*.test.js (im Backend-Ordner)
const { test } = require("node:test");
const assert = require("node:assert/strict");
const P = require("../party");

const leute = [
  { id: 1, name: "Anna", raum: P.PARTY, connected: true },
  { id: 2, name: "Ben", raum: P.PARTY, connected: true },
];
const [anna, ben] = leute;

function aufbau() {
  const p = P.neueParty();
  let t = 1_000_000;
  const tu = (wer, daten) => {
    t += 1000;
    return P.aktion(p, wer, leute, daten, t);
  };
  assert.equal(tu(anna, { art: "dj" }).ok, true);
  return { p, tu };
}

test("Kamera-Leinwand: Vorgabe „auto“, steht in der Sicht für alle", () => {
  const { p } = aufbau();
  assert.equal(p.kamera, "auto");
  assert.equal(P.sicht(p, leute).kamera, "auto");
  assert.deepEqual(P.KAMERAS, ["auto", "dj", "menge", "drohne"]);
});

test("Kamera-Leinwand: der DJ schaltet um, jeder Wert aus KAMERAS geht", () => {
  const { p, tu } = aufbau();
  for (const k of ["dj", "menge", "drohne", "auto"]) {
    const rev = p.rev;
    assert.equal(tu(anna, { art: "regler", kamera: k }).ok, true);
    assert.equal(P.sicht(p, leute).kamera, k);
    assert.ok(p.rev > rev, "eine Änderung zählt die Nummer hoch (die Browser nehmen den neueren Stand)");
  }
});

test("Kamera-Leinwand: unbekannter Wert wird abgelehnt, Gäste dürfen nicht umschalten", () => {
  const { p, tu } = aufbau();
  assert.equal(tu(anna, { art: "regler", kamera: "satellit" }).ok, false);
  assert.equal(tu(anna, { art: "regler", kamera: 3 }).ok, false);
  assert.equal(p.kamera, "auto");
  const r = tu(ben, { art: "regler", kamera: "dj" });
  assert.equal(r.ok, false);
  assert.equal(p.kamera, "auto");
});

test("Kamera-Leinwand: bleibt stehen, wenn der DJ wechselt", () => {
  const { p, tu } = aufbau();
  tu(anna, { art: "regler", kamera: "drohne" });
  assert.equal(tu(anna, { art: "dj", an: false }).ok, true);
  assert.equal(tu(ben, { art: "dj" }).ok, true);
  assert.equal(P.sicht(p, leute).kamera, "drohne");
});

test("Funkenvorhang: ist ein Effekt des DJs und geht an alle", () => {
  const { tu } = aufbau();
  assert.ok(P.EFFEKTE.includes("vorhang"));
  const r = tu(anna, { art: "effekt", effekt: "vorhang" });
  assert.equal(r.ok, true);
  assert.equal(r.effekt, "vorhang");
  assert.equal(tu(ben, { art: "effekt", effekt: "vorhang" }).ok, false);
});
