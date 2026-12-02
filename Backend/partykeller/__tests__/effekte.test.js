// node --test partykeller/__tests__/*.test.js — Effekte (Runde 53, 29.11.2026): Lichtspuren, Glitzer, Kuss-Herzen,
// Namensfarbe, Aura. Im VIP-Pass enthalten, sonst nur mit Kauf (Kronkorken oder Geld); alle im Saal sehen sie.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const K = require("../keller");
const { PARTYKELLER_ARTIKEL, PK_IM_VIP } = require("../../laden/katalogPartykeller");

test("Effekt-Plätze: je Platz ein Artikel für alle Farben, im VIP-Pass, mit Kronkorken- und Geldpreis", () => {
  const katalog = new Map(PARTYKELLER_ARTIKEL.map((a) => [a.id, a]));
  for (const [platz, zahl] of Object.entries(K.TEILE_EFFEKTE)) {
    assert.equal(K.TEILE[platz], zahl, platz);
    const ids = new Set(Object.values(K.TEILE_LADEN[platz]));
    assert.equal(ids.size, 1, `${platz}: ein Artikel`);
    assert.equal(Object.keys(K.TEILE_LADEN[platz]).length, zahl, `${platz}: jede Farbe hängt am Artikel`);
    const a = katalog.get([...ids][0]);
    assert.equal(a.vip, true);
    assert.ok(a.preisKk > 0 && a.preisCent >= 50 && a.preisCent <= 2000, `${a.id}: zwei Preise`);
  }
  assert.deepEqual([...K.TEILE_LADEN_VIP].sort(), [...PK_IM_VIP].sort());
});

test("im Saal: mit Pass ohne Kauf, ohne Pass erst nach dem Kauf — und alle anderen sehen den Effekt", () => {
  const gesendet = [];
  const k = K.createKeller({ send: (id, ev, d) => gesendet.push({ id, ev, d }), now: () => 1_000_000 });
  let besitz = [];
  const ohne = { kontoId: "kOHNEOHNEOHNEOHNE", ladenBesitz: () => besitz };
  const er = k.erstellen("s1", { name: "Ana", token: "tok-ana-effekt1" }, ohne);
  k.beitreten("s2", { code: er.code, name: "Vera", token: "tok-vera-effekt1" }, { vip: true, ladenBesitz: () => [] });
  k.beitreten("s3", { code: er.code, name: "Ben", token: "tok-ben-effekt1" }, {});
  const leute = () => [...k._rooms.values()][0].leute;
  const beiBen = () => [...gesendet].reverse().filter((g) => g.id === "s3" && g.ev === "pk:status").map((g) => g.d);
  // Vera (Pass) trägt Aura 2 und Name 6, ohne etwas gekauft zu haben
  k.status("s2", { teile: { aura: 2, namensfarbe: 6, spur: 1 } }, { vip: true, ladenBesitz: () => [] });
  assert.deepEqual([leute()[1].teile.aura, leute()[1].teile.namensfarbe, leute()[1].teile.spur], [2, 6, 1]);
  assert.ok(beiBen().some((d) => d.teile?.aura === 2), "Ben sieht Veras Aura");
  // Ana (ohne Pass): erst nach dem Kauf
  k.status("s1", { teile: { herzen: 3, glitzer: 1 } }, ohne);
  assert.deepEqual([leute()[0].teile.herzen, leute()[0].teile.glitzer], [0, 0]);
  besitz = ["pk-effekt-herzen"];
  k.status("s1", { teile: { herzen: 3, glitzer: 1 } }, ohne);
  assert.deepEqual([leute()[0].teile.herzen, leute()[0].teile.glitzer], [3, 0], "Herzen gekauft, Glitzer nicht");
  // Nummern außerhalb der Liste gibt es nicht
  assert.equal(K.sauberTeile({ aura: 6 }, false, true).aura, 0);
  assert.equal(K.sauberTeile({ namensfarbe: 6 }, false, true).namensfarbe, 6);
});
