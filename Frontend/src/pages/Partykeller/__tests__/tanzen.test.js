// npm test -- Partykeller — Tanzkreis (tanzen.js): wer in der Mitte tanzt und wo die anderen am Ring stehen.
import { test } from "node:test";
import assert from "node:assert/strict";
import { KREIS, kreisMitte, kreisPlatz } from "../tanzen.js";

const kreis = { x: 1, z: -2, leute: [7, 3, 9], seit: 1000 };

test("In der Mitte tanzt reihum jeder, in der Reihenfolge des Dazukommens, alle wechselMs der Nächste", () => {
  assert.equal(kreisMitte(kreis, 1000), 7);
  assert.equal(kreisMitte(kreis, 1000 + KREIS.wechselMs - 1), 7);
  assert.equal(kreisMitte(kreis, 1000 + KREIS.wechselMs), 3);
  assert.equal(kreisMitte(kreis, 1000 + KREIS.wechselMs * 2), 9);
  assert.equal(kreisMitte(kreis, 1000 + KREIS.wechselMs * 3), 7, "und wieder von vorn");
  assert.equal(kreisMitte(kreis, 0), 7, "eine Uhr, die nachgeht, wirft niemanden hinaus");
  assert.equal(kreisMitte({ ...kreis, leute: [] }, 5000), null);
  assert.equal(kreisMitte(null, 5000), null);
});

test("Plätze: die Mitte im Mittelpunkt, alle anderen gleichmäßig auf dem Ring mit Blick zur Mitte", () => {
  const mitte = kreisPlatz(kreis, 7, 1000);
  assert.deepEqual([mitte.x, mitte.z, mitte.mitte], [1, -2, true]);
  const a = kreisPlatz(kreis, 3, 1000);
  const b = kreisPlatz(kreis, 9, 1000);
  for (const p of [a, b]) {
    assert.ok(Math.abs(Math.hypot(p.x - 1, p.z + 2) - KREIS.r) < 1e-9, "auf dem Ring");
    // der Blick (sin r, cos r) zeigt zur Mitte
    assert.ok(Math.abs(p.x + Math.sin(p.r) * KREIS.r - 1) < 1e-9 && Math.abs(p.z + Math.cos(p.r) * KREIS.r + 2) < 1e-9);
  }
  assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > KREIS.r * 1.9, "zu zweit am Ring: einander gegenüber");
  assert.equal(kreisPlatz(kreis, 99, 1000), null, "wer nicht dazugehört, hat keinen Platz");
  // nach dem Wechsel steht der Vorige am Ring, der Nächste in der Mitte
  assert.equal(kreisPlatz(kreis, 7, 1000 + KREIS.wechselMs).mitte, false);
  assert.equal(kreisPlatz(kreis, 3, 1000 + KREIS.wechselMs).mitte, true);
  // allein im Kreis: man tanzt in der Mitte
  assert.equal(kreisPlatz({ ...kreis, leute: [7] }, 7, 99999).mitte, true);
});
